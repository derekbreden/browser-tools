'use strict';
// Three situations from research/charge/evidence/askers-creative.tsv, run through the family photos door.
const assert = require('node:assert/strict');
require('../site/charge/data.js');
require('../site/charge/charge.js');
const C = globalThis.Charge, D = globalThis.ChargeData;
const door = C.doors['family-photos'];
const near = (a, b, tol, what) => assert(Math.abs(a - b) <= tol, `${what}: ${a} is not within ${tol} of ${b}`);

function consistent(job, s, place, label) {
  const p = C.price(job, door, D, s, place);
  const sum = p.parts.reduce((t, x) => t + x.amount, 0);
  assert.equal(sum, p.suggested, `${label}: parts add up to the price`);
  assert.equal(p.suggested % 5, 0, `${label}: price is a round number`);
  assert(p.parts.every(x => x.amount >= 0 && x.text && !/[!\u2014]/.test(x.text)), `${label}: parts are plain`);
  const o = C.outcome(p.suggested, p, D);
  near(o.perHour * p.hours.total + p.cash, p.suggested, 0.01, `${label}: per-hour figure explains the price`);
  near(o.perHour, p.rate, 2.5, `${label}: per-hour sits next to the rate it was built from`);
  near(o.keep, o.earned * (1 - D.tax.seRate * D.tax.seBase), 0.01, `${label}: take-home applies self-employment tax`);
  return {p, o};
}

function plainMessage(text, label) {
  assert(!/[!\u2014]/.test(text), `${label}: no exclamation marks or em dashes`);
  assert(!/undefined|NaN/.test(text), `${label}: no broken values`);
}

// Sources: every market figure has a source with a date read.
for (const src of Object.values(D.sources)) assert(src.url.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(src.read));
assert.equal(D.mileage, 0.76);
assert.equal(D.tax.seRate, 0.153);
assert.equal(D.tax.seBase, 0.9235);
near(C.selfEmployedFactor(D.tax), 1.0755, 0.0001, 'self-employed factor');
const us = D.wages['27-4021'].US;
assert(us.p25 < us.p50 && us.p50 < us.p75);
// A state the survey did not publish falls back to the national band scaled by its price level.
const mi = C.band(D, '27-4021', 'MI');
assert(mi.scaled);
near(mi.p50, us.p50 * D.wages['27-4021'].MI.rpp / 100, 1e-9, 'Michigan scaled median');

// 1. 1yeep2s and 1wv6f87: a first paid job, asked by someone they know. One hour, 25 photos, a family of four, 5 miles away.
{
  const job = {...door.job, state: 'NE', minutes: 60, photos: 25, people: 4, miles: 5, who: 'known', shoots: 0};
  const s = C.settings(door);
  const place = C.placeFor(job.shoots, door);
  assert.equal(place, 'careful');
  const {p, o} = consistent(job, s, place, 'first job');
  assert(p.suggested >= 75 && p.suggested <= 250, `first job price ${p.suggested} is in a sensible range`);
  assert(o.perHour > D.wages['27-4021'].NE.p25 * 0.9, 'first job pays at least about the careful wage');
  const friend = C.friendPrice(p.suggested, s);
  assert.equal(friend, Math.round(p.suggested * 0.8 / 5) * 5);
  assert(friend < p.suggested);
  const msg = C.message({job, amount: friend, regular: p.suggested, door, s, name: 'Dana'});
  plainMessage(msg, 'first job');
  assert(msg.startsWith('Hi Dana,'));
  assert(msg.includes(`My usual price for a 1-hour family photo session is ${C.money(p.suggested)}. For you it is ${C.money(friend)}.`));
  assert(msg.includes('25 edited photos') && msg.includes('within 2 weeks'));
  // Raising later costs more, never less.
  const typical = C.price(job, door, D, s, 'typical').suggested, confident = C.price(job, door, D, s, 'confident').suggested;
  assert(p.suggested <= typical && typical <= confident);
  assert.equal(C.placeFor(5, door), 'typical');
  assert.equal(C.placeFor(15, door), 'confident');
  // The job that changes shape: more people, farther away, prints, a business using them.
  const bigger = C.price({...job, people: 12}, door, D, s, place).suggested;
  const farther = C.price({...job, miles: 40}, door, D, s, place).suggested;
  const prints = C.price(job, door, D, {...s, prints: 10}, place);
  const ads = C.price(job, door, D, {...s, usage: 'ads'}, place);
  assert(bigger > p.suggested && farther > p.suggested && prints.suggested > p.suggested);
  near(ads.suggested - p.suggested, ads.makingTotal, 5, 'ads add the making again');
  assert(ads.parts.some(x => x.key === 'usage'));
  const list = C.priceList(C.tiers(job, door, D, s, place), job, door, s);
  const prices = [...list.matchAll(/\$(\d+)/g)].map(m => +m[1]);
  assert.equal(prices.length, 3);
  assert(prices[0] < prices[1] && prices[1] < prices[2], 'price list rises');
  assert.equal(prices[1], p.suggested, 'standard level is the job as described');
  plainMessage(list, 'price list');
}

