(() => {
  const {add,field,choose,escape:esc,inch}=window.Curtains
  const samples={Moss:'#657b53',Clay:'#b96140',Ink:'#3c566e',Oat:'#dbc293',Rose:'#bb7982',Mist:'#9faeae'}
  const fabric=s=>samples[s.tone]||s.dye
  const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
  const mix=(hex,target,p)=>'rgb('+rgb(hex).map((v,i)=>Math.round(v*(1-p)+rgb(target)[i]*p)).join(',')+')'
  const lightness=hex=>rgb(hex).reduce((sum,v,i)=>sum+[.213,.715,.072][i]*v,0)
  const weight=(a,b)=>Math.abs(lightness(a)-lightness(b))
  const each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  function scene({uid='one',paint='#eedabc',sofa='#aa6845',cloth='#657b53',night=false,glass=60,span=72,stack=10,closed=false,sheer=false,lined=false,show=false}){
    const unit=268/Math.max(glass,span), w=unit*glass, r=unit*span, v=Math.min(r/2,stack*unit)
    const edge=210-w/2, rod=210-r/2, drape=closed?r/2:v, uncovered=Math.max(0,Math.min(w,r-2*v))
    const tint=night?'#342344':'#fff8d3'
    const shade=(hex,d)=>mix(hex,tint,d)
    const pleats=(start,end)=>each(8,i=>{
      const z=(end-start)/8
      return `<path d="M${start+i*z} 36h${z+.04}v166q${-z/2} 3 ${-z-.04} 0Z" fill="url(#${uid}fold)"/>`
    })
    return `<svg class="drawing" role="img" xmlns="http://www.w3.org/2000/svg" aria-label="${closed?'Drawn':'Open'} curtains ${night?'at dusk':'in daylight'}" viewBox="0 0 420 240">
    <defs>
      <linearGradient id="${uid}fold"><stop stop-color="${mix(cloth,'#261a27',.55)}"/><stop offset=".3" stop-color="${shade(cloth,.36)}"/><stop offset=".55" stop-color="${cloth}"/><stop offset="1" stop-color="${mix(cloth,'#291827',.45)}"/></linearGradient>
      <linearGradient id="${uid}sky" x2="0" y2="1"><stop stop-color="${night?'#243954':'#8ab3ba'}"/><stop offset="1" stop-color="${night?'#b08480':'#fcf2cb'}"/></linearGradient>
      <clipPath id="${uid}view"><rect x="${edge}" y="49" width="${w}" height="121"/></clipPath>
    </defs>
    <path fill="${shade(paint,night?.38:.06)}" d="M0 0H420V210H0Z"/><path fill="#fff9e8" d="M0 188H420V199H0Z"/>
    <path fill="#bb855d" d="M0 199H420V240H0Z"/><path d="M0 213h420M0 231h420${each(9,i=>'M'+(10+i*50)+' 199l'+((i-4)*7)+' 41')}" stroke="#926241" fill="none"/>
    <rect x="${edge-6}" y="43" width="${w+12}" height="134" fill="#fff9e8"/>
    <g clip-path="url(#${uid}view)">
     <path fill="url(#${uid}sky)" d="M0 40h420v145H0Z"/>
     <circle cx="${210+w*.16}" cy="80" r="15" fill="#fff7cd"/>
     <path d="M15 97L123 61L240 140L345 80L410 103V180H0Z" fill="#668e7e"/>
     <path d="M0 158Q170 90 205 120T420 100V220H0Z" fill="#b0aa62"/>
     <path d="M195 147V119L212 103L230 119V147" fill="#fae3b8"/><path d="M189 120L212 101L236 120Z" fill="#ad4f37"/>
     <path d="M206 126H214V143H206Z" fill="${night?'#fff399':'#443936'}"/>
     ${each(34,i=>`<path d="M${40+10*i} 173l10 -${25+16*Math.sin(i)+Math.abs(i-17)*1.6} 10 ${25+16*Math.sin(i)+Math.abs(i-17)*1.6}Z" fill="${i%2?'#315547':'#50714e'}"/>`)}
     ${night?'<rect x="0" y="40" width="420" height="144" fill="#151932" opacity=".41"/>':''}
     <path stroke="#fff8e2" stroke-width="4" d="M210 41V181M12 109H419"/>
    </g>
    <path d="M${rod-4} 35h${r+8}" stroke="#443e33" stroke-width="4" stroke-linecap="round"/>
    <g opacity="${lined?1:sheer?.55:.84}">${pleats(rod,rod+drape)}${pleats(rod+r-drape,rod+r)}</g>
    ${!closed&&sheer&&lined?`<rect x="${rod+drape}" y="36" width="${Math.max(0,r-2*drape)}" height="165" fill="#fffaf2" opacity=".62"/>`:''}${show&&!closed&&uncovered>0?`<path d="M${210-uncovered/2} 20h${uncovered}m0 -4v8m-${uncovered} 0v-8" stroke="#183a32" stroke-width="1.8"/><rect x="170" y="4" width="80" height="25" rx="8" fill="#faf8ef"/><text x="210" y="22" text-anchor="middle" font-size="15" font-weight="700" fill="#183a32">${inch(uncovered/unit)}</text>`:''}
    <ellipse cx="340" cy="216" rx="124" ry="17" fill="#3a2826" opacity=".21"/>
    <g fill="${sofa}"><rect x="282" y="157" width="150" height="59" rx="15"/><path d="M286 199h134v20H286Z"/>
    <rect x="291" y="157" width="72" height="40" rx="10" fill="${shade(sofa,.18)}"/>
    <rect x="366" y="157" width="80" height="40" rx="10" fill="${shade(sofa,.18)}"/>
    <rect x="281" y="191" width="140" height="16" rx="6" fill="${shade(sofa,.33)}"/>
    <rect x="268" y="179" width="21" height="41" rx="7"/>
    <path d="M292 223H281V216H292ZM414 223H403V216H414Z" fill="#583f36"/>
    <path d="M310 188q5 -30 -6 -35l38 -7 -3 38Z" fill="#f7dfbc"/></g>
    <path d="M50 205V121" stroke="#7c543b" stroke-width="3"/><ellipse cx="50" cy="206" rx="19" ry="4" fill="#6f503f"/>
    ${night?'<path d="M30 124L6 200H116L70 124Z" fill="#ffdb7d" opacity=".4"/>':''}
    <path d="M26 131l10 -34h28l10 34Z" fill="${night?'#ffedaf':'#eca35d'}"/>
    </svg>`
  }
  window.Curtains.scene=scene
  const options=(key,value,values)=>values.map(([v,t,color])=>`<button type="button" data-set="${key}" data-value="${v}" aria-pressed="${v===value}"><i style="background:${color}"></i>${t}</button>`).join('')
  const chipInput=(key,label,hex)=>`<label class="tint"><input type="color" value="${esc(hex)}" data-field="${key}">${label}<small>${esc(hex)}</small></label>`
  const clothChoices=s=>`<div class="swatches">${options('tone',s.tone,Object.entries(samples).map(([v,c])=>[v,v,c]))}</div>`
  const sceneDefaults={tone:'Moss',paint:'#e7d8bd',sofa:'#b47050',dye:'#8e7480',night:false}
  const name=(key,dye)=>key==='Custom'?'custom '+dye:key
  add('color',{
    title:'Curtain colors', question:'How do I choose a curtain color?',
    defaults:{...sceneDefaults,swap:false,other:'Oat',otherDye:'#dbc293',lining:'light',style:'quiet',closed:true,layer:'lined'},
    change(s,k){
      if(k==='dye')s.tone='Custom'
      if(k==='lining')s.layer=s.lining==='none'?'plain':s.layer==='double'?'double':'lined'
      if(k==='other')s.otherDye=s.dye
      if(k==='swap'){const t=s.tone,d=s.dye;s.tone=s.other;s.dye=s.otherDye;s.other=t;s.otherDye=d}
    },
    render(s){
      const a=fabric(s),b=samples[s.other]||s.otherDye
      const target=s.style==='sofa'?s.sofa:s.paint
      const distance=c=>s.style==='sofa'?Math.hypot(...rgb(target).map((v,i)=>rgb(c)[i]-v)):weight(c,target)
      const aa=distance(a),bb=distance(b),same=a===b
      const active=name(s.tone,s.dye),other=name(s.other,s.otherDye)
      const preferred=(s.style==='bold'?aa>bb:aa<bb)?active:other
      const why=s.style==='sofa'?'is closer to your sofa color':s.style==='quiet'?'is closer to the wall’s brightness':'stands out against the wall'
      const headline=same?'Choose a second fabric':Math.abs(aa-bb)<3?'Almost a tie in this palette':preferred+' '+why
      const renderOne=(uid,cloth,caption)=>`<figure>${scene({...s,uid,cloth,lined:s.lining==='dark',sheer:s.layer==='sheer'}).replace('viewBox="0 0 420 240"', 'viewBox="36 0 352 240" preserveAspectRatio="xMidYMid slice"')}<figcaption>${esc(caption)}</figcaption></figure>`
      return {
        headline,sub:'Try a color on the left. Keep a favorite on the right to compare the two.',
        visual:`<div class="swatch-pair">${renderOne('a',a,active)}${renderOne('b',b,other)}</div>`+
          clothChoices(s)+`<div class="pin-row"><button data-set="swap" data-value="${!s.swap}" type="button">Swap sides</button><button type="button" data-set="other" data-value="${s.tone}" aria-pressed="false">Keep ${esc(active)} on right →</button></div>`+
          choose('night','Light in the room',s.night,[[false,'Daylight'],[true,'Lamps on']]),
        controls:choose('style','I want the fabric to…',s.style,[['quiet','Blend with wall'],['bold','Stand out'],['sofa','Echo sofa']])+
          `<div class="wall-choices"><strong>Wall color</strong><div class="swatches walls">${options('paint',s.paint,[['#e7d8bd','Sand','#e7d8bd'],['#8d9e87','Sage','#8d9e87'],['#b2807a','Rose','#b2807a'],['#ecece6','White','#ecece6']])}</div></div>
           <div class="room-pickers">${chipInput('paint','My wall',s.paint)}${chipInput('sofa','My sofa',s.sofa)}${chipInput('dye','Custom left',s.dye)}</div>`+
          choose('closed','See the folds',s.closed,[[true,'Drawn'],[false,'Open']])+choose('lining','Sample backing',s.lining,[['light','Light filtering'],['dark','Room darkening'],['none','Unlined']]),
        detail:`<div class="box"><h3>Bring two samples home</h3><p>Hold them vertically against the wall, then fold each one beside the sofa. Check again with the lamps on. Mark the one you like on the right.</p></div><p class="hint">${s.style==='sofa'?'The closer red, green and blue values win.':'The comparison uses the difference in lightness between each flat swatch and your wall. Hue can still make a strong contrast.'} The lighting view is a sketch. Real fabric can change under your bulbs.</p>`,
        message:`Can I get ${same?active:active+' and '+other} swatches in the curtain fabric${s.lining==='light'?' with light-filtering lining':s.lining==='dark'?' with room-darkening lining':' without lining'}? I want to ${s.style==='quiet'?'keep the wall and curtains close in lightness':s.style==='bold'?'make the curtains stand out against the wall':'pick up the sofa color'}. I’ll compare the folds against my ${({'#ecece6':'white','#8d9e87':'sage','#b2807a':'rose','#e7d8bd':'sand'})[s.paint]||s.paint} wall in daylight and under my lamps before I order.${[active,other].some(x=>x.includes('custom'))?' My custom color is a reference. Which samples are close?':''}`,
        recipient:'Ask for swatches',carry:{backing:s.lining,lined:s.lining!=='none',evening:s.night},next:[['living','Try '+active+' in the room']]
      }
    }
  })
add('living',{
    title:'Living room',question:'How do I choose curtains for my living room?',
    defaults:{...sceneDefaults,glass:60,width:64,span:72,stack:10,evening:false,layer:'plain',goal:'view',backing:''},
    change(s,key){
      if(key==='goal')s.evening=s.goal==='privacy'
      if(key==='layer')s.backing=''
    },
    render(s){
      const {glass,width,span,stack}=s, ends=(span-glass)/2
      const clear=Math.min(glass,Math.max(0,span-stack*2))
      const required=glass+stack*2
      const clash=width<glass||span<glass||2*stack>span
      const issues=clash?[width<glass?'Outside trim must include all the glass.':span<glass?'The rod ends inside the glass. Try a longer span before choosing fabric.':'Those two open bundles overlap. Check the stack width or use a longer rod.']:[]
      const lined=['lined','double'].includes(s.layer)
      const backing=s.backing||(lined?'light':'none')
      const light=s.layer==='sheer', request=s.layer==='double'?'sheers with a separate privacy layer':light?'a sheer pair':s.layer==='lined'?(s.backing==='dark'?'curtains with room-darkening lining':s.backing==='light'?'curtains with light-filtering lining':'lined curtains'):'an unlined pair'
      const answer=clear===glass?s.layer==='double'?'Only the sheer covers the glass':'The full view stays open':inch(glass-clear)+' of glass behind fabric'
      const privacy=light?'Try a second layer for privacy':s.layer==='lined'?'Check the edges after dark':s.layer==='double'?'Close the second layer at dusk':'Try a backlit sample first'
      const front=s.evening
      const reason=s.layer==='double'?'By day, draw the sheer. At night, close both and check silhouettes from outside. Measure both open layers together.':s.layer==='lined'?'A lining may reduce silhouettes. Check the sample with the lamps on and watch for gaps at the edges.':light?'Try a sheer for soft light. With the room lit, check what someone outside can see.':'Hang a sample with the lights on. Have someone outside look for a silhouette and check the center and edges.'
      return {
        headline:clash?'Check the measurements':front?privacy:answer,
        sub:clash?issues[0]:front?reason:`${inch(clear)} of ${inch(glass)} stays visible with a ${inch(stack)} bundle on each side. ${clear<glass?'Try a wider rod or a smaller stack.':'Check the space for the decorative ends.'}`,
        visual:choose('evening','Preview',front,[[false,'Open by day'],[true,'Closed at night']])+
          `<figure class="room-view">${scene({...s,uid:'living',night:front,closed:front,cloth:fabric(s),show:!clash,sheer:light||(!front&&s.layer==='double'),lined:s.layer==='lined'||s.layer==='double'})}<figcaption>${front?'Closed · '+request+' · illustrative light only':clash?'Open · check dimensions':`<div class="view-scale"><span style="width:${100*clear/glass}%"></span></div>${s.layer==='double'?'Sheer drawn · outer pair open. ':''}${inch(ends)} outside the glass per side. ${inch((glass-clear)/2)} covered on each edge.`}</figcaption></figure>`+
          choose('goal','My priority',s.goal,[['view','Keep the view'],['privacy','Privacy after dark']])+
          choose('layer','Fabric to test',s.layer,[['sheer','Sheer'],['plain','Unlined'],['lined','Lined'],['double','Two layers']]),
        controls:`<div class="fields">${field('glass','Glass only',glass,'in',1,500)}${field('width','Including trim',width,'in',1,500)}${field('span','Rod between stops',span,'in',1,700)}${field('stack','Each open bundle',stack,'in',0,300)}</div>
         <p class="hint">Center the rod. Slide the fabric open and measure how much rod one side takes up. Get this width for the actual heading and lining.</p>
         <div class="box"><h3>${inch(required)} for clear glass</h3>${inch(glass)} of glass plus ${inch(2*stack)} of folds. ${span<required?'Add '+inch((required-span)/2)+' on each side if there’s space.':span>required?'You have '+inch((span-required)/2)+' spare per side.':'That leaves no spare space.'} Check the ends against nearby walls.${!clash&&required!==span&&required<=700?`<button data-set="span" data-value="${required}" type="button">Try ${inch(required)} between stops</button>`:''}</div>`,
        detail:`<h3>Try another fabric</h3>${clothChoices(s)}<p class="hint">The sketch assumes matching stacks and a centered rod. A different lining or header can change the bundle. Check vents, window units and door swings before ordering.</p>`,
        note:front?answer+(clear===glass?'.':' when open.'):reason,
        recipient:'Ask about the fabric',
        message:`I’m considering ${request} in ${name(s.tone,s.dye)} for my living room. ${inch(glass)} of glass and ${inch(span)} between stops leave ${inch(ends)} per side for the open curtains. ${front?'I’d like to check a sample for silhouettes and gaps with the lights on after dark.':`I’m allowing ${inch(stack)} per side for folds. That would ${clear<glass?'cover '+inch((glass-clear)/2)+' of glass on each side':'leave the glass clear of the bundles'}.`} ${s.goal==='privacy'?'Which fabric would give privacy at night while letting in daylight?':'Which heading would keep the view open?'} How wide is one side when pushed fully open, including the heading?`,
        issues,carry:{fromRod:true,showStack:true,night:s.evening,lined,lining:backing},
        next:[['rod','Check wall space'],['color','Compare colors'],['width','Find the panel count']]
      }
    }
  })
})()
