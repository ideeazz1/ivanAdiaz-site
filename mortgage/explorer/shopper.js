'use strict';

const marketEndpoint = 'https://database2-api-xpxhayoxhq-vp.a.run.app/api/database2/explorer/market/zip';
const el = id => document.getElementById(id);
const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
const counts = new Intl.NumberFormat('en-US', {maximumFractionDigits: 0});
const monthFormat = new Intl.DateTimeFormat('en-US', {month: 'short', year: 'numeric', timeZone: 'UTC'});
const monthLabel = month => monthFormat.format(new Date(month.slice(0, 7) + '-01T00:00:00Z'));
const monthNumber = month => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
const currency = value => dollars.format(value);
const positive = value => Number.isFinite(value) && value > 0;
const realMonth = value => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const observedDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
let market = null;
let points = [];
let selected = 0;
let lookup = null;
let chartX = [];
let plotWidth = 1;
let indicator;
let graphDebounce;
let lastChartWidth = 0;

function track(event, props = {}) {
  // Event call sites pass categorical controls and observation dates only.
  if (Array.isArray(window.dataLayer)) window.dataLayer.push({event: 'explorer_' + event, ...props});
}
function field(id) {
  const input = el(id);
  return input.value.trim() !== '' && input.validity.valid ? input.valueAsNumber : null;
}
function paymentFraction(rate, down) {
  const monthly = rate / 1200;
  const factor = monthly === 0 ? 1 / 360 : monthly / -Math.expm1(-360 * Math.log1p(monthly));
  return factor * (1 - down / 100);
}
function validMarket(data, zip) {
  if (data?.status !== 'available' || data.zip !== zip || !observedDate(data.as_of) ||
      !Array.isArray(data.periods) || !data.periods.length || data.periods.length > 61) return false;
  return data.periods.every((p, i, a) => p && realMonth(p.month) &&
    (i === 0 || monthNumber(p.month) === monthNumber(a[i - 1].month) + 1) &&
    (p.value_usd === null || positive(p.value_usd))) &&
    data.as_of.startsWith(data.periods.at(-1).month) && positive(data.periods.at(-1).value_usd);
}
function currentListing(row) {
  return row && observedDate(row.as_of) ? row : null;
}
function setText(id, text) { el(id).textContent = text; }

