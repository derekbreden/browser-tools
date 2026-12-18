// Pricing logic shared by every "what to charge" door. Pure functions over a table per kind of work.
// A door names the job's own questions with an example filled in, the hidden time with what each guess
// rests on, the costs, who may be asking and paying, and the words used to describe it.
(() => {
  'use strict';

  const doors = {
    'family-photos': {
      kinds: {
        family: {label: 'family', title: 'family photos', list: 'Family photos', collected: 'all'},
        familySenior: {label: 'family or senior', title: 'family and senior photos', list: 'Family and senior portraits', collected: 'some'},
        senior: {label: 'senior', title: 'senior photos', list: 'Senior portraits'},
        portrait: {label: 'portrait', title: 'portraits', list: 'Portraits'},
        couple: {label: 'couple', title: 'couple photos', list: 'Couple photos'},
        maternity: {label: 'maternity', title: 'maternity photos', list: 'Maternity photos'},
        newborn: {label: 'newborn', title: 'newborn photos', list: 'Newborn photos'},
        event: {label: 'event', title: 'event photos', list: 'Event photos'}
      },
      payers: {
        relative: {label: 'a relative', near: true},
        friend: {label: 'a friend', near: true},
        client: {label: 'a client'},
        group: {label: 'a school, club or business'},
        each: {label: 'people who each book a spot'}
      },
      stands: {
        ask: 'they asked what I charge',
        mine: 'I have a price in mind',
        offer: 'they offered an amount',
        grew: 'we agreed a price, then it changed',
        done: 'it is done and they want a bill'
      },
      wheres: {theirs: 'a place they choose', home: 'their home', booked: 'a place I book'},
      delivers: {
        folder: {label: 'a shared folder link', words: 'in a shared folder link'},
        gallery: {label: 'an online gallery', words: 'in an online gallery'},
        message: {label: 'files sent by message', words: 'sent to you as files'}
      },
      pays: {
        day: 'You can pay on the day, in cash or by a payment app.',
        delivered: 'You pay when the photos arrive, in cash or by a payment app.',
        before: 'Half holds the date and the rest is due on the day, in cash or by a payment app.',
        invoice: 'Payment is due within 30 days of this invoice.'
      },
      payLabels: {day: 'on the day', delivered: 'when the photos arrive', before: 'half before, half on the day', invoice: 'within 30 days of a bill'},
      // The example a visitor first sees. Every field here is a question on the page.
      job: {
        state: 'US', shoots: 3, payer: 'client', insists: true, kind: 'family', use: 'own',
        families: 1, trips: 'one', people: 4, minutes: 60, photos: 25, away: 15, awayUnit: 'min', drives: true, where: 'theirs',
        extra: null, extraFor: 'the venue',
        stand: 'ask', amount: null, amountIs: 'each', price: null, wasFree: false,
        usual: null, usualMinutes: 60, usualPhotos: 25, hour: null, editHours: null,
        addMinutes: 0, addPhotos: 0, addPeople: 0, addFamilies: 0, rushDays: null, rushCount: 1, rushFee: null,
        second: 'none', secondMinutes: 60, secondPhotos: 20,
        often: 1, oftenUnit: 'month', weeks: 2, pay: 'day', deliver: 'folder', offerMore: false
      },
      // Each guess, with what it rests on in a few words. The person's own figure replaces it.
      time: {
        setup: {value: 15, unit: 'min', label: 'Setting up and packing up on site', rests: 'Our guess: unpack, one test shot, pack up again.'},
        gap: {value: 10, unit: 'min', label: 'Between sessions on one trip', rests: 'Our guess: one group leaves, the next settles in.'},
        person: {value: 5, unit: 'min', label: 'Extra posing for each person over 4, up to 6 more', rests: 'Our guess: one more person to place in each pose. Past 10 people it is one group shot either way.'},
        sort: {value: 20, unit: 'min', label: 'Picking the keepers, per hour of shooting', rests: 'Our guess: an hour makes a few hundred frames, looked at for a few seconds each.'},
        edit: {value: 5, unit: 'min', label: 'Editing each finished photo', rests: 'Our guess for a light edit of color and skin. Time your next one and type yours.'},
        prep: {value: 30, unit: 'min', label: 'Planning and messages before the day, per client', rests: 'Our guess: settling a place, a time and what to wear.'},
        deliver: {value: 20, unit: 'min', label: 'Exporting and delivering, per gallery', rests: 'Our guess: export, upload, send the link.'},
        mph: {value: 30, unit: 'mph', label: 'Average driving speed', rests: 'Our guess for town roads. It turns minutes of driving into miles for gas.'}
      },
      // Gear is worked out from what the person pays, so it is never a number they cannot trace.
      costs: {
        camera: {value: 0, unit: '$', label: 'What your camera and lens cost'},
        cameraJobs: {value: 300, unit: 'jobs', label: 'Jobs you expect from them', rests: 'Our guess. A camera body is rated for a number of shutter presses; a few hundred sessions is a modest share of that.'},
        software: {value: 0, unit: '$', label: 'Editing software and storage, a month'},
        softwareJobs: {value: 4, unit: 'jobs', label: 'Jobs a month that share it'}
      },
      uses: {share: 50, rests: 'Our guess. A business uses the photos to sell, so half the time part again is added for that use.'},
      rush: {share: 50, rests: 'Our rule, since none of the pages we read lists a rush fee: a rush puts the editing ahead of everything else, often into evenings, so the editing hours are paid half again, the way overtime is.'},
      // The session most published prices describe, used to turn a published price into an hour.
      typical: {minutes: 60, photos: 30, people: 4},
      // A usual price is taken to cover a local trip, up to this far one way.
      local: {min: 30, mi: 15, hr: 0.5},
      maxPeople: 6
    }
  };

  const round5 = x => Math.round(x / 5) * 5;
  const ceil5 = x => Math.ceil(x / 5 - 1e-9) * 5;
  const floor5 = x => Math.floor(x / 5 + 1e-9) * 5;
  const money = x => (x < 0 ? '-$' : '$') + Math.round(Math.abs(x)).toLocaleString('en-US');
  const cents = x => '$' + x.toFixed(2);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const low = t => t.charAt(0).toLowerCase() + t.slice(1);

  function duration(hours) {
    const total = Math.round(hours * 60);
    const h = Math.floor(total / 60), m = total % 60;
    if (!h) return m + ' min';
    return h + (h === 1 ? ' hour' : ' hours') + (m ? ' ' + m + ' min' : '');
  }

  const length = minutes => (minutes % 60 === 0 ? `${minutes / 60}-hour` : `${minutes}-minute`);

  function lengthWords(minutes) {
    if (minutes === 60) return '1 hour';
    if (minutes > 60 && minutes % 30 === 0) return `${minutes / 60} hours`;
    return `${minutes} minutes`;
  }

  // How far along the person is, from the paid shoots they have done.
  const stageOf = shoots => (!shoots ? 'none' : shoots < 30 ? 'few' : 'years');

  function settings(door, over = {}) {
    const s = {};
    for (const k in door.time) s[k] = door.time[k].value;
    for (const k in door.costs) s[k] = door.costs[k].value;
    for (const k in over) if (over[k] !== undefined && over[k] !== null && over[k] !== '') s[k] = over[k];
    s.gear = (s.cameraJobs > 0 ? s.camera / s.cameraJobs : 0) + (s.softwareJobs > 0 ? s.software / s.softwareJobs : 0);
    return s;
  }

  // One way, in miles and in hours.
  function trip(job, s) {
    if (job.awayUnit === 'mi') return {miles: job.away, hours: s.mph > 0 ? job.away / s.mph : 0};
    if (job.awayUnit === 'hr') return {miles: job.away * s.mph, hours: job.away};
    return {miles: job.away * s.mph / 60, hours: job.away / 60};
  }

  const trips = job => (job.trips === 'separate' ? Math.max(1, job.families) : 1);

  // The hours a job really takes, in parts. Sessions on one trip share the drive and the setup.
  function hours(job, s) {
    const F = Math.max(1, job.families), T = trips(job);
    const posing = Math.min(Math.max(0, job.people - 4), 6) * s.person;
    const onSite = (T * s.setup + F * (job.minutes + posing) + (F - T) * s.gap) / 60;
    const drive = trip(job, s).hours * 2 * T;
    const edit = job.editHours != null ? job.editHours : F * ((job.minutes / 60) * s.sort + job.photos * s.edit) / 60;
    const plan = (s.prep + F * s.deliver) / 60;
    return {onSite, drive, edit, plan, total: onSite + drive + edit + plan};
  }

  // What the person spends. None of it is pay.
  function cash(job, s, data) {
    const miles = job.drives ? trip(job, s).miles * 2 * trips(job) : 0;
    const mileage = miles * data.mileage;
    const extra = job.extra || 0;
    const gear = s.gear * trips(job);
    return {miles, mileage, gear, extra, total: mileage + gear + extra};
  }

  function band(data, state) {
    const all = data.wages['27-4021'];
    const here = all[state] || all.US;
    if (here.p50) return {p50: here.p50, name: here.name, scaled: false};
    return {p50: all.US.p50 * (here.rpp || 100) / 100, name: here.name, scaled: true, rpp: here.rpp};
  }

  const useShare = (job, door) => (job.use === 'business' ? door.uses.share / 100 : 0);

  // The whole job at an hourly figure.
  function at(job, door, s, data, hour) {
    const h = hours(job, s), c = cash(job, s, data);
    const time = h.total * hour;
    const use = time * useShare(job, door);
    return {h, c, time, use, total: time + use + c.total};
  }

  // The session their usual price is for: this trip if it is local, a local one if not.
  function usualJob(job, door) {
    return {...job, families: 1, trips: 'one', minutes: job.usualMinutes, photos: job.usualPhotos, editHours: null, use: 'own', extra: null,
      away: Math.min(job.away, door.local[job.awayUnit])};
  }

  // The hour behind the price, and in a few words what it rests on.
  function hourFor(job, door, data, rates, s) {
    const place = band(data, job.state).name;
    const stage = stageOf(job.shoots);
    if (job.hour) return {hour: job.hour, from: 'yours', why: 'the hour you set'};
    if (job.usual) {
      const one = usualJob(job, door);
      const h = hours(one, s), c = cash(one, s, data);
      const hour = Math.max(1, (job.usual - c.total) / h.total);
      return {hour, from: 'usual', work: h.total,
        why: `your ${money(job.usual)} for ${lengthWords(job.usualMinutes)} and ${job.usualPhotos} photos, which is about ${duration(h.total)} of work`};
    }
    if (stage === 'none') {
      const min = data.minimum[job.state] || data.minimum.US;
      const note = data.minimumNote[job.state];
      return {hour: min, from: 'minimum', why: `${place}'s minimum wage`,
        note: `This uses ${cents(min)}, the minimum wage in ${place}${note ? `, ${note}` : ''}. It is what a first job here must pay, so it is a floor nobody can call greedy. If you would rather ask what a job near you pays, type that.`};
    }
    if (stage === 'few') {
      const b = band(data, job.state);
      return {hour: b.p50, from: 'wage', why: b.scaled
        ? `what staff photographers earn at the middle across the country, scaled to prices in ${b.name}`
        : `what staff photographers in ${b.name} earn at the middle`};
    }
    const t = {...door.typical, families: 1, trips: 'one', away: 0, awayUnit: 'mi', drives: false, editHours: null, use: 'own', extra: null};
    const h = hours(t, s);
    const mid = rates.published.all.mid;
    return {hour: (mid - s.gear) / h.total, from: 'market',
      why: `the middle published price, ${money(mid)}, over the ${duration(h.total)} a ${lengthWords(t.minutes)}, ${t.photos} photo session takes`};
  }

  // Their usual price is for exactly this job, so it comes back exactly as typed.
  function isUsualJob(job, door) {
    return !!job.usual && job.families <= 1 && job.minutes === job.usualMinutes && job.photos === job.usualPhotos &&
      job.away <= door.local[job.awayUnit] && !useShare(job, door) && job.editHours == null;
  }

  function before(job) {
    return {...job,
      minutes: Math.max(5, job.minutes - job.addMinutes), photos: Math.max(0, job.photos - job.addPhotos),
      people: Math.max(1, job.people - job.addPeople), families: Math.max(1, job.families - job.addFamilies)};
  }

  const rushRule = (job, s, hour) => Math.max(5, ceil5(((job.minutes / 60) * s.sort + job.photos * s.edit) / 60 * hour * 0.5));

  // The amount they named, per session.
  const amountEach = job => (job.amount && job.amountIs === 'all' && job.families > 1 ? job.amount / job.families : job.amount);

  // A job that changed after a price was agreed: the change priced as its own part.
  function grow(job, door, data, s, basis) {
    const was = before(job);
    const wasF = Math.max(1, was.families);
    const each = job.amountIs === 'all' && wasF > 1 ? job.amount / wasF : job.amount;
    const agreed = each * wasF;
    const grown = job.addMinutes + job.addPhotos + job.addPeople + job.addFamilies > 0;
    const a = at(was, door, s, data, 1);
    const rate = (agreed - a.c.total) / (a.h.total * (1 + useShare(job, door)));
    const covers = rate > 0;
    const useRate = covers ? rate : basis.hour;
    const change = grown ? Math.max(0, round5(at(job, door, s, data, useRate).total - at(was, door, s, data, useRate).total)) : 0;
    const F = Math.max(1, job.families);
    const rushing = job.rushDays ? (F > 1 ? Math.min(Math.max(1, job.rushCount), F) : 1) : 0;
    const rule = rushRule(job, s, basis.hour);
    const fee = rushing ? (job.rushFee != null ? job.rushFee : rule) : 0;
    const base = agreed + change;
    return {was, wasF, each, agreed, grown, rate, covers, useRate, change, rushing, rule, fee, base,
      total: base + fee * rushing, price: Math.round(base / F) + (rushing ? fee : 0), costs: a.c.total};
  }

  // Everything about one job. Amounts for several sessions are per session; `total` is the whole job.
  function work(job, door, data, rates, over) {
    const s = settings(door, over);
    const F = Math.max(1, job.families);
    const basis = hourFor(job, door, data, rates, s);
    const cover = at(job, door, s, data, basis.hour);
    const usualHere = isUsualJob(job, door);
    const floor = usualHere ? job.usual + (job.extra || 0) : Math.max(5, ceil5(cover.total / F));
    let inLine = null;
    if (F > 1 && stageOf(job.shoots) === 'years' && job.trips !== 'separate' && ['family', 'familySenior'].includes(job.kind)) {
      const ratio = rates.published.mini.mid / rates.published.all.mid;
      inLine = job.usual ? {price: Math.max(floor, round5(job.usual * ratio)), ratio, from: 'usual'} : {price: Math.max(floor, rates.published.mini.mid), from: 'mini'};
    }
    let suggested = inLine ? inLine.price : floor, grew = null, offer = null;
    const named = amountEach(job);
    if (job.stand === 'grew' && job.amount) {
      grew = grow(job, door, data, s, basis);
      suggested = grew.price;
    } else if (job.stand === 'mine' && job.amount) suggested = Math.round(named);
    else if (job.stand === 'offer' && job.amount) {
      offer = {amount: Math.round(named), covers: named >= floor, buys: buys(job, door, data, s, basis.hour, named)};
      suggested = offer.covers ? offer.amount : floor;
    }
    const price = job.price != null ? job.price : suggested;
    const total = grew && job.price == null ? grew.total : price * F;
    const second = job.second !== 'none' ? secondSession(job, door, data, s, basis.hour, price, F, cover) : null;
    return {s, F, basis, cover, floor, usualHere, inLine, suggested, price, total, grew, offer, second};
  }

  // A later session for the same client, at the same hour as this price, and the two booked together.
  function secondSession(job, door, data, s, hour, price, F, cover) {
    const effective = Math.max(hour, (price * F - cover.c.total) / (cover.h.total * (1 + useShare(job, door))));
    const j = {...job, kind: job.second, families: 1, trips: 'one', minutes: job.secondMinutes, photos: job.secondPhotos, editHours: null, extra: null};
    const alone = Math.max(5, ceil5(at(j, door, s, data, effective).total));
    const saves = floor5(s.prep / 60 * effective);
    return {kind: job.second, minutes: j.minutes, photos: j.photos, price: alone, saves, both: price + alone - saves, hour: effective};
  }

  // What an amount fairly buys at an hour: the same length with fewer photos, then shorter sessions.
  function options(job, door, data, s, hour, amount) {
    const per = j => at({...j, editHours: null}, door, s, data, hour).total / Math.max(1, j.families);
    const out = [];
    for (const minutes of [...new Set([job.minutes, shorter(job.minutes)])]) {
      let photos = job.photos;
      while (photos > 5 && per({...job, minutes, photos}) > amount) photos--;
      if (per({...job, minutes, photos}) <= amount) out.push({minutes, photos});
    }
    const least = Math.max(5, ceil5(per({...job, minutes: shorter(job.minutes), photos: 5})));
    return {fits: out, least};
  }

  function buys(job, door, data, s, hour, amount) {
    const o = options(job, door, data, s, hour, amount);
    return o.fits.length ? o.fits[0] : null;
  }

  function shorter(minutes) {
    if (minutes > 30) return 30;
    return Math.max(10, round5(minutes * 0.75));
  }

  // The price in parts the person can say out loud. Every time part is paid at one hour, so they add up.
  function parts(job, door, data, w, amount = w.total) {
    const {cover} = w, h = cover.h, c = cover.c;
    const share = useShare(job, door);
    const rushTotal = w.grew && job.price == null ? w.grew.fee * w.grew.rushing : 0;
    const hour = (amount - rushTotal - c.total) / (h.total * (1 + share));
    const kind = door.kinds[job.kind].label;
    const F = w.F, T = trips(job);
    const many = F > 1 ? (T > 1 ? `${F} shoots on separate days` : `${F} sessions on one trip`) : '';
    const list = [
      {key: 'site', text: F > 1 ? `${duration(h.onSite)} on site for ${many}${T > 1 ? ', setup each time' : ', setup and changeovers included'}` : `${duration(h.onSite)} on site with the ${kind === 'family' ? 'family' : 'people in the photos'}, setup included`, hours: h.onSite},
      {key: 'edit', text: `Picking and editing ${F > 1 ? F + ' × ' : ''}${job.photos} photos (${duration(h.edit)}${job.editHours != null ? ', your own count' : ''})`, hours: h.edit},
      {key: 'plan', text: `Planning, messages and delivery (${duration(h.plan)})`, hours: h.plan}
    ];
    if (job.away > 0) list.push({key: 'travel', text: job.drives
      ? `Getting there and back${T > 1 ? `, ${T} times` : ''}: ${duration(h.drive)} and about ${Math.round(c.miles)} miles of gas and car wear`
      : `Getting there and back${T > 1 ? `, ${T} times` : ''}: ${duration(h.drive)}, no gas since someone else drives`, hours: h.drive, cash: c.mileage});
    for (const x of list) x.amount = x.hours * hour + (x.cash || 0);
    if (c.gear > 0) list.push({key: 'gear', text: 'Camera and software wear', amount: c.gear});
    if (c.extra > 0) list.push({key: 'extra', text: `${cap(job.extraFor || 'a cost')}, paid by you and passed on`, amount: c.extra, fixed: true});
    if (share) list.push({key: 'use', text: 'The right for them to use the photos to promote themselves', amount: h.total * hour * share});
    if (rushTotal) list.push({key: 'rush', text: `Rush: photos in ${plural(job.rushDays, 'day')}${w.grew.rushing > 1 ? `, for ${w.grew.rushing}` : ''}`, amount: rushTotal, fixed: true});
    const shown = list.map(x => ({...x, amount: Math.round(x.amount)}));
    const drift = Math.round(amount) - shown.reduce((t, x) => t + x.amount, 0);
    const big = shown.filter(x => !x.fixed).reduce((a, x) => (x.amount > a.amount ? x : a));
    big.amount += drift;
    return {list: shown, hour};
  }

  // What the whole job's price means for the person: per real hour, and a week and a year at how often they could do it.
  function outcome(amount, w, data, job) {
    const earned = amount - w.cover.c.total;
    const perHour = earned / w.cover.h.total;
    const perYear = job.oftenUnit === 'once' ? 1 : {month: 12, week: 52}[job.oftenUnit] * job.often;
    const taxed = earned * perYear >= data.tax.seFloor;
    const se = taxed ? Math.max(0, earned) * data.tax.seRate * data.tax.seBase : 0;
    const keep = earned - se;
    return {amount, earned, perHour, se, taxed, keep, keepPerHour: keep / w.cover.h.total, perYear, year: keep * perYear, week: keep * perYear / 52};
  }

  // An extra edited photo: the minutes it takes to edit, at the hour the price pays.
  function extraEach(job, door, data, w) {
    const hour = Math.max(w.basis.hour, parts(job, door, data, w).hour);
    return {price: Math.max(1, Math.ceil(w.s.edit / 60 * hour)), minutes: w.s.edit, hour};
  }

  // The same day with fewer sessions, at the same hour.
  function fewer(job, door, data, w, hour, n) {
    return Math.max(5, ceil5(at({...job, families: n}, door, w.s, data, hour).total / n));
  }

  // The collected prices, for the person's place.
  function market(rates, job, data) {
    const p = rates.published;
    const six = job.state !== 'US' ? (p.by_state[job.state] || []) : [];
    const kind = job.kind;
    const whole = six.filter(r => !r.fee_only);
    return {
      read: rates.read, n: p.n, states: p.states, all: p.all, whole: p.whole, fee: p.fee_only, mini: p.mini,
      images: p.images, minutes: p.minutes, startingAt: p.starting_at, six, sixWhole: whole,
      low: six.length ? Math.min(...six.map(r => r.price)) : null, high: six.length ? Math.max(...six.map(r => r.price)) : null,
      minis: six.filter(r => r.mini && r.mini.price).map(r => ({...r.mini, city: r.city, url: r.url})),
      place: band(data, job.state).name, beginners: rates.beginners, editing: rates.editing || null,
      collected: kind === 'family' ? 'all' : kind === 'familySenior' ? 'some' : 'none'
    };
  }

  function quarter(x, q) {
    if (x < q.q1) return 'below the lower quarter';
    if (x < q.mid) return 'between the lower quarter and the middle';
    if (x <= q.q3) return 'between the middle and the upper quarter';
    return 'above the upper quarter';
  }

  // Where an amount sits among the collected prices.
  function standing(amount, m, group) {
    const six = m.sixWhole;
    return {
      sixBelow: six.filter(r => r.price < amount).length, sixAbove: six.filter(r => r.price > amount).length, sixN: six.length,
      beginners: quarter(amount, m.beginners.all), all: quarter(amount, group ? m.mini : m.all)
    };
  }

  // When the other person says it is too much: what could come out, each priced at the same hour.
  function trims(job, door, data, rates, w, amount) {
    const {hour} = parts(job, door, data, w, amount * w.F);
    const one = j => Math.max(5, ceil5(at({...j, editHours: null}, door, w.s, data, hour).total / Math.max(1, j.families)));
    const out = [];
    const few = Math.max(5, Math.round(job.photos * 0.6));
    if (few < job.photos) out.push({key: 'photos', text: `${few} edited photos instead of ${job.photos}`, change: {photos: few}});
    const short = shorter(job.minutes);
    if (short < job.minutes) out.push({key: 'minutes', text: `${lengthWords(short)} instead of ${lengthWords(job.minutes)}, the same ${job.photos} photos`, change: {minutes: short}});
    if (few < job.photos && short < job.minutes) out.push({key: 'both', text: `${lengthWords(short)} and ${few} photos`, change: {minutes: short, photos: few}});
    if (job.where === 'theirs' && job.away > (job.awayUnit === 'mi' ? 3 : job.awayUnit === 'hr' ? 0.1 : 5)) out.push({key: 'near', text: 'A place near me instead', change: {away: job.awayUnit === 'mi' ? 2 : job.awayUnit === 'hr' ? 0.1 : 5}});
    if (useShare(job, door)) out.push({key: 'use', text: 'Photos for their own use only, not to promote themselves', change: {use: 'own'}});
    const base = one(job);
    return out.map(t => {
      const price = Math.max(5, round5(amount - (base - one({...job, ...t.change}))));
      return {...t, price, saves: amount - price};
    }).filter(t => t.saves > 0);
  }

  // Whether to charge someone close, and what each choice gives. When the hour comes from the person's
  // own price or the market, "at cost" is their time at what a staff photographer earns there.
  function closeChoices(w, job, door, data) {
    const F = w.F, c = w.cover.c;
    const own = ['usual', 'market'].includes(w.basis.from);
    const hour = own ? band(data, job.state).p50 : w.basis.hour;
    const time = Math.max(5, ceil5(at(job, door, w.s, data, hour).total / F));
    const spent = [c.mileage > 0 ? 'gas' : '', c.gear > 0 ? 'camera wear' : '', c.extra ? job.extraFor : ''].filter(Boolean).join(', ');
    const out = [{key: 'gift', price: 0, text: 'A gift', gives: `You give ${duration(w.cover.h.total)} of your time${c.total > 0 ? ` and ${money(c.total)} you spend` : ''}.`}];
    if (c.extra) out.push({key: 'extra', price: Math.round(c.extra), text: `Just ${job.extraFor}`, gives: `They cover what you pay out for them. Your ${duration(w.cover.h.total)} is a gift.`});
    if (spent && Math.round(c.total) !== Math.round(c.extra)) out.push({key: 'costs', price: Math.max(0, ceil5(c.total / F)), text: 'All your costs', gives: `Covers ${spent}. Your ${duration(w.cover.h.total)} is a gift.`});
    out.push({key: 'time', price: time, text: 'Your time, at cost', gives: own
      ? `${cents(hour)} an hour, what staff photographers earn at the middle, plus costs.`
      : `${w.basis.from === 'minimum' ? 'Minimum wage' : cents(hour) + ' an hour'} for every hour, plus costs. Nothing more.`});
    if (own && w.floor > time) out.push({key: 'full', price: w.floor, text: w.usualHere ? 'Your usual price' : 'What a client pays', gives: w.usualHere ? `Your ${money(job.usual)}${c.extra ? ` plus ${money(c.extra)} for ${job.extraFor}` : ''}.` : `${cents(w.basis.hour)} an hour, from your own price.`});
    return out.filter((x, i, a) => i === 0 || x.price !== a[i - 1].price);
  }

  const greet = name => (name ? `Hi ${name},` : 'Hi,');

  // What the message promises, each one a choice on the page.
  function promises(job, door) {
    return [
      `${job.photos} edited photos`,
      `${door.delivers[job.deliver].words} within ${plural(job.weeks, 'week')}`,
      job.use === 'business' ? 'for you to use on your website and in your own posts' : 'yours to download, print anywhere and share'
    ];
  }

  function moreWords(job, door, data, w) {
    if (!job.offerMore) return '';
    return ` More edited photos are ${money(extraEach(job, door, data, w).price)} each.`;
  }

  function placeWords(job) {
    if (job.where === 'home') return 'at your home';
    if (job.where === 'booked') return job.extraFor === 'the venue' && job.extra ? 'at the venue I book' : 'at a place I have booked';
    return '';
  }

  function datesAsk(job) {
    return job.where === 'theirs' ? 'Send me a couple of dates and the place you have in mind.' : 'Send me a couple of dates that work for you.';
  }

  function extraWords(job, price) {
    if (!job.extra) return '';
    return ` ${money(job.extra)} of that is ${job.extraFor}, which I pay to book; the other ${money(price - job.extra)} is for my time.`;
  }

  function secondWords(job, door, w) {
    const sc = w.second;
    if (!sc) return '';
    const k = door.kinds[sc.kind].label;
    return ` For the ${k} photos later, ${lengthWords(sc.minutes)} with ${sc.photos} edited photos would be ${money(sc.price)}. If you book both now it is ${money(sc.both)} for the two, since the planning is done once.`;
  }

  // The words the person sends, written for who is paying and where the job stands.
  function message(job, door, data, w, o = {}) {
    const name = o.name || '';
    const kind = door.kinds[job.kind].label;
    const F = w.F, price = w.price, total = w.total;
    const near = door.payers[job.payer].near;
    const pay = door.pays[job.pay];
    const pr = promises(job, door);
    const where = placeWords(job);
    const lines = [];

    if (job.stand === 'done') {
      if (near) {
        lines.push(`${greet(name)} you asked what you owe me for the photos: ${money(total)}.`);
        if (job.wasFree) lines.push('I did it as a favor, so only if you want to.');
        lines.push(pay);
        return lines.join(' ');
      }
      lines.push(total > 0 ? `${greet(name)} thank you for asking for an invoice. It is attached, for ${money(total)}.` : `${greet(name)} thank you for asking for an invoice. It is attached. It shows what the work is worth, with nothing to pay.`);
      if (job.wasFree && total > 0) lines.push('I took the first photos as a volunteer. Since you asked for an invoice, this is what the work is worth, and I am glad to talk about it.');
      lines.push('Let me know if your office needs anything else, such as a tax form.');
      return lines.join(' ');
    }
    if (job.stand === 'grew' && w.grew) {
      const g = w.grew;
      const changed = [];
      if (job.addFamilies) changed.push(plural(job.addFamilies, 'more session'));
      if (job.addPeople) changed.push(plural(job.addPeople, 'more person', 'more people'));
      if (job.addMinutes) changed.push(`${job.addMinutes} more minutes`);
      if (job.addPhotos) changed.push(`${job.addPhotos} more edited photos`);
      const each = F > 1 ? ' each' : '';
      if (!g.grown && !g.rushing) return `${greet(name)} just confirming ${money(g.each)}${each} as we agreed, for ${lengthWords(job.minutes)} and ${job.photos} edited photos. ${pay}`;
      const all = g.rushing > 1;
      lines.push(all ? `${name ? `Hi ${name},` : 'Hi all,'} happy to do it.` : near ? `${greet(name)} happy to do it.` : `${greet(name)} thanks, glad to.`);
      if (g.grown) lines.push(`We agreed ${money(g.each)}${g.wasF > 1 ? ' a session' : ''}. With ${changed.join(', ')}, it comes to ${money(g.base)} in all, ${money(g.change)} more, ${g.covers ? 'worked out at the same rate as what we agreed' : 'for the added time'}.`);
      if (g.rushing) {
        const was = plural(job.weeks, 'week');
        lines.push(`I can have ${all ? 'your' : near ? 'yours' : 'the'} photos ready in ${plural(job.rushDays, 'day')} instead of ${was}. Rushing means editing ${all || near ? 'yours' : 'them'} ahead of my other work, so it is ${money(g.fee)} extra${all ? ' each' : ''}.`);
        if (!g.grown) lines.push(`The ${money(g.each)} we agreed stays as it is.`);
        lines.push(`Or I can keep the ${was} we said, at no extra. Whichever works for you.`);
      } else lines.push('If you would rather keep it as it was, that works too.');
      return lines.join(' ');
    }
    if (job.stand === 'offer' && w.offer) {
      const off = w.offer;
      if (off.covers && price === off.amount) {
        lines.push(`${greet(name)} thank you, ${money(off.amount)}${F > 1 ? ' a session' : ''} works for me.${extraWords(job, off.amount)}`);
        lines.push(`That includes ${pr.join(', ')}.${moreWords(job, door, data, w)}`, pay);
      } else {
        lines.push(`${greet(name)} thank you for the offer.`);
        lines.push(`For ${lengthWords(job.minutes)} with ${job.photos} edited photos${F > 1 ? ' each' : ''}, my price is ${money(price)}${F > 1 ? ` a session, ${money(total)} in all` : ''}, because the editing afterwards takes most of the time.${extraWords(job, price)}`);
        if (off.buys) lines.push(`For ${money(off.amount)} I can do ${lengthWords(off.buys.minutes)} with ${off.buys.photos} edited photos.`, 'Let me know which you would like.');
        else lines.push('Let me know if that works for you.');
      }
      return lines.join(' ');
    }
    if (F > 1 && job.payer === 'each') {
      lines.push(`${cap(kind)} mini sessions${where ? ` ${where}` : ''}: ${lengthWords(job.minutes)} each, ${money(price)}.`);
      lines.push(`Each includes ${pr.join(', ')}.${moreWords(job, door, data, w)}`);
      lines.push(`${plural(F, 'spot')}, one after another on one day. ${pay}`);
      lines.push('Message me to book a time.');
      return lines.join(' ');
    }
    if (F > 1) {
      const p = parts(job, door, data, w, total);
      const T = trips(job);
      lines.push(`${greet(name)} thanks for putting this together.`);
      lines.push(`For ${F} sessions of ${lengthWords(job.minutes)}${T > 1 ? ' on separate days' : ', one after another at one place'}: ${money(price)} a session, ${money(total)} for all ${F}.${extraWords(job, total)}`);
      lines.push(`Each gets ${pr.join(', ')}.${moreWords(job, door, data, w)}`);
      lines.push(`That covers about ${duration(w.cover.h.total)} of my work, most of it editing.`);
      if (F > 3 && T === 1) lines.push(`If some drop out, the trip and setup are shared by fewer: with ${F - 2} it would be ${money(fewer(job, door, data, w, p.hour, F - 2))} a session.`);
      lines.push(`You can pay it as one bill, or each can pay me. ${pay}`);
      lines.push(job.where === 'theirs' ? 'Send me the date and place and I will set the order.' : 'Send me the date and I will set the order.');
      return lines.join(' ');
    }
    if (near) {
      const who = job.payer === 'relative' ? 'family' : 'a friend';
      if (price === 0) lines.push(`${greet(name)} no charge, these are my gift to you.`);
      else if (job.extra && price <= job.extra) lines.push(`${greet(name)} just the ${money(price)} for ${job.extraFor}, which I pay to book. My time is a gift.`);
      else {
        lines.push(`${greet(name)} ${money(price)}${where ? ` for an hour ${where}` : ''}.${extraWords(job, price)}`);
        if (job.usual && price < w.floor) lines.push(`That is less than I charge clients, because you are ${who}.`);
        else if (stageOf(job.shoots) === 'none') lines.push('That covers my time, most of it editing afterwards.');
      }
      lines.push(`You get ${pr.join(', ')}.${moreWords(job, door, data, w)}${secondWords(job, door, w)}`);
      if (price > 0) lines.push(pay.replace('You can pay', 'Pay').replace(', in cash or by a payment app', ', cash or app is fine'));
      lines.push(datesAsk(job));
      return lines.join(' ');
    }
    lines.push(`${greet(name)} thanks for asking.`);
    lines.push(`A ${length(job.minutes)} ${kind} session${where ? ` ${where}` : ''} is ${money(price)}.${extraWords(job, price)}`);
    lines.push(`That includes ${pr.join(', ')}.${moreWords(job, door, data, w)}`);
    if (job.away && job.where !== 'booked') lines.push(`Travel ${job.where === 'home' ? 'to you' : `to a place about ${travelWords(job)}`} is included.`);
    if (w.second) lines.push(secondWords(job, door, w).trim());
    lines.push(pay, `If that works, ${low(datesAsk(job))}`);
    return lines.join(' ');
  }

  const travelWords = job => (!job.away ? '' : job.awayUnit === 'mi' ? `${job.away} miles away` : job.awayUnit === 'hr' ? `${job.away} ${job.away === 1 ? 'hour' : 'hours'} away` : `${job.away} minutes away`);

  // An invoice a budget office can file: who from and to, a number and date, when, the lines, how to pay.
  function invoice(job, door, data, w, inv = {}) {
    const gift = w.total <= 0;
    const value = gift ? w.floor * w.F : w.total;
    const p = parts(job, door, data, w, value);
    const lines = p.list.map(x => ({text: x.text, amount: x.amount}));
    if (gift) lines.push({text: 'Given free', amount: -value});
    const d = new Date();
    const date = inv.date || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return {
      number: inv.number || `${date.replace(/-/g, '')}-1`, date,
      from: inv.from || '', to: inv.to || '', dates: inv.dates || '', payTo: inv.payTo || '',
      title: `${cap(door.kinds[job.kind].label)} photography${w.F > 1 ? `, ${plural(w.F, trips(job) > 1 ? 'shoot' : 'session')}` : ''}`,
      lines, total: Math.max(0, w.total),
      note: job.wasFree ? 'These photos were taken as a volunteer. This invoice shows the value of the work, as requested.' : '',
      due: door.pays.invoice
    };
  }

  function invoiceText(v) {
    const lines = [`INVOICE ${v.number}`, `Date: ${v.date}`];
    if (v.from) lines.push(`From: ${v.from}`);
    if (v.to) lines.push(`To: ${v.to}`);
    lines.push(`For: ${v.title}${v.dates ? `, ${v.dates}` : ''}`, '');
    for (const x of v.lines) lines.push(`${x.text}: ${money(x.amount)}`);
    lines.push(`Total due: ${money(v.total)}`, '');
    if (v.note) lines.push(v.note);
    lines.push(v.due);
    if (v.payTo) lines.push(`Pay to: ${v.payTo}`);
    return lines.join('\n');
  }

  // The answer to "can you do it for less": a named amount if they gave one, else one part taken out.
  function pushback(job, door, data, w, t, name = '', asked = null) {
    const each = w.F > 1 ? ' a session' : '';
    const hold = `${greet(name)} I understand. I cannot do the same work for less, because the price is the hours it takes.`;
    if (asked) {
      const o = options(job, door, data, w.s, parts(job, door, data, w).hour, asked);
      if (!o.fits.length) return `${hold} For ${money(asked)}${each} there is not a session I can do well. The least I can do is ${lengthWords(shorter(job.minutes))} with 5 edited photos for ${money(o.least)}${each}.`;
      const ways = o.fits.map(f => `${lengthWords(f.minutes)} with ${f.photos} edited photos`);
      const also = t && t.price > asked ? ` Or ${low(t.text)} would be ${money(t.price)}${each}.` : '';
      return `${hold} For ${money(asked)}${each} I can do ${ways.join(', or ')}.${also} Would ${ways.length > 1 || also ? 'one of those' : 'that'} work?`;
    }
    if (!t) return `${hold} If it does not fit this time, I would be glad to do it another time.`;
    const total = w.F > 1 ? ` (${money(t.price * w.F)} for all ${w.F})` : '';
    return `${hold} I can take something out: ${low(t.text)} would be ${money(t.price)}${each}${total}. Would that work?`;
  }

  // A price list from rows of length, photos and price, ready to send to everyone who asked.
  function priceList(title, rows, job, door, data, w) {
    const pr = promises(job, door);
    const lines = ['Thanks for asking. Here are my prices.', '', title];
    for (const r of rows) lines.push(`${lengthWords(r.minutes)}, ${r.photos} edited photos: ${money(r.price)}`);
    lines.push('');
    lines.push(`Photos arrive ${pr[1]}, ${pr[2]}.${moreWords(job, door, data, w)}`);
    if (job.away && job.where !== 'booked') lines.push(`Travel ${job.where === 'home' ? 'to your home' : `to a place about ${travelWords(job)}`} is included.`);
    lines.push(door.pays[job.pay]);
    lines.push(`To book, ${low(datesAsk(job))}`);
    return lines.join('\n');
  }

  globalThis.Charge = {doors, round5, ceil5, floor5, money, cents, plural, duration, length, lengthWords, stageOf, settings, trip, trips, hours, cash, band, at, hourFor, usualJob, isUsualJob, before, grow, rushRule, amountEach, work, secondSession, buys, options, shorter, parts, outcome, extraEach, fewer, market, standing, quarter, trims, closeChoices, promises, message, invoice, invoiceText, pushback, priceList};
})();
