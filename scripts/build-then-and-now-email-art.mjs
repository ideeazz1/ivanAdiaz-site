// Draws the header pictures and icons for the "then and now" emails as SVG: node scripts/build-then-and-now-email-art.mjs <outdir>
// The JPG and PNG files in mortgage/then-and-now/email/ are browser screenshots of these at 1200x600 and 112x112.
import {writeFileSync} from 'node:fs';
const W = 1200, H = 600, NAVY = '#102742';
const defs = `<defs>
<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12305a"/><stop offset=".38" stop-color="#3d6a9c"/><stop offset=".62" stop-color="#e79a6b"/><stop offset=".8" stop-color="#ffd59a"/></linearGradient>
<linearGradient id="day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb7cf"/><stop offset=".75" stop-color="#e8e6d6"/></linearGradient>
<linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6f9a"/><stop offset="1" stop-color="#b98a86"/></linearGradient>
<linearGradient id="near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4a74"/><stop offset="1" stop-color="#4c5c80"/></linearGradient>
<linearGradient id="farDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a5bac2"/><stop offset="1" stop-color="#cfd4c8"/></linearGradient>
<linearGradient id="nearDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86a0a4"/><stop offset="1" stop-color="#a9b8ad"/></linearGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24506a"/><stop offset="1" stop-color="${NAVY}"/></linearGradient>
<linearGradient id="groundDay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fa07a"/><stop offset="1" stop-color="${NAVY}"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff3cf"/><stop offset=".25" stop-color="#ffe2a6" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<linearGradient id="pin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a5c"/><stop offset="1" stop-color="#e2553a"/></linearGradient>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>`;
const FAR = 'M0 400 L90 330 L170 362 L290 262 L360 300 L430 250 L540 338 L650 286 L760 350 L860 268 L950 316 L1050 246 L1200 340 V600 H0Z';
const NEAR = 'M0 430 L120 382 L240 416 L370 350 L480 402 L620 372 L740 420 L880 356 L1010 404 L1120 372 L1200 398 V600 H0Z';
const stars = [[90,60],[210,110],[330,50],[470,90],[560,40],[700,70],[1010,60],[1120,110],[900,34],[150,170],[620,140],[1080,170]]
  .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.8 : 2.6}" fill="#fff" opacity="${i % 2 ? .55 : .8}"/>`).join('');
