'use strict';
{
const API = 'https://database2-api-xpxhayoxhq-vp.a.run.app/api/database2/explorer/market/zip';
const N = window.ThenNow;
const $ = id => document.getElementById(id);
const text = (id, value) => { $(id).textContent = value; };
const usd = v => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0}).format(v);
const num = v => new Intl.NumberFormat('en-US').format(v);
const pct = v => Math.abs(v).toFixed(1) + '%';
const rate = v => v.toFixed(2) + '%';
const label = m => new Intl.DateTimeFormat('en-US', {month: 'short', year: 'numeric', timeZone: 'UTC'}).format(new Date(m.slice(0, 7) + '-01T00:00:00Z'));
const day = d => new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'}).format(new Date(d + 'T00:00:00Z'));
let rates, current = 0;
const plainHeadline = $('headline').textContent;
const showHeadline = since => text('headline', !since ? plainHeadline : 'You were looking for a home in ' +
  new Intl.DateTimeFormat('en-US', {month: 'long', year: 'numeric', timeZone: 'UTC'}).format(new Date(since + '-01T00:00:00Z')) + '. Here’s what changed.');

// Categories only. A ZIP, a month or a dollar figure never goes to analytics.
const track = (event, props = {}) => { if (Array.isArray(window.dataLayer)) window.dataLayer.push({event: 'thennow_' + event, ...props}); };

for (let m = 1; m <= 12; m++) $('month').add(new Option(new Intl.DateTimeFormat('en-US', {month: 'long', timeZone: 'UTC'}).format(Date.UTC(2020, m - 1)), String(m).padStart(2, '0')));
for (let y = new Date().getFullYear(); y >= 2017; y--) $('year').add(new Option(y, y));

function valid(data, zip) {
  return data?.status === 'available' && data.zip === zip && Array.isArray(data.periods) && data.periods.length > 0 &&
    data.periods.every(p => N.isMonth(p?.month) && (p.value_usd === null || p.value_usd > 0)) && data.periods.at(-1).value_usd > 0;
}

function bars(rows) {
  const top = Math.max(0, ...rows.map(r => r.value));
  $('bars').replaceChildren(...rows.map(r => {
    const row = document.createElement('div'), name = document.createElement('span'), amount = document.createElement('strong'), bar = document.createElement('i');
    row.className = r.now ? 'now' : '';
    name.textContent = r.name; amount.textContent = usd(r.value); bar.style.width = r.value / top * 100 + '%';
    row.append(name, amount, bar);
    return row;
  }));
}

function showValues(c) {
  const {zip, vsThen, vsPeak, now, peak, sinceStatus} = c;
  const sinceLabel = c.since && label(c.since);
  const main = vsThen || (vsPeak.direction === 'down' ? vsPeak : null);
  const from = vsThen ? sinceLabel : 'the ' + label(peak.month) + ' high';
  if (!main) {
    text('valuesHead', 'Homes in ' + zip + ' are at or near their high');
    text('valuesFigure', usd(now.value_usd));
    text('valuesText', 'That is the typical home value in ' + label(now.month) + '. Prices here haven’t dropped, so the seller’s help and your payment matter more.');
  } else {
    text('valuesHead', main.direction === 'flat' ? 'Homes in ' + zip + ' cost about the same as in ' + sinceLabel
      : 'Homes in ' + zip + (main.direction === 'down' ? ' cost less than ' : ' cost more than ') + (vsThen ? 'in ' : '') + from);
    text('valuesFigure', usd(Math.abs(main.usd)) + (main.usd < 0 ? ' less' : ' more'));
    let line = 'The typical home is worth ' + pct(main.pct) + (main.usd < 0 ? ' less' : ' more') + ' than ' + (vsThen ? 'in ' : 'at ') + from + '.';
    if (vsThen && vsPeak.direction === 'down' && peak !== c.then) line += ' It is ' + usd(-vsPeak.usd) + ' (' + pct(vsPeak.pct) + ') below the ' + label(peak.month) + ' high.';
    else if (vsThen?.direction === 'up' && vsPeak.direction !== 'down') line += ' Values here are at or near their high.';
    text('valuesText', line);
  }
  const rows = [];
  if (c.then) rows.push({name: label(c.then.month) + ', when you were looking', value: c.then.value_usd});
  if (vsPeak.direction === 'down' && peak !== c.then) rows.push({name: label(peak.month) + ', the high', value: peak.value_usd});
  rows.push({name: label(now.month) + ', latest', value: now.value_usd, now: true});
  bars(rows.length > 1 ? rows : []);
  text('valuesNote', sinceStatus === 'before_history' ? 'You were looking in ' + sinceLabel + '. The published history on this page starts in ' + label(c.historyStart) + ', so there is no “then” price to show.'
    : sinceStatus === 'gap' ? 'No value was published for ' + sinceLabel + ' in this ZIP.'
    : 'Typical single-family home value for the whole ZIP. One home can move differently.');
}

