// Pricing logic shared by every "what to charge" door. Pure functions, no page access.
// A door is a table: the occupation whose wages set the rate, the job's own questions with defaults,
// the hidden hours with typical values, the extras, and the words used to describe it.
(() => {
  'use strict';

  const ASSUMED = 'Assumption. Change it to your own.';

  const doors = {
    'family-photos': {
      occupation: '27-4021',
      thing: 'family photo session',
      job: {state: 'US', minutes: 60, photos: 25, people: 4, miles: 10, who: 'known', shoots: 0, weeks: 2},
      hours: {
        prep: {value: 30, unit: 'min', label: 'Planning and messages', note: 'Choosing a place and time, answering questions. ' + ASSUMED},
        setup: {value: 15, unit: 'min', label: 'Setting up and packing on site', note: ASSUMED},
        person: {value: 5, unit: 'min', label: 'Extra posing for each person over 4', note: ASSUMED},
        mph: {value: 30, unit: 'mph', label: 'Average driving speed', note: 'Turns miles into driving time. ' + ASSUMED},
        sort: {value: 20, unit: 'min', label: 'Sorting, per hour of shooting', note: 'Picking the keepers from hundreds of frames. ' + ASSUMED},
        edit: {value: 5, unit: 'min', label: 'Editing, per finished photo', note: 'Light color and skin work. Heavy retouching takes far longer. ' + ASSUMED},
        deliver: {value: 20, unit: 'min', label: 'Exporting and delivering', note: 'Export, upload a gallery, send the link. ' + ASSUMED}
      },
      costs: {
        gear: {value: 15, unit: '$', label: 'Camera and software wear per job', note: 'Shutter wear, editing software, storage. ' + ASSUMED}
      },
      friend: {value: 20, note: 'A common favor for someone you know. ' + ASSUMED},
      ladder: [
        {from: 0, place: 'careful'},
        {from: 5, place: 'typical'},
        {from: 15, place: 'confident'}
      ],
      ladderNote: 'Raising after 5 and 15 paid shoots is our suggestion, not a rule.',
      usage: {
        personal: {share: 0, label: 'Family use', words: 'You can print them and share them with family and friends.'},
        business: {share: 50, label: 'A small business uses them', words: 'Your business may also use them on its website and its own posts.'},
        ads: {share: 100, label: 'Paid ads', words: 'Your business may also run them in paid ads.'}
      },
      usageNote: 'The making is priced from your hours. The right to use them is a share on top. ' + ASSUMED,
      prints: {count: 10, each: 4, minutes: 30, note: 'Lab price per print and 30 minutes to order and check them. ' + ASSUMED},
      mini: {sessions: 6, minutes: 20, photos: 5, gap: 10, prep: 10, deliver: 10, setup: 30},
      tiers: [
        {name: 'Short', minutes: 0.5, photos: 0.4},
        {name: 'Standard', minutes: 1, photos: 1},
        {name: 'Full', minutes: 1.5, photos: 1.6}
      ]
    }
  };

  const PLACES = ['careful', 'typical', 'confident'];
  const PERCENTILE = {careful: 'p25', typical: 'p50', confident: 'p75'};

  const round = (x, step = 1) => Math.round(x / step) * step;
  const money = x => '$' + Math.round(x).toLocaleString('en-US');
  const cents = x => '$' + x.toFixed(2);

  function length(minutes) {
    return minutes % 60 === 0 ? `${minutes / 60}-hour` : `${minutes}-minute`;
  }

  function duration(hours) {
    const total = Math.round(hours * 60);
    const h = Math.floor(total / 60), m = total % 60;
    if (!h) return m + ' min';
    return h + (h === 1 ? ' hour' : ' hours') + (m ? ' ' + m + ' min' : '');
  }

  // Wage band for a place. States the survey could not publish fall back to the national band scaled by price level.
  function band(data, occupation, state) {
    const all = data.wages[occupation];
    const us = all.US;
    const here = all[state] || us;
    if (here.p50) return {p25: here.p25, p50: here.p50, p75: here.p75, name: here.name, scaled: false};
    const k = (here.rpp || 100) / 100;
    return {p25: us.p25 * k, p50: us.p50 * k, p75: us.p75 * k, name: here.name, scaled: true, rpp: here.rpp};
  }

  // To keep what an employee keeps after their share of Social Security and Medicare,
  // a self-employed person pays both shares on 92.35% of earnings.
  function selfEmployedFactor(tax) {
    const employeeKeeps = tax.seBase; // 1 minus the employee's 7.65% share
    const selfKeeps = 1 - tax.seRate * tax.seBase;
    return employeeKeeps / selfKeeps;
  }

  function placeFor(shoots, door) {
    let place = door.ladder[0].place;
    for (const step of door.ladder) if (shoots >= step.from) place = step.place;
    return place;
  }

  function settings(door, overrides = {}) {
    const s = {};
    for (const k in door.hours) s[k] = door.hours[k].value;
    for (const k in door.costs) s[k] = door.costs[k].value;
    s.friend = door.friend.value;
    s.usage = 'personal';
    s.prints = 0;
    s.printEach = door.prints.each;
    s.printMinutes = door.prints.minutes;
    for (const k in overrides) if (overrides[k] !== undefined && overrides[k] !== '') s[k] = overrides[k];
    return s;
  }

  // The hours a job really takes, in parts.
  function hours(job, s) {
    const extraPeople = Math.max(0, job.people - 4);
    const onSite = (job.minutes + s.setup + extraPeople * s.person) / 60;
    const drive = s.mph > 0 ? (job.miles * 2) / s.mph : 0;
    const sort = (job.minutes / 60) * s.sort / 60;
    const edit = job.photos * s.edit / 60;
    const plan = (s.prep + s.deliver) / 60;
    const prints = job.prints > 0 ? s.printMinutes / 60 : 0;
    return {onSite, drive, sort, edit, plan, prints, total: onSite + drive + sort + edit + plan + prints};
  }

  // Everything about one priced job. `job` holds the person's answers, `s` the hidden settings.
  function price(job, door, data, s, place) {
    const b = band(data, door.occupation, job.state);
    const factor = selfEmployedFactor(data.tax);
    const wage = b[PERCENTILE[place]];
    const rate = wage * factor;
    const h = hours({...job, prints: s.prints}, s);
    const mileage = job.miles * 2 * data.mileage;
    const printCost = s.prints * s.printEach;
    const cash = mileage + s.gear + printCost;

    const making = [
      {key: 'session', text: `${duration(h.onSite)} with the family, setup included`, amount: h.onSite * rate},
      {key: 'editing', text: `Sorting and editing ${job.photos} photos one by one (${duration(h.sort + h.edit)})`, amount: (h.sort + h.edit) * rate},
      {key: 'plan', text: `Planning, messages and delivery (${duration(h.plan)})`, amount: h.plan * rate}
    ];
    if (job.miles > 0) making.push({key: 'travel', text: `Travel: ${job.miles * 2} miles there and back (${duration(h.drive)})`, amount: h.drive * rate + mileage});
    making.push({key: 'gear', text: 'Camera and software wear', amount: s.gear});
    if (s.prints > 0) making.push({key: 'prints', text: `${s.prints} prints, ordered and checked`, amount: printCost + h.prints * rate});

    const makingTotal = making.filter(p => ['session', 'editing', 'plan'].includes(p.key)).reduce((t, p) => t + p.amount, 0);
    const share = (door.usage[s.usage] || door.usage.personal).share;
    const parts = making.slice();
    if (share > 0) parts.push({key: 'usage', text: `Right to use them: ${door.usage[s.usage].label.toLowerCase()}`, amount: makingTotal * share / 100});

    const exact = parts.reduce((t, p) => t + p.amount, 0);
    const suggested = Math.max(5, round(exact, 5));
    const shown = parts.map(p => ({...p, amount: Math.round(p.amount)}));
    const drift = suggested - shown.reduce((t, p) => t + p.amount, 0);
    const biggest = shown.reduce((a, p) => (p.amount > a.amount ? p : a), shown[0]);
    biggest.amount += drift;

    return {band: b, wage, rate, factor, hours: h, mileage, cash, parts: shown, suggested, place, makingTotal};
  }

  // What a chosen price means for the person.
  function outcome(amount, p, data) {
    const earned = amount - p.cash;
    const perHour = p.hours.total > 0 ? earned / p.hours.total : 0;
    const seTax = Math.max(0, earned) * data.tax.seRate * data.tax.seBase;
    const keep = earned - seTax;
    const asWage = perHour / p.factor;
    let standing;
    if (asWage < p.band.p25) standing = 'below';
    else if (asWage < p.band.p50) standing = 'lower';
    else if (asWage < p.band.p75) standing = 'upper';
    else standing = 'above';
    return {amount, earned, perHour, seTax, keep, keepPerHour: p.hours.total > 0 ? keep / p.hours.total : 0, asWage, standing};
  }

  function friendPrice(amount, s) {
    return Math.max(0, round(amount * (1 - s.friend / 100), 5));
  }

  // A day of short back-to-back sessions.
  function miniDay(job, door, data, s, place, m = door.mini) {
    const b = band(data, door.occupation, job.state);
    const factor = selfEmployedFactor(data.tax);
    const rate = b[PERCENTILE[place]] * factor;
    const each = (m.prep + m.minutes + m.gap + (m.minutes / 60) * s.sort + m.photos * s.edit + m.deliver) / 60;
    const day = (m.setup / 60) + (s.mph > 0 ? (job.miles * 2) / s.mph : 0);
    const mileage = job.miles * 2 * data.mileage;
    const cash = mileage + s.gear;
    const perSession = Math.max(5, round((each + day / m.sessions) * rate + cash / m.sessions, 5));
    const total = perSession * m.sessions;
    const hoursTotal = each * m.sessions + day;
    const onSite = (m.setup + m.sessions * (m.minutes + m.gap)) / 60;
    const earned = total - cash;
    const seTax = Math.max(0, earned) * data.tax.seRate * data.tax.seBase;
    return {perSession, total, hours: hoursTotal, onSite, cash, seTax, keep: earned - seTax, perHour: earned / hoursTotal, rate};
  }

  function tiers(job, door, data, s, place) {
    return door.tiers.map(t => {
      const minutes = Math.max(20, round(job.minutes * t.minutes, t.minutes === 1 ? 1 : 15));
      const photos = Math.max(5, Math.round(job.photos * t.photos));
      const p = price({...job, minutes, photos}, door, data, s, place);
      return {name: t.name, minutes, photos, price: p.suggested};
    });
  }

  function message(o) {
    const {job, amount, regular, door, s, name} = o;
    const hi = name ? `Hi ${name}, thanks for asking me.` : 'Hi, thanks for asking me.';
    const people = job.people === 1 ? '1 person' : `${job.people} people`;
    const usage = door.usage[s.usage] || door.usage.personal;
    const lines = [hi];
    if (job.who === 'known' && regular > amount) {
      lines.push(`My usual price for a ${length(job.minutes)} ${door.thing} is ${money(regular)}. For you it is ${money(amount)}.`);
    } else {
      lines.push(`For a ${length(job.minutes)} ${door.thing} for ${people}, I charge ${money(amount)}.`);
    }
    let includes = `That includes ${job.photos} edited photos, delivered online within ${job.weeks} ${job.weeks === 1 ? 'week' : 'weeks'}`;
    if (s.prints > 0) includes += `, plus ${s.prints} prints`;
    includes += '. ' + usage.words;
    lines.push(includes);
    if (job.miles > 0) lines.push(`Travel up to ${job.miles} miles is included.`);
    lines.push('If that works, send me a couple of dates and the place you have in mind.');
    return lines.join(' ');
  }

  function priceList(list, job, door, s) {
    const usage = door.usage[s.usage] || door.usage.personal;
    const rows = list.map(t => `${t.name}: ${duration(t.minutes / 60)}, ${t.photos} edited photos, ${money(t.price)}`);
    return ['Family photos', ...rows,
      `Each includes online delivery within ${job.weeks} ${job.weeks === 1 ? 'week' : 'weeks'}. ${usage.words}`,
      'Prints and use by a business are priced separately.'].join('\n');
  }

  globalThis.Charge = {doors, PLACES, PERCENTILE, band, selfEmployedFactor, placeFor, settings, hours, price, outcome, friendPrice, miniDay, tiers, message, priceList, duration, length, money, cents};
})();
