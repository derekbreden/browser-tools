'use strict';
// The family photos door, run on the five cards in bars/top-of-the-pole/checks/family-photos/cards
// and on cases from bars/top-of-the-pole/cases.md that a search for photo prices also brings.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../site/charge/data.js');
require('../site/charge/charge.js');
require('../site/charge/family-photos/rates.js');
const C = globalThis.Charge, D = globalThis.ChargeData, R = globalThis.ChargeRates;
const door = C.doors['family-photos'];
const near = (a, b, tol, what) => assert(Math.abs(a - b) <= tol, `${what}: ${a} is not within ${tol} of ${b}`);

function plain(text, label) {
  assert(!/[!\u2014]/.test(text), `${label}: no exclamation marks or em dashes`);
  assert(!/undefined|NaN|null|Infinity/.test(text), `${label}: no broken values`);
}

// Run a job the way the page does, and check what every job must hold.
function run(over, label) {
  const job = {...door.job, ...over};
  const w = C.work(job, door, D, R, {});
  const p = C.parts(job, door, D, w, w.total);
  assert.equal(p.list.reduce((t, x) => t + x.amount, 0), w.total, `${label}: parts add up to the price`);
  for (const x of p.list) plain(x.text, label);
  const o = C.outcome(w.total, w, D, job);
  near(o.perHour * w.cover.h.total + w.cover.c.total, w.total, 0.01, `${label}: per hour explains the price`);
  if (!w.grew && job.price == null && job.stand === 'ask' && job.payer !== 'employer') assert(o.perHour >= w.basis.hour - 0.005, `${label}: the price shown never pays less than the hour it rests on`);
  const msg = C.message(job, door, D, w, {name: 'Sam'});
  plain(msg, label + ' message');
  const t = C.trims(job, door, D, R, w, w.price);
  for (const x of t) assert(x.price < w.price && x.saves === w.price - x.price, `${label}: ${x.key} buys less for less`);
  plain(C.pushback(job, door, D, w, t[0], 'Sam'), label + ' pushback');
  const m = C.market(R, job, D);
  return {job, w, p, o, msg, t, m, st: C.standing(w.price, m, w.F > 1)};
}

