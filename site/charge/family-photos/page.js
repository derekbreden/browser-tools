(() => {
  'use strict';
  const C = globalThis.Charge, D = globalThis.ChargeData;
  const door = C.doors['family-photos'];
  const $ = id => document.getElementById(id);
  const {money, duration} = C;

  const JOB_KEYS = {state: 'st', minutes: 'm', photos: 'ph', people: 'pe', miles: 'mi', shoots: 'sh', weeks: 'wk', who: 'w'};
  const SET_KEYS = {prep: 'pr', setup: 'su', person: 'pp', mph: 'mph', sort: 'so', edit: 'ed', deliver: 'de', gear: 'ge', friend: 'fr', prints: 'pc', printEach: 'pe1', usage: 'u'};
  const MINI_KEYS = {sessions: 'ms', minutes: 'mm', photos: 'mp'};

  const state = {job: {...door.job}, set: {}, mini: {...door.mini}, place: null, chosen: null};

  // ---- link ----
  function readLink() {
    const q = new URLSearchParams(location.hash.slice(1));
    const num = v => (v !== null && v !== '' && isFinite(+v) ? +v : undefined);
    for (const [k, short] of Object.entries(JOB_KEYS)) {
      const v = q.get(short);
      if (v === null) continue;
      if (k === 'state') { if (D.wages[door.occupation][v]) state.job.state = v; }
      else if (k === 'who') { if (v === 'known' || v === 'stranger') state.job.who = v; }
      else if (num(v) !== undefined) state.job[k] = num(v);
    }
    for (const [k, short] of Object.entries(SET_KEYS)) {
      const v = q.get(short);
      if (v === null) continue;
      if (k === 'usage') { if (door.usage[v]) state.set.usage = v; }
      else if (num(v) !== undefined) state.set[k] = num(v);
    }
    for (const [k, short] of Object.entries(MINI_KEYS)) if (num(q.get(short)) !== undefined) state.mini[k] = num(q.get(short));
    if (C.PLACES.includes(q.get('pl'))) state.place = q.get('pl');
    if (num(q.get('price')) !== undefined) state.chosen = num(q.get('price'));
  }

  function writeLink() {
    const q = new URLSearchParams();
    for (const [k, short] of Object.entries(JOB_KEYS)) if (state.job[k] !== door.job[k]) q.set(short, state.job[k]);
    const base = C.settings(door);
    for (const [k, short] of Object.entries(SET_KEYS)) if (state.set[k] !== undefined && state.set[k] !== base[k]) q.set(short, state.set[k]);
    for (const [k, short] of Object.entries(MINI_KEYS)) if (state.mini[k] !== door.mini[k]) q.set(short, state.mini[k]);
    if (state.place) q.set('pl', state.place);
    if (state.chosen !== null) q.set('price', state.chosen);
    const hash = q.toString();
    try { history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search); }
    catch { /* some file:// pages refuse; the copy button still builds the link */ }
    return hash;
  }

  function linkText() {
    const hash = writeLink();
    return location.href.split('#')[0] + (hash ? '#' + hash : '');
  }

  // ---- build the inputs that come from the door table ----
  function buildFields() {
    const states = D.wages[door.occupation];
    const sel = $('state');
    const order = Object.keys(states).filter(k => k !== 'US').sort((a, b) => states[a].name.localeCompare(states[b].name));
    sel.append(new Option('Somewhere in the United States', 'US'));
    for (const k of order) sel.append(new Option(states[k].name, k));

    const box = $('hidden-fields');
    const rows = [...Object.entries(door.hours), ...Object.entries(door.costs)];
    rows.push(['friend', {value: door.friend.value, unit: '%', label: 'Discount for someone you know', note: door.friend.note}]);
    for (const [k, h] of rows) {
      const label = document.createElement('label');
      label.className = 'field';
      const id = 'set-' + k;
      const pre = h.unit === '$' ? '<b>$</b>' : '';
      const post = h.unit === '$' ? '' : `<i>${h.unit}</i>`;
      label.innerHTML = `<span></span><span class="unit">${pre}<input type="number" id="${id}" data-set="${k}" min="0" step="${k === 'mph' ? 5 : 1}" inputmode="numeric">${post}</span><small></small>`;
      label.querySelector('span').textContent = h.label;
      label.querySelector('small').textContent = h.note;
      box.append(label);
    }
    $('note-prints').textContent = door.prints.note;
    $('note-usage').textContent = door.usageNote;
    $('mini-note').textContent = 'Each session counts its own planning, sorting, editing and delivery. Travel and setup are shared across the day. Take-home is after travel, gear and self-employment tax, before income tax.';
    $('path-note').textContent = door.ladderNote;
  }

  function fillInputs() {
    const s = C.settings(door, state.set);
    for (const el of document.querySelectorAll('[data-key]')) el.value = el.dataset.key in state.job ? state.job[el.dataset.key] : s[el.dataset.key];
    for (const el of document.querySelectorAll('[data-set]')) el.value = s[el.dataset.set];
    for (const el of document.querySelectorAll('[data-mini]')) el.value = state.mini[el.dataset.mini];
    for (const r of document.querySelectorAll('input[name=who]')) r.checked = r.value === state.job.who;
    for (const r of document.querySelectorAll('input[name=usage]')) r.checked = r.value === s.usage;
  }

  // ---- render ----
  const STANDING = {
    below: 'less than what 3 in 4 employed photographers in {place} earn',
    lower: 'more than the lowest-paid quarter of employed photographers in {place}, less than the middle',
    upper: 'more than half of employed photographers in {place} earn',
    above: 'more than 3 in 4 employed photographers in {place} earn'
  };

  const PLACE_SAYS = {
    careful: 'Careful: priced like the lower quarter of photographers’ pay. Right while you are still learning.',
    typical: 'Typical: priced like the middle of photographers’ pay. Right once your photos look reliably good.',
    confident: 'Confident: priced like the upper quarter. Right when people come to you because of your work.'
  };

  function li(text, amount) {
    const item = document.createElement('li');
    const a = document.createElement('span'), b = document.createElement('b');
    a.textContent = text; b.textContent = amount;
    item.append(a, b);
    return item;
  }

  function render() {
    const s = C.settings(door, state.set);
    const job = state.job;
    const autoPlace = C.placeFor(job.shoots, door);
    const place = state.place || autoPlace;
    const p = C.price(job, door, D, s, place);
    const where = p.band.name;
    const chosen = state.chosen !== null ? state.chosen : p.suggested;
    const o = C.outcome(chosen, p, D);
    const friend = C.friendPrice(chosen, s);
    const of = C.outcome(friend, p, D);
    const ask = job.who === 'known' ? friend : chosen;

    $('lede').textContent = `A ${C.length(job.minutes)} session with ${job.photos} edited photos${job.state === 'US' ? '' : ' in ' + where}: ${money(chosen)}, or ${money(friend)} for someone you know. That pays ${money(o.perHour)} for each hour of real work.`;
    $('price').textContent = money(chosen);
    $('friend').textContent = money(friend);
    $('friend-gives').textContent = chosen > friend ? `${money(chosen - friend)} off. Pays ${money(of.perHour)} an hour.` : 'No discount';
    $('for-known').classList.toggle('on', job.who === 'known');
    $('for-stranger').classList.toggle('on', job.who !== 'known');

    const parts = $('parts');
    parts.replaceChildren(...p.parts.map(x => li(x.text, money(x.amount))));
    if (chosen !== p.suggested) parts.append(li(chosen > p.suggested ? 'Your price is above the suggested' : 'Your price is below the suggested', (chosen > p.suggested ? '+' : '−') + money(Math.abs(chosen - p.suggested))));
    $('perhour').innerHTML = '';
    const ph = document.createElement('span');
    ph.textContent = `Pays you ${money(o.perHour)} for each real hour (${duration(p.hours.total)} in all), after travel and gear. About ${money(o.keepPerHour)} after self-employment tax.`;
    $('perhour').append(ph);

    for (const pl of C.PLACES) {
      const r = document.querySelector(`input[name=place][value=${pl}]`);
      r.checked = pl === place;
      $('rate-' + pl).textContent = `${C.cents(p.band[C.PERCENTILE[pl]] * p.factor)}/h`;
    }
    $('place-says').textContent = PLACE_SAYS[place] + (state.place && state.place !== autoPlace ? '' : ` Picked from your ${job.shoots} paid ${job.shoots === 1 ? 'shoot' : 'shoots'}.`);

    const dial = $('dial');
    dial.max = Math.max(600, round5(p.suggested * 3));
    dial.min = 25;
    dial.value = chosen;
    $('dial-value').textContent = money(chosen);
    dial.setAttribute('aria-valuetext', money(chosen));
    $('dial-says').textContent = chosen < p.cash
      ? `At ${money(chosen)} you lose money: travel and gear alone cost ${money(p.cash)}.`
      : `At ${money(chosen)} you make ${money(o.perHour)} an hour, ${STANDING[o.standing].replace('{place}', where)}.`;
    $('dial-reset').hidden = state.chosen === null;
    $('dial-reset').textContent = `Back to the suggested ${money(p.suggested)}`;

    $('dock-price').textContent = money(ask);
    $('dock-hour').textContent = `${job.who === 'known' ? 'Someone you know' : 'Usual price'}, ${money(job.who === 'known' ? of.perHour : o.perHour)} an hour`;

    renderPath(job, s, p);
    renderShape(job, s, place, chosen, p);
    renderMini(job, s, place);
    renderWords(job, s, place, chosen, friend);
    renderHow(job, s, p, chosen);
    writeLink();
  }

  const round5 = x => Math.round(x / 5) * 5;

  function renderPath(job, s, p) {
    const list = $('path');
    const items = door.ladder.map((step, i) => {
      const next = door.ladder[i + 1];
      const q = C.price(job, door, D, s, step.place);
      const range = next ? (step.from === 0 ? `Your first ${next.from - 1} paid shoots` : `Shoots ${step.from} to ${next.from - 1}`) : `From shoot ${step.from} on`;
      const item = document.createElement('li');
      const here = job.shoots >= step.from && (!next || job.shoots < next.from);
      if (here) item.className = 'here';
      item.innerHTML = '<span></span><b></b><small></small>';
      item.children[0].textContent = range;
      item.children[1].textContent = money(q.suggested);
      item.children[2].textContent = `${step.place[0].toUpperCase() + step.place.slice(1)}, ${C.cents(q.rate)} an hour`;
      if (here) item.setAttribute('aria-current', 'step');
      return item;
    });
    list.replaceChildren(...items);
    const next = door.ladder.find(st => st.from > job.shoots);
    const now = C.price(job, door, D, s, C.placeFor(job.shoots, door)).suggested;
    const done = `You have done ${job.shoots} paid ${job.shoots === 1 ? 'shoot' : 'shoots'}.`;
    $('path-says').textContent = next
      ? `${done} Charge ${money(now)} now. From your ${ordinal(next.from)} paid shoot, quote new clients ${money(C.price(job, door, D, s, next.place).suggested)}. Anyone already booked keeps the price you gave them.`
      : `${done} That is enough to charge the confident price, ${money(now)}. Past that, raise it when you are booked more than you want to be.`;
  }

  const ordinal = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');

  function renderShape(job, s, place, chosen, base) {
    const offset = chosen - base.suggested;
    const rows = [];
    const at = (label, j, ss) => {
      const q = C.price(j, door, D, ss, place);
      const amount = Math.max(5, q.suggested + offset);
      rows.push([label, amount, C.outcome(amount, q, D).perHour, amount - chosen]);
    };
    rows.push(['As you set it', chosen, C.outcome(chosen, base, D).perHour, 0]);
    at(`${job.people + 4} people instead of ${job.people}`, {...job, people: job.people + 4}, s);
    at(`${job.people + 10} people, an extended family`, {...job, people: job.people + 10}, s);
    at(`${Math.max(25, job.miles * 3)} miles away`, {...job, miles: Math.max(25, job.miles * 3)}, s);
    if (s.prints === 0) at(`Add ${door.prints.count} prints`, job, {...s, prints: door.prints.count});
    else at('Digital files only', job, {...s, prints: 0});
    if (s.usage !== 'business') at('A small business uses them', job, {...s, usage: 'business'});
    if (s.usage !== 'ads') at('A business runs them in ads', job, {...s, usage: 'ads'});
    if (s.usage !== 'personal') at('Family use only', job, {...s, usage: 'personal'});
    $('shape').replaceChildren(...rows.map(([label, amount, hour, diff]) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th'); th.scope = 'row'; th.textContent = label;
      const a = document.createElement('td'); a.textContent = money(amount);
      if (diff) { const d = document.createElement('small'); d.textContent = ` ${diff > 0 ? '+' : '−'}${money(Math.abs(diff))}`; a.append(d); }
      const h = document.createElement('td'); h.textContent = money(hour);
      tr.append(th, a, h);
      return tr;
    }));
  }

  function renderMini(job, s, place) {
    const m = C.miniDay(job, door, D, s, place, {...door.mini, ...state.mini});
    const out = [
      ['Each session', money(m.perSession)],
      ['The day brings in', `${money(m.total)} from ${state.mini.sessions} ${state.mini.sessions === 1 ? 'family' : 'families'}`],
      ['Time on site', duration(m.onSite)],
      ['Real hours, editing included', duration(m.hours)],
      ['The day’s take-home', `${money(m.keep)}, ${money(m.keep / m.hours)} an hour`]
    ];
    $('mini-out').replaceChildren(...out.flatMap(([k, v]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v;
      return [dt, dd];
    }));
  }

  function renderWords(job, s, place, chosen, friend) {
    const name = $('name').value.trim();
    const amount = job.who === 'known' ? friend : chosen;
    $('message').textContent = C.message({job, amount, regular: chosen, door, s, name});
    const list = C.tiers(job, door, D, s, place);
    const offset = chosen - C.price(job, door, D, s, place).suggested;
    for (const t of list) t.price = Math.max(5, t.price + offset);
    $('list').textContent = C.priceList(list, job, door, s);
  }

  function renderHow(job, s, p, chosen) {
    const b = p.band;
    const wage = p.wage;
    const steps = [];
    const placeWord = {careful: 'lower quarter (25th percentile)', typical: 'middle (median)', confident: 'upper quarter (75th percentile)'}[p.place];
    steps.push(b.scaled
      ? `The survey publishes no photographer wages for ${b.name}, so the national ${placeWord} hourly wage is scaled by ${b.name}’s price level (${b.rpp.toFixed(1)} against 100 for the country): ${C.cents(wage)} an hour.`
      : `Employed photographers in ${b.name} earn ${C.cents(wage)} an hour at the ${placeWord}. Their range: ${C.cents(b.p25)}, ${C.cents(b.p50)}, ${C.cents(b.p75)}.`);
    steps.push(`Working for yourself you pay both halves of Social Security and Medicare: ${(D.tax.seRate * 100).toFixed(1)}% on ${(D.tax.seBase * 100).toFixed(2)}% of earnings. To keep what an employee keeps: ${C.cents(wage)} × ${p.factor.toFixed(4)} = ${C.cents(p.rate)} an hour.`);
    const h = p.hours;
    steps.push(`Real hours: ${duration(h.onSite)} on site, ${duration(h.drive)} driving, ${duration(h.sort)} sorting, ${duration(h.edit)} editing, ${duration(h.plan)} planning and delivering${h.prints ? `, ${duration(h.prints)} on prints` : ''}. ${duration(h.total)} × ${C.cents(p.rate)} = ${money(h.total * p.rate)}.`);
    const extra = [];
    if (job.miles > 0) extra.push(`${money(p.mileage)} for ${job.miles * 2} miles at the IRS rate of ${Math.round(D.mileage * 100)} cents a mile`);
    extra.push(`${money(s.gear)} gear wear`);
    if (s.prints) extra.push(`${money(s.prints * s.printEach)} for prints`);
    steps.push(`Plus costs: ${extra.join(', ')}.`);
    const share = door.usage[s.usage].share;
    if (share) steps.push(`Plus the right to use them: ${share}% of the making (session, editing, planning), ${money(p.makingTotal * share / 100)}.`);
    steps.push(`Rounded to the nearest $5: ${money(p.suggested)}.${chosen !== p.suggested ? ` You moved it to ${money(chosen)}.` : ''}`);
    $('sum').replaceChildren(...steps.map(t => { const x = document.createElement('li'); x.textContent = t; return x; }));

    const src = $('sources');
    src.replaceChildren(...Object.values(D.sources).map(x => {
      const item = document.createElement('li');
      const a = document.createElement('a'); a.href = x.url; a.textContent = x.label; a.rel = 'noreferrer';
      item.append(a, document.createTextNode(`. Read ${readable(x.read)}.`));
      return item;
    }));
    $('next-tax').textContent = `Once what you earn working for yourself reaches $${D.tax.seFloor} in a year, you owe self-employment tax on it (IRS, read ${readable(D.read)}). This job alone sets aside about ${money(C.outcome(chosen, p, D).seTax)}.`;
  }

  function readable(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`;
  }

  // ---- events ----
  function onInput(e) {
    const el = e.target;
    if (el.name === 'place') { state.place = el.value === C.placeFor(state.job.shoots, door) ? null : el.value; state.chosen = null; }
    else if (el.name === 'who') state.job.who = el.value;
    else if (el.name === 'usage') { state.set.usage = el.value; state.chosen = null; }
    else if (el.id === 'dial') state.chosen = +el.value;
    else if (el.id === 'name') { /* message only */ }
    else if (el.id === 'state') { state.job.state = el.value; state.chosen = null; }
    else if (el.type === 'number') {
      if (el.value === '' || !isFinite(+el.value)) return;
      const v = Math.max(+el.min || 0, Math.min(el.max ? +el.max : Infinity, +el.value));
      if (el.dataset.key) {
        if (el.dataset.key in state.job) state.job[el.dataset.key] = v; else state.set[el.dataset.key] = v;
      } else if (el.dataset.set) state.set[el.dataset.set] = v;
      else if (el.dataset.mini) state.mini[el.dataset.mini] = v;
      if (!el.dataset.mini) state.chosen = null;
    } else return;
    render();
  }

  async function copy(text, status, done) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.append(t); t.select();
      const ok = document.execCommand('copy');
      t.remove();
      if (!ok) { $(status).textContent = 'Copying is blocked here. Select the text and copy it by hand.'; return; }
    }
    $(status).textContent = done;
    setTimeout(() => { $(status).textContent = ''; }, 2500);
  }

  function save() {
    const blob = new Blob([$('list').textContent + '\n'], {type: 'text/plain'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'family-photo-prices.txt';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('list-status').textContent = 'Saved';
  }

  function dock() {
    const d = $('dock');
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(([e]) => d.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0)).observe($('perhour'));
  }

  readLink();
  buildFields();
  fillInputs();
  document.querySelector('main').addEventListener('input', onInput);
  document.querySelector('main').addEventListener('change', e => { if (e.target.type === 'number') fillInputs(); });
  $('dock-up').addEventListener('click', () => $('answer').scrollIntoView({behavior: 'smooth'}));
  $('dial-reset').addEventListener('click', () => { state.chosen = null; render(); $('dial').focus(); });
  $('copy-message').addEventListener('click', () => copy($('message').textContent, 'message-status', 'Copied. Paste it into your text.'));
  $('copy-list').addEventListener('click', () => copy($('list').textContent, 'list-status', 'Copied'));
  $('save-list').addEventListener('click', save);
  $('copy-link').addEventListener('click', () => copy(linkText(), 'link-status', 'Link copied'));
  window.addEventListener('hashchange', () => {
    if (!location.hash.includes('=')) return; state.set = {}; state.job = {...door.job}; state.mini = {...door.mini}; state.place = null; state.chosen = null; readLink(); fillInputs(); render(); });
  render();
  dock();
})();