function showChoice(c) {
  $('choice').hidden = !c.listing;
  if (!c.listing) return;
  const {count, days, room, few, month} = c.listing;
  text('choiceHead', room ? 'You have homes to choose from' : 'What is for sale right now');
  $('choiceFigures').replaceChildren(...[[num(count), count === 1 ? 'home for sale' : 'homes for sale'], [num(days) + (days === 1 ? ' day' : ' days'), 'typical time on the market']].map(([big, small]) => {
    const box = document.createElement('div'), strong = document.createElement('strong');
    strong.textContent = big; box.append(strong, small); return box;
  }));
  text('choiceText', room ? 'When homes sit this long, a buyer often has more say:' : (few ? 'There isn’t much for sale here' : 'Homes here are selling fairly quickly') + ', so it helps to have your numbers ready before the right home shows up.');
  $('choiceList').replaceChildren(...(room ? ['You may not need to bid over the asking price.', 'A seller may consider more options, like a credit or repairs.', 'You can go for the home and location you really want, instead of your second choice after losing a bid.'] : []).map(t => {
    const li = document.createElement('li'); li.textContent = t; return li;
  }));
  text('choiceNote', 'ZIP ' + c.zip + ', ' + label(month) + '. Every seller is different.');
}

function showRates(c) {
  const p = c.payment, table = $('rateTable');
  const old = c.sinceRate && c.sinceStatus !== 'ok' ? 'When you were looking in ' + label(c.since) + ', rates averaged ' + rate(c.sinceRate) + '. ' : '';
  const intro = !p.base ? '' : p.rateNow - p.baseRate >= .05 ? 'Yes, rates are higher than in ' + label(p.base.month) + '. ' : p.baseRate - p.rateNow >= .05 ? 'Rates are lower than in ' + label(p.base.month) + '. ' : 'Rates are about the same as in ' + label(p.base.month) + '. ';
  const higherThanInquiry = !p.base && c.sinceRate && p.rateNow > c.sinceRate ? 'Yes, rates are higher now. ' : '';
  text('rateText', old + intro + higherThanInquiry + (p.base ? 'Here is the whole picture, side by side:' : 'Here is today’s payment on a typical home in ' + c.zip + ':'));
  const cells = p.base ? [['', label(p.base.month), 'Now'], ['Typical home', usd(p.base.value_usd), usd(c.now.value_usd)], ['Average rate', rate(p.baseRate), rate(p.rateNow)], ['Monthly payment', usd(p.before), usd(p.now)]]
    : [['', 'Now'], ['Typical home', usd(c.now.value_usd)], ['Average rate', rate(p.rateNow)], ['Monthly payment', usd(p.now)]];
  const head = document.createElement('thead'), body = document.createElement('tbody');
  cells.forEach((row, i) => {
    const tr = document.createElement('tr');
    if (i === cells.length - 1) tr.className = 'total';
    row.forEach((value, j) => { const cell = document.createElement(i === 0 || j === 0 ? 'th' : 'td'); if (cell.tagName === 'TH') cell.scope = i === 0 ? 'col' : 'row'; cell.textContent = value; tr.append(cell); });
    (i === 0 ? head : body).append(tr);
  });
  table.replaceChildren(head, body);
  let verdict = '';
  if (p.base) {
    const gap = Math.round(p.now) - Math.round(p.before);
    if (p.savingsOutweighRate && gap < 0) verdict = 'Here, the lower price outweighs the higher rate: the payment is ' + usd(-gap) + ' a month less.';
    else if (gap > 0) verdict = 'The payment is ' + usd(gap) + ' a month more than in ' + label(p.base.month) + '.' + (p.priceEffect >= 1 ? ' It would be ' + usd(p.priceEffect) + ' more again if the price hadn’t come down.' : '');
    else if (gap < 0) verdict = 'The payment is ' + usd(-gap) + ' a month less than in ' + label(p.base.month) + '.';
    else verdict = 'The payment is the same as in ' + label(p.base.month) + '.';
    verdict += ' A 3% seller credit could also put ' + usd(c.credit) + ' toward your costs.';
  }
  text('rateVerdict', verdict);
}

