(() => {
  'use strict'
  const {add,field,choose,escape:esc,inch} = window.Curtains
  const tidy = x => +x.toFixed(6)
  const many = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
  const grid = (...a) => '<div class="fields">'+a.join('')+'</div>'
  const hint = x => '<p class="hint">'+x+'</p>'
  const sum = (bold,text) => '<section class="box len-calcs"><strong>'+bold+'</strong><p>'+text+'</p></section>'
  const count = n => n+' panel'+(n===1?'':'s')
  const size = (q,w) => count(q)+', '+inch(w)+' wide each'
  const ops = s => ({
    pick:(k,t,...a) => choose(k,t,s[k],a),
    f:(k,t,min=0,max=500) => field(k,t,s[k],'in',min,max),
    amount:(k,t) => field(k,t,s[k],'',1,1000,1),
    ratio:k => field(k,'Flat width ÷ span',s[k],'×',1,5)
  })
  const off = x => x===0?'just touching the floor':x>0?inch(x)+' above the floor':inch(-x)+' extra on the floor'
  const minus = x => (x>=0?' − ':' + ')+inch(Math.abs(x))
  const frame = (w,h,alt,art,caption,extra='') => `<div class="len-frame"><figure><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}">${art}</svg>${extra}<figcaption>${caption}</figcaption></figure></div>`
  const grad = (name,colors,vertical=false) => `<linearGradient id="${name}" ${vertical?'x2="0" y2="1"':''}>${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
  const palette = {
    Moss:['#25463c','#426149','#718f63','#a7ba87','#68865c','#2e5749'],
    Clay:['#692e21','#ad5738','#d48355','#f3b78c','#cb6a47','#843022'],
    Ink:['#233044','#38536a','#5d84a0','#9bbed1','#587690','#24344d'],
    Oat:['#92754b','#baa06e','#e3ca96','#fff8d5','#ddc795','#927e55']
  }
  const measure = (x,y,z,color='#183a32') => `<path d="M${x} ${y}V${z}M${x-7} ${y}h14M${x-7} ${z}h14" fill="none" stroke="${color}" stroke-width="2.4"/>`
  const batch = (amount,f) => grid(amount('qty','Panels'),f('panel','Flat width each',1))
  const floorInputs = f => f('gap','Desired gap above floor',-24,120)+hint('Use 0 to touch or a minus sign for fabric resting on the floor.')
  const floorChoices = s => `<div class="len-set">${[[.5,'Sweep','½″ clear'],[0,'Touch','At floor'],[-2,'Pool','2″ extra']].map(([v,label,desc])=>
    `<button type="button" data-set="gap" data-value="${v}" aria-pressed="${s.gap===v}">
      <svg aria-hidden="true" viewBox="0 0 80 30"><path d="M0 25h80v5H0" fill="#cc9f76"/>
      <path d="M17 0H52${v<0?'Q49 16 70 24Q44 29 15 24L17 0':`V${25-v*16}H17Z`}" fill="#4b7154"/>
      <path d="M25 0${v<0?'Q22 18 38 23':`V${24-v*16}`}M41 0${v<0?'Q40 17 53 22':`V${24-v*16}`}" fill="none" stroke="#86a572" stroke-width="7"/></svg>
      <b>${label}</b><span>${desc}</span></button>`).join('')}</div>`
  function floorArt(s,gap,check,limit) {
    const scale=Math.min(42,102/Math.max(1,Math.abs(gap),Math.abs(s.gap)))
    const y=183-Math.max(gap,0)*scale, fold=Math.max(-gap,0)*scale
    const target=183-s.gap*scale
    const cloth = many(6,i=>{
      const x=29+i*47, d=fold*(.16+.13*i), m=y-fold*(.13+i%3*.09)
      const curl=fold ? `Q${x+47} ${m+15} ${x+53+d} ${y+fold*.12}q-20 ${fold*.17} -56 0Q${x-3} ${y-3} ${x} ${m}` : `Q${x+27} ${y-2} ${x-1} ${y}`
      return `<path d="M${x+5} -3h46L${x+48} ${m}${curl}Z" fill="url(#lCloth)"/>
        <path d="M${x+3} ${m-22}q23 -2 44 0" stroke="#fff8cc" stroke-opacity=".81" stroke-dasharray="2.5 2" fill="none"/>`
    })
    const label=limit?'At limit':check?'Now':'Goal'
    const touch = gap===0?'Touches':inch(Math.abs(gap))
    return frame(470,250,`${label}, ${off(gap)}.`,`
      <defs>${grad('lWall',['#c5ae8c','#fff2d8','#eedbb7'])}${grad('lFloor',['#9c6c48','#d09c6a','#edc38a'],true)}${grad('lCloth',palette[s.tone]||palette.Moss)}
        <pattern id="lThread" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H5M2 0V4" stroke="#fffbe9" opacity=".14" stroke-width=".6"/></pattern>
      </defs>
      <rect width="470" height="183" fill="url(#lWall)"/>
      <path d="M0 112H470V183H0Z" fill="#f8ead0"/><path stroke="#b79b76" stroke-width="4" d="M0 113H470M0 175H470"/>
      <path stroke="#fffbee" stroke-width="5" d="M0 118H470M0 123H470"/>
      <path d="M0 183H470V260H0Z" fill="url(#lFloor)"/>
      <path stroke="#82542e" stroke-opacity=".62" fill="none" d="M0 183H470M0 201H470M0 235H470M75 183l-23 18M240 201l10 34M356 183l38 18M130 235l-16 15M390 235l33 15"/>
      ${many(14,i=>`<path stroke="#734b2b" opacity=".25" fill="none" d="M${i*39-41} ${192+i%5*12}q25 ${i%2?2:-2} 61 0"/>`)}
      <ellipse cx="${174+fold*.37}" cy="188" rx="${146+fold*.34}" ry="8" fill="#3b2715" opacity=".24"/>
      ${cloth}
      <path fill="url(#lThread)" d="M36 0H315L309 ${y-2}H30Z"/>
      ${gap>0?`<path stroke="#183a32" stroke-dasharray="5 3" d="M307 ${y}H345"/>${measure(345,y,183)}`:''}
      <rect x="324" y="13" width="134" height="64" rx="11" fill="#fffaf0"/>
      <g fill="#183a32" text-anchor="middle"><text x="391" y="38" font-size="17">${label}${gap<0?' · extra':gap>0?' · clear':''}</text><text x="391" y="63" font-size="23" font-weight="650">${touch}</text></g>
      ${check&&gap!==s.gap&&s.gap>=0?`<path d="M7 ${target}H463" stroke="white" stroke-width="4"/><path d="M7 ${target}H463" stroke="#a45131" stroke-width="3" stroke-dasharray="7 4"/>`:''}
      `,check&&gap!==s.gap?`<b>${s.gap>=0?'Dashed line':'Aim'}</b> · ${off(s.gap)}. ${gap<s.gap?'Bring the hem up':'Bring the hem down'} ${inch(Math.abs(gap-s.gap))}.`:
        gap<0?'The extra length folds onto the floor. Pin it up to try a cleaner sweep.':gap===0?'The hem meets the floor at its highest point. A rug in its path will catch it.':'Measure above the rug if the curtain crosses one. Leave enough room for your broom or vacuum.')
  }
  add('gap',{
    title:'Floor clearance',question:'How far off the ground should curtains be?',
    defaults:{drop:90,actual:96,gap:0,tone:'Moss',qty:4,panel:52,fitMode:'length',limitTop:false,lowest:84,highest:94,uneven:false,fall:0.5,lined:false},
    render(s) {
      const {pick,f,amount}=ops(s)
      const own=s.fitMode==='height', check=s.fitMode==='both'
      const mark=tidy(s.actual+s.gap), top=own?mark:s.drop
      const target=tidy(top-s.gap), now=tidy(top-s.actual), diff=tidy(s.actual-target)
      const issues=[]
      if(target<=0||top<=0) issues.push('Choose a positive finished length and a fabric top above the floor.')
      if(own&&s.limitTop&&s.lowest>s.highest) issues.push('The lowest fabric position has to be at or below the highest.')
      const outside=own&&s.limitTop&&(mark<s.lowest||mark>s.highest)
      const edge=mark<s.lowest?s.lowest:s.highest, alt=tidy(edge-s.gap)
      const item=size(s.qty,s.panel)
      const whenLow=s.uneven&&s.fall?` At the low spot the hem would be ${off(tidy(s.gap+s.fall))}.`:''
      const aim=`I want the hem ${off(s.gap)} at the highest spot.${whenLow}`
      let headline=s.gap===0?'Touch the floor or leave a gap?':s.gap>0?inch(s.gap)+' off the floor':inch(-s.gap)+' pooled on the floor'
      let sub=s.gap===0?`At ${inch(top)} high, ${inch(target)} panels just touch. Try ½″ clear to sweep, or 2″ extra to pool.`:
        `With the fabric starting ${inch(top)} up, choose ${inch(target)} panels. ${s.gap>0?'Allow room to sweep under the edge.':'Lift the pool to clean underneath.'}`
      let recipient='Ask the seller about finished length'
      let message=`I’m looking for ${item}, ${inch(target)} long from the very top of the fabric to the hem. ${aim} Does your listed length include the whole heading, and what variation should I expect between panels?`
      if (own) {
        headline=`Set the fabric top at ${inch(mark)}`
        sub=`${inch(s.actual)} panels · ${off(s.gap)}. Check where the hardware puts the fabric before marking the wall.`
        recipient='Check the height with the installer'
        message=`I have ${item}, measuring ${inch(s.actual)} top to hem. ${aim} Can we hold one up with the actual hardware and check that the fabric starts ${inch(mark)} above that spot before drilling?`
        if (outside) {
          headline=`${inch(Math.abs(mark-edge))} too ${mark>s.highest?'high':'low'} to mount`
          sub=`The top would need to be at ${inch(mark)}. At ${inch(edge)} the hem would be ${off(tidy(edge-s.actual))}.`
          message=`I have ${item}, measuring ${inch(s.actual)} top to hem. ${aim} The available fabric top is ${inch(s.lowest)} to ${inch(s.highest)}, but I’d need ${inch(mark)}. Could we check ${inch(edge)} with one hanging panel ${alt>0?`and a finished length of ${inch(alt)}`:'and choose another gap'}?`
        }
      } else if(check) {
        headline=diff>0?`${inch(diff)} to take up per panel`:diff<0?`${inch(-diff)} short of your target`:'The length matches'
        sub=`At ${inch(top)}, your ${inch(s.actual)} panels sit ${off(now)}.`
        recipient=diff>0?'Ask for a hemming quote':diff<0?'Ask about an exchange':'Check the fit together'
        const request=diff>0?`Could you quote shortening ${item}, from ${inch(s.actual)} to ${inch(target)} (${inch(diff)} per panel), ${s.lined?'including the lining':'unlined'}? I can pin each length while hanging. Can you match the hem finish?`:
          diff<0?`I have ${item}, measuring ${inch(s.actual)} from fabric top to hem. They are ${inch(-diff)} short. Can I exchange them for ${inch(target)} panels in the same width?`:
          `I measured ${item}, at ${inch(target)} from the fabric top. Can we hang one at ${inch(top)} and check both edges and the whole sweep before we put up the rest?`
        message=request+' '+aim
      }
      const calc=own?`${inch(s.actual)}${minus(-s.gap)} = ${inch(mark)} to the fabric top`:`${inch(top)}${minus(s.gap)} = ${inch(target)} finished`
      const options=pick('fitMode','What do you have?', ['length','Fixed height'],['height','Panels only'],['both','Both'])
      return {
        headline:issues.length?'Check the fabric height':headline,sub:issues[0]||sub,issues,recipient,message,
        visual:floorArt(s,outside?tidy(edge-s.actual):check?now:s.gap,check||outside,outside)+floorChoices(s)+hint('Try a finish. The close-up magnifies small gaps.'),
        controls:options+grid(own?'':f('drop','Fabric top to floor',1),s.fitMode==='length'?'':f('actual','Measured panel length',1),check?'':f('gap','Desired floor gap',-24,120))+
          (check?floorInputs(f):hint('A minus sign adds fabric on the floor. Try ½″ for easy sweeping or 0 for a tailored edge.'))+
          (own?pick('limitTop','Check the space above the window?', [false,'Try freely'],[true,'Set limits'])+
            (s.limitTop?grid(f('lowest','Lowest fabric top',1),f('highest','Highest fabric top',1)):''):''),
        detail:sum(calc,outside?(alt>0?`At ${inch(edge)}, use ${inch(alt)} panels for that finish. ${alt<s.actual?'Pin up '+inch(s.actual-alt)+' to try it.':'Look for a longer panel.'}`:'Reduce the gap to fit this space.'):
          check&&mark>0&&diff?`If the mount can move, ${diff>0?'raise':'lower'} the fabric top by ${inch(Math.abs(diff))} to ${inch(mark)} instead. Check the trim and ceiling first.`:
            'Hold up the actual heading. Mark the top edge of the cloth, then measure to the bracket holes.')+
          hint('Measure left, center and right along the whole path. Use the shortest distance to the floor or rug.')+
          pick('uneven','Does the floor dip?', [false,'Level'],[true,'Check a dip'])+
          (s.uneven?f('fall','Difference between the longest and shortest drops')+hint('With a level hem, at the lowest spot you’ll see it '+off(tidy(s.gap+s.fall))+'.'):'')+
          batch(amount,f)+(check&&diff>0?pick('lined','Layers to shorten',[false,'Unlined'],[true,'Lined']):''),
        next:check&&diff>0?[['hem','Try the maker’s estimate'],['size','Compare a replacement']]:[['eye','Check an eyelet heading'],['size','Find panels for this drop']],
        carry:{drop:outside?edge:top,pick:'own',actual:s.actual,split:s.split!==false&&s.qty%2===0}
      }
    }
  })
  function eyeArt(s,full,inside,blocked) {
    const id=s.rings?s.hole:1.5, od=s.rings?s.poleWidth:1
    const px=164/Math.max(.1,s.lip+Math.max(id,od)), x=142, top=35
    const y=top+s.lip*px, r=id*px/2, rod=od*px/2, rim=Math.min(r*.24,s.lip*px*.75)
    const active=s.start, a=active!=='rim', b=active!=='top'
    const chip=(on,label,value)=>`<div class="${on?'len-active':''}"><b>${inch(value)}</b>${label}</div>`
    return frame(460,242,`Fabric top ${inch(s.lip)} above the top inside edge of the eyelet. ${blocked?'The pole does not clear the hole.':''}`,`
      <defs>
        ${grad('lEye',palette[s.tone]||palette.Moss)}
        ${grad('lBrass',['#80562d','#efc775','#996333','#fcdb92','#905c23'])}
        ${grad('lRod',['#1e2e2e','#967961','#55402f','#282524'])}
        <pattern id="lFolds" patternUnits="userSpaceOnUse" width="87" height="242" x="18"><rect width="87" height="242" fill="url(#lEye)"/><path d="M54 0V250" stroke="#fffae0" opacity=".19"/></pattern>
      </defs>
      <rect width="460" height="242" fill="#f3e6ce"/>
      <path d="M17 43H275V250H17" fill="#785d3d" opacity=".23"/>
      <path d="M10 35H267V247H10Z" fill="url(#lFolds)"/>
      <path d="M10 42H267M10 220H267M10 224H267" stroke="#fbf1ce" stroke-dasharray="2 2" opacity=".74"/>
      <circle cx="${x}" cy="${y+r}" r="${r+rim}" fill="url(#lBrass)" stroke="#6b4e2e" stroke-width="1.2"/>
      <circle cx="${x}" cy="${y+r}" r="${r}" fill="#f8edd7" stroke="#8a6339" />
      <circle cx="${x}" cy="${y+rod}" r="${rod}" fill="url(#lRod)" stroke="${blocked?'#b43719':'#493e34'}" stroke-width="${blocked?4:1}"/>
      ${blocked?`<circle cx="${x}" cy="${y+r}" r="${r}" fill="none" stroke="#ffcc77" stroke-width="3" stroke-dasharray="5 3"/>`:''}
      ${measure(38,top,y,'#fff3cd')}
      <path d="M45 35H276L292 25H439" stroke="${a?'#163f31':'#9f8464'}" stroke-width="${a?2.5:1.5}" fill="none"/>
      <path d="M142 ${y}H274L292 ${Math.max(65,y)}H439" stroke="white" stroke-width="5" fill="none"/>
      <path d="M142 ${y}H274L292 ${Math.max(65,y)}H439" stroke="${b?'#963f21':'#9f8464'}" stroke-width="${b?2.5:1.5}" fill="none"/>
      <circle cx="142" cy="35" r="5" fill="#ffec8b" stroke="#163f31"/><circle cx="142" cy="${y}" r="5" fill="#ffec8b" stroke="#963f21"/>
      <g font-weight="650" font-size="18"><text x="293" y="20" fill="#163f31">A  Fabric top</text><text x="293" y="${Math.max(65,y)+21}" fill="#863b22">B  Inside top</text></g>
      `,
      `A is ${inch(s.lip)} above B. ${blocked?'There is no sliding clearance in this end view.':'The dark circle is the pole seen end-on. It touches the upper inside rim at B.'}`,
      `<div class="len-pair">${chip(a,'A  ·  Whole panel',full)}${chip(b,'B  ·  Below pole top',inside)}</div>`)
  }
  add('eye',{
    title:'Eyelet curtains',question:'What size eyelet curtains do I need?',
    defaults:{pole:89,lip:1,drop:90,tape:'pole',gap:0,start:'ask',compare:false,eyeLabel:90,
      rings:false,hole:1.5,poleWidth:1,span:72,panel:52,qty:4,pick:'target',fullness:2,split:true,tone:'Moss'},
    enter(s,v) {
      if(v.drop!=null){s.tape='fabric';s.pole=tidy(v.drop-s.lip)}
      if(v.qty!=null&&v.pick==null)s.pick='own'
    },
    change(s,k) {
      if(['pole','drop','lip','tape'].includes(k)){
        const keepPole=k==='tape'?s.tape==='fabric':s.tape==='pole'
        if(keepPole) s.drop=tidy(s.pole+s.lip)
        else s.pole=tidy(s.drop-s.lip)
      }
      if(k==='pick'&&s.pick==='own')s.qty=Math.min(1000,ideal(s.span,s.panel,s.fullness,s.split))
    },
    render(s) {
      const {f,pick,amount,ratio}=ops(s)
      const pole=s.tape==='pole'?s.pole:tidy(s.drop-s.lip), drop=tidy(pole+s.lip)
      const full=tidy(drop-s.gap), inside=tidy(pole-s.gap)
      const auto=ideal(s.span,s.panel,s.fullness,s.split), qty=s.pick==='own'?s.qty:auto
      const flat=s.panel*qty, need=tidy(s.fullness*s.span), item=size(qty,s.panel)
      const known=s.start!=='ask', fromRim=s.start==='rim', goal=fromRim?inside:full
      const blocked=s.rings&&s.hole<=s.poleWidth
      const fits=val=>val===goal?'Matches':inch(Math.abs(val-goal))+(val>goal?' extra':' short')
      const match=val=>off(tidy(val-s.eyeLabel))
      const issues=[]
      if(inside<=0||pole<=0) issues.push('The support point must be above both the floor and the hem. Check the gap and heading.')
      if(s.split&&qty%2)issues.push('Use an even number of panels for equal sides or draw to one side.')
      const headline=issues.length?'Check your measurements':blocked?'Choose a larger opening':known?`${inch(goal)} from ${fromRim?'the inside rim':'the fabric top'}`:`${inch(full)} overall · ${inch(inside)} from the ring`
      const sub=issues[0]||(blocked?`The ${inch(s.poleWidth)} pole needs room to move inside the ${inch(s.hole)} opening.`:
        `${item} · ${(flat/s.span).toFixed(2)}× across your pole. ${known?'Use this length only if the seller measures that way.':'Check which length the seller lists.'}`)
      const reference=fromRim?'the top inside the eyelet':'the fabric top'
      const question=!known?'Which of those two measurements is your listed length?':
        !s.compare?`Can you supply ${inch(goal)} measured from ${reference} to the hem?`:
        `Measured from ${reference} to the hem, ${s.eyeLabel===goal?'that would match my target.':`it’s ${inch(Math.abs(s.eyeLabel-goal))} too ${s.eyeLabel>goal?'long':'short'}. Do you offer ${inch(goal)}?`}`
      const widthAsk=flat<need?`I’m considering ${item}. ${flat>=s.span?`They span ${inch(s.span)} flat with ${(flat/s.span).toFixed(2)}× folds.`:`They fall ${inch(s.span-flat)} short of the rod.`} Would ${count(auto)} give ${s.fullness}× folds or more?`:`Would ${count(qty)} at ${inch(s.panel)} wide each gather across ${inch(s.span)} between the stops?`
      const diameter=blocked?`A ${inch(s.hole)} inside opening won’t slide on my ${inch(s.poleWidth)} pole. Do you offer a larger compatible eyelet?`:
        s.rings?`Will your ${inch(s.hole)} inside opening glide over my ${inch(s.poleWidth)} pole, including its joint?`:'What pole diameter do your eyelets take?'
      const label=s.compare?(known?`The ${inch(s.eyeLabel)} label ${s.eyeLabel===goal?'matches my target':'would leave the hem '+match(fromRim?pole:drop)}.`:
        `A ${inch(s.eyeLabel)} label would put the hem ${match(drop)} from A or ${match(pole)} from B.`):''
      const widthMemo=`${inch(s.span)} × ${s.fullness} = ${inch(need)} flat. Round up to ${count(auto)}${s.split?' for equal sides':''}. ${flat<need?`${flat>=s.span?'Covers flat with fewer folds.':'Too narrow even flat.'} ${inch(need-flat)} below the fold target.`:`Try the ${inch(flat)} of fabric gathered and stacked before ordering.`}`
      return {
        headline,sub,issues,note:label,
        visual:eyeArt(s,full,inside,blocked)+pick('start','Where does the seller start?', ['ask','Unsure'],['top','A · Fabric top'],['rim','B · Inside top']),
        controls:pick('tape','My tape starts at', ['pole','Pole top'],['fabric','Fabric top'])+
          grid(s.tape==='pole'?f('pole','Pole top to floor',1):f('drop','Fabric top to floor',1),f('lip','A to B above pole',.01,20))+
          hint('Measure straight up from the top inside edge of the opening to the fabric edge. The 1″ example varies by panel.')+
          floorInputs(f)+pick('compare','Have a listed length?', [false,'Find my size'],[true,'Try a label'])+
          (s.compare?f('eyeLabel','Length on the label',1)+hint(known?fits(s.eyeLabel)+' against your target.':'The seller’s starting point changes where this panel ends.'):''),
        detail:sum(`${inch(pole)} + ${inch(s.lip)}${minus(s.gap)} = ${inch(full)} overall`,`B starts at the pole top. ${inch(pole)}${minus(s.gap)} = ${inch(inside)} from there. Leave space for ${inch(s.lip)} of cloth above the pole.`)+
          pick('rings','Check the opening', [false,'Ask for diameters'],[true,'I have them'])+
          (s.rings?grid(f('poleWidth','Widest pole diameter',.01,12),f('hole','Inside diameter',.01,12))+
            hint(blocked?'The opening needs to be wider than the pole.':inch(s.hole-s.poleWidth)+' diameter to spare. Check sliding clearance with the maker and try the joint.') : hint('The drawing uses a sample 1″ pole and 1½″ opening. Measure the pole at the widest part the rings cross.'))+
          grid(f('span','Pole between stops',1,700),f('panel','One flat width',1))+
          pick('split','Draw',[true,'Equal sides'],[false,'One side'])+
          pick('pick','How many panels?', ['target','Meet my target'],['own','Try my count'])+
          grid(ratio('fullness'),s.pick==='own'?amount('qty','Panel count'):'')+
          sum(widthMemo,'2× is the sample fold depth from our <a href="https://curtaincalc.com/curtain-size-calculator/" target="_blank" rel="noopener">Curtain Calc</a> trial. Use the seller’s ratio for this heading.'),
        recipient:'Ask the seller about eyelets',
        message:`${blocked?diameter+' ':''}My pole top is ${inch(pole)} above the floor. I want the hem ${off(s.gap)}. With ${inch(s.lip)} of fabric above the opening, I need ${inch(full)} from fabric top to hem, or ${inch(inside)} from the top inside the eyelet. ${s.compare?'The label says '+inch(s.eyeLabel)+'. ':''}${question}${s.pick==='own'||s.span!==72||s.panel!==52?' '+widthAsk:''}${blocked?'':' '+diameter}`,
        carry:{drop,qty,fromRod:true,pick:'own',...(s.compare&&known?{actual:tidy(s.eyeLabel+(fromRim?s.lip:0))}:{})},next:[['width','Check the packs'],['gap','Compare floor finishes']]
      }
    }
  })
  function ideal(span,panel,ratio,split=true) {
    const step=split?2:1
    return Math.ceil(tidy(span*ratio/panel/step))*step
  }
  function tag(x,y,label,color='#163f31') {
    const w=Math.max(56,label.length*12+12)
    return `<rect x="${x-w/2}" y="${y-17}" width="${w}" height="31" rx="8" fill="#fffbed"/>
      <text x="${x}" y="${y+5}" font-size="19" font-weight="650" text-anchor="middle" fill="${color}">${label}</text>`
  }
  function kitchenArt(s,top,stop,goal,qty) {
    const sink=s.kBase==='sink', unsure=sink&&s.kPath==='test'
    const scale=192/Math.max(1,top,s.kHeight,sink?s.kRise:0), base=225
    const y=base-top*scale, above=base-s.kHeight*scale
    const sill=base-stop*scale, end=y+Math.max(0,goal)*scale
    const width=Math.min(302,Math.max(148,s.kSpan*scale*1.48)), a=238-width/2,b=238+width/2
    const maxCloth=width*Math.min(1,qty*s.kPanel/s.kSpan)/2
    const one=s.kOpen?Math.min(width*.175,maxCloth*.7):maxCloth
    const tapHeight=sink?s.kRise*scale:0
    const plaid=(x,dir)=>`<g transform="translate(${x} ${y}) scale(${dir} 1)">
      <rect width="${one}" height="${end-y}" fill="url(#lCheck)"/>
      ${many(Math.min(14,qty*2.5|0),i=>{
        const f=one/Math.min(14,qty*2.5|0)
        return `<rect x="${f*i}" width="${f}" height="${end-y}" fill="url(#lGather)" opacity=".39"/>`
      })}
      <path fill="none" stroke="#77361e" stroke-dasharray="2.5 2" d="M0 ${Math.min(7,(end-y)/4)}H${one}M0 ${Math.max(0,end-y-6)}H${one}"/>
      <path stroke="#823923" d="M${one} 0V${end-y}"/>
      ${many(Math.min(18,qty/2-1),i=>`<path stroke="#6f311b" stroke-width="1.5" d="M${one*(i+1)/(qty/2)} 0V${end-y}"/>`)}
    </g>`
    const trial=s.kTry?y+s.kStock*scale:null
    const faucet=sink?`
      <path fill="none" stroke="#886131" stroke-width="12" d="M289 264V${base-tapHeight+27}q0 -21 -22 -21t-22 21v7"/>
      <path fill="none" stroke="#eabe76" stroke-width="7" d="M290 264V${base-tapHeight+27}q0 -21 -22 -21t-22 21v7"/>
      <path fill="none" stroke="#ffdf96" stroke-width="1.8" d="M292 257V${base-tapHeight+27}q0 -21 -22 -21"/>
      <path d="M279 263h20v4h-20ZM237 ${base-tapHeight+30}h16v6h-16Z" fill="#946736"/>
      <path d="M311 265v-14h22v4h-17v10M196 265v-14h-22v4h17v10" fill="#af8147"/>
      <ellipse cx="256" cy="282" rx="115" ry="11" fill="#4e7367"/><ellipse cx="256" cy="285" rx="101" ry="7" fill="#729184"/>`:''
    const caption=goal<=0?'There is no room between this heading and the clearance line. Try a higher top.':
      unsure?'Test the tap first. The drawing allows for its full height.':
      `<b>${inch(top)} to the ${sink?'counter':'sill'}</b> · ${inch(stop+s.kGap)} clear at the target hem. ${s.kTry?(s.kStock<=top?inch(top-s.kStock)+' clear under the trial panel.':inch(s.kStock-top)+' below the '+(sink?'counter':'sill')+' in the trial.'):''}`
    return frame(470,313,`Kitchen window. ${inch(top)} from fabric top to ${sink?'counter':'sill'}. ${goal>0?inch(goal)+' panel.':'No room.'}`,`
      <defs>
        <pattern id="lTile" width="62" height="32" patternUnits="userSpaceOnUse"><rect width="62" height="32" fill="#fff7e3"/><rect width="60" height="30" rx="3" fill="#a6bda7"/><path d="M3 2h54" stroke="#eff4d6"/></pattern>
        <pattern id="lCheck" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#fff1d2"/><path d="M0 0H7V14H0Z" fill="#ca4925" opacity=".49"/><path d="M0 0H14V7H0Z" fill="#c44925" opacity=".49"/></pattern>
        ${grad('lSky',['#7fb6c0','#fff1be'],true)}${grad('lGather',['#42281c','#f3c392','#fffbdd','#fff3cc','#703a29'])}
      </defs>
      <path fill="url(#lTile)" d="M0 0H470V290H0Z"/>
      <g transform="translate(${a} ${above}) scale(${width/300} ${(base-above)/182})">
        <rect x="-7" y="-9" width="314" height="191" rx="2" fill="#fff6da"/>
        <rect width="300" height="182" fill="url(#lSky)"/>
        <circle cx="199" cy="32" r="19" fill="#fff4b3"/>
        <path d="M0 92Q76 32 142 79T300 49V182H0Z" fill="#92a27a"/>
        <path d="M0 57Q68 96 110 89Q178 58 300 107V182H0Z" fill="#65845e"/>
        <path d="M91 144V95h46v49" fill="#fff1be"/><path d="M81 96l33 -25 32 25" fill="#a95134"/>
        <path d="M0 149Q107 76 300 129V182H0" fill="#d9ba6b"/>
        <path d="M0 91H300M150 0V182" stroke-width="6" stroke="#fff8dc"/>
        <path d="M0 176H300" stroke-width="13" stroke="#fff8dc"/>
      </g>
      <path d="M${a-13} ${base}H${b+13}" stroke="#786143" stroke-width="5"/>
      <path d="M${a-16} ${y+3}H${b+16}" stroke="#594326" stroke-width="5" stroke-linecap="round"/>
      ${goal>0?plaid(a,1)+plaid(b,-1):''}
      <path fill="#ffefd2" d="M0 225H470V297H0Z"/><path fill="#345f55" d="M0 298H470V313H0Z"/>
      <path d="M0 239H470M0 288H470" opacity=".3" stroke="#be9860" stroke-width="2"/>
      <g transform="translate(44 255) scale(.8)">
        ${many(8,i=>`<path transform="rotate(${i*16-60})" fill="${['#345b3e','#607b44','#28503e'][i%3]}" d="M0 0Q-13 -26 0 ${-34-i*17%22}Q11 -28 0 0"/>`)}
        <path d="M-22 -2h44l-6 31h-32Z" fill="#b46236"/><path d="M-24 -4h48v8h-48Z" fill="#d58d53"/>
      </g>
      ${faucet}
      ${goal>0?measure(a-26,y,end)+tag(Math.max(46,a-44),(y+end)/2,inch(goal)):''}
      ${stop>0?`<path d="M221 ${sill}H423" stroke="#883d25" stroke-width="2.4" stroke-dasharray="6 3"/>${measure(420,sill,base,'#883d25')}${tag(421,sill-22,inch(stop),'#883d25')}`:''}
      ${s.kTry?`<path d="M${a} ${Math.min(trial,301)}H${b}" stroke="#fffae3" stroke-width="5"/><path d="M${a} ${Math.min(trial,301)}H${b}" stroke="#173f5a" stroke-width="3" stroke-dasharray="8 3"/>`:''}
      `,caption+(s.kTry?` Navy line · ${inch(s.kStock)} trial${trial>301?' continues below the picture':''}.`:''))
  }
  add('kitchen',{
    title:'Kitchen curtains',question:'How do I measure for kitchen curtains?',
    defaults:{kBase:'sink',kPath:'test',kHeight:42,kTier:false,kTop:21,kSet:false,kRise:10,kGap:1,kSpan:36,kPanel:36,kFull:2,kCount:false,kQty:2,kTry:false,kStock:36,kOpen:true},
    change(s,k) {
      if(k==='kTop')s.kSet=true
      if(k==='kHeight'&&!s.kSet)s.kTop=tidy(s.kHeight/2)
    },
    render(s) {
      const {f,pick,ratio}=ops(s)
      const sink=s.kBase==='sink', test=sink&&s.kPath==='test', path=sink&&s.kPath!=='clear'
      const base=sink?'counter':'sill', stop=path?s.kRise:0
      const top=s.kTier?s.kTop:s.kHeight, bottom=tidy(stop+s.kGap), goal=tidy(top-bottom)
      const full=tidy(top-s.kGap), raised=tidy(top-s.kRise-s.kGap)
      const trial=tidy(s.kStock+bottom), delta=tidy(s.kStock-goal), lack=tidy(s.kStock+stop-top)
      const best=ideal(s.kSpan,s.kPanel,s.kFull)
      const qty=s.kCount?s.kQty:best, item=size(qty,s.kPanel)
      const flat=tidy(qty*s.kPanel), needed=tidy(s.kSpan*s.kFull)
      const mismatch=flat<s.kSpan?inch(s.kSpan-flat)+' uncovered even flat':flat<needed?inch(needed-flat)+' under the fold target':''
      const issues=[]
      if(qty%2)issues.push('Choose an even number of panels for equal sides.')
      if(s.kTier&&s.kTop>=s.kHeight)issues.push('Choose a café top below the full height, or choose Window top.')
      if(goal<=0&&!test)issues.push('The hem would be at or above the fabric top. Raise the top, reduce the gap or choose another position.')
      if(full<=0&&test)issues.push('Even with the tap clear, there is no room for cloth. Check the height and gap.')
      const thing=path?'tap or handle':base
      const trialText=delta===0?'matches the target':delta<0?`leaves ${inch(-delta)} more open than planned`:
        lack>0?`extends ${inch(lack)} below the ${thing}`:lack===0?`touches the ${thing}`:`leaves only ${inch(-lack)} above the ${thing}`
      const stock=s.kTry?`A ${inch(s.kStock)} panel ${trialText}${test?' if the tap crosses the fabric':''}.`:''
      const headline=issues.length?'Check the kitchen measurements':test?(raised>0?`${inch(raised)} over the tap or ${inch(full)} behind it`:'Check the tap before buying'):
        s.kTry&&delta!==0?(delta>0?inch(delta)+' longer than planned':inch(-delta)+' shorter than planned'):
        `${inch(goal)} from fabric top to hem`
      const sub=issues[0]||(test?`Hang a paper strip where the curtain will fall. Swing the tap and work the handles. Do they touch?`:
        `${item} · ${inch(goal)} long. ${stock||inch(s.kGap)+' above the '+thing+'.'}`)
      const plan=`${inch(top)} from the fabric top to the ${base}, with ${inch(s.kGap)} of clearance above the ${thing}.`
      const order=mismatch?`${count(best)} at ${inch(s.kPanel)} wide each for ${inch(s.kSpan)} between stops. My plan for ${count(qty)} comes up short.`:`${item}, to gather across ${inch(s.kSpan)} between the rod stops.`
      const message=test?`Could you hold a paper strip at the intended curtain line, ${inch(top)} above the counter, and move the faucet and handles through their full travel? If they clear the fabric, I’m aiming for ${inch(full)} panels. If they catch, please measure the highest point in the way from the counter. At ${inch(s.kRise)}, ${raised>0?'we’d need '+inch(raised)+' panels':'we need a higher top'}. I’d like ${inch(s.kGap)} clear. ${stock}`:
        `For the kitchen I need ${order} I’m planning for ${plan} Can you supply ${s.kTier?'café tiers':'curtains'} measuring ${inch(goal)} from fabric top to hem, including the pocket and any fabric above it? ${stock} Can you confirm the width per panel and how many panels come in the pack?`.replace(/ +/g,' ')
      return {
        headline,sub,issues,message:message.trim(),note:mismatch?mismatch+'. Try '+count(best)+'.':'',recipient:test?'Ask for a check at the sink':'Ask the seller about kitchen panels',
        visual:kitchenArt(s,top,stop,goal,qty)+pick('kOpen','Try the panels', [true,'Open'],[false,'Drawn'])+
          pick('kTier','Start at the top or partway down?', [false,'Window top'],[true,'Café · lower part']),
        controls:pick('kBase','What’s below the window?', ['sink','Sink'],['sill','Sill only'])+
          (sink?pick('kPath','Do the tap or handles enter the fabric’s path?', ['test','Unsure'],['cross','Yes'],['clear','No']):'')+
          hint('Slide the pocket onto the rod first. Start at the very top of the cloth, including any ruffle. Ask the seller where their tape starts.')+grid(f('kHeight','Full fabric top to '+base,1),f('kGap','Gap above '+(test?'obstacle':thing),0,96))+
          (s.kTier?f('kTop','Café fabric top to '+base,.01)+hint('Try a strip across the glass at this height. Check your sightline from outside. Start halfway up, then adjust it here.'):'')+
          (path?f('kRise','Highest point in the way above counter',.01,240):'')+
          sum(test?`${inch(full)} if the tap stays clear`:inch(top)+(path?' − '+inch(stop):'')+' − '+inch(s.kGap)+' = '+inch(goal),
            test?(goal>0?`${inch(top)} − ${inch(stop)} for the tap − ${inch(s.kGap)} gap = ${inch(goal)} if it crosses the fabric.`:'There’s no room above that tap in this position. Try the full height or a different mounting line.'):
              'Measure straight down at both ends and in the middle. Use the shortest drop. Slide a paper strip along the whole rod to check the path.')+
          pick('kTry','Check a ready-made length?', [false,'Find a size'],[true,'Try a panel'])+
          (s.kTry?f('kStock','Finished panel length',1)+sum(stock,`This panel would need the fabric top ${inch(trial)} above the ${base}${test?' if it crosses the tap, or '+inch(s.kStock+s.kGap)+' if clear':''}. ${trial>s.kHeight?'That’s higher than the top of this window. Look for a shorter panel or plan a hem.':''}`):''),
        detail:grid(f('kSpan','Kitchen rod between stops',1),f('kPanel','One flat panel width',1))+
          pick('kCount','Panels for this window',[false,'Meet my target'],[true,'Check a pair or more'])+
          grid(ratio('kFull'),s.kCount?field('kQty','Panels in hand',s.kQty,'',2,1000,2):'')+
          sum(`${count(qty)} · ${inch(flat)} flat`,`${inch(s.kSpan)} × ${s.kFull} = ${inch(needed)} flat. Round up to ${count(best)} at ${inch(s.kPanel)} each, ${best/2} per side. 2× is an example for soft folds.`)+
          hint(sink?'The sample leaves 1″ to keep the hem off a wet surface. Check splash marks after using your sink.':'The sample leaves 1″ above the sill to make wiping it down easier.'),
        next:[['width','Check kitchen pack widths']],carry:{span:s.kSpan,fromRod:true,panel:s.kPanel,qty,pick:'own',fullness:s.kFull,split:true}
      }
    }
  })
})()
