(() => {
  'use strict'
  const { add, field, choose, escape:esc, inch } = window.Curtains
  const times = (n, fn) => Array.from({length:Math.min(n,100)}, (_,i)=>fn(i)).join('')
  const n = x => +x.toFixed(6)
  const units = (q, word) => `${q} ${word}${q===1?'':'s'}`
  const set = (key,val,label,on=false) => `<button type="button" data-set="${key}" data-value="${val}" aria-pressed="${on}">${label}</button>`
  const pair = (...fields) => `<div class="fields">${fields.join('')}</div>`
  const dim = (s,key,label,min=0,max=500) => field(key,label,s[key],'in',min,max)
  const box = content => `<div class="box fit-box">${content}</div>`
  const hint = text => `<p class="hint">${text}</p>`
  const source = (url,title) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a>`
  const roomCase = source('https://curtaincalc.com/curtain-size-calculator/','Curtain Calc')
  const hues = {
    Rose:['#5a343d','#8d4856','#bb7982','#ecb9bf'],
    Mist:['#38484c','#6c8182','#9faeae','#c5d3d3'],
    Moss:['#213d37','#446146','#779166','#afba80'],
    Clay:['#712e1f','#a84f35','#d88154','#f8bc81'],
    Ink:['#1f2f42','#334c62','#5c7992','#98adc3'],
    Oat:['#746449','#ad9467','#dbcaa6','#fff5d7']
  }
  function drawing(id,w,h,label,body,tone='Moss') {
    const stops = hues[tone] || hues.Moss
    return `<svg class="fit-art" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${id}fold"><stop stop-color="${stops[0]}"/><stop offset=".26" stop-color="${stops[1]}"/><stop offset=".68" stop-color="${stops[2]}"/><stop offset=".85" stop-color="${stops[3]}"/><stop offset="1" stop-color="${stops[1]}"/></linearGradient>
      <linearGradient id="${id}wall"><stop stop-color="#dfcfae"/><stop offset=".48" stop-color="#fbefd3"/><stop offset="1" stop-color="#e4d7bc"/></linearGradient>
      <linearGradient id="${id}sky" x2="0" y2="1"><stop stop-color="#95bac9"/><stop offset="1" stop-color="#ffe3a8"/></linearGradient>
      <pattern id="${id}stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="8" fill="#fdd587"/><rect width="3" height="8" fill="#ad4a27"/></pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#${id}wall)"/>${body}</svg>`
  }
  function outlook(id,x,y,w,h) {
    return `<g transform="translate(${x} ${y}) scale(${w/240} ${h/150})">
      <rect x="-3" y="3" width="246" height="154" fill="#69552c" opacity=".22"/>
      <rect width="240" height="150" fill="#fffbeb"/>
      <rect x="7" y="6" width="226" height="137" fill="url(#${id}sky)"/>
      <circle cx="156" cy="37" r="17" fill="#fff7c4"/>
      <path d="M7 73 Q62 37 132 68 T233 48V143H7Z" fill="#91ae91"/>
      <path d="M7 81 Q52 49 102 82 T233 64V143H7Z" fill="#538680"/>
      <path d="M7 96 Q109 73 233 104V143H7Z" fill="#ccb16b"/>
      ${times(17,i=>`<path fill="${['#37584c','#466b51','#76854d'][i%3]}" d="M${7+12*i} 143l11 -${22+i*29%31} 11 ${22+i*29%31}Z"/>`)}
      <path d="M66 128V95h42v33" fill="#fff1ce"/><path d="M62 96l25 -17 25 17" fill="#b05a39"/><path fill="#324e45" d="M76 102h8v11h-8zm17 0h7v20h-7z"/>
      <path d="M7 134Q56 109 119 127T233 123V143H7" fill="#2e5447"/>
      <path d="M120 3V146M5 70H235" stroke="#fffbea" stroke-width="5"/>
    </g>`
  }
  function cloth(id,x,y,w,h,folds,panels=1) {
    const step=w/folds
    return `<g transform="translate(${x} ${y})">
      <rect width="${w}" height="${h}" fill="#937c50"/>
      ${times(folds,i=>`<path fill="url(#${id}fold)" d="M${i*step} 0q${step/2} -2 ${step} 0v${h}q-${step/2} 2 -${step} 0Z"/>`)}
      <path stroke="#fff9cd" opacity=".66" stroke-dasharray="1.5 2" d="M0 ${Math.min(6,h/3)}H${w} M0 ${Math.max(h-6,h*2/3)}H${w}"/>
      ${times(Math.min(16,panels)-1,i=>`<path d="M${(i+1)*w/panels} 0v${h}" stroke="#211c13" stroke-width="2"/>`)}
    </g>`
  }
  const measureLine = (x1,x2,y) => `<path d="M${x1} ${y}H${x2}M${x1} ${y-6}v12M${x2} ${y-6}v12" stroke="#163d34" stroke-width="1.8"/>`
  const label = (x,y,t) => `<text x="${x}" y="${y}" text-anchor="middle" fill="#163d34" font-size="17" font-weight="650">${t}</text>`

  const windowDefaults = {width:64, span:72, fromRod:false, extra:4}
  const spanOf = s => s.fromRod ? s.span : n(s.width + 2*s.extra)
  function windowChange(s,key) {
    if (['width','extra'].includes(key) && !s.fromRod && s.width>0 && s.extra!==null) s.span=spanOf(s)
  }
  const windowInputs = s =>
    choose('fromRod','I measured',s.fromRod,[[false,'Window trim'],[true,'Rod between stops']]) +
    (s.fromRod ? dim(s,'span','Usable rod without decorative ends',1,700) :
      pair(dim(s,'width','Outside trim width',1),dim(s,'extra','Rod past each side',0,100)))

  const shopDefaults = {...windowDefaults, tone:'Moss', panel:52, pack:2, totalLabel:false, combined:52,
    fullness:2, split:true, qty:4, pick:'target'}
  function plan(s) {
    const span=spanOf(s), panel=s.totalLabel ? s.combined/s.pack : s.panel, target=span*s.fullness
    const step=s.split ? 2 : 1, ideal=Math.max(1,Math.ceil(target/(panel*step)-1e-11))*step
    const qty=s.pick==='target' ? ideal : s.qty
    return {span,panel,target,step,ideal,qty,packs:Math.ceil(qty/s.pack),flat:panel*qty}
  }
  function shopChange(s,key) {
    windowChange(s,key)
    if (key==='totalLabel' && s.totalLabel) s.combined=s.panel
    if (key==='totalLabel' && !s.totalLabel) s.panel=s.combined
    if (s.pick==='target') {
      const {ideal}=plan(s)
      if (ideal>0 && ideal<=1000) s.qty=ideal
    }
  }
  function product(s) {
    return pair(s.totalLabel ? dim(s,'combined','Width on label',1,1000) : dim(s,'panel','Width on label',1,1000),
      field('pack','Panels per pack',s.pack,'',1,12,1)) +
      choose('totalLabel','That width describes',s.totalLabel,[[false,'One flat panel'],[true,'The whole pack']]) +
      hint(`${units(s.pack,'panel')} × ${inch(plan(s).panel)} each = ${inch(plan(s).panel*s.pack)} per pack. Use flat widths before gathering.`)
  }
  const foldsInputs = s => (s.kSpan!=null?hint('The kitchen plan opens from the middle. Choose equal sides.'):choose('split','Open the curtains',s.split,[[true,'From the middle'],[false,'To one side']])) +
     field('fullness','Target flat width ÷ rod span',s.fullness,'×',1,5)
  const countInput = s => s.pick==='own' ? field('qty','Panels to hang',s.qty,'',1,1000,1) : ''
  function order(s,p) {
    const spare=p.packs*s.pack-p.qty
    return `${units(p.packs,'pack')} · ${s.split ? (p.qty%2 ? 'uneven split' : p.qty/2+' per side') : p.qty+' to one side'}${spare ? ' · '+spare+' spare' : ''}`
  }
  const carryPlan = (s,p) => ({span:p.span, panel:p.panel, qty:p.qty})
  const planIssues = (s,p) => s.split && p.qty%2 ? ['Use an even panel count for equal sides or open to one side.'] : []
  function widthScene(s,p,q,id) {
    const ratio=q*p.panel/p.span, clothWidth=196*Math.min(1,ratio), sides=s.split?2:1
    const count=Math.max(1,Math.min(27,Math.round(5*ratio/sides)))
    const start=17, end=213, trim=196*(s.fromRod?1:s.width/p.span)
    return drawing(id,230,161,`${units(q,'panel')} drawn across ${inch(p.span)}${ratio<1?' with uncovered space':''}`,
      outlook(id,115-trim/2,31,trim,100) +
      `<path d="M0 143H230V161H0" fill="#b48962"/><path stroke="#faf1d5" stroke-width="7" d="M0 139H230"/>
       <path d="M9 18H221" stroke="#3d3831" stroke-width="4"/><g fill="#393932"><circle cx="9" cy="18" r="5"/><circle cx="221" cy="18" r="5"/></g>` +
      cloth(id,start,19,clothWidth/sides,124,count,q/sides) +
      (s.split?cloth(id,end-clothWidth/2,19,clothWidth/2,124,count,q/2)+
        `<path d="M115 19V143" stroke="#402e1c" opacity="${ratio>=1?.72:0}"/>`:'') +
      (ratio<1 ? `<path d="M${start+clothWidth/sides} 149h${196-clothWidth}" stroke="#a63c23" stroke-width="5"/>`:''),s.tone)
  }
  const widthVerdict = (s,p,q) => {
    const flat=q*p.panel
    if (n(flat)<n(p.span)) return `${inch(p.span-flat)} uncovered even flat`
    if (n(flat)<n(p.target)) return `Spans the rod · ${inch(p.target-flat)} under target`
    if (n(flat)===n(p.target)) return 'Exactly on target'
    return `${inch(flat-p.target)} above target`
  }
  function widthAdvice(s,p){
    const {ideal,step,panel,span,qty}=p
    const less=qty<ideal?qty:ideal-step
    if(qty*panel<span)return 'These leave a gap even flat. Choose more fabric.'
    if(less>0 && less*panel>=span && Math.ceil(less/s.pack)<Math.ceil(ideal/s.pack)){
      const across=span/(s.split?2:1)
      return `${units(Math.ceil(less/s.pack),'pack')} still covers flat. Try ${inch(less*panel/(s.split?2:1))} of fabric across ${inch(across)}${s.split?' on one side':''}. If you like those folds, skip the extra pack${Math.ceil(ideal/s.pack)-Math.ceil(less/s.pack)>1?'s':''}.`
    }
    return `${widthVerdict(s,p,qty)}. Hang a sample to check the folds, edges and space when open.`
  }
  function comparison(s,p) {
    const other=p.qty!==p.ideal ? p.qty : p.ideal>p.step ? p.ideal-p.step : p.ideal+p.step
    const opts=[other,p.ideal].sort((a,b)=>a-b)
    return `<div class="fit-options">${opts.map((q,i)=>{
      const target=q===p.ideal
      return set('trial',target?0:q,widthScene(s,p,q,'wf'+i)+
        `<span class="fit-cap"><b>${units(Math.ceil(q/s.pack),'pack')} · ${(q*p.panel/p.span).toFixed(2)}×</b>
        <span>${units(q,'panel')} · ${inch(q*p.panel)} flat</span>
        <span>${widthVerdict(s,p,q)}</span></span>`,p.qty===q)
    }).join('')}</div>`
  }

  add('width',{
    title:'Curtain width', question:'How wide should curtains be compared to the window?',
    defaults:{...shopDefaults,trial:0},
    change(s,key) {
      const previous=s.qty
      if(key==='trial') {
        s.pick=s.trial===0?'target':'own'
        if(s.trial) s.qty=s.trial
      }
      shopChange(s,key)
      if(s.delivered && (previous!==plan(s).qty || key==='qty'))s.checkedLength=false
    },
    render(s) {
      const p=plan(s), {span,flat,panel,qty,target,packs}=p
      const ratio=(flat/span).toFixed(2), threshold=flat/s.fullness
      const kitchen=s.kSpan!=null
      const carry={...carryPlan(s,p),showStack:true}
      if(kitchen)Object.assign(carry,{kSpan:span,kPanel:panel,kCount:true,kQty:qty,kFull:s.fullness})
      if(s.stepView)for(const key of ['stepView','listing','delivered','actual','varied','lengths','checkedLength','titleLength','secondLength','twoLengths'])carry[key]=s[key]
      return {
        headline:`${units(packs,'pack')} · ${ratio}× the rod width`,
        sub:`${s.fromRod?inch(span)+' between stops':inch(s.width)+' of trim + '+inch(s.extra)+' each side = '+inch(span)+' of rod'}. Your ${s.fullness}× target is ${inch(target)} flat. ${s.pick==='target'?'The check marks the first option to reach it.':inch(flat)+' selected.'}`,
        visual:comparison(s,p) + box(`<b>${order(s,p)} · ${inch(panel)} each</b>${hint(widthAdvice(s,p))}`),
        controls:windowInputs(s)+product(s),
        detail:foldsInputs(s)+choose('pick','Panel count',s.pick, [['target','Meet my target'],['own','Try my count']])+countInput(s)+
          box(`<b>${inch(span)} × ${s.fullness} = ${inch(target)} flat</b>${hint(`${s.split?'Divide between two sides and round each up to whole panels.':'Round up to whole panels.'} Then round up to whole packs. ${units(qty,'panel')} reach ${s.fullness}× up to a ${inch(threshold)} span. Both pictures show the curtains drawn, with illustrative folds.`)}`)+
          hint(`The 4″ extensions and 2× folds are example choices from our ${roomCase} trial. ${source('https://www.target.com/p/nicetown-faux-linen-full-blackout-curtains-thermal-insulated-noise-reducing-window-drapes-for-living-room-bedroom-52w-x-90l-cream/-/A-1006302883','One label')} gives both 52″ per panel and 104″ per pair.`),
        recipient:'Ask the seller about width',
        message:`I have ${inch(span)} between the stops. Does the ${inch(s.totalLabel?s.combined:s.panel)} width on the label cover ${s.totalLabel?'the entire pack':'one flat panel'}? I’m counting ${units(s.pack,'panel')} per pack. ${flat<span?`Even laid flat, ${units(qty,'panel')} would leave ${inch(span-flat)} uncovered. What wider size would you suggest for ${inch(target)} total?`:`Would ${units(packs,'pack')} let me hang ${units(qty,'panel')} (${inch(flat)} total, ${ratio}×), ${s.split?qty/2+' on either side':'all to one side'}?`}`,
        next:kitchen?[['kitchen','Check the kitchen lengths']]:[['size',s.delivered?'Recheck the delivery':s.listing?'Recheck the listing':'Check the lengths'],['rod','Will they stack clear?']],
        issues:planIssues(s,p),carry
      }
    }
  })


  const fit = (length,goal) => n(length-goal)===0 ? 'On target' : length>goal ? `${inch(length-goal)} extra` : `${inch(goal-length)} short`
  const listingURL='https://www.target.com/p/joydeco-2pk-light-filtering-linen-blend-curtains-with-back-tabs-rod-pocket-52-x-90-loden/-/A-1011023725'
  const lengthSource='https://www.houzz.com/discussions/2675089/how-to-fix-my-curtain-panel-screw-up'
  function lengthsScene(s,goal,rows) {
    const max=Math.max(goal,...rows.map(r=>r[1])), k=152/max, base=20+k*goal
    const width=280/rows.length
    const body=`<path d="M0 0H340V200H0Z" fill="#eddfc1"/>
      <path d="M10 19H330" stroke="#3f3426" stroke-width="5"/>
      <g fill="#96743d"><circle cx="10" cy="19" r="6"/><circle cx="330" cy="19" r="6"/></g>
      ${rows.map(([,length],i)=>{
        const x=35+i*width, w=width-10, y=20+k*length
        return cloth('stock',x,20,w,k*length,Math.max(3,Math.round(w/18))) +
         (length>goal?`<rect x="${x}" y="${base}" width="${w}" height="${y-base}" fill="url(#stockstripe)"/>`:
          `<rect x="${x}" y="${y}" width="${w}" height="${base-y}" fill="#fdfbf5" stroke="#b78c5e" stroke-dasharray="3 3"/>`)
      }).join('')}
      <path d="M14 ${base}H326" stroke="white" stroke-width="4"/><path d="M14 ${base}H326" stroke="#1d4138" stroke-dasharray="5 3" stroke-width="2"/>`
    return drawing('stock',340,185,`Top edges aligned. Dashed line at ${inch(goal)}. ${rows.map(([name,x])=>name+' '+fit(x,goal)).join('. ')}`,body,s.tone)+
      `<div class="fit-key">${rows.map(([name,length])=>`<div>${name}<b>${inch(length)}</b>${fit(length,goal)}</div>`).join('')}</div>` +
      hint(`Dashed line · ${inch(goal)} from the fabric top. Stripes show extra length.`)
  }
  function delivery(s,p,goal,measurements) {
    const groups=[...new Set(measurements)].sort((a,b)=>a-b).map(length=>[measurements.filter(x=>x===length).length,length])
    const tooShort=groups.filter(([,x])=>x<goal), extra=groups.filter(([,x])=>x>goal)
    const summary=groups.map(([q,x])=>`${q} at ${inch(x)}`).join(', ')
    const basics=`I measured ${units(p.qty,'panel')} from fabric top to hem (${summary}). They’re ${inch(p.panel)} wide each.`
    if(tooShort.length) return {
      headline:`${inch(goal-groups[0][1])} short at worst`,
      sub:`Keep the set unaltered. You need ${inch(goal)} from fabric top to hem.`,
      recipient:'Ask the seller for an exchange',
      message:`${basics} I need ${inch(goal)} finished. These came ${s.pack} per pack. Can I exchange ${tooShort.map(([q,x])=>q+' at '+inch(x)).join(', ')} or should I return the whole set?${extra.length?' Can the long panels go back too?':''} I’ll leave everything unaltered.`
    }
    if(extra.length) {
      const count=extra.reduce((a,[q])=>a+q,0)
      return {
        headline:groups.length===1 ? `${inch(extra[0][1]-goal)} extra per panel` : `Shorten ${count} of ${p.qty} panels`,
        sub:`Aim for ${inch(goal)} finished. Pin each panel in place before agreeing to a cut.`,
        recipient:'Ask for a hemming quote',
        message:`${basics} Could you quote shortening ${extra.map(([q,x])=>`${units(q,'panel')} from ${inch(x)} by ${inch(x-goal)}`).join(' and ')} to ${inch(goal)} finished? That’s ${inch(count*p.panel)} of bottom edge. Let’s check each hanging length, the lining and the hem finish before cutting.`,
        next:extra.length===1 ? [['hem',`Maker’s estimate for ${units(count,'panel')}`]] : [],
        ...(extra.length===1?{carry:{...carryPlan(s,p),qty:count,actual:extra[0][1],pick:'own'}}:{})
      }
    }
    return {
      headline:`All ${p.qty} match ${inch(goal)}`,
      sub:'No shortening expected. Hang one at the intended height first.',
      recipient:'Send the fitting plan',
      message:`${basics} Let’s hang one with the top at ${inch(s.drop)} above the floor and check both ends and the middle. We’re aiming for ${finish(s.gap)} on a ${inch(p.span)} span.`
    }
  }
  function finish(gap) {
    return gap>0?inch(gap)+' above the floor':gap<0?inch(-gap)+' on the floor':'a hem just touching the floor'
  }
  add('size',{
    title:'Curtain size', question:'What size curtains do I need?',
    defaults:{...shopDefaults, stepView:'find', drop:90, gap:0, titleLength:90, secondLength:96, twoLengths:true,
      listing:false, delivered:false, actual:96, varied:false, lengths:'', checkedLength:false},
    change(s,key) {
      const previousCount=s.qty
      shopChange(s,key)
      if(key==='stepView'){
        s.delivered=s.stepView==='arrived'
        s.listing=s.stepView==='listing'
      }
      if((key==='stepView'||key==='delivered') && s.delivered){
        s.qty=plan(s).qty
        s.pick='own'
      }
      if(key==='actual') s.checkedLength=true
      if(key==='qty'||key==='varied'||s.qty!==previousCount) s.checkedLength=false
    },
    render(s) {
      const p=plan(s), {qty,panel,flat,span,packs,target}=p
      const goal=n(s.drop-s.gap), issues=planIssues(s,p)
      if(goal<=0) issues.push('Leave a smaller floor gap than the distance down from the top.')
      if(n(flat)<n(span)) issues.push(`These panels leave ${inch(span-flat)} uncovered even flat. Increase the count.`)
      const listed=[['Selected size',s.titleLength]]
      if(s.twoLengths) listed.push(['Details',s.secondLength])
      const conflict=s.twoLengths && s.titleLength!==s.secondLength
      const measured=s.varied?s.lengths.trim().split(/\s*,\s*|\s+/).map(Number):
        Number.isInteger(qty)&&qty>0&&qty<=1000 ? Array(qty).fill(s.actual) : []
      const pending=s.delivered && !s.varied && !s.checkedLength
      const valid=qty>0 && measured.length===qty && measured.every(x=>x>0 && x<=500)
      if(pending) issues.push('Measure each hanging panel. Enter a length or confirm the example measurement.')
      if(s.delivered&&!valid) issues.push(`Enter ${qty} positive lengths up to 500″, one for each hanging panel.`)
      const unique=[...new Set(measured)].sort((a,b)=>a-b)
      const rows=!s.delivered?listed:unique.length===1?[['Measured',unique[0]]]:[['Shortest',unique[0]],['Longest',unique.at(-1)]]
      const sample=`${units(qty,'panel')}, ${inch(panel)} wide each · ${order(s,p)}`
      const side=target/(s.split?2:1)
      const exact=(s.totalLabel?s.pack:1)*side
      const exactOption=side!==panel&&s.pick==='target'&&exact>=1&&exact<=1000?
        set(s.totalLabel?'combined':'panel',exact,s.split?'Try one '+inch(side)+' panel on each side':'Try one '+inch(side)+' panel'):''
      const targetLine=side===panel&&flat===target?`These give ${s.fullness}× folds.`:
        `For exactly ${s.fullness}× folds, the alternative is ${s.split?'two panels':'one panel'} at ${inch(side)} wide by ${inch(goal)} long${s.split?' each':''}.`
      const answer=pending || (s.delivered&&!valid) ? {
        headline:'Measure what arrived',
        sub:`Check ${units(qty,'panel')} against ${inch(goal)} from the very top of the fabric to the hem.`,
        recipient:'Check the delivery', message:''
      } : s.delivered ? delivery(s,p,goal,measured) : !s.listing ? {
        headline:`${units(qty,'panel')} · ${inch(panel)} × ${inch(goal)} each`,
        sub:`${order(s,p)}. For ${s.fullness}× folds across ${inch(span)}, aim for ${inch(target/qty)} per panel. ${inch(panel)} is the size being tried.`,
        recipient:'Shopping list',
        message:`${units(qty,'panel')} measuring ${inch(panel)} wide laid flat by ${inch(goal)} from fabric top to hem. ${units(packs,'pack')} if sold ${s.pack} per pack. ${targetLine} Confirm the finished length and width per panel. ${inch(span)} between rod stops. Fabric starts ${inch(s.drop)} above the floor for ${finish(s.gap)}.`
      } : {
        headline:`${units(qty,'panel')} · ${inch(panel)} × ${inch(goal)} finished`,
        sub:`${order(s,p)}. ${conflict?'Two lengths listed. Ask before ordering.':fit(s.titleLength,goal)+' at the listed length.'}`,
        recipient:'Ask the seller before ordering',
        message:`${conflict?`The selected size says ${inch(s.titleLength)} long but the details say ${inch(s.secondLength)}. `:''}Could you confirm the finished length from the top edge of the fabric to the hem${conflict?'':' for the '+inch(s.titleLength)+' option'}? I need ${inch(goal)} finished. Does each pack contain ${units(s.pack,'panel')} at ${inch(panel)} wide each laid flat? I’m planning on ${units(packs,'pack')} to hang ${units(qty,'panel')} across ${inch(span)}.`
      }
      return {
        visual: (!s.delivered&&!s.listing?exactOption:'')+choose('stepView','Where are you?',s.delivered?'arrived':s.listing?'listing':'find',[['find','Find my size'],['listing','Check listing'],['arrived','After delivery']])+(!s.delivered&&!s.listing ? widthScene(s,p,qty,'needed')+hint('Start at the top edge of the hanging fabric. Check how the heading sits on your rod.') : (
          (goal>0 && (!s.delivered || valid)?lengthsScene(s,goal,pending?[['Target',goal]]:rows):'')+
          (s.delivered ? choose('varied','Actual measurements',s.varied,[[false,'All the same'],[true,'Enter each one']])+
             (s.varied ? `<label class="fit-list">${qty} hanging lengths in inches, separated by commas<input data-field="lengths" value="${esc(s.lengths)}" placeholder="90, 96, 84, 90"></label>${valid?hint(measured.map((v,i)=>'Panel '+(i+1)+' · '+inch(v)+' '+fit(v,goal)).join(' / ')):''}` :
               dim(s,'actual',pending?'Example length · enter yours':'Each panel, fabric top to hem',1) +
               (pending?set('checkedLength',true,`I measured ${inch(s.actual)} on each panel`):''))
            : pair(dim(s,'titleLength','Selected length',1),s.twoLengths?dim(s,'secondLength','Details say',1):'')+
              choose('twoLengths','Listing shows',s.twoLengths,[[false,'One length'],[true,'Two lengths']]))+
          hint(s.delivered?`Check each piece. ${source(lengthSource,'One shopper')} found an 84″ panel in a box marked 96″.`:`Our ${source(listingURL,'Joydeco example')} had 90″ and 96″ on one listing. Neither is a measured length.`))),
        controls:windowInputs(s)+pair(dim(s,'drop','Fabric top to floor',1),dim(s,'gap','Floor gap',-24,100))+
          hint(`${inch(s.drop)} − (${inch(s.gap)}) = ${inch(goal)} finished. Negative gaps leave fabric on the floor.`),
        detail:(s.listing||s.delivered||s.totalLabel?product(s):pair(dim(s,'panel','Try a flat panel width',1,1000),field('pack','Panels per pack',s.pack,'',1,12,1)))+foldsInputs(s)+choose('pick','Panel count',s.pick,[['target','Meet my target'],['own','Try my count']])+countInput(s)+
          box(`<b>${sample}</b>${hint(`${inch(span)} × ${s.fullness} calls for ${inch(target)} flat. ${inch(flat)} gives ${(flat/span).toFixed(2)}×. ${widthVerdict(s,p,qty)}.`)}`),
        next:[['width','Compare panel counts'],['measure','Where do I start the tape?']],issues,carry:{...carryPlan(s,p),...(s.delivered&&valid&&!pending&&unique.length===1?{actual:unique[0],fitMode:'both'}:{})},
        ...answer
      }
    }
  })


  function rodScene(s,p) {
    const {span,left,right,lGap,rGap}=p
    const l=Math.max(s.wallL,left+s.tipL), r=Math.max(s.wallR,right+s.tipR)
    const scale=340/(l+r+s.width), x=30+l*scale, y=x+s.width*scale
    const edge=x-s.wallL*scale, far=y+s.wallR*scale
    const start=x-left*scale, end=y+right*scale
    const obstacle=(a,b)=>`<rect x="${a}" y="42" width="${b-a}" height="159" fill="#a99277"/>
      ${times(7,i=>`<path d="M${a} ${42+i*25}H${b}m-${(b-a)*(i%2?.3:.7)} 0v25" stroke="#eee1cb" stroke-width="2"/>`)}`
    const tip=(x,w,clear)=>`<g transform="translate(${x} 71) scale(${w} 1)" fill="${clear<0?'#a33c20':'#564326'}"><rect width=".6" height="5" y="-2.5"/><ellipse rx=".4" ry="7" cx=".6"/><ellipse rx=".24" ry="2" cx=".6" cy="-3" fill="#ac905f"/></g>`
    const bundleWidth=Math.min(span,s.stack)*scale
    const bundles=s.showStack?stackSides(s).map(side=>cloth('rail',side==='left'?start:end-bundleWidth,77,bundleWidth,122,5)).join(''):''
    return drawing('rail',400,200,`Rod between stops ${inch(span)}. Left gap ${inch(lGap)}, right gap ${inch(rGap)}.${s.showStack?' Curtains gathered on the '+stackSides(s).join(' and ')+'.':''}`,
      outlook('rail',x,101,y-x,160) + obstacle(0,edge)+obstacle(far,400) +
      `<path d="M${x} 50V146M${y} 50V146" stroke="#785438" stroke-width="2" stroke-dasharray="4 3"/>
       ${label(200,24,inch(span)+' usable')}${measureLine(start,end,38)}
       <path d="M${start} 71H${end}M${start} 64v15M${end} 64v15" stroke="#3e3a2d" stroke-width="5"/>
       ${tip(start,-s.tipL*scale,lGap)}${tip(end,s.tipR*scale,rGap)}
       <path d="M${start} 87H${x}M${y} 87H${end}" stroke="#b1572e" stroke-width="5"/>
       ${bundles}
       <rect x="124" y="124" width="152" height="29" rx="5" fill="#fffcf1"/>
       ${label(200,144,inch(s.width)+' trim')}`)
  }
  const direction = x=>x===0?'centered':inch(Math.abs(x))+(x>0?' right of center':' left of center')
  const stackSides = s=>s.split?['left','right']:[s.stackRight?'right':'left']
  const reach = x=>x<0?inch(-x)+' inside trim':inch(x)+' past trim'
  const free = x=>x<0?inch(-x)+' too long':x===0?'No wiggle room':inch(x)+' clear'
  add('rod',{
    title:'Curtain rod width', question:'How wide should I hang my curtain rod?',
    defaults:{...windowDefaults,wallL:6,wallR:10,tipL:1,tipR:1,shift:0,stack:6,showStack:false,
      tipMeasure:false,overall:74,split:true,stackRight:false},
    change:windowChange,
    render(s) {
      const tips=s.tipL+s.tipR, usable=s.fromRod && s.tipMeasure ? n(s.overall-tips):spanOf(s)
      const span=Math.max(0,usable), ext=(span-s.width)/2, left=n(ext-s.shift), right=n(ext+s.shift)
      const lGap=n(s.wallL-left-s.tipL), rGap=n(s.wallR-right-s.tipR)
      const shiftMin=n(Math.max(-ext,ext+s.tipL-s.wallL)), shiftMax=n(Math.min(ext,s.wallR-s.tipR-ext))
      const balanced=(s.wallR-s.tipR-s.wallL+s.tipL)/2
      const shift=n(Math.min(shiftMax,Math.max(shiftMin,balanced)))
      const fits=lGap>=0 && rGap>=0 && left>=0 && right>=0
      const clearanceLeft=fits?lGap:n(s.wallL-ext+shift-s.tipL)
      const clearanceRight=fits?rGap:n(s.wallR-ext-shift-s.tipR)
      const tightEnd=clearanceLeft===0?clearanceRight===0?'both ends':'the left end':clearanceRight===0?'the right end':''
      const zero=tightEnd?` This leaves no room to install ${tightEnd}. ${shiftMin<shiftMax&&fits?'Try '+direction(shift)+' for more clearance.':'Try shorter ends'+(span>s.width?' or a shorter rod':'')+'.'}`:''
      const limit=n(Math.min(s.wallL-s.tipL,s.wallR-s.tipR))
      const fix=span<s.width?`Add ${inch(s.width-span)} of usable rod just to reach both trim edges.`:
        shiftMin<=shiftMax?`Move the rod to ${direction(shift)} to reach both edges and fit between obstacles.${zero}`:
          limit<0?'One end alone exceeds the wall space. Try a shorter end cap.':
          `A centered rod can extend at most ${inch(limit)} per side (${inch(s.width+2*limit)} usable) with these ends.`
      const note=fits?`${inch(span+tips)} tip to tip. Check bracket access with the ends in place.${zero}`:fix
      const sides=`Left end ${free(lGap).toLowerCase()}. Right end ${free(rGap).toLowerCase()}.`
      const stacks=stackSides(s)
      const gathered=s.stack*stacks.length>span?(s.split?'The two bundles exceed the rod span.':'The bundle exceeds the rod span.'):
        stacks.map(side=>`The ${inch(s.stack)} bundle on the ${side} reaches ${inch(Math.max(0,s.stack-(side==='left'?left:right)))} inside the trim.`).join(' ')
      const blocked=usable<=0||!fits||tightEnd
      const position=left===right?inch(left)+' past each edge':inch(left)+' left · '+inch(right)+' right'
      const placement=blocked?{}:{
        headline:position,
        sub:`${inch(span)} where curtains can slide · ${inch(span+tips)} including both ends. ${s.showStack?gathered:sides}`
      }
      return {
        placement,
        headline:usable<=0?'Check the end lengths':!fits?'This position won’t work':(!lGap||!rGap)?'No clearance at the end':`${inch(span)} between stops`,
        sub:`${inch(span+tips)} tip to tip. The stops are where the fabric ends. ${sides}`,
        visual:rodScene(s,{span,left,right,lGap,rGap})+
          `<div class="fit-key"><div>Left stop<b>${reach(left)}</b>${free(lGap)}</div><div>Right stop<b>${reach(right)}</b>${free(rGap)}</div></div>`+
          choose('showStack','At the stops',s.showStack,[[false,'Rod only'],[true,'Curtains open']])+
          (s.showStack?choose('split','When open',s.split,[[true,'Both sides'],[false,'One side']])+
            (s.split?'':choose('stackRight','Gather on the',s.stackRight,[[false,'Left'],[true,'Right']]))+
            dim(s,'stack',s.split?'Gathered width per side':'All panels gathered together',0,300)+
            hint(`Slide ${s.split?'one side':'all panels'} open and measure. ${gathered} Check the distance to the glass.`):'')+
          box(note+((!fits||tightEnd)&&shiftMin<=shiftMax&&shift!==s.shift?set('shift',shift,'Try '+direction(shift)):'')),
        controls:choose('fromRod','Start with',s.fromRod,[[false,'Window'],[true,'A rod']])+
          (s.fromRod?choose('tipMeasure','Measured rod',s.tipMeasure,[[false,'Between stops'],[true,'Tip to tip']]):'')+
          pair(dim(s,'width','Outside trim width',1),s.fromRod?s.tipMeasure?dim(s,'overall','Including ends',1,800):dim(s,'span','Between stops',1,700):dim(s,'extra','Rod past each side',0,100))+
          pair(dim(s,'wallL','Wall left of trim'),dim(s,'wallR','Wall right of trim'))+box(`<b>${sides}</b> ${note}`)+
          pair(dim(s,'tipL','Left end, stop to tip',0,50),dim(s,'tipR','Right end, stop to tip',0,50)),
        detail:dim(s,'shift','Shift from center (positive = right)',-350,350)+
          hint('Measure wall space at rod height to the closest obstacle on each side. Include collars and decorative finials beyond the stops.')+
          hint(`For a centered rod, half the spare width goes to each side. ${inch(span)} usable + ${inch(tips)} in ends = ${inch(span+tips)} overall. The 6″ left wall comes from ${source('https://www.houzz.com/discussions/2451095/drapery-drama-final-chapter-happy-ending-pics-thanks-to-all','one stonework example')}. Other clearances and stack widths are trial values.`),
        message:`My window measures ${inch(s.width)} across the outside trim. I have ${inch(s.wallL)} clear on the left and ${inch(s.wallR)} on the right. The rod has ${inch(span)} between stops, plus ${inch(s.tipL)} left and ${inch(s.tipR)} right for the ends. Placed ${direction(s.shift)}, it gives ${reach(left)} left and ${reach(right)} right. ${sides} ${s.showStack&&fits?`${gathered} Can you check how much glass stays clear? `:''}${fits?'Can you check the bracket and stack clearance before drilling?'+zero:fix+' Can you check the alternatives before drilling?'}`,
        recipient:'Check the layout with the installer',
        issues:usable<=0?['The ends must be shorter than the entire rod.']:[],
        next:fits?[['width','Compare fabric widths']]:[['measure','Check the trim measurement']],
        carry:{span,fromRod:fits}
      }
    }
  })


  function tape(x,y,length,vertical) {
    return `<g transform="translate(${x} ${y}) rotate(${vertical?90:0})">
      <rect width="${length}" height="15" fill="#fcca52" stroke="#8e6927"/>
      <path d="${times(Math.ceil(length/4),i=>`M${i*4} 0v${i%4===0?9:4}`)}" stroke="#674b25"/>
      <path d="M0 -5V20M${length} -5V20" stroke="#ab4021" stroke-width="3"/>
    </g>`
  }
  function tapeScene(s,span,drop) {
    const trim=s.fromRod?span*.84:s.width
    const k=260/span, start=40, end=300, x=170-k*trim/2
    const y=s.byParts?54+198*s.rise/drop:84
    const h=s.byParts?198*s.trimHeight/drop:107
    const taped=s.fromRod?span:trim
    return drawing('measure',400,290,`Tape across ${s.fromRod?'the rod between the stops':'the outside trim'}. Second tape down from fabric top to floor.`,
      `<path d="M0 235H400V252H0" fill="#fff4d3"/><path d="M0 252H400V290H0Z" fill="#bd9369"/>
      <path d="M0 252H400M0 271H400M40 252L12 290M154 252L145 290M263 252L272 290M365 252L394 290" stroke="#825a3c" opacity=".55"/>
      ${outlook('measure',x,y,k*trim,h)}
      <path d="M26 54H314M40 46V63M300 46V63" stroke="#493722" stroke-width="5"/>
      <circle cx="24" cy="54" r="7" fill="#533820"/><circle cx="316" cy="54" r="7" fill="#533820"/>
      <path d="M40 54H366M300 252H366" stroke="#864123" stroke-dasharray="4 3"/>
      ${measureLine(s.fromRod?start:x,s.fromRod?end:340-x,35)}
      ${label(170,23,inch(taped)+(s.fromRod?' between stops':' across trim'))}
      ${tape(s.fromRod?start:x,s.fromRod?47:y,k*taped,false)}
      ${tape(352,54,198,true)}
      <g transform="translate(374 153) rotate(-90)">${label(0,5,s.checkEnds?inch(s.rightDrop)+' right':inch(drop)+' top to floor')}</g>
      <rect x="92" y="258" width="156" height="25" fill="#fff4d5" rx="4"/>
      ${label(170,277,'Floor')}`)
  }
  function tapeNote(s,entered,span,readings,goal,ceiling) {
    const parts=['Could you check these outside-mount measurements with me?']
    if(s.fromRod)parts.push(entered.has('span')?
      `I have ${inch(span)} between the stops, excluding the decorative ends.`:
      'Please measure between the rod stops, excluding the decorative ends.')
    else parts.push(entered.has('width')?
      `I measured ${inch(s.width)} across the outside trim. Allowing ${inch(s.extra)} on each side would give ${inch(span)} between stops.`:
      'Please measure across the outside edges of the trim.')

    const center=s.byParts?['sill','trimHeight','rise'].every(key=>entered.has(key)):entered.has('drop')
    const known=s.checkEnds?[entered.has('leftDrop'),center,entered.has('rightDrop')]:[center]
    if(!known.every(Boolean)){
      const positions=s.checkEnds?['left','center','right']:['center']
      const status=positions.map((name,i)=>name+' '+(known[i]?inch(readings[i]):'still to measure'))
      parts.push((s.projected?'Projected from the lowered mark':'From fabric top to floor')+' — '+status.join(', ')+'.')
      parts.push(s.projected?'Please remeasure at this height before ordering.':'Please check the missing readings before we choose a length.')
      return parts.join(' ')
    }

    const tall=s.checkEnds?`${readings.map(inch).join(' / ')} from left to right`:`${inch(readings[0])} at the center`
    parts.push(s.projected?`I project ${tall} from the lowered fabric top to the floor. Please remeasure at this height before ordering.`:
      `From the top edge of the hanging fabric to the floor I get ${tall}.`)
    if(ceiling)parts.push(ceiling)
    else {
      parts.push(`I’m aiming for ${inch(goal)} from fabric top to hem for ${finish(s.gap)} at the shortest drop.`)
      if(s.checkEnds)parts.push('From left to right that leaves '+readings.map(v=>finish(n(v-goal))).join(', ')+'.')
      parts.push('Please check both ends and the bracket space before we order.')
    }
    return parts.join(' ')
  }
  add('measure',{
    title:'Measure for curtains', question:'How do I measure for curtains?',
    defaults:{...windowDefaults, drop:90, gap:0, byParts:false, rise:6, trimHeight:48, sill:36,
      ceiling:12, reserve:2, checkEnds:false, leftDrop:90, rightDrop:90, projected:false},
    change(s,key) {
      windowChange(s,key)
      if(key==='projected'&&s.projected){
        const rise=n(s.ceiling-s.reserve), delta=n(s.rise-rise)
        s.rise=rise
        s.drop=n(rise+s.trimHeight+s.sill)
        if(s.checkEnds){
          s.leftDrop=n(s.leftDrop-delta)
          s.rightDrop=n(s.rightDrop-delta)
        }
      }
    },
    render(s,entered=new Set()) {
      const span=spanOf(s), center=s.byParts?n(s.rise+s.trimHeight+s.sill):s.drop
      const readings=s.checkEnds?[s.leftDrop,center,s.rightDrop]:[center]
      const drop=Math.min(...readings), goal=n(drop-s.gap), spread=n(Math.max(...readings)-drop)
      const room=n(s.ceiling-s.reserve)
      const tight=s.byParts && s.rise>room
      const canLower=room>=0&&n(drop-(s.rise-room))>=1
      const recheck=s.projected?'Projected from the lower mark. Remeasure before ordering. ':''
      const ceiling=tight?room<0?'Hardware alone needs more room above the trim.':`Keep the fabric top within ${inch(room)} above the trim. Lower the mark by ${inch(s.rise-room)} and measure again.`:''
      return {
        reading:tight||s.projected||s.checkEnds?{}:{
          headline:goal<=0?'Check your floor gap':inch(span)+' usable rod · '+inch(goal)+' drop',
          sub:goal<=0?'Choose a gap smaller than the distance to the floor.':'This leaves '+finish(s.gap)+'. Exclude both decorative ends from the rod width.'
        },
        headline:tight?'Lower the top mark':s.checkEnds?inch(goal)+' finished at the shortest drop':s.fromRod?'Measure between the stops':'Start at the outer trim edges',
        sub:tight?ceiling:`${recheck}${s.fromRod?'':inch(s.width)+' + '+inch(s.extra)+' on each side = '}${inch(span)} usable rod · ${inch(goal)} finished for ${finish(s.gap)}.`,
        visual:tapeScene(s,span,center)+(s.checkEnds?`<div class="fit-key readings">${readings.map((value,i)=>`<div>${['Left','Center','Right'][i]}<b>${inch(value)}</b>${finish(n(value-goal))}</div>`).join('')}</div>`:'')+
          hint(s.fromRod?'Hook the tape where the fabric stops. Leave off both decorative ends.':'Hook one outside edge of the frame and read the opposite outside edge. Add the rod extensions separately.')+
          box(`<b>${inch(span)} across · ${inch(goal)} finished</b>${hint(`Mark the top of the fabric (shown at rod level). Check it on the actual rings or tabs. Measure straight down to the floor. ${s.checkEnds?`Use the shortest drop, ${inch(drop)}, to allow ${finish(s.gap)} there. ${spread?`At the deepest point expect ${finish(n(s.gap+spread))}.`:'All three readings agree.'}`:'Repeat on both sides before ordering.'}`)}`),
        controls:windowInputs(s)+choose('byParts','Height to the fabric top',s.byParts,[[false,'Top to floor'],[true,'Build from sill']])+
          (s.byParts?pair(dim(s,'sill','Floor to sill'),dim(s,'trimHeight','Sill to top of trim',1),dim(s,'rise','Trim to fabric top',0,100),dim(s,'gap','Floor gap',-24,100))+
            hint(`${inch(s.sill)} + ${inch(s.trimHeight)} + ${inch(s.rise)} = ${inch(center)} at the center.`):
            pair(dim(s,'drop',s.checkEnds?'Center drop':'Fabric top to floor',1),dim(s,'gap','Floor gap',-24,100)))+
          choose('checkEnds','Where did you measure down?',s.checkEnds,[[false,'Center'],[true,'All three points']])+
          (s.checkEnds?pair(dim(s,'leftDrop','Left drop',1),dim(s,'rightDrop','Right drop',1)):'')+
          (s.projected?box(recheck+set('projected',false,'I remeasured at this height')):''),
        detail:(s.byParts?pair(dim(s,'ceiling','Trim to ceiling'),dim(s,'reserve','Kit above fabric top'))+
          hint('Use your bracket dimensions. The 2″ reserve is a trial allowance.')+(tight?box(ceiling+(canLower?set('projected',true,'Lower the mark'):room>=0?' Check your shortest measurement first.':'')):''):'')+
          hint(`Shortest top to floor ${inch(drop)} less ${inch(s.gap)} gap gives ${inch(goal)} of cloth. Enter a negative gap for a puddle. The 4″ extensions and sill example come from our ${roomCase} trial.`),
        message:tapeNote(s,entered,span,readings,goal,ceiling),
        issues:goal<=0?['The floor gap must be smaller than the shortest drop.']:[],
        recipient:'Share the tape readings',next:tight?[]:[['size','Find panels for this window'],['rod','Check how far to extend the rod'],['eye','Where does an eyelet sit?']],
        carry:{span,drop}
      }
    }
  })
})()
