(() => {
  'use strict';
  const C = globalThis.Charge, D = globalThis.ChargeData, R = globalThis.ChargeRates;
  const door = C.doors['family-photos'];
  const $ = id => document.getElementById(id);
  const {money, cents, duration, lengthWords, plural} = C;
  const STORE = 'charge.family-photos';

  const KEYS = {state: 'st', amountHigh: 'ah', currency: 'cu', shoots: 'sh', skill: 'sk', extraKind: 'xk', extraSpread: 'xs', places: 'pl', between: 'bt', onClock: 'oc', rain: 'rn', secondWhere: 'sw', secondExtra: 'sx', payer: 'py', use: 'u', trips: 'tr', where: 'wh', amountIs: 'ai', wasFree: 'wf', second: 'sc', secondMinutes: 's1', secondPhotos: 's2', deliver: 'dv', offerMore: 'om', insists: 'in', kind: 'kd', families: 'f', people: 'pe', minutes: 'm', photos: 'ph',
    away: 'aw', awayUnit: 'au', drives: 'dr', extra: 'ex', extraFor: 'ef', stand: 'sd', amount: 'am', price: 'pr',
    usual: 'us', usualMinutes: 'um', usualPhotos: 'up', hour: 'hr', editHours: 'eh',
    addMinutes: 'a1', addPhotos: 'a2', addPeople: 'a3', addFamilies: 'a4', rushDays: 'rd', rushCount: 'rc', rushFee: 'rf',
    often: 'of', oftenUnit: 'ou', weeks: 'wk', pay: 'pa'};
  const TEXT = new Set(['state', 'payer', 'kind', 'awayUnit', 'stand', 'oftenUnit', 'pay', 'extraFor', 'use', 'trips', 'where', 'amountIs', 'second', 'deliver', 'skill', 'extraKind', 'secondWhere', 'currency']);
  const BOOL = new Set(['insists', 'drives', 'wasFree', 'offerMore', 'onClock', 'rain']);
  const NULLABLE = new Set(['amountHigh', 'amount', 'price', 'usual', 'hour', 'editHours', 'extra', 'rushDays', 'rushFee', 'secondExtra']);
  const SECOND = {none: 'nothing else', ...Object.fromEntries(Object.entries(door.kinds).filter(([k]) => k !== 'familySenior').map(([k, x]) => [k, `a ${x.label} session later`]))};
  const CHOICES = {skill: door.skills, extraKind: door.extraKinds, secondWhere: door.wheres, payer: door.payers, kind: door.kinds, stand: door.stands, pay: door.payLabels, where: door.wheres, deliver: door.delivers, second: SECOND,
    use: {own: 1, business: 1}, trips: {one: 1, separate: 1}, amountIs: {each: 1, all: 1}};
  const VALID = {currency: v => v.length <= 3, state: v => v === 'XX' || D.wages['27-4021'][v], awayUnit: v => ['min', 'mi', 'hr'].includes(v), oftenUnit: v => ['once', 'month', 'week'].includes(v), extraFor: v => v.length <= 40};

  let state = fresh();
  function fresh() { return {job: {...door.job}, set: {}, rows: null, title: null, trim: null, asked: null}; }
  // Names on an invoice stay in this browser only, never in a link.
  let inv = {};

  // ---- the link and this browser hold the numbers, and nothing else does ----
  function encode(st) {
    const q = new URLSearchParams();
    for (const [k, short] of Object.entries(KEYS)) {
      const v = st.job[k], d = door.job[k];
      if (v === d) continue;
      q.set(short, BOOL.has(k) ? (v ? '1' : '0') : v === null ? '' : v);
    }
    for (const k in st.set) if (st.set[k] !== (door.time[k] || door.costs[k]).value) q.set('t.' + k, st.set[k]);
    if (st.rows) q.set('r', st.rows.map(r => [r.minutes, r.photos, r.price ?? ''].join('.')).join(','));
    if (st.title) q.set('ti', st.title);
    return q.toString();
  }

  function decode(hash) {
    const st = fresh();
    const q = new URLSearchParams(hash.replace(/^#/, ''));
    const num = v => (v !== null && v !== '' && isFinite(+v) ? +v : undefined);
    for (const [k, short] of Object.entries(KEYS)) {
      if (!q.has(short)) continue;
      const v = q.get(short);
      if (BOOL.has(k)) st.job[k] = v === '1';
      else if (TEXT.has(k)) { if (VALID[k] ? VALID[k](v) : CHOICES[k][v]) st.job[k] = v; }
      else if (NULLABLE.has(k) && v === '') st.job[k] = null;
      else if (num(v) !== undefined) st.job[k] = num(v);
    }
    if (q.has('sg') && !q.has('sh')) st.job.shoots = {none: 0, few: 3, years: 60}[q.get('sg')] ?? st.job.shoots;
    if (q.get('py') === 'business') { st.job.payer = 'group'; st.job.use = 'business'; }
    for (const [key, v] of q) if (key.startsWith('t.') && (door.time[key.slice(2)] || door.costs[key.slice(2)]) && num(v) !== undefined) st.set[key.slice(2)] = num(v);
    if (q.get('r')) st.rows = q.get('r').split(',').map(x => x.split('.')).filter(x => num(x[0]) && num(x[1]))
      .map(([m, p, pr]) => ({minutes: +m, photos: +p, price: num(pr) ?? null}));
    if (q.get('ti')) st.title = q.get('ti');
    return st;
  }

  const link = st => location.href.split('#')[0] + '#' + encode(st);

  // Every open job is kept in this browser, each with the name it is for. Storage may be missing or refuse;
  // then the page still works and the link still holds the job.
  const store = {
    load() {
      let raw = null;
      try { raw = localStorage.getItem(STORE); } catch { return {cur: 0, list: []}; }
      if (!raw) return {cur: 0, list: []};
      try { const v = JSON.parse(raw); if (v && Array.isArray(v.list)) return v; } catch { /* an older single job */ }
      return {cur: 0, list: [{hash: raw, name: ''}]};
    },
    save(v) { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch { /* not kept */ } }
  };
  let jobs = {cur: 0, list: []};
  // What the job came to when it was opened, so a change shows as its own part.
  let since = null;
  const work = () => C.work(state.job, door, D, R, state.set);

  function keep() {
    const hash = encode(state);
    try { history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search); }
    catch { /* a page opened from disk may refuse; the copy button still builds the link */ }
    if (!jobs.list.length) jobs.list.push({hash: '', name: ''});
    jobs.list[jobs.cur] = {hash, name: $('name').value.trim().slice(0, 40)};
    store.save(jobs);
    renderJobs();
  }

  function jobLabel(j, i) {
    if (j.name) return j.name;
    const st = decode(j.hash);
    return `Job ${i + 1}: ${door.kinds[st.job.kind].label}, ${money(C.work(st.job, door, D, R, st.set).price)}`;
  }

  function renderJobs() {
    const pick = $('job-pick');
    $('jobs').hidden = jobs.list.length < 2;
    if (jobs.list.length < 2) return;
    const opts = jobs.list.map((j, i) => { const o = new Option(jobLabel(j, i), i); o.selected = i === jobs.cur; return o; });
    if (pick !== document.activeElement) pick.replaceChildren(...opts);
  }

  function openJob(i) {
    jobs.cur = i;
    const j = jobs.list[i];
    state = decode(j.hash);
    $('name').value = j.name || '';
    since = null;
    render();
    since = {total: work().total, job: {...state.job}};
    render();
    window.scrollTo(0, 0);
  }

  // ---- inputs ----
  function buildFields() {
    const states = D.wages['27-4021'];
    const sel = $('state');
    sel.append(new Option('the United States', 'US'));
    sel.append(new Option('outside the United States', 'XX'));
    for (const k of Object.keys(states).filter(k => k !== 'US').sort((a, b) => states[a].name.localeCompare(states[b].name))) sel.append(new Option(states[k].name, k));
    for (const [k, list] of Object.entries(CHOICES)) for (const [v, x] of Object.entries(list)) {
      if (typeof x === 'number') continue;
      const label = typeof x === 'string' ? x : x.label;
      $(k).append(new Option(k === 'payer' ? label.charAt(0).toUpperCase() + label.slice(1) : label, v));
    }
    const box = $('time-fields');
    for (const [k, t] of [...Object.entries(door.time), ...Object.entries(door.costs)]) {
      const label = document.createElement('label');
      label.className = 'field';
      label.innerHTML = `<span></span><span class="unit">${t.unit === '$' ? '<b>$</b>' : ''}<input type="number" data-set="${k}" min="0" step="1" inputmode="numeric">${t.unit === '$' ? '' : `<i>${t.unit}</i>`}</span><small></small>`;
      label.querySelector('span').textContent = t.label;
      label.querySelector('small').textContent = t.rests || '';
      box.append(label);
    }
  }

  function fillInputs(w) {
    const s = C.settings(door, state.set);
    for (const el of document.querySelectorAll('[data-k]')) {
      if (el === document.activeElement) continue;
      const k = el.dataset.k, v = state.job[k];
      if (el.type === 'checkbox') el.checked = !!v;
      else if (BOOL.has(k)) el.value = v ? '1' : '0';
      else if (k === 'hour') el.value = v ?? Math.round(w.basis.hour * 100) / 100;
      else if (k === 'rushFee') el.value = v ?? (w.grew ? w.grew.rule : '');
      else if (k === 'amount') el.value = v == null ? '' : state.job.amountHigh ? `${v} to ${state.job.amountHigh}` : v;
      else el.value = v === null ? '' : v;
    }
    for (const el of document.querySelectorAll('[data-set]')) if (el !== document.activeElement) el.value = s[el.dataset.set];
    if ($('asked') !== document.activeElement) $('asked').value = state.asked ?? '';
    for (const x of document.querySelectorAll('[data-inv]')) if (x !== document.activeElement) x.value = inv[x.dataset.inv] || '';
  }

  // ---- render ----
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };

  // Redrawn buttons and boxes carry a data-focus key, so whatever had the cursor keeps it.
  function render() {
    const was = document.activeElement;
    const key = was && was !== document.body ? was.dataset.focus || (was.id ? '#' + was.id : null) : null;
    draw();
    const now = document.activeElement;
    if (key && (!now || now === document.body || !now.isConnected)) {
      const back = key.startsWith('#') ? document.getElementById(key.slice(1)) : document.querySelector(`[data-focus="${CSS.escape(key)}"]`);
      if (back) back.focus({preventScroll: true});
    }
  }

  function draw() {
    const w = C.work(state.job, door, D, R, state.set);
    const job = w.job;
    const F = w.F;
    C.setSign(state.job.state === 'XX' ? (state.job.currency || '£') : '$');
    for (const x of document.querySelectorAll('.sign')) x.textContent = state.job.state === 'XX' ? (state.job.currency || '£') : '$';
    const o = C.outcome(w.total, w, D, job);
    $('loading').hidden = true;
    $('cur-wrap').hidden = state.job.state !== 'XX';
    $('skill-wrap').hidden = state.job.shoots > 0;
    summaries(state.job);
    const p = C.parts(job, door, D, w, w.total);
    const m = C.market(R, job, D);
    const near = door.payers[job.payer].near;
    const example = encode(state) === '';
    document.body.classList.toggle('several', F > 1);
    $('title').textContent = `What to charge for ${door.kinds[job.kind].title}`;

    $('example').textContent = example
      ? 'An example, not your answer yet: a client asks for a 1-hour family session. Change the words to your own job.'
      : 'Your job, as you told it. Change any word and every number follows.';
    $('families-word').textContent = F > 1 ? 'sessions' : 'session';
    $('free-wrap').hidden = job.stand !== 'done';
    $('second-detail').hidden = job.second === 'none';
    $('invoice-panel').hidden = job.stand !== 'done' || near;
    $('amount-wrap').hidden = !['mine', 'offer', 'grew'].includes(job.stand);
    $('grew-wrap').hidden = job.stand !== 'grew';
    $('insists-wrap').hidden = !near;
    $('usual-detail').hidden = !job.usual;
    $('between-wrap').hidden = (state.job.places || 1) < 2;
    $('spread-wrap').hidden = state.job.extraKind === 'fee' || (state.job.extraKind === 'gear' && state.job.payer === 'employer');
    $('clock-wrap').hidden = state.job.payer !== 'employer';
    $('often').hidden = job.oftenUnit === 'once';
    const im = m.own && m.images, mn = m.own && m.minutes;
    $('normal').hidden = !(im && mn);
    if (im && mn) $('normal').textContent = `What ${door.kinds[job.kind].label} session pages promise: most say ${mn.mid} minutes (${mn.n} pages give a length), and ${im.q1} to ${im.q3} edited photos, middle ${im.mid} (${im.n} pages give a count).`;
    fillInputs(w);

    renderAnswer(job, w, o, p, m);
    renderClose(job, w, m);
    $('close-line').hidden = $('close').hidden;
    if (!$('close').hidden) $('close-line').textContent = `${$('close-title').textContent} ${$('close-says').textContent.split(/(?<=[.?])\s/)[0]} The choices are under the message.`;
    renderWays(job, w, m, p);
    renderMarket(job, w, m);
    renderParts(job, w, p);
    renderMoves(job, w, m);
    renderWords(job, w, p);
    renderNext(job, w, o);
    renderSources();
    $('dock-price').textContent = `${money(w.price)}${F > 1 ? ' each' : ''}`;
    $('dock-hour').textContent = o.earned < 0 ? 'a loss' : `pays ${cents(w.hour)} an hour`;
    keep();
  }

  // Each line a person opens says what it holds now, so nothing assumed is out of sight.
  function summaries(j) {
    const F = Math.max(1, j.families);
    $('sum-shape').textContent = `${F > 1 ? `${F} sessions, ` : ''}${plural(j.people, 'person', 'people')}, about ${j.photos} edited photos`;
    $('sum-travel').textContent = j.away ? `${j.away} ${j.awayUnit === 'mi' ? 'miles' : j.awayUnit === 'hr' ? (j.away === 1 ? 'hour' : 'hours') : 'minutes'} away${j.drives ? '' : ', someone drives you'}${(j.places || 1) > 1 ? `, ${j.places} places` : ''}` : 'no travel';
    $('sum-costs').textContent = `${j.extra ? `${money(j.extra)} for ${j.extraFor}` : 'nothing extra'}${j.use === 'business' ? ', business use' : ''}`;
    $('sum-later').textContent = j.second === 'none' ? 'none' : `${door.kinds[j.second].label}, ${lengthWords(j.secondMinutes)}`;
    $('sum-usual').textContent = j.usual ? `${money(j.usual)} for ${lengthWords(j.usualMinutes)}` : 'none';
  }

  // One sentence on a number someone brought: what it is against.
  function against(job, w, m) {
    const lo = C.amountEach(job), hi = job.amountHigh && job.amountIs === 'all' && w.F > 1 ? job.amountHigh / w.F : job.amountHigh;
    const said = hi ? `${money(lo)} to ${money(hi)}` : money(lo);
    const bits = [`covering your time is ${money(w.floor)}`];
    if (job.state !== 'XX' && C.stage(job) !== 'years') bits.push(`people starting out say ${money(m.beginners.all.q1)} to ${money(m.beginners.all.q3)}`);
    const whole = m.own ? m.sixWhole.map(r => r.price) : [];
    const label = door.kinds[job.kind].label;
    if (whole.length) bits.push(`${whole.length === 1 ? `the one ${label} page` : `the ${whole.length} ${label} pages`} we read in ${m.place} ${whole.length === 1 ? 'asks' : 'ask'} ${money(Math.min(...whole))}${whole.length > 1 ? ` to ${money(Math.max(...whole))}` : ''}`);
    else if (m.own) bits.push(`${label} pages in all states ask ${money(m.all.q1)} to ${money(m.all.q3)} in the middle half`);
    const top = hi || lo;
    const low = whole.length ? Math.min(...whole) : m.own ? m.all.q1 : null;
    const verdict = lo < w.floor ? (hi && hi >= w.floor ? 'The low end is below what covers your time; the high end covers it.' : 'It is below what covers your time.')
      : low != null && top <= low ? 'It covers your time and stays under what established photographers ask, so it is fair for someone at your stage.'
      : low != null ? 'It covers your time and reaches what established photographers ask.'
      : 'It covers your time.';
    return `Your ${said}: ${bits.join('; ')}. ${verdict}`;
  }

  function renderAnswer(job, w, o, p, m) {
    const F = w.F, h = w.cover.h, c = w.cover.c;
    const typed = job.price != null;
    $('answer-title').textContent = encode(state) === '' ? 'Example: what to ask for this job' : job.stand === 'done' ? 'What to bill' : 'What to ask';
    if (document.activeElement !== $('price')) $('price').value = w.price;
    const grewRush = w.grew && w.grew.rushing && !typed;
    $('price-unit').textContent = grewRush && F > 1 ? `for each of the ${w.grew.rushing} who want it fast, ${money(w.total)} in all`
      : F > 1 ? `a session, ${money(w.total)} for all ${F}` : job.stand === 'done' ? 'for the work done' : '';
    const spent = [w.cover.use ? `${money(w.cover.use)} for business use (our guess, ${w.s.useShare}%)` : '', c.mileage > 0 ? `${money(c.mileage)} for gas and car wear` : '', c.gear > 0 ? `${money(c.gear)} camera wear` : '', c.extra ? `${money(c.extra)} for ${job.extraFor}` : ''].filter(Boolean);
    const shoot = F > 1 ? `${F} sessions of ${lengthWords(job.minutes)}` : `${lengthWords(job.minutes)} of shooting`;
    const work = `${shoot} is about ${duration(h.total)} of work: ${duration(h.onSite)} on site, ${duration(h.edit)} picking and editing ${F > 1 ? F + ' × ' : ''}${job.photos} photos, ${job.away ? `${duration(h.drive)} on the road, ` : ''}${duration(h.plan)} planning and delivering.`;
    let why;
    if (w.grew && !typed) {
      const g = w.grew;
      const bits = [];
      bits.push(g.covers
        ? `You agreed ${money(job.amount)}${g.wasF > 1 ? ' a session' : ''}, which pays ${cents(g.rate)} an hour for the work agreed.`
        : `You agreed ${money(job.amount)}${g.wasF > 1 ? ' a session' : ''}. That does not cover the ${money(g.costs)} the job costs you, so it pays nothing for your time.`);
      if (!g.grown && !g.rushing) bits.push('Nothing has changed yet: say what was added or how soon they want the photos.');
      if (g.grown) bits.push(`What changed adds ${duration(g.added)} of work: ${money(g.change)} more at ${g.covers ? 'that same rate' : `your hour, ${cents(g.useRate)}`}, ${money(g.base)} in all. The parts below show the job as it is now.`);
      if (g.rushing) bits.push(`The rush is ${money(g.fee)}${F > 1 ? ' for each who wants it' : ''}.`);
      why = bits.join(' ');
    } else if (w.offer && !typed) {
      const ph = (w.offer.amount * F - c.total) / h.total;
      why = `${against(state.job, w, m)} ` + (w.offer.covers
        ? `Their ${money(w.offer.amount)} pays you ${cents(ph)} an hour${c.total > 0 ? ' after costs' : ''}. ${work} It covers your time, so you can say yes.`
        : `Their ${money(w.offer.amount)} pays you ${cents(Math.max(0, ph))} an hour${c.total > 0 ? ' after costs' : ''}. ${work} Covering it takes ${money(w.floor)}.${w.offer.buys ? ` For ${money(w.offer.amount)} you could fairly do ${lengthWords(w.offer.buys.minutes)} with ${w.offer.buys.photos} photos.` : ''}`);
    } else if (job.stand === 'mine' && job.amount && !typed) {
      why = `${against(state.job, w, m)} ${work} ${money(w.price)}${F > 1 ? ' a session' : ''} pays you ${cents(w.hour)} an hour${c.total > 0 ? ` after ${money(c.total)} of costs` : ''}.${state.job.amountHigh ? ` The message uses ${money(w.price)}; type the other end in the price box to use it instead.` : ''}`;
    } else if ((job.stand === 'mine' && job.amount) || typed) {
      why = w.price === 0 ? `A gift: ${duration(h.total)} of your time${c.total ? ` and ${money(c.total)} you spend` : ''}.`
        : `${work} Your ${money(w.price)}${F > 1 ? ' a session' : ''} pays you ${cents(w.hour)} an hour${c.total > 0 ? ` after ${money(c.total)} of costs` : ''}. Covering your time at ${cents(w.basis.hour)} would be ${money(w.floor)}.`;
    } else if (w.inLine && w.price === w.inLine.price && w.inLine.price > w.floor) {
      why = w.inLine.from === 'usual'
        ? `In line with your own price: pages that list a mini session ask a middle ${money(R.published.mini.mid)} against ${money(R.published.all.mid)} for a full one, so ${Math.round(w.inLine.ratio * 100)}% of your ${money(job.usual)} is ${money(w.inLine.price)}. ${work} It pays ${cents(w.hour)} an hour; covering your time would be ${money(w.floor)}.`
        : `The middle published mini session price, ${money(R.published.mini.mid)} (${R.published.mini.n} pages). ${work} It pays ${cents(w.hour)} an hour.`;
    } else if (w.employer && w.employer.onClock && !typed) {
      why = `${work} On work time your employer is already paying for those hours, so there is nothing to charge${w.employer.costs ? ` beyond ${money(w.employer.costs)} for ${job.extraFor}` : ''}. If the editing has to be after hours: ${money(w.employer.afterHours)} for ${duration(h.edit)} at ${cents(w.basis.hour)} an hour.`;
    } else if (w.again && !typed) {
      why = `${work} Last time was ${money(w.again.last)}. Covering your time now is ${money(w.floor)}${w.again.change > 0 ? `, ${money(w.again.change)} more` : ''}.`;
    } else if (w.usualHere) {
      why = `Your usual ${money(job.usual)}${c.extra ? ` plus the ${money(c.extra)} for ${job.extraFor}` : ''}, as you typed it. ${work}`;
    } else {
      why = `${work} At ${cents(w.basis.hour)} an hour (${w.basis.why})${spent.length ? `, plus ${spent.join(', ')}` : ''}, that is ${money(w.cover.total)}. Rounded up to ${F > 1 ? `${money(w.floor)} a session, ${money(w.floor * F)} for all` : money(w.floor)}, it pays you ${cents(w.hour)} an hour.`;
    }
    $('why').textContent = why;
    $('change-says').hidden = !since || Math.round(since.total) === Math.round(w.total);
    if (since && Math.round(since.total) !== Math.round(w.total)) {
      const was = since.job, now = state.job, bits = [];
      const say = {families: 'sessions', people: 'people', minutes: 'minutes', photos: 'photos', away: 'away', extra: 'cost you pay', places: 'places', secondMinutes: 'later session minutes', usual: 'usual price', hour: 'your hour'};
      for (const k in say) if (was[k] !== now[k]) bits.push(`${say[k]} ${was[k] ?? 'none'} to ${now[k] ?? 'none'}`);
      for (const k of ['kind', 'stand', 'payer', 'use', 'second', 'where']) if (was[k] !== now[k]) bits.push(`${k === 'stand' ? 'where it stands' : k} changed`);
      const d = w.total - since.total;
      $('change-says').textContent = `Since you opened this job${bits.length ? ` (${bits.join(', ')})` : ''}: ${d > 0 ? '+' : '-'}${money(Math.abs(d))}, from ${money(since.total)} to ${money(w.total)}.`;
    }
    $('second-says').hidden = !w.second;
    if (w.second) {
      const sc = w.second;
      $('second-says').textContent = `The ${door.kinds[sc.kind].label} session later: ${lengthWords(sc.minutes)} and ${sc.photos} photos at the same ${cents(sc.hour)} an hour your first price pays is ${money(sc.price)}${sc.extra ? `, ${money(sc.extra)} of it the studio` : ''}. Booked together now, ${money(sc.both)} for both: the ${duration(w.s.prep / 60)} of planning is done once, so ${money(sc.saves)} comes off.`;
    }
    $('reset').hidden = !typed;
    if (typed) $('reset').textContent = `Back to ${money(w.suggested)}`;

    $('hour-why').textContent = job.hour ? 'Your own figure.' : w.basis.from === 'elsewhere' ? w.basis.note : w.basis.from === 'minimum' ? `${w.basis.note}${Math.abs(w.hour - w.basis.hour) >= 0.01 && w.hour > 0 ? ` Your price, rounded up to whole dollars, pays ${cents(w.hour)}.` : ''}`
      : `From ${w.basis.why}. ${Math.abs(w.hour - w.basis.hour) >= 0.01 && w.hour > 0 ? `Your price, rounded to whole dollars, pays ${cents(w.hour)}. ` : ''}${w.basis.from === 'wage' ? 'U.S. Bureau of Labor Statistics, May 2025. ' : w.basis.from === 'market' ? `${R.published.n} pages read ${readable(R.read)}. ` : 'Change the time guesses further down if yours differ. '}Type your own.`;
    $('rush-wrap').hidden = !(w.grew && w.grew.rushing);
    if (w.grew) $('rush-why').textContent = `${job.rushFee != null ? 'Your figure. ' : ''}${door.rush.rests} For ${lengthWords(job.minutes)} and ${job.photos} photos that is ${money(w.grew.rule)}. To let one person off, set how many pay it and tell them it is on you.`;

    const tax = o.taxed
      ? `About ${money(o.se)} of it is self-employment tax, so you keep ${cents(o.keepPerHour)} an hour before income tax.`
      : job.state === 'XX' ? 'Tax where you live is not counted here.' : `At under $${D.tax.seFloor} a year from this work, no self-employment tax is owed.`;
    $('pays').textContent = w.total <= 0 ? `This pays you nothing for ${duration(h.total)} of work.`
      : o.earned < 0 ? `At ${money(w.total)} you lose ${money(-o.earned)}: the costs alone are ${money(c.total)}.`
      : `${F > 1 ? `The ${money(w.total)} for all ${F}` : 'It'} pays you ${cents(w.hour)} for each real hour (${duration(h.total)} in all)${c.total > 0 ? `, after ${money(c.total)} of costs${c.extra ? `, ${job.extraFor} included` : ''}` : ''}${w.cover.use ? `, with ${money(w.total - c.total - w.hour * h.total)} more for the right to use the photos` : ''}. ${tax}`;
    const deductions = [c.total > 0 ? 'costs' : '', o.taxed ? 'that tax' : ''].filter(Boolean).join(' and ');
    $('often-says').textContent = job.oftenUnit === 'once' ? `That is ${money(o.keep)} in your pocket.`
      : `That is ${money(o.week)} a week and ${money(o.year)} a year${deductions ? ` after ${deductions}` : ''}.`;
  }

  function renderClose(job, w, m) {
    const near = door.payers[job.payer].near;
    const freeFirst = job.stand === 'done' && job.wasFree;
    const boss = job.payer === 'employer';
    const doubt = C.stage(job) === 'none' && ['ask', 'mine'].includes(job.stand) && !near && !boss;
    $('close').hidden = !freeFirst && !boss && !doubt && (!near || job.stand === 'grew');
    if ($('close').hidden) return;
    const six = m.six.filter(r => !r.fee_only);
    const said = [];
    $('close-title').textContent = freeFirst ? 'Is it all right to bill for work you gave free?' : 'Should you charge them at all?';
    if (boss) {
      $('close-title').textContent = 'Should you charge your own employer?';
      const e = w.employer;
      said.push(job.onClock
        ? 'If you do it during work hours, they already pay for that time, so charge nothing for it. That keeps it simple with your manager.'
        : 'Outside your work hours it is your own time, and a fair price for it is normal even with your own employer.');
      if (e && e.gear) said.push(`Ask the company to buy the ${job.extraFor} (${money(e.gear)}). It is equipment for their job, and it stays with them for next time.`);
      if (job.onClock) said.push(`If the editing has to be after hours, that part is your time: ${money(e.afterHours)} for ${duration(w.cover.h.edit)}.`);
      $('close-says').textContent = said.join(' ');
      const opts = [{key: 'clock', price: e ? e.costs : 0, text: 'All on work time', gives: 'Nothing for your hours; they buy what is needed.'},
        {key: 'after', price: e ? e.afterHours + e.costs : 0, text: 'Editing after hours', gives: `${duration(w.cover.h.edit)} of your own time at ${cents(w.basis.hour)} an hour.`},
        {key: 'all', price: w.floor * w.F, text: 'All on your own time', gives: `Every hour at ${cents(w.basis.hour)}, plus costs.`}];
      $('choices').replaceChildren(...opts.map(x => {
        const b = el('button', 'choice' + (w.total === x.price ? ' on' : ''));
        b.type = 'button'; b.dataset.focus = 'choice:' + x.key;
        b.setAttribute('aria-pressed', w.total === x.price ? 'true' : 'false');
        b.append(el('b', '', money(x.price)), el('span', '', x.text), el('small', '', x.gives));
        b.addEventListener('click', () => { state.job.price = Math.round(x.price / Math.max(1, w.F)); render(); });
        return b;
      }));
      return;
    }
    if (doubt) {
      $('close-title').textContent = 'Is your work good enough to charge for?';
      const b = R.beginners;
      $('close-says').textContent = `Only you can see your photos, so check three things. Have people who saw your photos asked for their own? In most of your shots, are eyes sharp and skin a natural color? Could you hand over ${job.photos} from one session that you would happily show? If yes, a starting price is how most people begin: of the ${b.n} starting-out posts we read, ${b.free_or_token} were free or nearly free and the rest named a price. Say it plainly: "I am new to paid sessions, so my price is ${money(w.price)}." The message below says it for you.`;
      $('choices').replaceChildren();
      return;
    }
    if (freeFirst) {
      said.push('Yes. They asked for an invoice, so they expect one, and billing now does not take back the favor. You choose the amount: the full value of the work, only what you spent, or the value shown with nothing due.');
      if (job.use === 'business') said.push('The line for using the photos to promote them is our guess. For a school you helped, leaving it off is a kind choice: set "They will use the photos" to "for themselves".');
      if (C.stage(job) === 'none') said.push('Your time is counted at the minimum wage where you live, a floor nobody can call greedy.');
      $('close-says').textContent = said.join(' ');
      renderChoices(w, job);
      return;
    }
    said.push(job.insists
      ? 'Yes, take a fair price. They have said they want to pay, and turning down money someone keeps offering can feel worse to them than paying. Your time at cost, and nothing more, is fair to both of you.'
      : 'It is your call. A gift is kind if you can spare the hours. If you charge, say plainly what it covers.');
    if (job.extra) said.push(`Whatever you choose, ${job.extraFor} is money you pay out for them. Asking them to cover it is fair even between friends who trade favors, because it was never yours.`);
    if (C.stage(job) === 'none') said.push('You have not been paid before, so asking for your time at a first-job wage is honest, not greedy.');
    if (six.length) said.push(`From a photographer in ${m.place}, a ${door.kinds[job.kind].label} session costs ${money(Math.min(...six.map(r => r.price)))}${six.length > 1 ? ` to ${money(Math.max(...six.map(r => r.price)))}` : ''} on the ${plural(six.length, 'page')} we read that include the photos.`);
    $('close-says').textContent = said.join(' ');
    renderChoices(w, job);
  }

  function renderChoices(w, job) {
    const list = C.closeChoices(w, job, door, D);
    $('choices').replaceChildren(...list.map(x => {
      const b = el('button', 'choice' + (w.price === x.price ? ' on' : ''));
      b.type = 'button'; b.dataset.focus = 'choice:' + x.key;
      b.setAttribute('aria-pressed', w.price === x.price ? 'true' : 'false');
      b.append(el('b', '', money(x.price)), el('span', '', x.text), el('small', '', x.gives));
      b.addEventListener('click', () => { state.job.price = x.price; render(); });
      return b;
    }));
  }

  function renderWays(job, w, m, p) {
    const show = w.F > 1 && job.stand !== 'grew';
    $('ways').hidden = !show;
    if (!show) return;
    const F = w.F;
    const pays = per => cents((per * F - w.cover.c.total) / w.cover.h.total);
    const ways = [{price: w.floor, title: 'By the work', says: `Each session pays for its own time and editing; the trip and setup are shared. Pays ${pays(w.floor)} an hour.`}];
    if (w.inLine && w.inLine.from === 'usual' && w.inLine.price > w.floor) ways.push({price: w.inLine.price, title: 'In line with your own price', says: `Published mini sessions ask ${Math.round(w.inLine.ratio * 100)}% of a full session at the middle, so ${Math.round(w.inLine.ratio * 100)}% of your ${money(job.usual)}. Pays ${pays(w.inLine.price)} an hour.`});
    if (job.usual) ways.push({price: job.usual, title: `${F} × your usual price`, says: `They would pay for ${F} full sessions of ${lengthWords(job.usualMinutes)} and ${job.usualPhotos} photos, and get ${lengthWords(job.minutes)} and ${job.photos}. Pays ${pays(job.usual)} an hour.`});
    if (m.minis.length) ways.push({price: Math.round(m.minis.reduce((t, x) => t + x.price, 0) / m.minis.length), title: `Mini sessions in ${m.place}`, says: `${m.minis.map(x => `${x.city} ${money(x.price)}${x.minutes ? ` for ${x.minutes} min` : ''}`).join('; ')}. The average of these ${m.minis.length}.`});
    ways.push({price: m.mini.mid, title: 'Middle mini price, all states', says: `${m.mini.n} of the ${m.n} pages we read list a mini session, ${money(m.mini.q1)} to ${money(m.mini.q3)}. Pays ${pays(m.mini.mid)} an hour.`});
    const seen = new Set();
    $('ways-list').replaceChildren(...ways.filter(x => !seen.has(x.price) && seen.add(x.price)).map(x => {
      const d = el('div', 'way' + (x.price === w.price ? ' on' : ''));
      d.append(el('span', 'kicker', x.title), el('b', '', `${money(x.price)} a session`), el('span', '', `${money(x.price * F)} for all ${F}`), el('small', '', x.says));
      const b = el('button', 'quiet', x.price === w.price ? 'In use' : 'Use this');
      b.type = 'button'; b.dataset.focus = 'way:' + x.title;
      b.disabled = x.price === w.price;
      b.addEventListener('click', () => { state.job.price = x.price; render(); });
      d.append(b);
      return d;
    }));
    const smaller = [F - 1, F - 2].filter(n => n >= 2).map(n => `${n} sessions: ${money(C.fewer(job, door, D, w, p.hour, n))} each`);
    $('ways-fewer').textContent = smaller.length ? `If some drop out, the trip and setup are shared by fewer. At the same hour, ${smaller.join('; ')}.` : '';
  }

  function renderMarket(job, w, m) {
    const F = w.F, price = w.price;
    const group = F > 1;
    const six = m.six;
    const sixWhole = six.filter(r => !r.fee_only);
    const st = C.standing(price, m, group);
    const kind = door.kinds[job.kind];
    const pro = C.stage(job) === 'years' || job.state === 'XX';
    const fam = job.state !== 'US' ? (R.published.by_state[job.state] || []) : [];
    const ref = fam.length ? ` For reference only, family sessions in ${m.place} are ${money(Math.min(...fam.map(r => r.price)))} to ${money(Math.max(...fam.map(r => r.price)))} on the ${fam.length} pages we read; that is a different job.` : '';
    $('market-sub').textContent = `${group ? 'Per session. ' : ''}What covers your time${pro ? '' : ', what people starting out say they charge'}${m.own ? `, and what photographers publish${six.length ? ` in ${m.place}` : ''}` : ''}. ${m.own ? (m.collected === 'some' ? 'These are family session prices; senior sessions are still being collected.' : `These are prices for a ${kind.label} session.`) : `${job.state === 'XX' ? 'Nothing here is collected outside the United States: no prices, wages, mileage or tax. What still holds is the hours the job takes and your own hour, in your own money.' : `We have not collected ${kind.label} session prices yet, so none are drawn here.${ref}`}`}`;

    const b = m.beginners.all, nat = group ? m.mini : m.all;
    const top = Math.min(1500, Math.max(600, price * 1.25, w.floor * 1.25, ...six.map(r => r.price * 1.1), nat.q3 * 1.25));
    const x = v => Math.max(0, Math.min(100, v / top * 100)) + '%';
    const rows = [];
    const row = (label, marks) => {
      const r = el('div', 'row');
      const t = el('div', 'track');
      for (const mk of marks) {
        const s = el('span', 'mk ' + mk.cls);
        s.style.left = x(mk.from ?? mk.at);
        if (mk.to != null) s.style.width = `calc(${x(mk.to)} - ${x(mk.from)})`;
        t.append(s);
      }
      const you = el('span', 'mk you'); you.style.left = x(price); t.append(you);
      r.append(el('span', 'label', label), t);
      rows.push(r);
    };
    row(`Covers your time: ${money(w.floor)}`, [{at: w.floor, cls: 'floor'}]);
    if (!pro) row(`Starting out, ${b.n} posts: ${money(b.q1)} to ${money(b.q3)}`, [{from: b.q1, to: b.q3, cls: 'band'}, {at: b.mid, cls: 'tick'}]);
    if (six.length) row(`${m.place}, ${six.length} pages: ${money(Math.min(...six.map(r => r.price)))} to ${money(Math.max(...six.map(r => r.price)))}${group ? ', full sessions' : ''}`, six.map(r => ({at: r.price, cls: r.fee_only ? 'dot hollow' : r.from ? 'dot from' : 'dot'})));
    if (group && m.minis.length) row(`Mini sessions in ${m.place}, ${m.minis.length} pages`, m.minis.map(r => ({at: r.price, cls: 'dot'})));
    if (m.own) row(group ? `Mini sessions, all states, ${nat.n} pages: ${money(nat.q1)} to ${money(nat.q3)}` : `All states, ${nat.n} pages: ${money(nat.q1)} to ${money(nat.q3)}`, [{from: nat.q1, to: nat.q3, cls: 'band'}, {at: nat.mid, cls: 'tick'}]);
    const you = el('div', 'youline');
    const yl = el('span', '', `Yours: ${money(price)}`);
    yl.style.left = `clamp(40px, ${x(price)}, calc(100% - 40px))`;
    you.append(yl);
    const axis = el('div', 'axis');
    axis.append(el('span', '', '$0'), el('span', '', money(top)));
    const legend = el('div', 'legend');
    for (const [cls, t] of [['you', 'your price'], ['floor', 'covers your time'], ['tick', 'middle'], ['dot', 'a published price'], ['dot from', '"starting at"'], ['dot hollow', 'sitting fee, photos sold after']]) {
      if (cls.startsWith('dot') && !six.length) continue;
      const s = el('span'); s.append(el('i', 'mk ' + cls), document.createTextNode(t)); legend.append(s);
    }
    $('scale').replaceChildren(...rows, you, axis, legend);

    const facts = [];
    facts.push(price >= w.floor
      ? `${money(price)} covers your time at ${cents(w.basis.hour)} an hour${price > w.floor ? `, with ${money(price - w.floor)} more` : ''}.`
      : `${money(price)} is ${money(w.floor - price)} short of covering your time at ${cents(w.basis.hour)} an hour.`);
    if (!pro) facts.push(`People starting out: ${b.n} posts from 2026 say ${money(b.q1)} to ${money(b.q3)}, middle ${money(b.mid)}. ${b.n} is few, so read it as a hint. Yours is ${st.beginners}.`);
    if (six.length) {
      const fee = six.length - sixWhole.length;
      facts.push(group
        ? `${m.place}: the ${six.length} pages we read ask ${money(Math.min(...six.map(r => r.price)))} to ${money(Math.max(...six.map(r => r.price)))} for a full session.${m.minis.length ? ` ${m.minis.length} of them also list a mini session: ${m.minis.map(x => money(x.price)).join(', ')}.` : ' None of them lists a mini session.'}`
        : `${m.place}: of the ${plural(sixWhole.length, 'page')} we read${fee ? ' that sell the session with its photos' : ''}, ${st.sixAbove} ask more than ${money(price)} and ${st.sixBelow} ask less.${fee ? ` ${fee === 1 ? 'One more page charges a sitting fee and sells the photos after, so it is' : `${fee} more pages charge a sitting fee and sell the photos after, so they are`} not comparable (hollow dot).` : ''} ${cap(plural(six.length, 'page'))} show you real prices near you; that is too few to call the rate in ${m.place}.`);
    } else if (m.own) facts.push('Choose your state above to see six photographers\' own pages there, with links.');
    if (m.own) facts.push(group
      ? `Mini sessions in all states: ${m.mini.n} of the ${m.n} pages list one, ${money(nat.q1)} to ${money(nat.q3)}, middle ${money(nat.mid)}. Yours is ${st.all}.`
      : `All states: ${m.n} pages, ${money(nat.q1)} to ${money(nat.q3)}, middle ${money(nat.mid)}. Yours is ${st.all}.`);
    $('facts').replaceChildren(...facts.map(t => el('li', '', t)));

    $('six-details').hidden = !six.length;
    $('six-summary').textContent = `The ${six.length} pages we read for ${m.place}`;
    $('six').replaceChildren(...six.map(r => {
      const li = el('li');
      const a = el('a', '', `${r.city}${r.metro ? ' (largest metro area)' : ''}`);
      a.href = r.url; a.rel = 'noreferrer';
      const bits = [`${r.from ? 'from ' : ''}${money(r.price)}`];
      if (r.minutes) bits.push(`${r.minutes} min`);
      if (r.images) bits.push(`${r.images} photos`);
      if (r.fee_only) bits.push('a sitting fee, photos sold after');
      else if (r.whole) bits.push('photos included');
      if (r.mini && r.mini.price) bits.push(`mini session ${money(r.mini.price)}${r.mini.minutes ? ` for ${r.mini.minutes} min` : ''}`);
      li.append(a, document.createTextNode(': ' + bits.join(', ')));
      return li;
    }));
    $('six-note').textContent = `Read from each photographer's own page on ${readable(m.read)}: three from the largest metro area and three from smaller places, taken in the order found. Photographers who publish a price are mostly established. Pages hosted on Pixieset could not be read.`;
    const posts = m.beginners.posts;
    $('posts-note').textContent = `${m.beginners.n} posts from 2026 where someone new names a price for a portrait or family session, kept from ${m.beginners.posts_read} read.`;
    const said = {charges: 'charges', plans: 'plans to ask', was_paid: 'was paid', was_told: 'was told'};
    $('posts').replaceChildren(...posts.map(x => {
      const li = el('li'); const a = el('a', '', `${money(x.price)}${x.price_high ? ` to ${money(x.price_high)}` : ''}`);
      a.href = `https://www.reddit.com/comments/${x.id}`; a.rel = 'noreferrer';
      li.append(a, document.createTextNode(` ${said[x.said] || ''}, ${x.kind}${x.minutes ? `, ${x.minutes} min` : ''}${x.images ? `, ${x.images} photos` : ''}${x.who === 'friend_or_family' ? ', for a friend or relative' : ''}, ${x.month}`));
      return li;
    }));
  }

  const NOTE = {
    site: (s, job) => { const F = Math.max(1, job.families), T = C.trips(job), x = Math.min(Math.max(0, job.people - 4), 6); return `${F > 1 ? `${F} × ` : ''}${job.minutes} min shooting${x ? ` + ${x * s.person} min posing ${x} more people` : ''} + ${T > 1 ? `${T} × ` : ''}${s.setup} min setup${F > T ? ` + ${F - T} × ${s.gap} min between sessions` : ''}. Setup and changeovers are our guesses: ${door.time.setup.rests.replace('Our guess: ', '')}`; },
    edit: (s, job) => job.editHours != null ? 'Your own hours.' : `${job.families > 1 ? `${job.families} × (` : ''}${job.minutes} min shot × ${s.sort} min per hour to pick + ${job.photos} photos × ${s.edit} min to edit${job.families > 1 ? ')' : ''}. ${editBasis()}`,
    plan: (s, job) => `${s.prep} min settling a place and time + ${Math.max(1, job.families)} × ${s.deliver} min to export and send. Our guesses; change them below if yours differ.`,
    travel: (s, job) => job.state === 'XX' ? 'Fuel is not counted outside the United States; add it under costs you pay.' : job.drives ? `Gas and car wear at the IRS rate of ${Math.round(D.mileage * 100)} cents a mile${job.awayUnit !== 'mi' ? `; time turned to miles at ${C.trip(job, s).speed} mph, our guess for ${C.trip(job, s).speed === s.mph ? 'town roads' : 'a drive of an hour or more'}` : ''}.` : 'Your time on the road still counts.',
    gear: s => `${s.camera ? `${money(s.camera)} camera ÷ ${s.cameraJobs} jobs` : ''}${s.camera && s.software ? ' + ' : ''}${s.software ? `${money(s.software)} software a month ÷ ${s.softwareJobs} jobs` : ''}, from what you typed.`,
    extra: () => 'What you told us you pay. It goes straight out again, so it is never counted as your pay.',
    use: s => `${s.useShare}% of the time part: our own guess, since nobody we read publishes what business use adds. Type your own percent in the box.`,
    rush: () => door.rush.rests
  };

  function editBasis() {
    return R.time ? 'The minutes are ours; what photographers say is just below.' : 'The pick and edit minutes are our guesses. Time your next edit and type yours.';
  }

  const fmt = (x, unit) => (unit === 'hours' ? `${x} hours` : unit === 'minutes_per_photo' ? `${x} min` : `${x}`);

  // What photographers say the work takes, beside this job's own figures.
  function renderEvidence(job, w) {
    const t = R.time, box = $('evidence');
    box.hidden = !t;
    if (!t) return;
    const h = w.cover.h;
    const rows = [
      ['Editing a whole session', t.whole, duration(h.edit / Math.max(1, w.F)), ''],
      ['Everything behind one session', t.total, duration(h.total / Math.max(1, w.F)), ' Most of these count an in-person meeting to choose and order prints, which a shared folder skips.'],
      ['Editing one photo', t.per_photo, `${w.s.edit} min`, ' Three of the four are newborn or heavy retouching.']
    ].filter(r => r[1]);
    const list = el('ul', 'ev');
    for (const [label, x, mine, note] of rows) {
      const li = el('li');
      li.append(el('b', '', label), document.createTextNode(`: photographers say ${fmt(x.low, x.unit)} to ${fmt(x.high, x.unit)}, middle ${fmt(x.mid, x.unit)} (${plural(x.n, 'statement')}). This job: ${mine}.${note}`));
      list.append(li);
    }
    const src = el('details');
    src.append(el('summary', '', 'Where these come from'));
    const ul = el('ul', 'posts');
    const seen = new Set();
    for (const k of ['whole', 'total', 'per_photo']) for (const u of (t[k] && t[k].sources) || []) {
      if (seen.has(u)) continue; seen.add(u);
      const li = el('li'); const a = el('a', '', u.startsWith('http') ? u.replace(/^https?:\/\//, '') : `reddit.com/comments/${u}`);
      a.href = u.startsWith('http') ? u : `https://www.reddit.com/comments/${u}`; a.rel = 'noreferrer';
      li.append(a); ul.append(li);
    }
    src.append(el('p', '', `Read ${readable(t.read)} from ${t.pages_read} photographers' pages and ${t.posts_read} posts. They run high: several are older posts, some are about heavy retouching, and many were written to explain prices to clients.`), ul);
    box.replaceChildren(el('h3', '', 'What photographers say the work takes'), list, src);
  }

  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

  function renderParts(job, w, p) {
    renderEvidence(job, w);
    const s = w.s;
    $('parts-sub').textContent = `${w.F > 1 ? `All ${w.F} sessions, ${money(w.total)}. ` : ''}Every time part is paid at the same ${cents(p.hour)} an hour, so they add up to the price. Change what drives a part and it moves.`;
    $('parts').replaceChildren(...p.list.map(x => {
      const li = el('li');
      const top = el('div', 'p'); top.append(el('span', '', x.text), el('b', '', money(x.amount)));
      li.append(top, el('small', '', NOTE[x.key](s, job)));
      if (x.key === 'use') {
        const lab = el('label', 'own-share');
        const box = el('input'); box.type = 'number'; box.min = 0; box.max = 300; box.inputMode = 'numeric'; box.dataset.set = 'useShare'; box.dataset.focus = 'useShare'; box.value = s.useShare;
        lab.append(document.createTextNode('Your own figure '), box, document.createTextNode(' %'));
        li.append(lab);
      }
      return li;
    }), (() => { const li = el('li', 'sum'); const top = el('div', 'p'); top.append(el('span', '', 'Total'), el('b', '', money(w.total))); li.append(top); return li; })());
  }

  function renderMoves(job, w, m) {
    const F = w.F;
    const unit = job.oftenUnit;
    $('moves-often').textContent = unit === 'once' ? 'You keep' : unit === 'week' ? 'A week' : 'A month';
    const opts = [{label: 'Covers your time, rounded up', price: w.floor}];
    if (F === 1) {
      if (C.stage(job) !== 'years' && job.state !== 'XX') opts.push({label: `Middle of ${m.beginners.n} starting-out posts`, price: m.beginners.all.mid});
      const whole = m.six.filter(r => !r.fee_only).map(r => r.price);
      if (whole.length) opts.push({label: `Lowest of the ${m.place} pages`, price: Math.min(...whole)});
      if (m.own) opts.push({label: `Lower quarter of all ${m.n} pages`, price: m.all.q1});
    } else {
      if (w.inLine && w.inLine.from === 'usual') opts.push({label: 'In line with your own price', price: w.inLine.price});
      opts.push({label: 'Middle published mini price', price: m.mini.mid});
    }
    if (job.usual && F === 1) opts.push({label: 'Your usual price', price: job.usual});
    const seen = new Set([w.price]);
    const rows = [{label: 'Your price now', price: w.price, now: true}, ...opts.filter(x => !seen.has(x.price) && seen.add(x.price))].sort((a, b) => a.price - b.price);
    $('moves').replaceChildren(...rows.map(x => {
      const o = C.outcome(x.now ? w.total : x.price * F, w, D, job);
      const tr = el('tr', x.now ? 'now' : '');
      const th = el('th'); th.scope = 'row'; th.append(el('b', '', money(x.price)), el('small', '', ' ' + x.label));
      const kept = unit === 'once' ? o.keep : unit === 'week' ? o.week : o.year / 12;
      const b = el('button', 'quiet', 'Use');
      b.type = 'button'; b.hidden = !!x.now; b.dataset.focus = 'use:' + x.label;
      b.setAttribute('aria-label', `Use ${money(x.price)}`);
      b.addEventListener('click', () => { state.job.price = x.price; render(); $('answer').scrollIntoView({behavior: 'smooth', block: 'start'}); });
      const tdB = el('td'); tdB.append(b);
      tr.append(th, el('td', '', o.earned < 0 ? 'a loss' : cents(o.perHour)), el('td', '', money(kept)), tdB);
      return tr;
    }));
  }

  function titleFor(job, w) {
    if (job.stand === 'done') return 'The bill';
    if (job.stand === 'grew') return w.grew && w.grew.rushing && !w.grew.grown ? 'Message about the rush' : 'Message about the change';
    if (job.stand === 'offer') return 'Reply to their offer';
    if (w.F > 1 && job.payer === 'each') return 'A post for everyone who might book';
    if (w.F > 1) return 'Message to the person organizing';
    return {relative: 'Message to your relative', friend: 'Message to your friend', neighbor: 'Message to your neighbor', fof: 'Message to a friend of a friend', employer: 'Message to your manager'}[job.payer] || 'Message to the client';
  }

  function defaultRows(job) {
    const p = job.photos;
    const lens = [...new Set([30, 60, 90, job.minutes])].filter(x => x >= 20).sort((a, b) => a - b);
    return lens.map(minutes => ({minutes, photos: minutes === job.minutes ? p : Math.max(5, C.round5(p * (0.5 + 0.5 * minutes / job.minutes))), price: null}));
  }

  // A line of the price list is priced like the job itself: the same trip, shared the same way.
  function rowPrice(job, w, hour, r) {
    if (r.minutes === job.minutes && r.photos === job.photos && ['ask', 'mine'].includes(job.stand) && w.job === job) {
      return {auto: w.price, hours: w.cover.h.total / w.F, cash: w.cover.c.total / w.F};
    }
    const F = Math.max(1, job.families);
    const one = {...job, minutes: r.minutes, photos: r.photos, editHours: null};
    const a = C.at(one, door, w.s, D, hour);
    return {auto: Math.max(5, C.ceil5(a.total / F)), hours: a.h.total / F, cash: a.c.total / F};
  }

  function renderInvoice(v) {
    const doc = $('invoice-doc');
    const head = el('div', 'doc-head');
    head.append(el('b', '', 'Invoice'), el('span', '', `No. ${v.number}`), el('span', '', `Date: ${v.date}`));
    const who = el('div', 'doc-who');
    const from = el('p'); from.append(el('small', '', 'From'), el('span', '', v.from || 'Your name and how to reach you'));
    const to = el('p'); to.append(el('small', '', 'To'), el('span', '', v.to || 'The school or person'));
    who.append(from, to);
    const forl = el('p', 'doc-for', `For: ${v.title}${v.dates ? `, ${v.dates}` : ''}`);
    const table = el('table', 'doc-lines');
    const tb = el('tbody');
    for (const x of v.lines) { const tr = el('tr'); tr.append(el('td', '', x.text), el('td', '', money(x.amount))); tb.append(tr); }
    const tf = el('tr', 'doc-total'); tf.append(el('td', '', 'Total due'), el('td', '', money(v.total))); tb.append(tf);
    table.append(tb);
    const foot = el('div', 'doc-foot');
    if (v.note) foot.append(el('p', '', v.note));
    foot.append(el('p', '', v.due));
    if (v.payTo) foot.append(el('p', '', `Pay to: ${v.payTo}`));
    doc.replaceChildren(head, who, forl, table, foot);
    state.invoiceText = C.invoiceText(v);
  }

  function renderWords(job, w, p) {
    const name = $('name').value.trim();
    $('message-title').textContent = titleFor(job, w);
    $('promise').hidden = job.stand === 'done';
    const more = C.extraEach(job, door, D, w);
    $('more-price').textContent = money(more.price);
    $('more-why').textContent = `${more.minutes} min of editing at ${cents(more.hour)} an hour, rounded up.`;
    const v = C.invoice(job, door, D, w, inv);
    renderInvoice(v);
    $('inv-hint').textContent = `This invoice lists ${plural(v.count, C.trips(job) > 1 ? 'shoot' : 'session')}; check that "When the work was done" names ${v.count > 1 ? 'each of them' : 'it'}. If the office needs a form or a parent's signature from you, ask the person who requested the invoice which one.`;
    $('message').textContent = C.message(job, door, D, w, {name});
    $('message').classList.toggle('bill', job.stand === 'done');

    const trims = C.trims(job, door, D, R, w, w.price);
    $('pushback-panel').hidden = w.price === 0 || job.stand === 'done' || job.stand === 'grew';
    $('holds').textContent = `What holds: your ${cents(Math.max(0, p.hour))} an hour${w.cover.c.total ? ` and the ${money(w.cover.c.total)} you spend` : ''}. A lower price buys less work, not cheaper work.`;
    const picked = state.asked ? null : trims.find(t => t.key === state.trim) || trims[0];
    $('trims-set').hidden = !trims.length;
    $('trims').replaceChildren(...trims.map(t => {
      const l = el('label', 'trim');
      const r = el('input'); r.type = 'radio'; r.name = 'trim'; r.value = t.key; r.checked = t === picked; r.dataset.focus = 'trim:' + t.key;
      r.addEventListener('change', () => { state.trim = t.key; state.asked = null; render(); });
      l.append(r, el('span', '', t.text), el('b', '', `${money(t.price)}${w.F > 1 ? ' each' : ''}`), el('small', '', `${money(t.saves)} less${w.F > 1 ? ` each, ${money(t.price * w.F)} for all ${w.F}` : ''}`));
      return l;
    }));
    $('pushback').textContent = C.pushback(job, door, D, w, picked || trims.find(t => t.key === 'photos') || trims[0], name, state.asked);

    const rows = state.rows || defaultRows(state.job);
    // The list is for everyone who asks next: the job as agreed, at the hour its price pays.
    const listJob = state.job.stand === 'grew' ? {...state.job, stand: 'ask'} : job;
    const hour = w.grew ? w.grew.useRate : w.hour > 0 ? w.hour : w.basis.hour;
    // Rows are drawn once per shape and then updated in place, so a box never loses the cursor.
    if ($('rows').children.length === rows.length && $('rows').dataset.kind === job.kind) {
      rows.forEach((r, i) => {
        const rp = rowPrice(listJob, w, hour, r);
        const tr = $('rows').children[i];
        const pin = tr.querySelector('[data-col=price]');
        pin.placeholder = rp.auto;
        for (const box of tr.querySelectorAll('input')) {
          const v = r[box.dataset.col];
          if (box !== document.activeElement && String(v ?? '') !== box.value) box.value = v ?? '';
        }
        const per = ((r.price ?? rp.auto) - rp.cash) / rp.hours;
        tr.querySelector('.per').textContent = per < 0 ? 'a loss' : `${money(per)}/h`;
      });
    } else $('rows').replaceChildren(...rows.map((r, i) => {
      const rp = rowPrice(listJob, w, hour, r);
      const price = r.price ?? rp.auto;
      const tr = el('tr');
      tr.dataset.row = i;
      const cell = (k, v, ph) => {
        const td = el('td'); const input = el('input'); input.type = 'number'; input.min = 0; input.inputMode = 'numeric';
        input.value = v ?? ''; if (ph != null) input.placeholder = ph;
        input.setAttribute('aria-label', `${k} for line ${i + 1}`);
        input.dataset.row = i; input.dataset.col = k; input.dataset.focus = `row:${i}:${k}`;
        td.append(input); return td;
      };
      const per = (price - rp.cash) / rp.hours;
      const del = el('button', 'quiet remove', '×'); del.type = 'button'; del.dataset.focus = `del:${i}`;
      del.setAttribute('aria-label', `Remove the ${lengthWords(r.minutes)} line`);
      del.addEventListener('click', () => { state.rows = (state.rows || defaultRows(state.job)).filter((_, j) => j !== i).map(x => ({...x})); render(); });
      const tdDel = el('td'); tdDel.append(del);
      tr.append(cell('minutes', r.minutes), cell('photos', r.photos), cell('price', r.price, rp.auto), el('td', 'per', per < 0 ? 'a loss' : `${money(per)}/h`), tdDel);
      return tr;
    }));
    $('rows').dataset.kind = job.kind;
    const list = rows.map(r => ({minutes: r.minutes, photos: r.photos, price: r.price ?? rowPrice(listJob, w, hour, r).auto}));
    if (document.activeElement !== $('list-title')) $('list-title').value = state.title ?? door.kinds[job.kind].list;
    $('list').textContent = C.priceList(state.title ?? door.kinds[job.kind].list, list, job, door, D, w);
  }

  function renderNext(job, w, o) {
    const with_ = mod => link({...state, job: {...state.job, ...mod}});
    const items = [];
    if (job.stand !== 'done') items.push(['When the photos are delivered, send the bill', 'It lists each part, so nothing in it is a surprise.', with_({stand: 'done', price: null})]);
    if (job.stand !== 'grew') items.push(['If they add to the job or want the photos sooner', 'The change is priced as its own part, next to what you agreed.', with_({stand: 'grew', amount: w.price, price: null, addFamilies: 0, addPeople: 0, addMinutes: 0, addPhotos: 0, rushDays: null})]);
    if (w.F === 1) items.push(['If more people want sessions the same day', 'Short sessions one after another on one trip, sharing the drive.', with_({families: 4, minutes: 20, photos: 10, stand: 'ask', price: null})]);
    items.push(['The next people who ask', 'Copy the price list above for everyone at once.', '#list-panel']);
    items.push(['How to send the photos', 'A shared folder link from the photo or file storage you already use is enough. Choose how you deliver next to the message.', null]);
    items.push(['Show a few of your photos with the price', 'Join photos puts two or three side by side in one picture you can text.', '../../join-photos/index.html']);
    items.push(['Keep a note of what you were paid', o.taxed ? `Once you earn $${D.tax.seFloor} or more in a year working for yourself, you owe self-employment tax. Set aside about ${money(o.se)} from this job.` : `Under $${D.tax.seFloor} a year from this work, you owe no self-employment tax. Past that, you do.`, null]);
    $('next-list').replaceChildren(...items.map(([t, s, href]) => {
      const li = el('li');
      if (href) {
        const a = el('a', '', t); a.href = href; li.append(a);
        if (href.startsWith('#')) a.addEventListener('click', e => { e.preventDefault(); $(href.slice(1)).scrollIntoView({behavior: 'smooth', block: 'start'}); });
      } else li.append(el('b', '', t));
      li.append(el('span', '', ' ' + s));
      return li;
    }));
  }

  let sourcesDone = false;
  function renderSources() {
    if (sourcesDone) return;
    sourcesDone = true;
    const items = [];
    const b = R.beginners;
    items.push([`What photographers publish: ${R.published.n} prices for an ordinary family session, six in each of ${R.published.states - 1} states and DC, from photographers' own pages, read ${readable(R.read)}. ${R.published.starting_at} say "starting at". ${R.published.fee_only.n} are a sitting fee with photos sold after. ${R.published.no_price_shown} pages showed no price and were skipped. Your state's six are listed above with links.`, null]);
    items.push([`What people starting out say: ${b.n} posts from 2026, kept from ${b.posts_read} read in ${b.communities.length} photography communities on Reddit. Listed above with links.`, null]);
    for (const s of Object.values(D.sources)) items.push([s.label, s.url, s.read]);
    items.push(['How long the work takes, what the camera wear costs and the rush fee are our guesses or our rule. Nobody we read publishes them. Each says what it rests on where you meet it.', null]);
    $('sources').replaceChildren(...items.map(([t, url, read]) => {
      const li = el('li');
      if (url) { const a = el('a', '', t); a.href = url; a.rel = 'noreferrer'; li.append(a, document.createTextNode(`. Read ${readable(read)}.`)); }
      else li.textContent = t;
      return li;
    }));
  }

  function readable(iso) {
    const [y, mo, d] = iso.split('-').map(Number);
    return `${d} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][mo - 1]} ${y}`;
  }

  // ---- events ----
  function onInput(e) {
    const t = e.target;
    if (t.id === 'name') { render(); return; }
    if (t.dataset.inv) { inv[t.dataset.inv] = t.value.slice(0, 120); try { localStorage.setItem(STORE + '.invoice', JSON.stringify(inv)); } catch { /* kept for this visit only */ } render(); return; }
    if (t.id === 'list-title') { state.title = t.value; render(); return; }
    if (t.id === 'asked') { state.asked = t.value === '' || !(+t.value > 0) ? null : +t.value; render(); return; }
    if (t.id === 'price') {
      if (t.value === '' || !isFinite(+t.value)) return;
      const v = Math.max(0, +t.value);
      if (['ask', 'mine'].includes(state.job.stand) && v > 0) { state.job.stand = 'mine'; state.job.amount = v; state.job.price = null; }
      else state.job.price = v;
      render(); return;
    }
    if (t.dataset.row != null) {
      state.rows = (state.rows || defaultRows(state.job)).map(r => ({...r}));
      const r = state.rows[+t.dataset.row];
      if (t.dataset.col === 'price') r.price = t.value === '' ? null : Math.max(0, +t.value);
      else if (t.value !== '' && +t.value > 0) r[t.dataset.col] = +t.value;
      render(); return;
    }
    if (t.dataset.set) {
      if (t.value === '' || !isFinite(+t.value)) return;
      state.set[t.dataset.set] = Math.max(0, +t.value);
      render(); return;
    }
    const k = t.dataset.k;
    if (!k) return;
    if (k === 'amount') {
      const nums = (t.value.match(/\d+(?:\.\d+)?/g) || []).map(Number);
      state.job.amount = nums.length ? nums[0] : null;
      state.job.amountHigh = nums.length > 1 && nums[1] > nums[0] ? nums[1] : null;
      state.job.price = null;
      render(); return;
    }
    if (t.type === 'checkbox') state.job[k] = t.checked;
    else if (BOOL.has(k)) state.job[k] = t.value === '1';
    else if (TEXT.has(k)) {
      state.job[k] = k === 'extraFor' ? (t.value.trim() || door.job.extraFor).slice(0, 40) : t.value;
      if (k === 'stand') state.job.price = null;
    } else {
      if (t.value === '') { if (NULLABLE.has(k)) state.job[k] = null; else return; }
      else if (!isFinite(+t.value)) return;
      else state.job[k] = Math.max(+t.min || 0, Math.min(t.max ? +t.max : Infinity, +t.value));
      if (k === 'hour' && Math.abs(state.job.hour - C.work({...state.job, hour: null}, door, D, R, state.set).basis.hour) < 0.005) state.job.hour = null;
      if (k === 'amount') state.job.price = null;
    }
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
    setTimeout(() => { $(status).textContent = ''; }, 3000);
  }

  function save() {
    const blob = new Blob([$('list').textContent + '\n'], {type: 'text/plain'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'photo-prices.txt';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('list-status').textContent = 'Saved';
  }

  buildFields();
  jobs = store.load();
  if (location.hash.includes('=')) {
    const h = location.hash.slice(1);
    const found = jobs.list.findIndex(j => j.hash === h);
    if (found >= 0) jobs.cur = found;
    else { jobs.list.push({hash: h, name: ''}); jobs.cur = jobs.list.length - 1; }
  } else if (jobs.list.length) {
    jobs.cur = Math.min(Math.max(0, jobs.cur | 0), jobs.list.length - 1);
    $('restored').hidden = false;
  }
  if (jobs.list.length) {
    state = decode(jobs.list[jobs.cur].hash);
    $('name').value = jobs.list[jobs.cur].name || '';
    if (encode(state)) since = {total: work().total, job: {...state.job}};
  }
  const main = document.querySelector('main');
  main.addEventListener('input', onInput);
  // A box that redraws its own row already drew on input; drawing again on change would take the cursor away.
  main.addEventListener('change', e => { if (e.target.dataset.row == null && (e.target.type === 'number' || e.target.type === 'text')) render(); });
  $('reset').addEventListener('click', () => { state.job.price = null; if (state.job.stand === 'mine') state.job.stand = 'ask'; render(); $('price').focus(); });
  $('add-row').addEventListener('click', () => {
    state.rows = (state.rows || defaultRows(state.job)).map(r => ({...r}));
    const last = state.rows[state.rows.length - 1] || {minutes: 30, photos: 15};
    state.rows.push({minutes: last.minutes + 30, photos: last.photos + 10, price: null});
    render();
  });
  $('new-job').addEventListener('click', () => {
    jobs.list.push({hash: '', name: ''});
    $('restored').hidden = true;
    openJob(jobs.list.length - 1);
  });
  $('copy-job').addEventListener('click', () => {
    jobs.list.push({hash: encode(state), name: ''});
    $('restored').hidden = true;
    openJob(jobs.list.length - 1);
    $('name').focus();
  });
  $('drop-job').addEventListener('click', () => {
    jobs.list.splice(jobs.cur, 1);
    if (!jobs.list.length) jobs.list.push({hash: '', name: ''});
    openJob(Math.min(jobs.cur, jobs.list.length - 1));
  });
  $('job-pick').addEventListener('change', e => openJob(+e.target.value));
  try { inv = JSON.parse(localStorage.getItem(STORE + '.invoice') || '{}') || {}; } catch { inv = {}; }
  $('print-invoice').addEventListener('click', () => { document.body.classList.add('printing'); window.print(); document.body.classList.remove('printing'); });
  $('copy-invoice').addEventListener('click', () => copy(state.invoiceText, 'invoice-status', 'Copied'));
  $('copy-message').addEventListener('click', () => copy($('message').textContent, 'message-status', 'Copied. Paste it into your message.'));
  $('copy-pushback').addEventListener('click', () => copy($('pushback').textContent, 'pushback-status', 'Copied'));
  $('copy-list').addEventListener('click', () => copy($('list').textContent, 'list-status', 'Copied'));
  $('save-list').addEventListener('click', save);
  $('copy-link').addEventListener('click', () => copy(link(state), 'link-status', 'Link copied. Save it in your notes or send it to yourself.'));
  $('dock-copy').addEventListener('click', () => copy($('message').textContent, 'message-status', 'Copied. Paste it into your message.').then(() => { $('dock-copy').textContent = 'Copied'; setTimeout(() => { $('dock-copy').textContent = 'Copy message'; }, 2500); }));
  $('dock-up').addEventListener('click', () => $('answer').scrollIntoView({behavior: 'smooth', block: 'start'}));
  window.addEventListener('hashchange', () => {
    if (!location.hash.includes('=') || location.hash.slice(1) === encode(state)) return;
    state = decode(location.hash); render(); window.scrollTo(0, 0);
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => $('dock').classList.toggle('show', !e.isIntersecting)).observe($('copy-message'));
  render();
})();
