(() => {
  const { add, field, choose, escape: esc, dollars } = window.Curtains
  const count = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'}`
  const cents = x => Math.round(x * 100 + 1e-7)
  const money = c => (c < 0 ? '−' : '') + dollars(Math.abs(c) / 100)
  const round = n => Math.round(n * 100) / 100
  const inch = n => +n.toFixed(10)+'″'
  const duration = n => [n >= 60 ? Math.floor(n / 60) + ' h' : '', n % 60 || !n ? round(n % 60) + ' min' : ''].filter(Boolean).join(' ')
  const times = (n, draw) => Array.from({length:Math.min(n,100)}, (_,i) => draw(i)).join('')
  const grid = (...items) => `<div class="fields">${items.join('')}</div>`
  const hint = text => `<p class="hint">${text}</p>`
  const card = (title, html) => `<section class="workshop"><h3>${title}</h3>${html}</section>`
  const row = (what, value) => `<div class="trade-row"><span>${what}</span><b>${value}</b></div>`
  const forms = s => ({
    f: (k,t,u='in',min=0,max=600,step) => field(k,t,s[k],u,min,max,step),
    cost: (k,t) => field(k,t,s[k],'$',0,100000,0.01),
    mins: (k,t) => field(k,t,s[k],'min',0,6000),
    pick: (k,t,...options) => choose(k,t,s[k],options),
    word: (k,t) => `<label class="trade-word">${t}<input type="text" maxlength="100" data-field="${k}" value="${esc(s[k])}"></label>`
  })
  const base = {
    buyer:'client', pace:'first', stage:'new', offer:60, previous:1, agreed:50, mode:'paid',
    rate:30, flat:0, fee:0, reserve:0, otherCost:0, minimum:0, doneHours:3, deadline:'',
    available:8, schedule:false, repeatJobs:false, weekly:1, weeks:46, accept:false
  }
  // All balances are in cents. Round only at the individual line and fee boundaries.
  function ledger(s, job, n) {
    const {work, costs} = job.parts(n)
    const minutes = s.stage === 'done' ? [['My recorded time',60*s.doneHours]] : work
    const lines = minutes.map(([name,time]) => [name,round(time),cents(time*s.rate/60)])
    const expenses = [...costs,['Other costs',s.otherCost]].map(([name,cost]) => [name,cents(cost)])
    const outlay = expenses.reduce((sum,x) => sum+x[1],0)
    const time = round(lines.reduce((sum,x) => sum+x[1],0))
    const labor = lines.reduce((sum,x) => sum+x[2],0)
    const floor = Math.max(0, cents(s.minimum)-labor-outlay)
    const gross = net => net ? Math.ceil((net+cents(s.flat))/(1-s.fee/100)-1e-7) : 0
    const target = gross(labor+outlay+floor)
    const quote = s.mode === 'gift' ? 0 : s.mode === 'cost' ? gross(outlay) : target
    const pay = price => {
      const fee = price ? cents(s.flat)+Math.round(price*s.fee/100) : 0
      const left = price-fee-outlay
      const save = Math.max(0,Math.round(left*s.reserve/100))
      const take = left-save
      return {fee,left,save,take, hourly:time ? money(Math.round(take*60/time))+'/h' : 'No time entered'}
    }
    return {lines,expenses,outlay,time,labor,floor,target,quote,pay}
  }
  function estimate(s, job) {
    const {cost, pick, f, word} = forms(s)
    const {n,unit,bad} = job
    const done = s.stage === 'done', checking = s.stage === 'bid', changed = s.stage === 'more'
    const family = s.buyer === 'family', personal = s.buyer !== 'client'
    const full = ledger(s,job,n)
    const old = changed && s.previous < n ? ledger(s,job,s.previous) : null
    const delta = old ? full.quote-old.quote : 0
    const ask = old ? cents(s.agreed)+delta : full.quote
    const offered = cents(s.offer)
    const accepting = checking && s.accept
    const price = accepting ? offered : ask
    const pay = full.pay(price), bid = full.pay(offered)
    const small = checking && offered < ask
    let fits = 0
    if (small) for (let i=Math.min(n-1,100);i>0;i--) if (ledger(s,job,i).quote<=offered) {fits=i;break}
    const option = fits ? `I could do just ${count(fits,unit)} for ${money(ledger(s,job,fits).quote)} instead.${job.smaller?job.smaller(fits):''}` : ''
    const delayed = !done && s.schedule && full.time > 60*s.available
    const period = s.deadline.trim()
    const timing = done ? '' : delayed ? `I can’t fit this in${period?' by '+period:''}. Would a later date work?` :
      s.schedule && period ? `Could we aim for ${period} once we confirm the details?` : 'When do you need it?'
    const greet = family ? 'Happy to help with this. ' : personal ? 'Thanks for thinking of me! ' : ''
    const scope = job.scope
    const extras = job.extra || ''
    let message
    if (bad) message = bad.message
    else if (done) {
      const bill = s.mode==='gift' ? 'It’s my gift to you. Nothing to pay.' :
        s.mode==='cost' ? `Could you cover ${money(price)} in expenses? The time is my gift.` :
        `Would ${money(price)} work for you? ${full.outlay?money(full.outlay)+' covers supplies and expenses. ':''}${money(price-full.outlay)} covers the work${payOrNothing(pay.fee)}.`
      message = `${personal?'Thanks for thinking of me! ':''}The work is finished. ${scope} ${job.receipt || ''}\n${bill}`
    } else {
      const lead = accepting ? `Your offer of ${money(price)} would work for the scope below.` :
        old ? `For ${n-s.previous===1?'one more '+unit:'the extra '+count(n-s.previous,unit)}, I’d add ${money(delta)} to our ${money(cents(s.agreed))} agreement. That makes ${money(price)} total.` :
        s.mode==='gift' ? 'I’d love to do this as a gift. Nothing to pay.' :
        s.mode==='cost' ? `I’ll give you my time. ${money(price)} covers my expenses${payOrNothing(pay.fee)}.` :
        small ? `Thanks for offering ${money(offered)}. I’d need ${money(ask)} for the full job.` :
        `My estimate is ${money(price)} total.`
      message = `${greet}${lead}\n${scope} ${extras}\n${!accepting && option ? option+'\n' : ''}${s.pace==='first'?job.trial:job.check} ${timing}`
    }
    const priceControls = pick('stage','What’s happening?', ['new','Quote'],['bid','Check an offer'],['more','Adding more'],['done','Finished']) +
      (checking ? cost('offer','Their offer for everything') + pick('accept','Draft my reply at', [false,'My price'],[true,'Their offer']) : '') +
      (changed ? grid(f('previous','Original '+unit+'s','',1,100,1),cost('agreed','Agreed total')) + hint('Only added units are repriced. Keep the same scope. If the original work changes, choose Quote to price the whole job again.') : '') +
      (done ? f('doneHours','Hours worked, including setup and travel','h',0.01,5000) : '') +
      pick('buyer','Who asked?', ['family','Family'],['friend','Friend or neighbor'],['client','Customer']) +
      (!changed && !checking ? pick('mode','What to charge', ['paid','Full price'],['cost','Costs only'],['gift','Gift']) : '') +
      (!done ? pick('pace','My experience', ['first','First time'],['pro','I do this regularly']) : '')
    const warning = small ? `${money(ask-offered)} below your price. ${option || `One ${unit} alone comes to ${money(ledger(s,job,1).quote)}.`}` :
      checking ? `The offer covers your price with ${money(offered-ask)} to spare.` : ''
    const answer = bad ? bad.head : `${money(price)} for ${count(n,unit)}`
    const sub = bad ? bad.sub : checking ? `Their ${money(offered)} leaves ${bid.hourly} · your ${money(ask)} leaves ${full.pay(ask).hourly}.${s.reserve?' After reserve.':''}` :
      `${job.short} · ${duration(full.time)} · ${money(Math.round(price/n))}/${unit} on average. ${pay.hourly} left${s.reserve?' after reserve':' before tax'}.`
    const rates = grid(cost('otherCost','Other job costs'),...(job.unit==='window'?[]:[cost('minimum','Job minimum before fees')]),f('fee','Payment fee','%',0,75),cost('flat','One flat payment fee'),f('reserve','My tax reserve','%',0,100))
    const summary = row('Total work',duration(full.time)) +
      full.lines.map(([name,time,value]) => row(name+' · '+duration(time),money(value))).join('') +
      full.expenses.filter(x=>x[1]).map(([name,value])=>row(name,money(value))).join('') +
      (full.floor?row('Up to minimum',money(full.floor)):'') +
      (full.target>full.labor+full.outlay+full.floor ? row('To cover payment fees',money(full.target-full.labor-full.outlay-full.floor)) : '') +
      row('Full price',money(full.target)) +
      (old ? row('Previous scope at these rates',money(old.quote)) + row('Agreed price + addition',`${money(cents(s.agreed))} + ${money(delta)}`) : '') +
      (price !== full.target ? row(price<full.target?'Below full price':'Above full price',money(Math.abs(price-full.target))) : '')
    const result = row(accepting?'Offer in reply':'In my reply', money(price)) +
      row('Costs + payment fee',`${money(full.outlay)} + ${money(pay.fee)}`) +
      (s.reserve ? row('My reserve',money(pay.save)) : '') +
      row(pay.take<0?'I cover the loss':'Left for me',`${money(pay.take)} · ${pay.hourly}`) +
      (pay.take<0 ? hint('This leaves some of the bills on you, even before counting your time.') : '') +
      pick('repeatJobs','Repeat this job?', [false,'Once'],[true,'Every week']) +
      (s.repeatJobs ? grid(f('weekly','Jobs per week','',1,100,1),f('weeks','Working weeks','',1,52,1)) +
        row('Week · '+duration(full.time*s.weekly),money(pay.take*s.weekly)) + row('Year · '+s.weeks+' weeks',money(pay.take*s.weekly*s.weeks)) +
        (full.time*s.weekly>10080?hint('That work exceeds the total hours in a week.'):'') : '')
    const timetable = done ? '' : pick('schedule','Do they have a deadline?', [false,'Ask first'],[true,'Check a date']) +
      (s.schedule ? grid(word('deadline','Requested finish'),f('available','Hours I can spare','h',0,5000)) +
        hint(delayed ? `Short by ${duration(full.time-60*s.available)}. Ask to move the date before agreeing.` :
          `${duration(60*s.available-full.time)} to spare if everything is ready.`) : '')
    const caution = checking ? warning : changed && old ? `Add ${money(delta)} for the extra ${count(n-s.previous,unit)}.` :
      s.mode!=='paid' ? `You’re giving ${money(full.target-price)} off the full price and ${duration(full.time)} of your time.` :
      done ? 'No price agreed yet. Replace the sample hours and expenses with your actual totals.' :
      s.useTrial ? 'Based on your timed sample. Check the width, lining and stitching match the other panels.' :
      s.pace==='first' ? job.tip : job.proTip || 'Set the minutes from a similar job you’ve finished.'
    return {
      breakdown:bad||job.issues?.length||old||checking||s.mode!=='paid'?'':`${money(full.labor)} labor + ${money(full.outlay)} costs${full.floor?' + '+money(full.floor)+' minimum adjustment':''}${full.target>full.labor+full.outlay+full.floor?' + '+money(full.target-full.labor-full.outlay-full.floor)+' fees':''}`,
      headline:answer, summary:old?money(delta)+' extra · '+money(price)+' total':answer, sub, visual:job.visual,
      controls:job.controls + (bad ? '' : priceControls),
      detail:bad ? '' : card('Time and materials',hint(done?'Use your receipts and actual hours.':'The starting minutes are a sample budget for each step. Use your pace.') + job.inputs + timetable) +
        card('What this pays',hint(`Your hourly goal is ${money(cents(s.rate))} before tax. Include overhead in other costs. Set your own reserve for taxes.`) + rates + summary + result),
      recipient:bad ? 'Ask before quoting' : done ? 'Payment note' : checking && !accepting && small ? 'Counteroffer' : (personal?'Text to '+(family?'family':'a friend or neighbor'):'Customer estimate'),
      message:message.trim().replace(/ +\n/g,'\n'), note:bad?'':caution, next:job.next, carry:job.carry,
      issues:[...(job.issues || []),...(!bad && changed && !old ? ['Enter fewer original units than the new total.'] : [])]
    }
  }
  function payOrNothing(fee) {return fee ? ' and the payment fee' : ''}
  function change(s,k) {
    if(k==='trialMinutes')s.trialSet=true
    if(s.trialSet && ['panel','hand','lined'].includes(k))s.trialSet=false
    if(k==='stage') {
      if (s.stage==='bid'||s.stage==='more') s.mode='paid'
      s.accept=false
    }
  }


  const textile = `<pattern id="weave" width="6" height="6" patternUnits="userSpaceOnUse">
      <path d="M1 0v6M4 0v6M0 3h6" stroke="#fff" stroke-width=".8" opacity=".2"/>
      <path d="M0 0h6" stroke="#142b26" stroke-width=".6" opacity=".25"/></pattern>`
  function board(name,art,caption,tools) {
    return `<div class="work-board"><svg viewBox="0 0 460 220" role="img" aria-label="${esc(name)}" xmlns="http://www.w3.org/2000/svg">
      <defs>${textile}</defs>${art}</svg><div class="trade-caption">${caption}</div>${tools}</div>`
  }
  function hemBoard(s,diff,finish) {
    const {pick} = forms(s)
    const distance = Math.min(85,28+Math.abs(diff)*5)
    const old = diff>=0 ? 190 : 190-distance
    const target = diff>0 ? 190-distance : 190
    const fill = '#347260'
    const status = diff>0 ? 'Lift '+inch(diff) : diff<0 ? inch(-diff)+' short' : 'Same edge'
    return board(`${inch(s.actual)} to ${inch(finish)}. ${status}.`,`
      <path d="M0 0H460V220H0Z" fill="#e9e2cf"/>
      <path d="M0 55H460M0 110H460M0 165H460" stroke="#b69f7b" opacity=".25"/>
      <rect x="33" y="-4" width="238" height="${old+11}" fill="#826d51" opacity=".17"/>
      <rect x="28" y="-4" width="238" height="${old+4}" fill="${fill}"/>
      <rect x="28" y="-4" width="238" height="${old+4}" fill="url(#weave)"/>
      <path d="M37 0V${old-10}H257V0" stroke="#d0e1d5" fill="none" stroke-dasharray="5 3"/>
      ${s.lined ? `<path d="M50 0H248V${old-18}H50Z" fill="#f9efdb"/><path d="M55 0V${old-23}H243V0" fill="none" stroke="#a3875f" stroke-dasharray="4 3"/>` : ''}
      ${diff>0 ? `<rect x="28" y="${target}" width="238" height="${distance}" fill="#e4aa73" opacity=".45"/>
      <path d="M28 ${target}H266" stroke="#ffdf8c" stroke-width="3"/>
      ${times(3,i=>`<g transform="translate(${62+i*75} ${target}) rotate(28)"><path d="M0 -17V18" stroke="${s.lined?'#8f6b36':'#f4f4ed'}" stroke-width="2.5"/><circle cy="-17" r="5.5" fill="#9e3921" stroke="#fff8e6"/></g>`)}`:''}
      <path d="M28 ${target}H298M266 ${old}H298" stroke="#a45131" stroke-width="2" stroke-dasharray="6 4"/>
      <path d="M289 ${target}V${old}" stroke="#a45131" stroke-width="2"/>
      <path d="M291 0h169v30H291Z" fill="#e4b651"/>
      ${times(29,i=>`<path d="M${292+i*6} 0v${i%4?9:19}" stroke="#78522a"/>`)}
      <text x="312" y="60" font-weight="600">${inch(s.actual)} now</text>
      <text x="312" y="85">${inch(finish)} goal</text>
      <text x="312" y="156" font-weight="700" fill="#873b23">${status}</text>
      <rect x="63" y="17" width="166" height="36" rx="4" fill="#fffdf1"/>
      <text x="146" y="41" text-anchor="middle">${inch(s.panel)} wide</text>`,
      diff>0 ? `${count(s.qty,'panel')} · ${inch(s.panel*s.qty)} of bottom edge${s.lined?' plus lining':''}. Pin the new edge. Leave room for the fold before cutting.` :
      'Check both sides of each hanging panel before making a change.',
      pick('lined','Layers to shorten',[false,'Fabric only'],[true,'Fabric + lining']))
  }
  add('hem',{
    title:'Hemming', question:'How much should I charge to hem curtains?', change,
    defaults:{...base,buyer:'family',qty:4,panel:52,drop:90,gap:0,actual:96,lined:false,hand:false,
      useTrial:false,trialMinutes:30,trialSet:false,ownerPress:false,setup:10,pin:6,seam:10,press:4,lining:9,blind:24,thread:2},
    render(s) {
      const {f,pick,mins,cost}=forms(s)
      const finish = s.drop-s.gap, diff = +(s.actual-finish).toFixed(10)
      const edges = s.lined?'fabric and lining':'fabric only'
      const method = s.hand?'hand stitching':'machine stitching'
      const goal = `${inch(finish)} from fabric top to bottom`
      const bad = finish<=0 ? {head:'Check the finished length',sub:'The gap has to be smaller than the drop.',message:'Can you measure from the fabric top to the desired hem?'} :
        diff<=0 ? {
          head:diff ? inch(-diff)+' too short' : 'No hemming needed',
          sub:`${inch(s.actual)} now · ${goal}.`,
          message:diff ? `These panels measure ${inch(s.actual)}, which is ${inch(-diff)} short of our ${inch(finish)} target. Can we check for a longer size before I alter anything?` :
            `The panels measure ${inch(s.actual)}, right at our target. Let’s hang them and check both corners of each before paying for hemming.`
        } : null
      const trialIssue = bad||s.stage==='done'||!s.useTrial ? '' :
        !s.trialSet||s.trialMinutes<=0 ? `Time one ${inch(s.panel)} panel with ${method}, ${edges}. Include marking and pressing.` :
        s.ownerPress&&s.press>=s.trialMinutes ? 'Minutes saved must be less than the time for one complete panel.' : ''
      const result = estimate(s,{
        n:s.qty,unit:'panel',bad,short:`${inch(diff)} shorter · ${edges}`,
        visual:hemBoard(s,diff,finish),
        controls:grid(f('qty','Individual panels','',1,100,1),f('panel','Flat width each','in',1),
          f('actual','Measured length','in',1), f('drop','Top to floor','in',1),f('gap','Gap above floor','in',-24,120),bad?'':cost('rate','Pay goal per hour'))+
          hint(`${s.qty%2===0?count(s.qty/2,'pair')+' · ':''}${goal}. Use a negative gap for fabric on the floor.`) +
          (bad?'':pick('hand','New hem',[false,'Machine sewn'],[true,'By hand']))+
          (bad||s.stage==='done'?'':pick('useTrial','Time per panel',[false,'Estimate steps'],[true,'I timed one'])+
            (s.useTrial?mins('trialMinutes','One complete panel')+(s.trialSet||s.trialMinutes<=0?'':pick('trialSet',`Does your time cover ${inch(s.panel)}, ${method}, ${edges}?`, [true,'Yes, use '+s.trialMinutes+' minutes'])):'')+
            pick('ownerPress','Final pressing',[false,'I do it'],[true,'They do it'])+
            (s.ownerPress?mins('press','Minutes saved per panel'):'')),
        issues:trialIssue?[trialIssue]:[],
        inputs:(s.stage==='done'?'':(s.useTrial?mins('setup','Batch setup')+hint('Use a panel of this width, lining and finish. Include marking and pressing, leaving out batch setup.'):grid(mins('setup','Batch setup'),mins('pin','Mark each panel'),s.hand?mins('blind','Hand sew per 52″'):mins('seam','Machine sew per 52″'),
          s.lined?mins('lining','Lining hem per 52″'):'',s.ownerPress?'':mins('press','Press each panel'))))+cost('thread','Thread and supplies, whole batch'),
        parts:n=>({
          work:s.useTrial?[['Batch setup',s.setup],['Timed panels',n*Math.max(0,s.trialMinutes-(s.ownerPress?s.press:0))]]:[['Batch setup',s.setup],['Mark and press',n*(s.pin+(s.ownerPress?0:s.press))],[s.hand?'Hand sewing':'Machine sewing',n*s.panel/52*(s.hand?s.blind:s.seam)],
            ...(s.lined?[['Lining hems',n*s.panel/52*s.lining]]:[])],
          costs:[['Supplies',s.thread]]
        }),
        scope:`${count(s.qty,'panel')}, ${s.qty===1?'':'each '}${inch(s.panel)} wide, shortened from ${inch(s.actual)} to ${inch(finish)} measured from the fabric top. That includes ${method}${s.ownerPress?'':' and pressing'}, ${edges}.${s.ownerPress?' You’ll handle the final pressing.':''}`,
        extra:'Drop-off and pickup on your end.',
        trial:s.qty===1?'Could you mark the length you want while it’s hanging?':'Could you mark each length while they’re hanging? I’ll show you the first finished panel before I do the rest.',
        check:'Please confirm the pinned lengths on every panel before I cut.',
        tip:'Time one panel from marking to pressing. Set your hourly goal.',
        carry:{fitMode:'both',actual:s.actual},next:[['gap','Check the floor gap'],['sew','Quote new panels']]
      })
      if(trialIssue)return {...result,breakdown:'',headline:'Check the time per panel',summary:'Check the time per panel',
        sub:trialIssue,note:'',detail:'',message:''}
      return result
    }
  })


  function windowBoard(s) {
    const shown = Math.min(4,s.windows)
    const hardware = s.service!=='cloth', fabric = s.service!=='rod'
    const pane = i => `<g transform="translate(${230+(i-(shown-1)/2)*(shown>3?111:149)} ${shown>3?24:0}) scale(${shown>3?.78:1})">
      <rect x="-55" y="58" width="110" height="120" fill="#fffbee"/>
      <rect x="-48" y="64" width="96" height="107" fill="#a8cccd"/>
      <path d="M-48 150Q-32 115 -10 136Q26 91 48 125V171H-48Z" fill="#749890" opacity=".45"/>
      <path d="M0 64V171M-48 116H48" stroke="#fffbee" stroke-width="5"/>
      <path d="M-60 178H60" stroke="#fffbee" stroke-width="7"/>
      <path d="M-62 39H62" stroke="${hardware?'#653827':'#807d72'}" stroke-width="5" stroke-linecap="round"/>
      ${hardware?times(s.mounts,j=>`<path d="M${-55+110*j/(s.mounts-1)} 22v17" stroke="#653827" stroke-width="3"/>
        <circle cx="${-55+110*j/(s.mounts-1)}" cy="22" r="5.5" fill="#b95933" stroke="#fffbed"/>`):''}
      ${fabric?times(s.each,j=>{
        const w=Math.min(40,108/s.each)
        const x=j%2?56-w*(1+Math.floor(j/2)):-56+w*Math.floor(j/2)
        return `<g transform="translate(${x} 40)"><path d="M0 0h${w}v151H0Z" fill="url(#folds)" stroke="#e0bb90" stroke-width=".5"/><path d="M0 145h${w}" stroke="#6d3f27" stroke-width=".75"/></g>`
      }):''}
    </g>`
    const status = [hardware?count(s.windows,'rod')+' · '+count(s.windows*s.mounts,'bracket'):'Rods in place',fabric?count(s.windows*s.each,'panel'):'No fabric'].join(' · ')
    return board(status,`
      <defs><linearGradient id="folds"><stop stop-color="#75432c"/><stop offset=".18" stop-color="#c79161"/><stop offset=".36" stop-color="#a45836"/><stop offset=".65" stop-color="#ebad74"/><stop offset=".85" stop-color="#d08354"/><stop offset="1" stop-color="#854423"/></linearGradient></defs>
      <path d="M0 0H460V220H0Z" fill="#e8e1ce"/><path d="M0 205H460" stroke="#d2b998" stroke-width="30"/>
      <path d="M0 188H460" stroke="#fff8e9" stroke-width="8"/>
      ${times(shown,pane)}`,
      `${s.windows>shown?'First 4 shown · ':''}${status} in total.`,
      forms(s).pick('service','What goes up?', ['cloth','Panels only'],['both','Rods + panels'],['rod','Rods only']))
  }
  add('hang',{
    title:'Hanging curtains',question:'How much should I charge to hang curtains?',change,
    defaults:{...base,pace:'pro',windows:3,each:2,mounts:2,service:'both',wall:'drywall',access:'clear',
      provided:true,hardware:36,measure:15,fix:12,hardWall:15,high:20,hang:8,trip:30,travel:8,clear:10,helper:0},
    render(s) {
      const {f,pick,mins,cost}=forms(s)
      const rods=s.service!=='cloth', panels=s.service!=='rod'
      const high=s.access==='difficult', hard=rods&&s.wall==='masonry'
      const kit=rods&&!s.provided
      const hardware = count(s.windows,'rod')+' with '+count(s.mounts,'bracket')+' each'
      const fabric = count(s.windows*s.each,'panel')
      const scope=[rods?hardware:'',panels?fabric+' on '+(rods?'those rods':'existing rods'):''].filter(Boolean).join(' and ')
      const wall=rods?(s.wall==='unverified wall'?'Wall type to confirm':s.wall==='drywall'?'Drywall':'Masonry'):''
      const method=rods?'mounts':'panels'
      const access=high?'high or obstructed access':'clear access'
      return estimate(s,{
        n:s.windows,unit:'window',
        visual:windowBoard(s),
        short:`${rods?(kit?'Kits included':'Their rod kits'):'Existing rods'}${panels?' · their curtains':''}`,
        controls:grid(f('windows','Windows','',1,100,1),panels?f('each','Panels per window','',1,100,1):'',
          rods?f('mounts','Brackets per rod','',2,12,1):'',cost('rate','Pay goal per hour')) +
          (rods?pick('provided','Who supplies the rod kits?', [true,'They do'],[false,'I do'])+
            pick('wall','Wall at the mounts', ['drywall','Drywall'],['masonry','Masonry'],['unverified wall','Unsure']):'')+
          cost('minimum','Minimum visit price before fees')+pick('access','Access at each window',['clear','Clear'],['difficult','High or obstructed']),
        inputs:(s.stage==='done'?'':grid(mins('trip','Round trip'),mins('clear','Unpack and clean up'),
          rods?mins('measure','Lay out each rod'):'',rods?mins('fix','Fit each bracket'):'',
          hard?mins('hardWall','Extra per masonry rod'):'',panels?mins('hang','Hang each panel'):'',
          high?mins('high','Extra per window'):''))+
          grid(cost('travel','Travel and parking'),kit?cost('hardware','Kit per window'):'',cost('helper','Helper and equipment'))+
          hint('One visit, one rod per window. Check bracket count against the actual kit. Use separate estimates for different wall types.'),
        parts:n=>({
          work:[['Drive, unpack and tidy',s.trip+s.clear],...(rods?[['Layout',n*s.measure],['Brackets',n*s.mounts*s.fix]]:[]),
            ...(hard?[['Masonry time',n*s.hardWall]]:[]),...(panels?[['Hang panels',n*s.each*s.hang]]:[]),...(high?[['Access time',n*s.high]]:[])],
          costs:[['Travel',s.travel],['Helper and equipment',s.helper],['Rod kits',kit?n*s.hardware:0]]
        }),
        scope:`One visit for ${count(s.windows,'window')} to fit ${scope}. ${wall?wall+' with '+access:'I’m allowing for '+access}.`,
        proTip:'One round trip. Replace the sample drive time and pay goal.',
        receipt:kit?'My total includes the rod kits.':'',
        extra:[rods?(kit?'My price includes the rod kits.':'You supply the complete rod kits.'):'No new holes or hardware.',panels?'You supply the curtains.':'No panels hung.','No removal, wall repair or hemming.'].join(' '),
        trial:`Could you send photos of the ${method} and each window, including the height? I’ll check ${rods?'the wall, hardware and ':''}access before confirming.`,
        check:`Please send photos and heights so I can confirm ${rods?'the wall, hardware and ':''}access. I’ll check with you before any extras.`,
        tip:'Time one window from start to finish. Count travel once and confirm access before booking.',
        next:[['rod','Plan one rod'],['measure','Get window measurements']]
      })
    }
  })


  function lay(s) {
    const length = s.drop-s.gap
    const usable = s.roll - s.join
    const widths = usable>0 ? Math.max(1,Math.ceil((s.panel+s.sides-s.join)/usable-1e-9)) : 0
    const blank = Math.max(0,length+s.turn)
    const cut = s.repeat ? Math.ceil(blank/s.repeat-1e-9)*s.repeat : blank
    const quarterYards = (drops, inches) => Math.ceil(drops*inches/9-1e-9)/4
    const cloth = n=>quarterYards(n*widths,cut)
    const backing = n=>s.lined?quarterYards(n*widths,blank):0
    return {length,widths,blank,cut,cloth,backing}
  }
  function rollBoard(s,plan) {
    const {widths,cut,cloth,backing,length,blank} = plan
    const drops = widths*s.qty
    const shown = Math.min(6,drops)
    const w = 315/Math.max(1,shown)
    const label = `${count(drops,'strip')} × ${inch(cut)} before rounding up`
    return board(label,`
      <defs><pattern id="print" width="40" height="44" patternUnits="userSpaceOnUse">
        <path d="M9 44Q31 26 13 0" stroke="#f6e6bc" fill="none" stroke-width="1.5"/>
        <path d="M19 20Q38 17 35 1Q20 3 19 20M18 29Q0 25 3 11Q18 15 18 29" fill="#c4ceac"/>
        <circle cx="28" cy="33" r="4" fill="#edac6c"/></pattern>
      <linearGradient id="bolt"><stop stop-color="#263e4e"/><stop offset=".5" stop-color="#70989c"/><stop offset="1" stop-color="#2e4656"/></linearGradient></defs>
      <rect width="460" height="220" fill="#eddfc7"/>
      ${times(16,i=>`<path d="M0 ${10+i*14}h460" stroke="#ceb997" opacity=".4"/>`)}
      <rect x="43" y="22" width="38" height="174" rx="10" fill="url(#bolt)"/>
      <ellipse cx="62" cy="22" rx="19" ry="10" fill="#ced8cd"/><ellipse cx="62" cy="22" rx="10" ry="5" fill="#283b42"/>
      ${times(shown,i=>`<g transform="translate(${88+i*w} 32)">
        ${s.lined?`<rect x="6" y="8" width="${w-8}" height="152" fill="#fffdf2" stroke="#d3bea1"/>`:''}
        <rect width="${w-8}" height="152" fill="#315967"/>
        <rect width="${w-8}" height="152" fill="${s.repeat?'url(#print)':'url(#weave)'}"/>
        <path d="M0 12h${w-8}M0 136h${w-8}" stroke="#efe5b8" stroke-dasharray="6 4"/>
      </g>`)}
      <path d="M416 32h10v152h-10" fill="none" stroke="#85512d" stroke-width="2"/>
      <text x="447" y="108" transform="rotate(-90 447 108)" text-anchor="middle">${inch(cut)} each</text>`,
      `${shown<drops?'First 6 strips shown. ':''}${inch(length)} finished + ${inch(s.turn)} for top and hem${s.repeat?' and '+inch(cut-blank)+' for the repeat':''}. ${count(widths,'width')} per panel · ${cloth(s.qty)} yd fabric${s.lined?' + '+backing(s.qty)+' yd lining':''}.`,
      forms(s).pick('lined','Construction', [false,'Single layer'],[true,'Add lining']))
  }
  add('sew',{
    title:'Sewing curtains',question:'How much should I charge for sewing curtains?',change,
    defaults:{...base,qty:4,panel:52,drop:90,gap:0,roll:54,join:1,sides:2,turn:12,repeat:0,lined:false,
      supplied:true,yard:16,liningYard:8,style:'pocket',notions:2,prep:20,cut:15,edge:45,pocket:20,
      tape:35,back:35,sewJoin:10},
    render(s) {
      const {f,pick,mins,cost}=forms(s)
      const plan=lay(s)
      const {widths,cut,blank,cloth,backing,length}=plan
      const pocket=s.style==='pocket'
      const header=pocket?'rod pocket':'pleat tape'
      const amount=n=>`${cloth(n)} yd of face fabric${s.lined?' and '+backing(n)+' yd of lining':''}`
      const joins=widths-1
      const issues=[]
      if (length<=0) issues.push('The gap must be smaller than the top-to-floor distance.')
      if (!widths) issues.push('A seam cannot use the whole roll width.')
      return estimate(s,{
        n:s.qty,unit:'panel',issues,
        visual:rollBoard(s,plan),
        short:`${s.lined?'Lined':'Unlined'} · ${header} · ${s.supplied?'their cloth':'cloth included'}`,
        controls:grid(f('qty','Panels','',1,100,1),f('panel','Flat finished width','in',1),
          f('drop','Fabric top to floor','in',1),f('gap','Gap above floor','in',-24,120), f('roll','Usable roll width','in',2,300),cost('rate','Pay goal per hour'))+
          (widths>1&&s.roll-s.sides>=1?`<button type="button" data-set="panel" data-value="${+(s.roll-s.sides).toFixed(10)}">Try ${inch(s.roll-s.sides)} to avoid a seam</button>`:'')+hint(`${inch(length)} finished length. Enter width before gathering and a negative gap for fabric on the floor.`)+
          pick('style','Heading',['pocket','Rod pocket'],['tape','Pleat tape'])+
          pick('supplied','Who supplies the cloth?', [true,'They do'],[false,'I do']),
        inputs:grid(f('sides','Both side turns','in',0,48),f('turn','Top + hem allowance','in',0,72),
          f('join','Width lost per join','in',0,12),f('repeat','Vertical repeat','in',0,150))+
          hint(`${inch(s.panel)} flat + ${inch(s.sides)} for the sides needs ${count(widths,'width')} per panel${joins>0?' with '+count(joins,'join'):''}. ${inch(length)} + ${inch(s.turn)} gives ${inch(blank)}${s.repeat?', rounded to '+inch(cut)+' for repeat matching':''}.`)+
          row(`${widths*s.qty} × ${inch(cut)} face`,cloth(s.qty)+' yd')+
          (s.lined?row(`${widths*s.qty} × ${inch(blank)} lining`,backing(s.qty)+' yd'):'')+
          hint('Cloth budget in quarter yards. Each strip gets a full width. Lining uses the same width and allowance. Check shrinkage, motif placement and heading depth before ordering.')+
          grid(s.supplied?'':cost('yard','Face per yard'),!s.supplied&&s.lined?cost('liningYard','Lining per yard'):'',cost('notions','Thread and trim per panel'))+
          (s.stage==='done'?'':grid(mins('prep','Batch setup'),mins('cut','Cut each face strip'),mins('edge','Sides and hem per panel'),
            pocket?mins('pocket','Pocket per panel'):mins('tape','Tape per panel'),joins>0?mins('sewJoin','Seam per join'):'',
            s.lined?mins('back','Fit lining per strip'):'')),
        parts:n=>({
          work:[['Setup',s.prep],['Cutting',n*widths*s.cut],['Edges',n*s.edge],[pocket?'Pockets':'Pleat tape',n*(pocket?s.pocket:s.tape)],
            ...(joins>0?[['Face joins',n*joins*s.sewJoin]]:[]),...(s.lined?[['Lining',n*widths*s.back]]:[])],
          costs:[['Thread and trim',n*s.notions],['Face fabric',s.supplied?0:cloth(n)*s.yard],['Lining',s.supplied?0:backing(n)*s.liningYard]]
        }),
        smaller:n=>` For that quantity, allow about ${amount(n)}.`,
        receipt:s.supplied?'You provided the cloth.':'The total includes cloth and trim.',
        scope:`${count(s.qty,'panel')} with ${pocket?(s.qty===1?'a rod pocket':'rod pockets'):header}, ${s.lined?'lined':'unlined'}, each ${inch(s.panel)} wide laid flat by ${inch(length)} long${joins>0?', '+count(joins,'face seam')+' each':''}.`,
        extra:`${s.supplied?'You supply':'I include'} the cloth (about ${amount(s.qty)} at ${inch(s.roll)} usable width). Sewing and trim included. Pickup only, no installation.`,
        trial:'Can we confirm the fabric and heading on a sample together before I commit?',
        check:'Please confirm the lengths, heading and pattern match before cutting.',
        tip:'Time one panel separately from setup. Set your hourly goal.',
        carry:{windows:1,each:s.qty,pick:'own',split:s.qty%2===0},next:[['width','Check gathered width'],['hang','Quote for one window']]
      })
    }
  })
})()
