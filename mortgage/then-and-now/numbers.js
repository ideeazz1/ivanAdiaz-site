'use strict';
// Every figure on the page comes from here. Pure functions, shared by the browser and scripts/check-then-and-now.mjs.
(function (root) {
  const FLAT_PCT = 1;       // Smaller moves are called "about the same".
  const DOWN_PCT = 10;
  const CREDIT_PCT = 3;
  const TERM_MONTHS = 360;
  const MIN_LISTINGS = 30;  // Below either line the page doesn't claim there is room to negotiate.
  const MIN_DAYS = 45;

  const isMonth = v => typeof v === 'string' && /^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(v);
  const isZip = v => typeof v === 'string' && /^\d{5}$/.test(v);
  const positive = v => Number.isFinite(v) && v > 0;

  function monthlyPayment(price, ratePct) {
    const loan = price * (1 - DOWN_PCT / 100), i = ratePct / 1200;
    return i === 0 ? loan / TERM_MONTHS : loan * i / (1 - Math.pow(1 + i, -TERM_MONTHS));
  }
  function change(from, to) {
    const usd = to.value_usd - from.value_usd, pct = usd / from.value_usd * 100;
    return {from, to, usd, pct, direction: Math.abs(pct) < FLAT_PCT ? 'flat' : usd < 0 ? 'down' : 'up'};
  }

  // rates: rates.json, monthly averages plus the latest published week.
  function compare(market, since, rates) {
    const points = market.periods.filter(p => positive(p.value_usd));
    const now = points.at(-1);
    const peak = points.reduce((a, p) => p.value_usd > a.value_usd ? p : a);
    const first = market.periods[0].month;
    let sinceStatus = 'none', then = null;
    if (isMonth(since) && since < now.month) {
      then = points.find(p => p.month === since) || null;
      sinceStatus = then ? 'ok' : since < first ? 'before_history' : 'gap';
    }
    const vsThen = then && change(then, now);
    const vsPeak = change(peak, now);
    const variant = vsThen?.direction === 'down' ? 'down_since_inquiry'
      : vsPeak.direction === 'down' ? 'below_high' : 'what_changed';

    // Compare payments with the inquiry month when its value is published, otherwise with the market high.
    const base = then || (vsPeak.direction === 'down' ? peak : null);
    const {date: rateDate, rate: rateNow} = rates.latest;
    let payment = {now: monthlyPayment(now.value_usd, rateNow), rateNow, rateDate, base: null};
    const baseRate = base && rates.monthly[base.month];
    if (baseRate) {
      const before = monthlyPayment(base.value_usd, baseRate);
      payment = {...payment, base, baseIsInquiry: base === then, baseRate, before,
        difference: payment.now - before,
        // What the price change alone does to today's payment.
        priceEffect: monthlyPayment(base.value_usd, rateNow) - payment.now,
        // The only case where the page says the savings outweigh the higher rate.
        savingsOutweighRate: now.value_usd < base.value_usd && rateNow > baseRate && payment.now < before};
    }
    const l = market.listing;
    const listing = l && Number.isFinite(l.active_listing_count) && Number.isFinite(l.median_days_on_market)
      ? {count: l.active_listing_count, days: l.median_days_on_market, month: l.as_of.slice(0, 7), few: l.active_listing_count < MIN_LISTINGS,
         room: l.active_listing_count >= MIN_LISTINGS && l.median_days_on_market >= MIN_DAYS} : null;
    return {zip: market.zip, since: sinceStatus === 'none' ? null : since, sinceStatus, sinceRate: sinceStatus === 'none' ? null : rates.monthly[since] ?? null,
      historyStart: first, now, then, peak, vsThen, vsPeak, variant, credit: now.value_usd * CREDIT_PCT / 100, payment, listing};
  }
  const api = {compare, monthlyPayment, isMonth, isZip, DOWN_PCT, CREDIT_PCT};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.ThenNow = api;
})(typeof self === 'undefined' ? globalThis : self);