// Every figure the page brings has a source, a date and a basis.
for (const src of Object.values(D.sources)) assert(src.url.startsWith('https://') && /^\d{4}-\d{2}-\d{2}$/.test(src.read));
assert.equal(D.mileage, 0.76);
assert.equal(D.minimum.OH, 11);
assert.equal(D.minimum.TN, 7.25);
assert.equal(Object.keys(D.minimum).length, 52);
for (const t of Object.values(door.time)) assert(/^Our guess: |^Our guess for /.test(t.rests) && t.rests.length > 30, 'every guess says it is ours and what it rests on');
assert(/^Our rule/.test(door.rush.rests), 'the rush fee says it is our rule');
assert.equal(R.published.n, 306);
assert.equal(R.beginners.posts.length, 13);
for (const [st, list] of Object.entries(R.published.by_state)) {
  assert.equal(list.length, 6, `${st} has six pages`);
  for (const r of list) assert(r.url.startsWith('http'), `${st} pages are reachable`);
}
for (const f of ['site/charge/family-photos/index.html', 'site/charge/family-photos/page.js', 'site/charge/charge.js']) {
  assert(!/\u2014/.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')), `${f} has no em dash`);
}

// Card: an aunt who insists on paying (1snfdgw). A teenager in Ohio, never paid, someone else drives.
{
  const r = run({state: 'OH', shoots: 0, payer: 'relative', insists: true, people: 5, away: 15, drives: false, oftenUnit: 'once'}, 'aunt');
  assert.equal(r.w.basis.from, 'minimum');
  assert.equal(r.w.basis.hour, 11);
  assert(r.w.basis.note.includes('$11.00') && r.w.basis.note.includes('$7.25'), 'the tiers are said, with the one used named');
  assert.equal(r.w.cover.c.mileage, 0);
  assert(r.w.price >= 50 && r.w.price <= 100, `a first-job price for family: ${r.w.price}`);
  assert(!/usual/i.test(r.msg), 'never claims a usual price she does not have');
  assert(r.msg.includes('download, print anywhere'), 'says the photos can be downloaded and printed');
  assert(/Pay on the day/i.test(r.msg), 'says how and when to pay');
  assert(r.msg.includes('shared folder link'), 'promises only the delivery chosen');
  assert(!/More edited photos/.test(r.msg), 'promises no extra photos unless chosen');
  assert(r.msg.length < 400, 'a short message to family');
  assert(!r.o.taxed, 'one small job owes no self-employment tax');
  const choices = C.closeChoices(r.w, r.job, door, D);
  assert.deepEqual(choices.map(x => x.key), ['gift', 'time'], 'no costs choice when she spends nothing');
  assert.equal(choices[1].price, r.w.price);
  // "Could you do it for $50 if you edit fewer, like 15 photos?"
  const fewer = r.t.find(x => x.key === 'photos');
  const reply = C.pushback(r.job, door, D, r.w, fewer, 'Lisa', 50);
  assert(/For \$50 I can do 1 hour with \d+ edited photos/.test(reply), reply);
}

// Card: seven families in one afternoon (1vu8fcv). Colorado, years in, usual $400 for an hour and 30 photos.
{
  const r = run({state: 'CO', shoots: 60, payer: 'client', families: 7, minutes: 20, photos: 8, away: 25, awayUnit: 'mi', usual: 400, usualMinutes: 60, usualPhotos: 30}, 'families');
  assert.equal(r.w.basis.from, 'usual');
  assert.equal(r.w.total, r.w.price * 7);
  const ratio = R.published.mini.mid / R.published.all.mid;
  assert.equal(r.w.price, Math.max(r.w.floor, C.round5(400 * ratio)), 'a working photographer\'s group day is in line with their own price');
  assert(r.w.price > r.w.floor && r.w.price < 400);
  assert(r.msg.includes(`${C.money(r.w.price)} a session, ${C.money(r.w.total)} for all 7`));
  const more = run({state: 'CO', shoots: 60, payer: 'client', families: 7, minutes: 20, photos: 8, away: 25, awayUnit: 'mi', usual: 400, usualMinutes: 60, usualPhotos: 30, offerMore: true}, 'families with more photos');
  const each = C.extraEach(more.job, door, D, more.w);
  assert.equal(each.price, Math.ceil(5 / 60 * each.hour), 'an extra photo is its editing minutes at the hour');
  assert(more.msg.includes(`More edited photos are ${C.money(each.price)} each`), 'says what more photos cost when chosen');
  // The price list line for the same session agrees with the answer.
  assert(r.w.price === C.work({...r.job}, door, D, R, {}).price);
  assert(r.msg.includes('If some drop out'), 'says what a smaller group pays');
  // "Can it come down with fewer photos or shorter sessions?"
  assert(r.t.some(x => x.key === 'photos') && r.t.some(x => x.key === 'minutes'), 'fewer photos and shorter sessions are both priced');
  const reply = C.pushback(r.job, door, D, r.w, r.t.find(x => x.key === 'minutes'), '');
  assert(reply.includes('for all 7'), reply);
  // A usual price for this very job comes back exactly as typed.
  const single = run({state: 'CO', shoots: 60, photos: 30, away: 15, usual: 400, usualMinutes: 60, usualPhotos: 30}, 'their usual session');
  assert.equal(single.w.price, 400);
}

// Card: seven inquiries after shooting for free (1xh25mc). Tennessee, three paid shoots, 150 and 225 in mind.
{
  const r = run({state: 'TN', shoots: 5, payer: 'client', kind: 'familySenior', photos: 20, stand: 'mine', amount: 225}, 'seven');
  assert.equal(r.w.price, 225);
  assert.equal(r.st.beginners, 'above the upper quarter');
  assert.equal(r.st.sixBelow, 0);
  assert.equal(r.m.collected, 'some');
  const list = C.priceList('Family and senior portraits', [{minutes: 30, photos: 20, price: 150}, {minutes: 60, photos: 20, price: 225}], r.job, door, D, r.w);
  assert(list.startsWith('Thanks for asking.'), 'one message for everyone who asked');
  assert(list.includes('30 minutes, 20 edited photos: $150') && list.includes('1 hour, 20 edited photos: $225'));
  assert(list.includes('download, print anywhere'));
  assert(!list.includes('1.5 hours'), 'only the lines they kept');
  plain(list, 'price list');
  // "Is there any way to do the hour for $150, or the 30 minute one with a few extra photos?"
  const reply = C.pushback(r.job, door, D, r.w, null, '', 150);
  assert(/For \$150 I can do (1 hour|30 minutes) with \d+ edited photos/.test(reply), reply);
}

// Card: a friend's holiday shoot with a venue fee (1y5lcl6). Georgia, usual $200, venue $85.
{
  const base = {state: 'GA', shoots: 10, payer: 'friend', insists: true, away: 20, where: 'booked', usual: 200, usualMinutes: 60, usualPhotos: 25, extra: 85, extraFor: 'the venue'};
  const r = run(base, 'venue');
  assert.equal(r.w.price, 285, 'their usual 200 comes back as typed, plus the venue');
  assert(r.p.list.some(x => x.key === 'extra' && x.amount === 85), 'the venue is its own line');
  const mine = run({...base, stand: 'mine', amount: 235}, 'venue at 235');
  assert(mine.o.perHour < (235 - 85) / mine.w.cover.h.total + 0.01, 'the venue is never counted as pay');
  assert(mine.msg.includes('$85 of that is the venue') && mine.msg.includes('the other $150 is for my time'), mine.msg);
  assert(!mine.msg.includes('place you have in mind') && !mine.msg.includes('thank you for offering'), 'a booked venue and a friend who asked what they owe');
  assert(!mine.t.some(x => x.key === 'near'), 'a booked venue is not offered as a cut');
  const choices = C.closeChoices(r.w, r.job, door, D);
  const venue = choices.find(x => x.key === 'extra');
  assert(venue && venue.price === 85, 'covering the venue only is one of the choices');
  const only = run({...base, price: 85}, 'venue only');
  assert(only.msg.includes('just the $85 for the venue'), only.msg);
  const full = choices.find(x => x.key === 'full');
  assert(full && full.price === 285 && full.text === 'Your usual price');
}

// Card: eight friends at a discount, and now a rush (1t2tb5i). Texas, eight sessions on one two-hour trip.
{
  const base = {state: 'TX', shoots: 5, payer: 'friend', kind: 'portrait', families: 8, people: 1, minutes: 30, photos: 10, away: 120, stand: 'grew', amount: 80};
  const nothing = run(base, 'grew by nothing');
  assert.equal(nothing.w.grew.change, 0, 'nothing grown adds nothing');
  assert.equal(nothing.w.price, 80);
  assert(nothing.msg.includes('just confirming $80'), nothing.msg);
  const r = run({...base, rushDays: 2, rushCount: 3}, 'rush');
  const g = r.w.grew;
  assert.equal(g.change, 0);
  assert.equal(g.rushing, 3);
  assert.equal(g.fee, g.rule);
  assert(g.fee >= 5 && g.fee % 5 === 0);
  assert.equal(r.w.price, 80 + g.fee, 'each who rushes pays the agreed price and the rush');
  assert.equal(r.w.total, 640 + 3 * g.fee);
  assert(r.p.list.some(x => x.key === 'rush'), 'the rush is its own part');
  assert(C.message(r.job, door, D, r.w, {}).startsWith('Hi all,') && r.msg.includes('$10 extra each') && r.msg.includes('The $80 we agreed stays'), r.msg);
  assert(r.msg.includes('2 days instead of 2 weeks') && r.msg.includes('at no extra'), r.msg);
  assert(!/more, worked out/.test(r.msg), 'a rush never reads as a raised price');
  const own = run({...base, rushDays: 2, rushCount: 3, rushFee: 20}, 'rush of their own');
  assert.equal(own.w.grew.fee, 20, 'their own rush fee is kept');
  near(nothing.w.cover.h.drive, 4, 1e-9, 'one trip for all eight sessions');
}

// Card: two free shoots, then a budget form (1rd8bxw). A high schooler; the school wants an invoice it can file.
{
  const r = run({state: 'NE', shoots: 0, payer: 'group', use: 'business', kind: 'event', families: 2, trips: 'separate', people: 30, minutes: 120, photos: 40, away: 10, drives: false, stand: 'done', wasFree: true, oftenUnit: 'once'}, 'school');
  const h = r.w.cover.h;
  near(h.onSite, (2 * 15 + 2 * (120 + 6 * 5)) / 60, 1e-9, 'two shoots on separate days: setup each time, posing capped');
  near(h.drive, 2 * 2 * 10 / 60, 1e-9, 'a trip each day');
  const v = C.invoice(r.job, door, D, r.w, {from: 'Ana Ruiz, ana@example.com', to: 'Lincoln Middle School', dates: 'March 3 and March 17', payTo: 'A check to Ana Ruiz', date: '2026-12-17'});
  assert.equal(v.number, '20261217-1');
  assert.equal(v.lines.reduce((t, x) => t + x.amount, 0), v.total, 'the invoice lines add up');
  const text = C.invoiceText(v);
  for (const want of ['INVOICE 20261217-1', 'Date: 2026-12-17', 'From: Ana Ruiz', 'To: Lincoln Middle School', 'March 3 and March 17', 'Total due:', 'Payment is due within 30 days', 'Pay to: A check']) assert(text.includes(want), want);
  assert(v.note.includes('first offered free') && v.lines[0].text.startsWith('Shoot 1'), 'one line per shoot, clear it is due');
  assert(r.msg.includes('covers all 2 shoots'), r.msg);
  assert(r.msg.includes('invoice') && r.msg.includes('attached'));
  const gift = C.work({...r.job, price: 0}, door, D, R, {});
  const gv = C.invoice({...r.job, price: 0}, door, D, gift, {date: '2026-12-17'});
  assert.equal(gv.total, 0);
  assert.equal(gv.lines.reduce((t, x) => t + x.amount, 0), 0, 'a gift invoice shows the value and takes it off');
}

// Card: a family from a free event wants maternity photos now and newborn photos in the spring (1rk9fr3).
{
  const r = run({state: 'MI', shoots: 0, payer: 'client', kind: 'maternity', people: 2, minutes: 60, photos: 20, away: 30, where: 'home', second: 'newborn', secondMinutes: 90, secondPhotos: 20}, 'maternity');
  const sc = r.w.second;
  assert(sc && sc.kind === 'newborn' && sc.price > 0);
  assert.equal(sc.both, r.w.price + sc.price - sc.saves, 'the two booked together save the planning done once');
  assert(sc.saves >= 0);
  assert(r.msg.includes('maternity session at your home'), r.msg);
  assert(r.msg.includes(`newborn photos later`) && r.msg.includes(C.money(sc.both)), r.msg);
  assert(!r.msg.includes('place you have in mind'), 'never asks for a place when it is their home');
  assert.equal(r.w.basis.from, 'minimum');
  assert.equal(r.m.collected, R.kinds && R.kinds.maternity ? 'all' : 'none', 'maternity prices are shown only when they were collected');
}

// Case: a wedding four and a half hours away (1v4p1qa). The drive is a part the couple can see.
{
  const hrs = run({state: 'CA', shoots: 60, payer: 'client', kind: 'couple', minutes: 240, photos: 300, away: 4.5, awayUnit: 'hr', usual: 2500, usualMinutes: 240, usualPhotos: 300}, 'far away in hours');
  near(hrs.w.cover.h.drive, 9, 1e-9, 'hours of driving taken as hours');
  const r = run({state: 'CA', shoots: 60, payer: 'client', kind: 'couple', minutes: 240, photos: 300, away: 270, usual: 2500, usualMinutes: 240, usualPhotos: 300}, 'far away');
  const travel = r.p.list.find(x => x.key === 'travel');
  assert(travel.text.includes('9 hours') && travel.text.includes('miles'), travel.text);
  assert(r.w.price > 2500, 'a far job costs more than the same job close by');
}

// A group total typed as a total is split per session.
{
  const r = run({state: 'TX', shoots: 8, payer: 'friend', families: 8, people: 1, minutes: 30, photos: 10, away: 2, awayUnit: 'hr', stand: 'mine', amount: 640, amountIs: 'all'}, 'total typed');
  assert.equal(r.w.price, 80);
  assert.equal(r.w.total, 640);
}

// A buyer names an amount, below what covers the work: say what it buys.
{
  const r = run({state: 'OH', shoots: 5, payer: 'friend', stand: 'offer', amount: 100}, 'offer');
  assert(!r.w.offer.covers && r.w.offer.buys);
  assert(C.at({...r.job, ...r.w.offer.buys}, door, r.w.s, D, r.w.basis.hour).total <= 100);
  const yes = run({state: 'OH', shoots: 5, payer: 'friend', stand: 'offer', amount: 300}, 'offer yes');
  assert(yes.w.price === 300 && yes.msg.includes('$300 works for me'));
}

// A job that grew: the change is its own part, at the agreed rate.
{
  const r = run({state: 'CO', shoots: 60, stand: 'grew', amount: 400, addPhotos: 20, photos: 25}, 'grew');
  assert.equal(r.w.job.photos, 45, 'the job as agreed, with what changed added on top');
  assert(r.p.list.find(x => x.key === 'edit').text.includes('45 photos'), 'the parts show the job as it is now');
  const g = r.w.grew;
  assert(g.covers);
  near(g.change, 20 * 5 / 60 * g.rate, 5, 'twenty more photos at the agreed rate');
  assert(r.msg.includes('We agreed $400') && r.msg.includes(`${C.money(g.change)} more`));
}

// The same job reads differently to a relative and to a client, and for a teen and a veteran.
{
  const a = run({state: 'OH', payer: 'relative'}, 'relative'), b = run({state: 'OH', payer: 'client'}, 'client');
  assert.notEqual(a.msg.replace('Hi Sam, ', ''), b.msg.replace('Hi Sam, ', ''));
  assert.notEqual(run({state: 'OH', shoots: 0}, 'teen').w.price, run({state: 'OH', shoots: 60}, 'veteran').w.price);
}

// Who the person is: a staff photographer with no private clients is priced at the trade's wage, not the minimum.
{
  const r = run({state: 'PA', shoots: 0, skill: 'staff', kind: 'senior', minutes: 150, photos: 30, away: 25, places: 2, between: 20}, 'staff, two places');
  assert.equal(r.w.basis.from, 'wage');
  near(r.w.cover.h.drive, 50 / 60 + 20 / 60, 1e-9, 'the drive between two places counts');
  assert(r.p.list.find(x => x.key === 'travel').text.includes('between the 2 places'));
  assert(r.msg.includes('two places') && r.msg.includes('change of clothes'), r.msg);
  near(r.o.perHour, r.w.hour, 1e-9, 'one hourly figure for one price');
}

// Their own employer, on work time, with lights the company should buy.
{
  const r = run({state: 'IL', shoots: 0, payer: 'employer', use: 'business', kind: 'portrait', families: 1, people: 12, minutes: 90, photos: 12, away: 0, extra: 300, extraFor: 'lights', extraKind: 'gear', onClock: true}, 'employer');
  assert.equal(r.w.price, 0, 'nothing to charge for hours the employer already pays');
  assert.equal(r.w.cover.c.extra, 0, 'gear the employer buys is not passed through');
  assert(r.msg.includes('Could the company buy them') && r.msg.includes('after hours'), r.msg);
  assert(r.w.employer.afterHours > 0);
}

// Monthly bills shared across jobs, two friends at once.
{
  const r = run({state: 'AZ', shoots: 5, payer: 'friend', kind: 'maternity', people: 1, photos: 20, away: 40, extra: 22, extraFor: 'editing software and storage', extraKind: 'monthly', extraSpread: 2, stand: 'mine', amount: 100}, 'monthly');
  assert.equal(r.w.cover.c.extra, 11, 'a monthly bill is shared by the jobs that month');
  assert(r.msg.includes('my share of editing software and storage, which I pay every month') && !r.msg.includes('pay to book'), r.msg);
  assert(r.msg.includes('for 1 hour of maternity photos'), 'a friend is told how long the shoot is');
}

// A kind with no collected prices draws none of another kind's.
{
  const m = C.market({...R, kinds: {}}, {...door.job, kind: 'pets', state: 'OR'}, D);
  assert.equal(m.own, false);
  assert.equal(m.six.length, 0);
  if (R.kinds && R.kinds.senior) assert(C.market(R, {...door.job, kind: 'senior', state: 'PA'}, D).own, 'senior prices are used once they arrive');
}

// A later session has its own place and its own cost.
{
  const r = run({state: 'MI', shoots: 0, kind: 'maternity', people: 2, photos: 20, away: 30, where: 'home', second: 'newborn', secondMinutes: 120, secondPhotos: 20, secondWhere: 'booked', secondExtra: 60}, 'studio later');
  assert.equal(r.w.cover.c.extra, 0, 'the studio is not on the maternity price');
  assert(r.w.second.extra === 60 && r.msg.includes('$60 of it the studio'), r.msg);
  assert(r.msg.includes('pay each session on its own day') && r.msg.includes('once the baby is here'));
}

// A returning client, priced again.
{
  const r = run({state: 'OH', shoots: 40, kind: 'family', stand: 'again', amount: 250, usual: 300}, 'again');
  assert.equal(r.w.again.last, 250);
  assert(r.msg.includes('up from $250'), r.msg);
}

// Outside the United States: the person's own hour and money, and none of the US figures.
{
  C.setSign('£');
  const r = run({state: 'XX', currency: '£', shoots: 3, payer: 'friend', kind: 'wedding', minutes: 360, photos: 150, away: 40, stand: 'mine', amount: 300}, 'near Leeds');
  assert.equal(r.w.basis.from, 'elsewhere');
  assert.equal(r.w.cover.c.mileage, 0, 'no IRS mileage outside the US');
  assert.equal(r.o.taxed, false, 'no US self-employment tax outside the US');
  assert.equal(r.m.own, false);
  assert.equal(r.m.six.length, 0);
  assert(r.msg.includes('£300') && !r.msg.includes('$'), r.msg);
  assert(r.msg.includes('your wedding'), r.msg);
  const typed = run({state: 'XX', currency: '£', hour: 12, kind: 'wedding', minutes: 360, photos: 150, away: 40}, 'own hour');
  assert.equal(typed.w.basis.from, 'yours');
  C.setSign('$');
}

// A wedding is its own kind, and a long drive is counted at highway speed.
{
  const r = run({state: 'FL', shoots: 15, payer: 'client', kind: 'wedding', minutes: 240, photos: 150, away: 90}, 'wedding');
  near(r.w.cover.c.miles, 1.5 * 55 * 2, 1e-9, 'an hour and a half of driving is highway miles');
  assert(r.msg.includes('A 4-hour wedding') && /tell me the date and start time/i.test(r.msg), r.msg);
  assert(!r.msg.includes('place you have in mind'));
  assert.equal(r.m.own, false, 'no wedding prices are drawn');
}

// Business use is our guess, and the person's own figure replaces it.
{
  const job = {...door.job, state: 'MO', shoots: 80, payer: 'group', use: 'business', kind: 'event', minutes: 210, photos: 60, away: 10};
  const a = C.work(job, door, D, R, {}), b = C.work(job, door, D, R, {useShare: 0});
  assert(a.cover.use > 0 && b.cover.use === 0);
  assert(a.floor > b.floor);
  near(C.outcome(a.total, a, D, job).perHour, a.hour * (1 + 0.5), 0.6, 'the use right is set apart from the hour');
}

console.log('charge tests passed');