async function search(zip, preserveSize = false, fromLink = false) {
  lookup?.abort();
  const request = new AbortController();
  lookup = request;
  const chosenSize = preserveSize ? field('sqft') : null;
  el('marketState').hidden = true;
  market = null;
  points = [];
  clearTimeout(graphDebounce);
  setText('zipmsg', 'Looking up ZIP ' + zip + '…');
  if (!fromLink) track('try_zip');
  try {
    const response = await fetch(marketEndpoint, {
      method: 'POST', credentials: 'omit', cache: 'no-store', signal: request.signal,
      headers: {'Content-Type': 'application/json'}, body: JSON.stringify({zip, view: 'shopper'})
    });
    if (!response.ok) throw new Error('Market lookup failed');
    const data = await response.json();
    if (lookup !== request) return;
    if (data.status === 'unavailable') {
      setText('zipmsg', 'Published single-family value history is unavailable for ' + zip + '. Try another ZIP.');
      return;
    }
    if (!validMarket(data, zip)) throw new Error('Unexpected market response');
    market = data;
    points = data.periods.filter(p => positive(p.value_usd));
    document.querySelector('[data-jump="peak"]').textContent =
      points.length === 61 ? 'Five-year high' : 'Highest available';
    selected = selectionFor('three');
    if (selected < 0) selected = selectionFor('peak');
    const listing = currentListing(data.listing);
    el('sqft').value = chosenSize ?? (positive(listing?.median_sqft) ? Math.round(listing.median_sqft) : '');
    if (field('budget') !== null) el('costs').open = true;
    el('marketState').hidden = false;
    setText('zipmsg', 'Showing ZIP ' + zip + '.');
    setText('marketTitle', 'How has ZIP ' + zip + ' changed?');
    setText('chartNote', 'Drag or use the arrow keys to compare published months. Latest release shown: ' + monthLabel(data.as_of) +
      (points.length < data.periods.length ? '. Some months have no published value.' : '.'));
    setText('listContext', positive(listing?.median_sqft)
      ? 'The typical listing in ' + zip + ' measured ' + counts.format(listing.median_sqft) + ' sq ft in ' + monthLabel(listing.as_of) + '. Adjust the size for the home you have in mind.'
      : 'Enter a purchase price to explore payments for a home you have in mind.');
    const measures = [];
    if (Number.isFinite(listing?.active_listing_count)) measures.push(counts.format(listing.active_listing_count) + ' active listings');
    if (Number.isFinite(listing?.median_days_on_market)) measures.push('a median of ' + counts.format(listing.median_days_on_market) + ' days on market');
    setText('inventory', measures.length
      ? 'In ' + monthLabel(listing.as_of) + ', Realtor.com reported ' + measures.join(' and ') + ' in ' + zip + '. An individual seller’s willingness to negotiate depends on the home and the offers.'
      : 'Ask about time on market and competing offers for homes in the neighborhood you want.');
    drawChart();
    renderNearby();
    // A linked ZIP loads by itself, so leave the visitor on the headline.
    if (!fromLink) el('marketTitle').scrollIntoView({block:'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    track('chart_view');
  } catch (error) {
    if (lookup === request && !request.signal.aborted) {
      market = null;
      el('marketState').hidden = true;
      setText('zipmsg', 'The ZIP data could not load. Please try again.');
    }
  } finally {
    if (lookup === request) lookup = null;
  }
}

function selectionFor(target) {
  if (target === 'latest') return points.length - 1;
  if (target === 'peak') return points.reduce((best, p, i) => p.value_usd > points[best].value_usd ? i : best, 0);
  const targetMonth = monthNumber(points.at(-1).month) - 36;
  return points.findIndex(p => monthNumber(p.month) === targetMonth);
}
function chartElement(name, attrs, parent = el('zipTimeline')) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent.append(node);
  return node;
}
function drawChart() {
  const svg = el('zipTimeline');
  svg.replaceChildren();
  plotWidth = Math.max(210, svg.clientWidth);
  lastChartWidth = svg.clientWidth;
  const height = svg.clientHeight || 265;
  const left = 51, right = plotWidth - 13, top = 15, bottom = height - 31;
  const firstMonth = monthNumber(market.periods[0].month);
  const monthSpan = Math.max(1, monthNumber(points.at(-1).month) - firstMonth);
  const values = points.map(p => p.value_usd);
  const minimum = Math.min(...values), maximum = Math.max(...values);
  const padding = Math.max(1000, (maximum - minimum) * .17);
  const low = Math.max(0, minimum - padding), high = maximum + padding;
  const x = m => left + (monthNumber(m) - firstMonth) / monthSpan * (right - left);
  const y = v => bottom - (v - low) / (high - low) * (bottom - top);
  svg.setAttribute('viewBox', '0 0 ' + plotWidth + ' ' + height);
  for (let i = 0; i < 4; i++) {
    const v = low + i * (high - low) / 3;
    chartElement('line', {x1:left, x2:right, y1:y(v), y2:y(v), stroke:'#41607d'});
    chartElement('text', {x:left - 5, y:y(v) + 4, 'text-anchor':'end', fill:'#c3d7e8', 'font-size':10})
      .textContent = '$' + counts.format(v / 1000) + 'K';
  }
  // A missing month breaks the line. A single valid point remains visible.
  let path = '', connected = false;
  for (const p of market.periods) {
    if (p.value_usd === null) { connected = false; continue; }
    path += (connected ? ' L' : ' M') + x(p.month) + ' ' + y(p.value_usd);
    connected = true;
    chartElement('circle', {cx:x(p.month), cy:y(p.value_usd), r:1.6, fill:'#b7d9fa'});
  }
  chartElement('path', {d:path, fill:'none', stroke:'#cfe7ff', 'stroke-width':2.8, 'stroke-linejoin':'round'});
  const labels = [...new Set([market.periods[0].month, market.periods[Math.floor((market.periods.length-1)/2)].month, points.at(-1).month])];
  for (const [i, m] of labels.entries()) {
    chartElement('text', {x:x(m), y:height - 6, fill:'#c3d7e8', 'font-size':11,
      'text-anchor': i === 0 ? 'start' : i === labels.length-1 ? 'end' : 'middle'}).textContent = monthLabel(m);
  }
  const overlay = chartElement('g', {});
  const line = chartElement('line', {y1:top,y2:bottom,stroke:'#83c1fd','stroke-dasharray':'4 4'}, overlay);
  const dot = chartElement('circle', {r:5.5,fill:'#a1cbf5',stroke:'white','stroke-width':2}, overlay);
  indicator = p => {
    line.setAttribute('x1', x(p.month)); line.setAttribute('x2', x(p.month));
    dot.setAttribute('cx', x(p.month)); dot.setAttribute('cy', y(p.value_usd));
  };
  chartX = points.map(p => x(p.month));
  svg.setAttribute('aria-valuemax', points.length-1);
  selectPoint(selected);
}
function selectPoint(index, byVisitor = false) {
  selected = Math.max(0, Math.min(points.length-1, index));
  const p = points[selected], last = points.at(-1);
  indicator(p);
  const svg = el('zipTimeline');
  svg.setAttribute('aria-valuenow', selected);
  svg.setAttribute('aria-valuetext', monthLabel(p.month) + ', ' + currency(p.value_usd));
  setText('zipThenDate', 'Selected · ' + monthLabel(p.month));
  setText('zipNowDate', 'Latest · ' + monthLabel(last.month));
  setText('zipThenValue', currency(p.value_usd));
  setText('zipNowValue', currency(last.value_usd));
  const diff = last.value_usd - p.value_usd;
  setText('zipComparisonNote', selected === points.length - 1 && selectionFor('peak') === selected
    ? 'The latest value is the highest published in this window, 0% below peak.'
    : selected === points.length - 1 ? 'Choose an earlier month to see what changed.'
    : diff === 0 ? 'The published ZIP value was unchanged between these months.'
    : currency(Math.abs(diff)) + ' (' + (100 * Math.abs(diff) / p.value_usd).toFixed(1) + '%) ' +
      (diff < 0 ? 'lower' : 'higher') + ' in ' + monthLabel(last.month) + '.');
  for (const button of document.querySelectorAll('[data-jump]')) {
    const slot = selectionFor(button.dataset.jump);
    button.disabled = slot < 0;
    button.setAttribute('aria-pressed', slot === selected);
  }
  renderScenario();
  if (byVisitor) {
    clearTimeout(graphDebounce);
    graphDebounce = setTimeout(() => track('graph_scrub', {month:p.month}), 500);
  }
}

function scenarioInputs() {
  const rate = field('rate'), down = field('down');
  const costs = ['tax', 'insurance', 'mi', 'hoa'].map(field);
  const monthlyCosts = costs.every(Number.isFinite) ? costs.reduce((sum, v) => sum + v, 0) : null;
  const budget = field('budget');
  const factor = rate !== null && down !== null ? paymentFraction(rate, down) : null;
  const priceLimit = budget !== null && factor !== null && monthlyCosts !== null
    ? Math.max(0, budget - monthlyCosts) / factor : null;
  return {rate, down, budget, factor, monthlyCosts, priceLimit};
}
function renderScenario() {
  if (!market) return;
  const listing = currentListing(market.listing);
  const perFoot = listing?.median_asking_price_per_sqft_usd;
  const sqft = field('sqft');
  const enteredPrice = field('homePrice');
  const price = enteredPrice ?? (positive(perFoot) && sqft !== null ? sqft * perFoot : null);
  const {rate, down, factor, budget, monthlyCosts, priceLimit} = scenarioInputs();
  const earlier = points[selected];
  // Use the ZIP index observation from the listing release's own month.
  const listingAnchor = listing && points.find(p => p.month === listing.as_of.slice(0, 7));
  const anchor = enteredPrice !== null ? points.at(-1) : listingAnchor;
  setText('sizePrice', price === null ? '—' : currency(price));
  setText('priceBasis', enteredPrice !== null ? 'Using your entered purchase price for all financing scenarios.'
    : !positive(perFoot) ? 'Local asking price per square foot is unavailable. Enter a purchase price to estimate payments and cash needs.'
    : 'Shopping illustration at ' + currency(perFoot) + ' per sq ft, the ZIP median asking figure in ' +
      monthLabel(listing.as_of) + '. Individual homes vary by age, condition and location.');
  const bed = el('bedrooms').value;
  el('bedEvidence').hidden = !bed;
  const bedValue = market.bedroom_values?.[bed];
  if (bed) {
    const label = bed === '5' ? '5+' : bed;
    const prefix = label + '-bedroom homes';
    setText('bedEvidence', positive(bedValue)
      ? prefix + ' in this ZIP: typical value ' + currency(bedValue) + ' in ' + monthLabel(market.as_of) +
        ' (Zillow, single-family and condo homes).' + (priceLimit > 0 && factor !== null
          ? ' At your inputs the estimated monthly total is ' + currency(bedValue * factor + monthlyCosts) + '.' : '')
      : 'Zillow has no current value published for ' + prefix + ' in this ZIP.');
  }
  const previous = price === null || !anchor ? null : price * earlier.value_usd / anchor.value_usd;
  setText('sizeDelta', previous !== null && earlier !== anchor
    ? 'At the ZIP trend for ' + monthLabel(earlier.month) + ', this price scenario would be about ' +
      currency(previous) + '. The historical line measures the whole ZIP.' : '');
  setText('monthlyPI', factor !== null && price !== null ? currency(price * factor) + '/mo' : '—');
  let budgetText = '', spaceText = '';
  if (monthlyCosts !== null && factor !== null && price !== null) {
    const total = monthlyCosts + price * factor;
    budgetText = 'With the costs entered: ' + currency(total) + '/mo.';
    if (budget !== null) budgetText += ' That is ' + currency(Math.abs(total - budget)) +
      (total <= budget ? ' under' : ' over') + ' your monthly target.';
  } else if (budget !== null && monthlyCosts === null && factor !== null) {
    const ceiling = budget / factor;
    budgetText = 'If all ' + currency(budget) + '/mo went to principal and interest, your maximum price would be ' +
      currency(ceiling) + (positive(perFoot) ? ', about ' + counts.format(ceiling / perFoot) + ' sq ft.' : '.') +
      ' This upper bound excludes ownership costs. Enter those costs above to see what your total budget supports.';
  } else if (budget === null) {
    budgetText = 'Enter a monthly target above to see the purchase budget it supports.';
  }
  if (priceLimit !== null) {
    spaceText = priceLimit > 0
      ? 'Your monthly target supports about ' + currency(priceLimit) +
        (positive(perFoot) ? ', or roughly ' + counts.format(priceLimit / perFoot) + ' sq ft at the ZIP asking price per foot.' : ' with the amounts entered.')
      : 'The costs entered use the entire monthly target before principal and interest.';
  }
  setText('budgetResult', budgetText);
  setText('budgetSpace', spaceText);
  showHistoricalScenario({price, previous, perFoot, earlier, anchor, listingAnchor, factor, priceLimit, enteredPrice});
  const waitRate = field('waitRate');
  if (waitRate !== null && factor !== null && price !== null) {
    const otherFactor = paymentFraction(waitRate, down);
    const change = price * (otherFactor - factor);
    setText('waitResult', Math.abs(change) < .5 ? 'Both rate scenarios give the same principal and interest.'
      : 'At the same asking-price scenario, ' + waitRate + '% means ' + currency(Math.abs(change)) +
        (change < 0 ? ' less' : ' more') + ' per month in principal and interest. At that rate, a price of ' +
        currency(price * factor / otherFactor) + ' would give the same principal and interest as ' + rate + '% now.');
  } else setText('waitResult', 'Enter a purchase-price scenario and rates to compare monthly payments.');
  const credit = field('credit');
  if (price !== null && credit !== null) {
    setText('creditResult', (down !== null ? 'Illustrative down payment: ' + currency(price * down / 100) + '. ' : '') +
      (credit > 0 ? 'A negotiated ' + credit + '% credit could cover up to ' + currency(price * credit / 100) +
        ' of eligible costs, separately from the down payment.' : 'Adjust the credit to explore potential help with closing costs.'));
  } else setText('creditResult', 'Enter a purchase price and credit to calculate this illustration.');
}
function showHistoricalScenario({price, previous, perFoot, earlier, anchor, listingAnchor, factor, priceLimit, enteredPrice}) {
  const panel = el('scenarioHistory');
  panel.hidden = !price || !previous || !anchor;
  if (panel.hidden) return;
  const change = price - previous;
  const direction = change < 0 ? ' less' : ' more';
  setText('scenarioBasis', monthLabel(earlier.month) + ' to ' +
    monthLabel(anchor.month) + '. The earlier price follows the ZIP-wide change from ' +
    (enteredPrice !== null ? 'your entered price.' : 'the local size and asking-price scenario.'));
  setText('scenarioPrice', change === 0 ? 'No difference' : currency(Math.abs(change)) + direction);
  setText('scenarioPayment', factor === null ? 'Enter rate and down payment' : change === 0 ? 'No difference'
    : currency(Math.abs(change * factor)) + direction + '/mo at the same rate');
  el('scenarioSpace').parentElement.hidden = !positive(perFoot) || !listingAnchor;
  if (el('scenarioSpace').parentElement.hidden) return;
  const budget = positive(priceLimit) ? priceLimit : price;
  const sqftNow = budget / perFoot, sqftThen = sqftNow * listingAnchor.value_usd / earlier.value_usd;
  const gap = Math.round(sqftNow - sqftThen);
  setText('scenarioSpace', 'At the same ' + currency(budget) + ' purchase budget: about ' +
    counts.format(sqftThen) + ' sq ft then (dashed) and ' + counts.format(sqftNow) +
    ' sq ft in ' + monthLabel(listingAnchor.month) + ' (solid)' +
    (gap === 0 ? '.' : ', or ' + counts.format(Math.abs(gap)) + (gap > 0 ? ' more' : ' fewer') + ' sq ft.'));
  const largest = Math.max(sqftNow, sqftThen);
  function housePath(sq) {
    const w = 73 * Math.sqrt(sq / largest);
    return 'M' + (110-w) + ' 93V' + (93-.65*w) + 'L110 ' + (93-1.2*w) + 'L' + (110+w) +
      ' ' + (93-.65*w) + 'V93Z';
  }
  el('earlierHome').setAttribute('d', housePath(sqftThen));
  el('laterHome').setAttribute('d', housePath(sqftNow));
}
function renderNearby() {
  const holder = el('nearbyCards');
  holder.replaceChildren();
  const sqft = field('sqft');
  const {priceLimit} = scenarioInputs();
  const rows = Array.isArray(market?.nearby) ? market.nearby : [];
  for (const row of rows) {
    if (!/^\d{5}$/.test(row?.zip) || row.zip === market.zip || !positive(row.latest_value_usd) || !observedDate(row.as_of)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    const name = document.createElement('strong');
    name.textContent = 'ZIP ' + row.zip;
    const context = document.createElement('span');
    context.textContent = currency(row.latest_value_usd) + ' typical single-family value · ' + monthLabel(row.as_of);
    button.append(name, context);
    const listing = currentListing(row.listing);
    if (positive(listing?.median_asking_price_per_sqft_usd)) {
      const cost = document.createElement('span');
      cost.textContent = currency(listing.median_asking_price_per_sqft_usd) + '/sq ft asking · ' + monthLabel(listing.as_of);
      button.append(cost);
      if (sqft !== null || priceLimit > 0) {
        const size = document.createElement('span');
        const summary = [];
        if (sqft !== null) summary.push(counts.format(sqft) + ' sq ft ≈ ' + currency(sqft * listing.median_asking_price_per_sqft_usd));
        if (priceLimit > 0) summary.push('Your budget ≈ ' + counts.format(priceLimit / listing.median_asking_price_per_sqft_usd) + ' sq ft');
        size.textContent = summary.join(' · ');
        button.append(size);
      }
    }
    button.addEventListener('click', () => {el('zip').value = row.zip; search(row.zip, true);});
    holder.append(button);
  }
  el('nearbySection').hidden = !holder.childElementCount;
}

el('zipbox').addEventListener('submit', event => {
  event.preventDefault();
  if (el('zipbox').reportValidity()) search(el('zip').value.trim());
});
for (const id of ['budget','bedrooms','sqft','homePrice','rate','down','tax','insurance','mi','hoa','credit','waitRate']) {
  el(id).addEventListener('input', () => {
    if (market) {
      renderScenario();
      renderNearby();
    }
  });
}
el('sqft').addEventListener('change', () => track('home_size_change'));
el('credit').addEventListener('change', () => track('concession_toggle', {enabled:field('credit') > 0}));
el('costs').addEventListener('toggle', () => {if (el('costs').open) track('invite_open');});
document.querySelectorAll('[data-jump]').forEach(button => button.addEventListener('click', () => {
  const index = selectionFor(button.dataset.jump);
  if (index >= 0) {
    selectPoint(index, true);
    track('chart_jump', {destination:button.dataset.jump});
  }
}));
const graph = el('zipTimeline');
function scrubAt(event) {
  if (!points.length) return;
  const bounds = graph.getBoundingClientRect();
  if (bounds.width === 0) return;
  const x = (event.clientX - bounds.left) * plotWidth / bounds.width;
  const i = chartX.reduce((best, px, index) => Math.abs(px - x) < Math.abs(chartX[best] - x) ? index : best, 0);
  if (i !== selected) selectPoint(i, true);
}
graph.addEventListener('pointerdown', event => {graph.setPointerCapture(event.pointerId); scrubAt(event);});
graph.addEventListener('pointermove', event => {
  if (graph.hasPointerCapture(event.pointerId) || event.pointerType === 'mouse') scrubAt(event);
});
graph.addEventListener('keydown', event => {
  if (!points.length) return;
  const choices = {ArrowLeft:selected-1, ArrowDown:selected-1, ArrowRight:selected+1, ArrowUp:selected+1, Home:0, End:points.length-1};
  if (Object.hasOwn(choices, event.key)) {
    event.preventDefault(); selectPoint(choices[event.key], true);
  }
});
new ResizeObserver(() => {
  if (market && graph.clientWidth !== lastChartWidth) drawChart();
}).observe(graph);
track('start');
const linkedZip = history.state?.explorerZip;
if (/^\d{5}$/.test(linkedZip || '')) {
  el('zip').value = linkedZip;
  search(linkedZip, false, true);
}