function showSources(c) {
  const holder = $('sources');
  const link = (t, href) => { const a = document.createElement('a'); a.href = href; a.textContent = t; return a; };
  holder.replaceChildren('Home values: ', link('Zillow Home Value Index', 'https://www.zillow.com/research/data/'), ', single-family homes, through ' + label(c.now.month) + '. Data Provided by Zillow Group. ');
  if (c.listing) holder.append('Homes for sale: ', link('Realtor.com® Economic Research', 'https://www.realtor.com/research/data/'), ', ' + label(c.listing.month) + '. ');
  holder.append('Rates: ', link('Freddie Mac Primary Mortgage Market Survey®', 'https://www.freddiemac.com/pmms'), ' 30-year average, ' + (c.payment.base ? 'the average for ' + label(c.payment.base.month) + ' and ' : '') + 'the week of ' + day(c.payment.rateDate) + '.');
}

async function look(zip, since, entry) {
  const turn = ++current;
  $('result').hidden = true;
  showHeadline(since);
  text('status', 'Looking up ' + zip + '…');
  try {
    rates ??= fetch('./rates.json').then(r => { if (!r.ok) throw new Error('rates'); return r.json(); });
    rates.catch(() => { rates = undefined; });
    const response = await fetch(API, {method: 'POST', credentials: 'omit', cache: 'no-store', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({zip, view: 'shopper'})});
    if (!response.ok) throw new Error('market');
    const data = await response.json(), published = await rates;
    if (turn !== current) return;
    if (data.status === 'unavailable') {
      text('status', 'There is no published price history for ' + zip + '. Try a ZIP nearby, or call Ivan at (415) 271-7740.');
      return track('result', {entry, variant: 'no_history'});
    }
    if (!valid(data, zip)) throw new Error('market');
    const c = N.compare(data, since, published);
    showHeadline(c.since);                                  // A month the numbers can't compare is not named.
    showValues(c);
    text('creditFigure', usd(c.credit));
    text('creditText', 'That is 3% of a typical ' + usd(c.now.value_usd) + ' home in ' + zip + '. It could go toward closing costs or a lower rate.');
    showChoice(c); showRates(c); showSources(c);
    $('result').hidden = false;
    text('status', 'Showing ' + zip + '.');
    track('result', {entry, variant: c.variant, outweighs_rate: Boolean(c.payment.savingsOutweighRate)});
  } catch {
    if (turn === current) text('status', 'The numbers couldn’t load. Please try again.');
  }
}

$('lookup').addEventListener('submit', event => {
  event.preventDefault();
  if (!$('lookup').reportValidity()) return;
  const since = $('month').value && $('year').value ? $('year').value + '-' + $('month').value : null;
  look($('zip').value.trim(), since, 'typed');
});
$('call').addEventListener('click', () => track('call'));
$('apply').addEventListener('click', () => track('apply'));

const linked = history.state || {}, zip = N.isZip(linked.zip) ? linked.zip : null, since = N.isMonth(linked.since) ? linked.since : null;
if (since) {
  $('month').value = since.slice(5); $('year').value = since.slice(0, 4);
  showHeadline(since);
  if (!zip) text('lede', 'What ZIP are you looking in now? Enter it to see prices, seller help, and the payment today.');
}
if (zip) text('lede', 'Prices, seller help, and the payment today, in dollars. Change the ZIP if you’re looking somewhere else.');
track('open', {entry: zip ? 'linked' : since ? 'linked_no_zip' : 'direct'});
if (zip) { $('zip').value = zip; look(zip, since, 'linked'); }
}