// 2. 1y5lcl6: a friend insists on paying; the asker's usual rate is $200 and they have done a few shoots.
{
  const job = {...door.job, state: 'CA', minutes: 60, photos: 30, people: 3, miles: 12, who: 'known', shoots: 8};
  const s = C.settings(door, {friend: 25});
  const place = C.placeFor(job.shoots, door);
  assert.equal(place, 'typical');
  const {p} = consistent(job, s, place, 'friend');
  const chosen = 200;
  const o = C.outcome(chosen, p, D);
  const friend = C.friendPrice(chosen, s);
  assert.equal(friend, 150);
  const of = C.outcome(friend, p, D);
  assert(of.perHour < o.perHour && of.perHour > 0, 'the discount shows as a lower hourly pay');
  near(o.perHour - of.perHour, 50 / p.hours.total, 0.01, 'the $50 given shows per hour');
  assert(['upper', 'above'].includes(o.standing), `$200 for this job stands well in California (${o.standing})`);
  const msg = C.message({job, amount: friend, regular: chosen, door, s, name: ''});
  plainMessage(msg, 'friend');
  assert(msg.includes('My usual price for a 1-hour family photo session is $200. For you it is $150.'));
  assert(msg.includes('Travel up to 12 miles is included.'));
  // Someone they do not know gets the full price in plain words.
  const stranger = C.message({job: {...job, who: 'stranger'}, amount: chosen, regular: chosen, door, s, name: 'Sam'});
  assert(stranger.includes('For a 1-hour family photo session for 3 people, I charge $200.'));
  plainMessage(stranger, 'stranger');
}

// 3. 1vu8fcv: a working photographer asked for a day of short sessions, seven families back to back.
{
  const job = {...door.job, state: 'TX', miles: 15, who: 'stranger', shoots: 60};
  const s = C.settings(door);
  const place = C.placeFor(job.shoots, door);
  assert.equal(place, 'confident');
  consistent(job, s, place, 'working photographer');
  const m = {...door.mini, sessions: 7, minutes: 20, photos: 5};
  const day = C.miniDay(job, door, D, s, place, m);
  assert.equal(day.total, day.perSession * 7);
  assert.equal(day.perSession % 5, 0);
  near(day.keep, (day.total - day.cash) * (1 - D.tax.seRate * D.tax.seBase), 0.01, 'the day take-home');
  assert(day.onSite < day.hours, 'editing makes the day longer than the time on site');
  near(day.onSite, (30 + 7 * 30) / 60, 1e-9, 'time on site');
  near(day.perHour, day.rate, 3, 'the day pays close to the rate it was built from');
  const single = C.price({...job, minutes: 20, photos: 5}, door, D, s, place).suggested;
  assert(day.perSession < single, 'a short session in a day costs less than the same session alone, because travel and setup are shared');
  const fewer = C.miniDay(job, door, D, s, place, {...m, sessions: 3});
  assert(fewer.perSession >= day.perSession, 'fewer sessions share the travel among fewer families');
}

console.log('charge tests passed');
