// node scripts/check-then-and-now.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {parse} from './build-then-and-now-rates.mjs';
const N = createRequire(import.meta.url)('../mortgage/then-and-now/numbers.js');
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const rates = JSON.parse(read('mortgage/then-and-now/rates.json'));
assert.deepEqual(rates, parse(read('scripts/pmms-weekly.txt')), 'rates.json is out of date');
assert.throws(() => parse('latest 2026-02-05 6\n2026-01 6 6 6 6\n2026-03 6 6 6 6'));
// The first weeks of a new month update today's rate; the month gets an average once it has four weeks.
assert.deepEqual(parse('latest 2027-01-07 7.3\n2026-12 7 7 7 7\n2027-01 7.3'), {...parse('latest 2026-12-24 7\n2026-12 7 7 7 7'), latest: {date: '2027-01-07', rate: 7.3}});
assert.throws(() => parse('latest 2027-02-04 7\n2026-12 7 7 7 7\n2027-01 7 7\n2027-02 7'), /Bad row/);
assert.throws(() => parse('latest 2027-01-07 7.4\n2026-12 7 7 7 7\n2027-01 7.3'), /Latest does not match/);

// $300,000 less 10% down at 6% for 30 years is the textbook $1,618.79.
assert.equal(N.monthlyPayment(300000, 6).toFixed(2), '1618.79');
const months = ['2023-12', '2024-01', '2024-02', '2024-03'];
const market = (values, listing = null) => ({zip: '00000', periods: values.map((v, i) => ({month: months[i], value_usd: v})), listing});
const listing = (count, days) => ({as_of: '2024-03-31', active_listing_count: count, median_days_on_market: days});
const run = (values, since, l) => N.compare(market(values, l), since, {latest: {date: '2024-03-28', rate: 7}, monthly: {'2023-12': 7, '2024-01': 6.9, '2024-02': 5}});

let c = run([400000, 380000, 360000, 350000], '2024-01');           // down, small rate rise
assert.deepEqual([c.variant, c.sinceStatus, c.vsThen.usd, c.vsThen.direction, c.vsPeak.usd], ['down_since_inquiry', 'ok', -30000, 'down', -50000]);
assert.equal(c.payment.savingsOutweighRate, true);
assert.equal(c.credit, 10500);
c = run([400000, 380000, 360000, 350000], '2024-02');               // down, but the rate rise costs more
assert.equal(c.variant, 'down_since_inquiry');
assert.equal(c.payment.savingsOutweighRate, false);
assert.ok(c.payment.difference > 0 && c.payment.priceEffect > 0);
c = run([300000, 310000, 320000, 330000], '2023-12');               // up, at its high
assert.deepEqual([c.variant, c.vsThen.direction, c.payment.savingsOutweighRate], ['what_changed', 'up', false]);
c = run([300000, 300500, 299500, 300100], '2023-12');               // flat
assert.deepEqual([c.variant, c.vsThen.direction], ['what_changed', 'flat']);
c = run([300000, 400000, 320000, 330000], '2023-12');               // up since, below the high
assert.deepEqual([c.variant, c.payment.baseIsInquiry], ['below_high', true]);
c = run([400000, 380000, 360000, 350000], '2018-11');               // older than the history: no "then" value, ever
assert.deepEqual([c.sinceStatus, c.then, c.vsThen, c.variant, c.payment.base.month, c.payment.baseIsInquiry], ['before_history', null, null, 'below_high', '2023-12', false]);
c = run([300000, 310000, 320000, 330000], '2018-11');
assert.deepEqual([c.variant, c.payment.base], ['what_changed', null]);
c = run([300000, null, 320000, 330000], '2024-01');                 // missing month is never filled in
assert.deepEqual([c.sinceStatus, c.then], ['gap', null]);
for (const since of [null, undefined, '', '2024-13', '2024-03', '2030-01']) assert.equal(run([400000, 380000, 360000, 350000], since).sinceStatus, 'none');
const tag = l => { const x = run([1, 1, 1, 1], null, l).listing; return [x.room, x.few]; };
assert.deepEqual([tag(listing(29, 90)), tag(listing(1000, 30)), tag(listing(30, 45))], [[false, true], [false, false], [true, false]]);
assert.equal(run([1, 1, 1, 1], null, listing(29, 90)).listing.room, false);
assert.equal(run([1, 1, 1, 1], null, listing(100, 44)).listing.room, false);
assert.equal(run([1, 1, 1, 1], null, listing(30, 45)).listing.room, true);
assert.equal(run([1, 1, 1, 1], null, listing(null, 45)).listing, null);

// The address is cleaned before anything that reports it, and analytics calls carry categories only.
const html = read('mortgage/then-and-now/index.html'), page = read('mortgage/then-and-now/page.js');
assert.ok(html.indexOf('history.replaceState') < html.indexOf('googletagmanager'));
assert.match(html, /<main class="wrap" data-clarity-mask="true">/);
for (const call of page.match(/track\('[^;]*;/g)) assert.doesNotMatch(call, /[{,]\s*(zip|since|month|value|payment|credit)\b/);
console.log('then-and-now checks passed');