const tree = (x, y, s, c, d) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-44" width="10" height="46" rx="3" fill="#4a3b3a"/><circle cx="0" cy="-86" r="42" fill="${c}"/><circle cx="-27" cy="-62" r="29" fill="${c}"/><circle cx="28" cy="-60" r="28" fill="${c}"/><circle cx="15" cy="-84" r="25" fill="${d}" opacity=".5"/><circle cx="33" cy="-56" r="19" fill="${d}" opacity=".5"/></g>`;
const cypress = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -140 C22 -90 24 -30 14 0 H-14 C-24 -30 -22 -90 0 -140Z" fill="${c}"/>`;
const win = (x, y, w, h, lit) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${lit ? '#ffd98a' : '#a9c6d6'}"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="${lit ? '#c98a3f' : '#e9f1f4'}" stroke-width="3"/><rect x="${x - 4}" y="${y + h}" width="${w + 8}" height="5" rx="2" fill="#fff" opacity=".75"/>`;
// Origin is the middle of the house at ground level. About 300 wide, 230 tall at scale 1.
const house = (x, y, s, {wall, side, roof, roof2, door = '#b4472f', lit = true}) => `<g transform="translate(${x} ${y}) scale(${s})">
<rect x="70" y="-222" width="26" height="60" fill="${side}"/><rect x="66" y="-228" width="34" height="10" fill="${roof2}"/>
<rect x="-150" y="-118" width="300" height="118" fill="${side}"/><path d="M-172 -112 L-120 -196 H122 L172 -112Z" fill="${roof}"/><path d="M-172 -112 H172 v9 H-172Z" fill="${roof2}"/>
<path d="M-128 0 V-122 L-58 -196 L12 -122 V0Z" fill="${wall}"/><path d="M-58 -216 L-146 -122 L-136 -112 L-58 -194 L20 -112 L30 -122Z" fill="${roof2}"/>
${win(-104, -92, 40, 46, lit)}${win(-52, -92, 40, 46, lit)}<circle cx="-58" cy="-142" r="13" fill="${lit ? '#ffd98a' : '#a9c6d6'}"/><circle cx="-58" cy="-142" r="13" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
<rect x="32" y="-84" width="38" height="84" rx="3" fill="${door}"/><rect x="38" y="-76" width="26" height="22" rx="2" fill="${lit ? '#ffe3a8' : '#dfe9ee'}"/><circle cx="63" cy="-38" r="3" fill="#ffe3a8"/><rect x="24" y="-6" width="54" height="8" rx="2" fill="#d8c9b4"/>
${win(92, -86, 40, 40, lit)}<rect x="-126" y="-14" width="136" height="14" rx="7" fill="#1e4a4c"/><circle cx="-112" cy="-14" r="13" fill="#275c57"/><circle cx="-86" cy="-16" r="15" fill="#1e4a4c"/><circle cx="-4" cy="-14" r="13" fill="#275c57"/></g>`;
const CREAM = {wall: '#f7ead6', side: '#ecd8bd', roof: '#7b4a48', roof2: '#5f3739'}, BLUE = {wall: '#dfe8ee', side: '#c6d5de', roof: '#3a4f6e', roof2: '#2a3b56', door: '#2f6f73'}, ROSE = {wall: '#f3cdb2', side: '#e3b495', roof: '#4d4260', roof2: '#3a314a', door: '#27506b'};
const glow = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#glow)"/>`;
const ground = (id, y = 0) => `<path d="M0 ${486 + y} C200 ${462 + y} 420 ${474 + y} 620 ${480 + y} S1040 ${458 + y} 1200 ${478 + y} V600 H0Z" fill="url(#${id})"/>`;
const sky = sunX => `<rect width="${W}" height="${H}" fill="url(#dusk)"/>${stars}<circle cx="${sunX}" cy="386" r="230" fill="url(#sun)"/><circle cx="${sunX}" cy="386" r="46" fill="#fff0c4"/><path d="${FAR}" fill="url(#far)"/><path d="${NEAR}" fill="url(#near)"/>`;
const small = (list, y = 486) => list.map(([x, s, p]) => glow(x, y - 4, 190 * s, 26 * s) + house(x, y, s, p)).join('');
const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${defs}${body}</svg>`;
const row = () => small([[150, .52, ROSE], [1055, .55, BLUE]], 484) + small([[345, .66, BLUE], [860, .68, ROSE]], 492);
const trees = tree(245, 492, .72, '#2b5f5c', '#1d4a4c') + cypress(486, 498, .72, '#1d4a4c') + cypress(728, 498, .8, '#1d4a4c') + tree(965, 492, .8, '#2b5f5c', '#1d4a4c') + cypress(40, 490, .7, '#1d4a4c') + tree(1165, 490, .8, '#24555a', '#1a4248');
const pin = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="4" rx="34" ry="8" fill="${NAVY}" opacity=".35" filter="url(#soft)"/><path d="M0 0 C-14 -42 -66 -72 -66 -128 A66 66 0 0 1 66 -128 C66 -72 14 -42 0 0Z" fill="url(#pin)"/><path d="M-66 -128 A66 66 0 0 1 0 -194 A60 72 0 0 0 -34 -78 C-52 -92 -66 -108 -66 -128Z" fill="#fff" opacity=".16"/><circle cx="0" cy="-128" r="42" fill="#fff"/><path d="M0 -156 L-28 -131 H-20 V-108 H-6 V-124 H6 V-108 H20 V-131 H28Z" fill="${NAVY}"/></g>`;
const line = (d, [x, y], [ex, ey]) => `<path d="${d} V600 H60Z" fill="#fff" opacity="0"/><path d="${d}" fill="none" stroke="${NAVY}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity=".22" filter="url(#soft)" transform="translate(0 8)"/><path d="${d}" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="${x}" cy="${y}" r="17" fill="#fff"/><circle cx="${x}" cy="${y}" r="9" fill="#8296ad"/><circle cx="${ex}" cy="${ey}" r="46" fill="#ffd98a" opacity=".35"/><circle cx="${ex}" cy="${ey}" r="25" fill="#fff"/><circle cx="${ex}" cy="${ey}" r="15" fill="#e2553a"/>`;
const main = glow(605, 508, 270, 44) + house(605, 512, 1.05, CREAM);
const right = glow(890, 508, 270, 44) + house(890, 512, 1.02, CREAM);
const rowLeft = small([[95, .5, BLUE], [470, .56, ROSE]], 484) + small([[285, .64, CREAM]], 492) + tree(188, 490, .66, '#2b5f5c', '#1d4a4c') + cypress(388, 492, .7, '#1d4a4c') + tree(610, 492, .8, '#24555a', '#1a4248') + cypress(1080, 500, .9, '#1d4a4c') + tree(1155, 496, .95, '#2b5f5c', '#1d4a4c');
const yard = grown => (x => house(x, 512, 1.12, {...CREAM, lit: grown}));
const art = {
  ask_zip: wrap(sky(330) + ground('ground') + row() + trees + main + pin(605, 262, 1.22)),
  down_since: wrap(sky(240) + ground('ground') + rowLeft + right + line('M95 118 C190 96 250 150 340 158 S480 150 560 196 S720 236 842 250', [95, 118], [842, 250])),
  below_peak: wrap(sky(240) + ground('ground') + rowLeft + right + line('M95 268 C190 262 250 210 330 170 S430 88 500 88 S610 150 690 176 S790 208 842 230', [500, 88], [842, 230])),
  what_changed: wrap(`<rect width="${W}" height="${H}" fill="url(#day)"/><circle cx="150" cy="120" r="44" fill="#fff7dd"/><path d="${FAR}" fill="url(#farDay)"/><path d="${NEAR}" fill="url(#nearDay)"/>${ground('groundDay')}${yard(false)(300)}${tree(520, 510, .42, '#7fa870', '#6a935f')}${tree(68, 506, .36, '#7fa870', '#6a935f')}
<clipPath id="r"><path d="M640 0 H1200 V600 H560Z"/></clipPath><g clip-path="url(#r)">${sky(690)}${ground('ground')}${glow(880, 508, 280, 46)}${tree(1120, 512, 1.6, '#2b5f5c', '#1d4a4c')}${yard(true)(880)}${tree(676, 512, 1.25, '#24555a', '#1a4248')}</g><path d="M640 0 L560 600" stroke="#fff" stroke-width="10"/>`),
};
const icon = d => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 112" width="112" height="112"><circle cx="56" cy="56" r="56" fill="#e6eef6"/><g fill="none" stroke="#004889" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const icons = {
  prices: icon('<path d="M26 58 L56 32 L86 58"/><path d="M34 54 V82 H78 V54"/><path d="M46 74 V68M56 74 V60M66 74 V64" stroke="#e2553a"/>'),
  seller: icon('<path d="M56 30 H80 V54 L52 82 L28 58Z"/><circle cx="69" cy="41" r="3" stroke="#e2553a"/><path d="M46 58 L56 68" stroke="#e2553a"/>'),
  payment: icon('<rect x="28" y="34" width="56" height="48" rx="6"/><path d="M28 50 H84M42 27 V38M70 27 V38"/><path d="M46 66 L53 73 L67 60" stroke="#e2553a"/>'),
};
for (const [k, v] of Object.entries({...art, ...Object.fromEntries(Object.entries(icons).map(([k, v]) => ['icon-' + k, v]))})) writeFileSync((process.argv[2] || '.') + '/' + k + '.svg', v);
