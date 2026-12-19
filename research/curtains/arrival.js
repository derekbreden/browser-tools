(() => {
  const {jobs,inch,choose}=window.Curtains
  const titles={
    width:'How wide should curtains be compared to the window?',
    'width-a':'How wide do my curtains need to be?',
    'width-b':'How much curtain width do I need per side?',
    'width-c':'How wide should curtains be?',
    size:'What size curtains do I need?',
    rod:'How far should a curtain rod extend past the window?',
    'rod-a':'How wide should I hang my curtains?',
    'rod-b':'How to measure for a curtain rod',
    measure:'How to measure for curtains',
    'measure-a':'How to measure a window for curtains',
    'measure-b':'How to measure for drapes',
    'measure-c':'How to measure for window curtains',
    eye:'What size eyelet curtains do I need?',
    gap:'How far off the floor should curtains hang?',
    kitchen:'How to measure for kitchen curtains',
    color:'How to choose a curtain color',
    living:'How to choose living room curtains',
    hem:'What should I charge to hem curtains?',
    hang:'What should I charge to hang curtains?',
    sew:'What should I charge to sew curtains?'
  }
  const across = s=>s.fromRod?'Measure from one fabric stop to the other. Leave out the decorative ends.':'Measure across the outside edges of the window trim. Add room for the rod beyond both edges.'
  const startWidth = s=>s.fromRod?['fromRod',['span']]:['fromRod',['width','extra']]
  const folds = s=>choose('fullness','How much fabric for the folds?',s.fullness,[[1.5,'Light · 1½×'],[2,'Full · 2×'],[2.5,'Deep · 2½×']])
  function arrival(route,s,r) {
    const id=route.split('-')[0]
    const base={question:titles[route]||jobs.get(id).question,headline:r.headline,sub:r.sub}
    const start=(tip,scope,label,first,other={})=>({...base,tip,scope,label,first,...other})
    if(id==='width'||id==='size') {
      const {span,panel,qty}=r.carry
      const target=span*s.fullness,side=target/(s.split?2:1)
      const layers=`${s.fullness} × ${inch(span)} of usable rod = ${inch(target)} of flat fabric.`
      if(id==='size'){
        const finding=!s.listing&&!s.delivered
        const tip=finding?'Measure across the window or rod, then from the top of the hanging fabric to the floor. Set a gap if you want the hem to clear it.':
          s.listing?'Compare the listing with your target width and length. Check where the seller starts the tape.':'Lay each panel flat. Measure from the top edge to the hem and check each one against your target.'
        if(!finding)return start(tip,'size check','Finished measurements',['stepView',s.delivered?'varied':['titleLength','secondLength']])
        const goal=s.drop-s.gap
        const answer=goal<=0?{headline:'Check the floor gap',sub:'Use a gap smaller than the distance from the top of the fabric to the floor.'}:{
          headline:`${inch(side)} wide × ${inch(goal)} long`,
          sub:layers+(side===panel&&panel*qty===target?'':` With ${inch(panel)}-wide panels, ${qty} give${qty===1?'s':''} you ${inch(panel*qty)} in total.`)
        }
        return start(tip,'inches',s.split?'Target for each side of a pair':'Target for a single draw',[...startWidth(s),['drop','gap']],answer)
      }
      const hints={
        width:s.fromRod?'Use the space the curtains can slide across. Multiply it by the fullness you want.':'For full folds, try twice the usable rod width. Include the rod beyond both sides of the window before doubling.',
        'width-a':across(s)+' Multiply the usable span by your choice of folds.',
        'width-b':s.split?'Multiply the usable rod width by the fullness you want, then halve it for each side.':'For a one-sided draw, put all of the flat width on one side.',
        'width-c':'Start with twice the usable rod width for full folds. Try less for a flatter look or more for deeper folds.'
      }
      const pair=route==='width-b'&&s.split
      const picked=s.pick==='own',flat=qty*panel
      const selected=`${qty} ${qty===1?'panel':'panels'} × ${inch(panel)} = ${inch(flat)} flat. ${flat<span?inch(span-flat)+' uncovered.':'That’s '+(flat/span).toFixed(2)+'× the rod width.'}`
      const divide=s.split?`${inch(side)} per side.`:'All the fabric gathers to one side.'
      const relation=!s.fromRod?`${inch(s.width)} window + ${inch(s.extra)} each side = ${inch(span)} of rod.`:`${inch(span)} between stops.`
      const comparison=route==='width'&&!s.fromRod?` That’s ${+(target/s.width).toFixed(2)}× the window width.`:''
      const fields=route==='width-c'?['folds',...startWidth(s)]:[...startWidth(s),route==='width-b'?'split':'folds']
      return start(hints[route],'inches',picked?'Selected before gathering':'Target before gathering',fields,{
        headline:picked?inch(flat)+' selected · '+inch(target)+' target':pair?inch(side)+' wide on each side':inch(target)+' wide in total',
        sub:picked?selected+' '+layers:`${relation} ${s.fullness} × ${inch(span)} = ${inch(target)} flat. ${pair?'Split it equally between the two sides.':divide}${comparison}`,
        folds:folds(s)
      })
    }
    if(id==='rod') {
      const tip=route==='rod-a'?'Allow room for the folded fabric beside the window. Measure one bundle pushed open, then try that much rod past the trim.':
        route==='rod-b'?'Run the tape across the outside trim. At rod height, measure from each edge to the nearest wall or obstacle. Leave room for both decorative ends.':
        'Try 4″ beyond the trim on each side as a starting point. Adjust for the open folds, end caps and nearby walls.'
      const keys=['fromRod',...(s.fromRod?['tipMeasure']:[]),['width',s.fromRod?s.tipMeasure?'overall':'span':'extra']]
      if(route==='rod-b')keys.push(['wallL','wallR'])
      if(route==='rod-a'&&s.showStack)keys.push(['stack'])
      return start(tip,'inches','Rod placement',keys,r.placement)
    }
    if(id==='measure') {
      const down=s.byParts?'Add the height from floor to sill, the trim height and the rise to your fabric top.':
        s.checkEnds?'Measure down from the fabric top to the floor at left, center and right. Use the shortest drop.':'Mark the top edge of the hanging fabric. Measure straight down to the floor.'
      const tip=s.fromRod?'Measure across the rod between the stops, leaving out the ends.':
        route==='measure-a'?'Hook the tape on the outer frame edge. Read the opposite outside edge and add the rod extensions.':
        'Measure across the outer edges of the trim and add the rod extensions.'
      const tape=s.byParts?[['sill','trimHeight','rise']]:s.checkEnds?[['leftDrop','drop','rightDrop']]:[['drop','gap']]
      const direction=route==='measure-c'?(s.fromRod?'Rod already up? Hook the tape where the fabric stops. Leave out the end caps.':'No rod yet? Measure outside trim to outside trim. Add the extensions at each side.'):tip
      return start(direction+' '+down,'inches','Usable width & curtain length',[...startWidth(s),...tape],r.reading)
    }
    if(id==='gap')return start('Try ½″ clear for sweeping, just touching for a tailored edge, or extra length for a soft pool. Measure over the highest spot, including rugs.',
      'hem styles','Finished length',['floor',s.fitMode==='height'?['actual']:['drop']],s.fitMode==='length'&&s.gap===0&&!r.issues.length?{
        headline:inch(s.drop)+' to just touch the floor',sub:'The hem meets the floor directly below the fabric top. Try a gap to keep it clear.'
      }:{})
    if(id==='eye')return start(s.tape==='pole'?'Measure down from the top of the pole. Add the fabric above the inside edge of the eyelet for the overall length.':'Measure from the top of the fabric to the floor. Subtract the strip above the eyelet for the length from the ring.',
      'inches','Eyelet lengths',['tape',[s.tape==='pole'?'pole':'drop','lip'],['span','panel']])
    if(id==='kitchen')return start('Measure down from the fabric top to the sill or counter. For café curtains, start partway down the glass. Leave room for anything that swings into the cloth.',
      'window type','Kitchen curtain length',['kBase','kTier',[s.kTier?'kTop':'kHeight','kGap']])
    if(id==='color')return start('For a quiet look, compare the lightness of each fabric with your wall. For contrast, try a darker or lighter shade. Tap a swatch to change the left room.',
      'room colors','Two fabrics in the same room',['style','wallColors'])
    if(id==='living'){
      const advice={
        sheer:'Sheers soften the daylight',plain:'Unlined curtains keep it simple',lined:'Lined curtains for more cover',double:'Sheers by day, a second layer by night'
      }
      const view=s.evening||r.issues.length?{}:{
        headline:advice[s.layer]||r.headline,
        sub:(s.layer==='plain'?'Ask for a slim heading to keep the view open. ':s.layer==='sheer'?'Check for silhouettes before relying on a sheer for privacy. ':'Allow room for the open folds. ')+r.sub
      }
      return start('Decide what matters more, keeping daylight or screening the room after dark. Try a fabric, then check it with the lights on.',
        'fabric & light',s.evening?'Privacy with the lights on':'View with the curtains open',['goal','layer'],view)
    }
    const tips={
      hem:'Price each panel for marking, stitching and pressing. Add setup once for the batch. A separate lining takes extra work.',
      hang:'Start with the number of windows and what goes up. Include the trip once, then add mounting and hanging time for each window.',
      sew:'Start with labor per panel. Add thread and trim, then include the fabric and lining you supply.'
    }
    const unit=id==='hang'?'windows':'qty'
    const type=id==='hang'?'service':id==='sew'?'supplied':'lined'
    const quick=[[unit,'rate'],type]
    if(id==='sew'&&!s.supplied)quick.push(['yard',...(s.lined?['liningYard']:[])])
    return start(tips[id],'USD','Quote',quick,{breakdown:r.breakdown})
  }

  // Move the real fields into the first screen. There is only one editable control per measurement.
  function prioritize(first,r) {
    const nodes={}
    for (const id of ['controls','visual','detail','quick']){
      const container=nodes[id]=document.createElement('div')
      if(id!=='quick')container.innerHTML=r[id]||''
    }
    function lift(selector,closest,holder) {
      for(const root of [nodes.controls,nodes.visual,nodes.detail]){
        const el=root.querySelector(selector)?.closest(closest)
        if(!el)continue
        holder.append(el)
        return
      }
    }
    for(const item of first.first) {
      if(Array.isArray(item)){
        const group=document.createElement('div')
        group.className='fields'
        for(const key of item)lift(`[data-field="${key}"]`,'label',group)
        if(!group.childElementCount)continue
        if(group.childElementCount===3)group.classList.add('three')
        nodes.quick.append(group)
      } else if(item==='folds')nodes.quick.insertAdjacentHTML('beforeend',first.folds)
      else if(item==='floor')lift('.len-set','.len-set',nodes.quick)
      else if(item==='wallColors')lift('.walls','.wall-choices',nodes.quick)
      else lift(`[data-set="${item}"]`,'fieldset',nodes.quick)
    }
    for(const root of Object.values(nodes))for (const group of root.querySelectorAll('.fields')){
      if(!group.childElementCount)group.remove()
    }
    return Object.fromEntries(Object.entries(nodes).map(([key,element])=>[key,element.innerHTML]))
  }
  Object.assign(window.Curtains,{arrival,prioritize})
})()
