// Writes facts.js: every figure the designed first screens draw, taken from the tool's own data.
// Run from the repository root: node research/charge/first-screens/designed/facts.build.mjs
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const site = new URL('../../../../site/charge/', import.meta.url);
require(fileURLToPath(new URL('data.js', site)));
require(fileURLToPath(new URL('family-photos/rates.js', site)));
const D = globalThis.ChargeData, R = globalThis.ChargeRates;

const wages = D.wages['27-4021'];
const states = {};
for (const code of Object.keys(R.published.by_state).sort()) {
  states[code] = { name: wages[code].name, minimum: D.minimum[code] };
}
const pages = [];
for (const [state, list] of Object.entries(R.published.by_state)) {
  for (const p of list) {
    pages.push({ state, price: p.price, city: p.city, photos_included: !!p.whole, starting_at: !!p.from, site: new URL(p.url).hostname.replace(/^www\./, ''), url: p.url });
  }
}
pages.sort((a, b) => a.price - b.price);
const q = o => [o.q1, o.mid, o.q3];
const work = [
  { key: 'plan', label: 'Planning and messages', minutes: 30 },
  { key: 'drive', label: 'Driving there and back', minutes: 30 },
  { key: 'shoot', label: 'Setting up and shooting', minutes: 75, seen: true },
  { key: 'sort', label: 'Sorting the photos', minutes: 20 },
  { key: 'edit', label: 'Editing 25 photos', minutes: 125 },
  { key: 'deliver', label: 'Delivering them', minutes: 20 },
];
const facts = {
  read: R.read,
  session: { minutes: 60, photos: 25, minutes_away: 15, miles: 15, mileage: D.mileage, costs: +(15 * D.mileage).toFixed(2), hours: work.reduce((a, w) => a + w.minutes, 0) / 60 },
  work,
  work_note: 'Our own estimate for an hour-long session with 25 edited photos, 15 minutes away.',
  starting_out: { n: R.beginners.n, quarters: q(R.beginners.all), low: R.beginners.all.low, high: R.beginners.all.high, prices: R.beginners.posts.map(p => p.price).sort((a, b) => a - b), note: '13 people starting out who posted their price on Reddit in 2026.' },
  published: { n: R.published.n, quarters: q(R.published.all), with_photos_quarters: q(R.published.whole), low: R.published.all.low, high: R.published.all.high, pages, note: "306 photographers' own price pages for a family session, six per state, read 17 December 2026." },
  states,
};
const helpers = `
// The same small rules for every screen, so the three agree.
(function (F) {
  const round5 = n => Math.round(n / 5) * 5;
  const middle = list => { const s = [...list].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : null; };
  F.default_state = 'NE';
  F.stages = [{ key: 'new', label: 'Just starting' }, { key: 'few', label: 'A few paid shoots' }, { key: 'pro', label: 'It is my business' }];
  F.pages_in = state => F.published.pages.filter(p => p.state === state);
  // What one price pays for each of the five hours, after the drive is paid for.
  F.pays_per_hour = price => Math.max(0, (price - F.session.costs) / F.session.hours);
  // Hours of the five that a price covers at the state's minimum wage.
  F.hours_paid = (price, state) => Math.max(0, Math.min(F.session.hours, (price - F.session.costs) / F.states[state].minimum));
  // The lowest whole-dollar price at which the five hours earn the state's minimum wage.
  F.minimum_price = state => Math.ceil(F.states[state].minimum * F.session.hours + F.session.costs);
  // The same, rounded up to the next five dollars, which is how prices are set.
  F.floor = state => Math.ceil((F.states[state].minimum * F.session.hours + F.session.costs) / 5) * 5;
  // A fair place to begin for each kind of person.
  F.suggest = (stage, state) => {
    if (stage === 'new') return Math.max(F.starting_out.quarters[1], F.floor(state));
    if (stage === 'few') return Math.max(F.starting_out.quarters[2], F.floor(state));
    const local = F.pages_in(state).filter(p => p.photos_included).map(p => p.price);
    return round5(middle(local) ?? F.published.with_photos_quarters[1]);
  };
  // The reply to send.
  F.reply = (price, stage) => 'Hi, thanks for asking. An hour of family photos is $' + price + '. '
    + (stage === 'new' && price < 200 ? 'I am new to paid sessions, so that is below what established photographers ask. ' : '')
    + 'You get about 25 edited photos within 2 weeks, yours to print and share. Send me a couple of dates that work.';
})(globalThis.ChargeFacts);
`;
writeFileSync(new URL('facts.js', import.meta.url), '// Built by facts.build.mjs from site/charge/data.js and site/charge/family-photos/rates.js. Do not edit.\nglobalThis.ChargeFacts = ' + JSON.stringify(facts) + ';\n' + helpers);
console.log('facts.js written:', pages.length, 'pages,', Object.keys(states).length, 'states');
