(function(){
const {register,esc,num,field,select,choices,check,group,time,clock}=Dinner
if(!Dinner.holiday && typeof require==='function')require('./holiday.js')
const range=(a,b)=>clock(a)+' – '+clock(b)
const defaults={dinner:960,arrival:925,unload:5,duration:30,rest:0,dish:'Green beans',guestTemp:350,tempStatus:'known',temp:350,
 racks:2,space:45,first:'Stuffing',one:30,flex:15,last:'Rolls',two:15,early:0,include:true,bring:true,heads:10,pan:'9 × 13 in',main:false,mainName:'Roast',roast:180,prep:30,change:10,mainTemp:325,serves:10,sidesServe:10,rollServe:10,shopping:'',prepAhead:'',sampleHost:false,inspect:-1,edit:'',extras:''}
function fit(s,guest){
 const end=s.dinner,begin=end-s.space
 if(begin<0)return null
 const slot=(id,name,a,b,rack)=>({id,name,a,b,rack})
 const firstMax=Math.min(s.flex,s.space-s.one),lastMax=s.include?Math.min(s.early,s.space-s.two):0
 if(firstMax<0||lastMax<0)return null
 // Minimize the combined change to the two host deadlines. A rack stays occupied for each whole interval.
 for(let total=0;total<=firstMax+lastMax;total++){
  for(let y=Math.max(0,total-firstMax); y<=Math.min(lastMax,total); y++){
   const x=total-y
   const first=slot('first',s.first,end-x-s.one,end-x,0)
   for(let rack=0;rack<(s.include?s.racks:1);rack++){
    const last=slot('last',s.last,end-y-s.two,end-y,rack)
    if(s.include&&!rack&&last.a<first.b&&first.a<last.b)continue
    const host=s.include?[first,last]:[first]
    if(!guest)return host
    const a=end-s.rest-s.duration,b=a+s.duration
    if(a<begin||a<s.arrival+s.unload)return null
    for(let r=0;r<s.racks;r++){
     if(host.every(p=>p.rack!==r||p.a>=b||p.b<=a))return [...host,slot('guest',s.dish,a,b,r)]
    }
   }
  }
 }
 return null
}
function resolve(s){
 const ready=s.arrival+s.unload,start=s.dinner-s.rest-s.duration,park=start-s.unload,begin=s.dinner-s.space
 const host=fit(s,false)
 const ovenAsk=s.unload?`Can you park by ${clock(park)} so you have ${s.unload} min to unload?`:`Can the pan be ready at ${clock(start)}?`
 const base={ready,start,park,begin,slots:host||[]}
 const fail=(reason,headline,sub,message)=>({...base,reason,headline,sub,message})
 const dinner=clock(s.dinner),deg=s.temp+'°F',ask=`Could you bring something that won’t need the oven here for our ${dinner} dinner?`
 const fall=`I can’t promise oven space for ${s.dish}. ${ask}`
 if(s.main&&begin-s.change-s.roast-s.prep<0)return fail('date','Prep would start yesterday','Check your main dish times and dinner. This plan covers a single day.','I’m working out when to start. Please hold off on using our oven.')
 if(begin<0)return fail('date','The oven window starts yesterday','This plan covers one calendar day. Shorten the oven window or set a later dinner.', 'I’m checking the day and time. Please hold off on using our oven.')
 if(!host)return fail('host','The host pans already clash',`${s.space} min on ${s.racks===1?'one rack':'two racks'}. Check the time available and how early each pan can finish.`,s.bring?fall:`My oven schedule doesn’t fit yet. Can you cover ${s.include?s.last:s.first} without using my oven for dinner at ${dinner}?`)
 if(!s.bring)return {...base,reason:'alone',headline:'Start '+host.toSorted((a,b)=>a.a-b.a)[0].name+' at '+clock(Math.min(...host.map(t=>t.a))),sub:`Oven at ${deg} from ${clock(begin)}. Dinner for ${s.heads} at ${dinner}.`,message:`Dinner for ${s.heads} at ${dinner}. Can you help with the ${deg} oven? ${steps(host)}`}
 if(start<begin)return fail('window','The oven opens too late',`The pan needs ${s.duration} min plus ${s.rest} min afterward. Only ${s.space} min are open.`,`Our oven opens at ${clock(begin)}, too late for ${s.dish}. ${ask}`)
 if(park<0||ready>=1440)return fail('day','Check the arrival day','Parking and unloading must both fit on dinner day.',fall)
 const slots=fit({...s,arrival:park},true)
 if(!slots)return fail('rack','No free rack for the whole bake',`Rack needed for ${s.dish} from ${range(start,start+s.duration)}. Free a rack or move a host pan earlier if its recipe allows.`,`My racks are booked during the ${range(start,start+s.duration)} slot ${s.dish} needs. ${ask}`)
 if(s.tempStatus!=='known'||s.temp!==s.guestTemp)return fail('temp','Check the oven setting first',`Both racks share ${deg}. ${s.tempStatus==='known'?'The guest asked for '+s.guestTemp+'°F.':'Ask what the guest needs.'}`,`Our oven will be at ${deg} for dinner at ${dinner}. ${s.tempStatus==='known'?'The setting requested for '+s.dish+' is '+s.guestTemp+'°F. '+ask:'Will that work for '+s.dish+'? I still need to confirm a rack.'}`)
 if(ready>start)return fail('late',`${ready-start} min too late`,`Ready at ${clock(ready)}. ${s.unload?'Park by '+clock(park)+' to unload and get the pan in at':'The pan must go in at'} ${clock(start)}.`,`${s.unload?'Could you park by '+clock(park)+' instead for '+s.dish+'? Allow '+s.unload+' min to unload.':'Could you have '+s.dish+' ready earlier?'} The pan has to go in at ${clock(start)} sharp for ${s.duration} min at ${deg}${s.rest?' plus '+s.rest+' min out of the oven':''} for our ${dinner} dinner. If that’s too early, could you bring something that needs no oven?`)
 const move=slots.filter(t=>t.id!=='guest'&&t.b<s.dinner).map(t=>t.name+' '+(s.dinner-t.b)+' min earlier')
 const title=move.length?'Yes, move '+move.join(' and '):'Yes, the rack is free'
 return {...base,reason:'yes',slots,headline:title,sub:`${s.dish} in at ${clock(start)}, out at ${clock(start+s.duration)}. ${ready===start?'No spare time after unloading.':(start-ready)+' min spare after unloading.'}`,
 message:`Yes, I can make room for ${s.dish} (${s.pan} pan) at ${deg} from ${range(start,start+s.duration)}${s.rest?', then '+s.rest+' min out of the oven':''}. ${ovenAsk} It has to go in at ${clock(start)} sharp for dinner at ${dinner}. Let me know if you’ll be later.`}
}
function steps(slots){return [...slots].sort((a,b)=>a.a-b.a).map(t=>`${t.name}, rack ${t.rack+1} from ${range(t.a,t.b)}.`).join(' ')}
const colors={first:'#ad5332',last:'#77512f',guest:'#186256'}
function table(s,r){
 return `<div class="meal-list"><div class="tag">${r.reason==='yes'?'Proposed times':'Host only'} · ${s.temp}°F</div>${[...r.slots].sort((a,b)=>a.a-b.a).map(t=>`<div style="border-color:${colors[t.id]}"><b>${esc(t.name)}</b> · Rack ${t.rack+1}<br>${range(t.a,t.b)}${s.dinner-t.b?' · '+(s.dinner-t.b)+' min before dinner':''}</div>`).join('')||'No schedule yet.'}</div>`
}
function short(text,n=14){return esc(text.length>n?text.slice(0,n-1)+'…':text)}
function drawing(s,r){
 const slot=r.slots.find(x=>x.id==='guest')||r.slots.at(-1)
 const ticks=[...new Set(r.slots.flatMap(p=>[p.a,p.b]))].filter(m=>m<s.dinner).sort((a,b)=>a-b)
 const point=ticks.includes(s.inspect)?s.inspect:slot?.a??s.dinner
 const marker=42+(point-r.begin)/s.space*445
 const buttons=ticks.length>1?`<div class="rack-times" aria-label="See the racks at each change">${ticks.map(m=>`<button id="tick-${m}" data-set='{"inspect":${m}}' aria-pressed="${point===m}">${clock(m)}</button>`).join('')}</div>`:''
 const racks=Array.from({length:s.racks},(_,i)=>{
  const t=r.slots.find(t=>t.rack===i&&t.a<=point&&t.b>point)
  const y=s.racks===1?127:94+72*i
  return `<g transform="translate(46 ${y})"><path stroke="#bba67f" stroke-width="4" d="M0 42H420"/><text x="4" y="33" fill="#f9dcaa">${i+1}</text>${t?`<path d="M51 10Q65 -8 88 1Q110 -11 144 0Q186 -15 220 -2Q247 -9 265 0Q307 -10 320 1Q352 -8 371 10" fill="${t.id==='guest'?'#bed174':'#edad57'}"/><path d="M35 6H390L367 42H57Z" fill="${colors[t.id]}"/><path stroke="#ffe1aa" stroke-width="5" stroke-linecap="round" d="M31 6H394"/><text text-anchor="middle" x="212" y="33" font-weight="700" fill="white">${short(t.name,23)}</text>`:'<text x="210" y="30" text-anchor="middle" fill="#ecd6b1">Free</text>'}</g>`
 }).join('')
 return `<svg role="img" aria-label="Oven at ${clock(point)}. ${esc(steps(r.slots))}" viewBox="0 0 510 314" font-family="system-ui" font-size="21">
 <defs><linearGradient id="steel" x2="0" y2="1"><stop stop-color="#726e60"/><stop offset=".4" stop-color="#ece6d4"/><stop offset="1" stop-color="#888477"/></linearGradient><radialGradient id="lamp"><stop stop-color="#9e5227"/><stop offset="1" stop-color="#342a23"/></radialGradient></defs>
 <rect x="17" y="8" width="476" height="222" rx="22" fill="#292f2a"/><rect x="24" y="15" width="462" height="45" rx="12" fill="url(#steel)"/>
 ${[57,107,402,452].map(x=>`<circle cx="${x}" cy="38" r="17" fill="#4b4a41" stroke="#e7dec7" stroke-width="2"/><path stroke="white" stroke-width="3" d="M${x} 22v9"/>`).join('')}
 <rect x="142" y="20" width="226" height="35" rx="5" fill="#172a24"/><text x="255" y="45" text-anchor="middle" font-family="monospace" fill="#e3efac">${s.temp}°F · ${clock(point)}</text>
 <rect x="32" y="66" width="446" height="151" rx="16" fill="url(#lamp)" stroke="#938568" stroke-width="3"/>${racks}
 ${timeline(s,r,245)}${ticks.length?`<path stroke="#342616" stroke-width="5" d="M${marker} 240v${s.racks*33+4}"/><path stroke="#fff2ab" stroke-width="3" stroke-dasharray="5 3" d="M${marker} 240v${s.racks*33+4}"/>`:''}</svg>${buttons}`
}
function timeline(s,r,top){
 return `<g transform="translate(0 ${top})" font-size="19" font-weight="600">
 ${Array.from({length:s.racks},(_,i)=>`<text x="16" y="${i*33+22}">${i+1}</text><rect x="42" y="${i*33}" width="445" height="30" rx="6" fill="#e0d7c8"/>`).join('')}
 ${r.slots.map(t=>{
 const x=42+(t.a-r.begin)/s.space*445,w=(t.b-t.a)/s.space*445
 return `<g transform="translate(${x} ${t.rack*33})"><rect width="${w}" height="30" rx="6" fill="${colors[t.id]}"/>${w>55?`<text x="${w/2}" y="22" fill="white" text-anchor="middle">${short(t.name,Math.floor(w/14))}</text>`:''}</g>`
 }).join('')}</g>`
}
function schedule(s,r){
 const events=[['Dinner',s.dinner,'Everyone to the table'],['Oven free',r.begin,'Set aside '+s.racks+' rack'+(s.racks===1?'':'s')]]
 for(const t of r.slots)events.push([t.name,t.a,'In · rack '+(t.rack+1)],[t.name,t.b,'Out · rack '+(t.rack+1)])
 if(s.main&&r.reason!=='date')events.push(['Prep '+s.mainName,r.begin-s.change-s.roast-s.prep,s.prep+' min'],[s.mainName,r.begin-s.change-s.roast,'In · '+s.mainTemp+'°F'],[s.mainName,r.begin-s.change,'Out · reset oven'])
 if(r.reason==='yes')events.push([s.unload?'Guest parks':'Pan ready',s.arrival,s.unload?s.unload+' min to unload':s.dish])
 return events.filter(e=>e[1]>=0).sort((a,b)=>a[1]-b[1]||Number(a[0]==='Dinner')-Number(b[0]==='Dinner')||Number(a[2].startsWith('In'))-Number(b[2].startsWith('In')))
}
function ticket(s,r){
 const entries=schedule(s,r)
 return `<svg viewBox="0 0 510 ${128+entries.length*32}" role="img" aria-label="Order of events at ${s.temp} degrees Fahrenheit" font-family="system-ui" font-size="20" fill="#412915">
 <rect x="12" y="2" width="486" height="${48+entries.length*32}" rx="9" fill="#fffcf2" stroke="#d2b88a"/>
 <text x="32" y="32" font-family="Georgia" font-size="24" font-style="italic">Thanksgiving · ${s.heads} at the table</text><text x="476" y="31" text-anchor="end" font-size="18" font-weight="700">Sides ${s.temp}°F</text>
 ${entries.map(([name,m,task],i)=>`<g transform="translate(32 ${62+i*32})"><path stroke="#e8dbc2" d="M0 -22H446"/><text font-weight="700">${clock(m)}</text><text x="114">${short(name,13)}</text><text text-anchor="end" x="445" fill="#784022" font-size="18">${short(task,18)}</text></g>`).join('')}
 ${timeline(s,r,57+entries.length*32)}</svg>`
}
function render(s,plan){
 const r=resolve(s),yes=r.reason==='yes',late=r.reason==='late'
 const pair=(a,b)=>'<div class="pair">'+a+b+'</div>'
 const pans=group('Your oven',pair(num(s,'space','Minutes oven is free',1,720),num(s,'temp','Oven °F',100,550))+
 choices(s,'racks','Usable racks',[[1,'One'],[2,'Two']])+
 '<p class="hint">Count back from dinner to when the oven will be clear and at this setting. Allow one pan per rack.</p>')
 const host=group('Host pans at '+s.temp+'°F',field(s,'first','First dish',50)+pair(num(s,'one','Bake minutes',1,360),num(s,'flex','Can finish early by (min)',0,180))+
 check(s,'include','Another host pan')+(s.include?field(s,'last','Second dish',50)+pair(num(s,'two','Bake minutes',1,360),num(s,'early','Can finish early by (min)',0,180)):'')+
 '<p class="hint">Use your recipe times. Zero keeps a dish in until dinner. Allow for turning pans and changing racks in those times.</p>')
 const guest=group('Guest pan',check(s,'bring','Save a rack for a guest')+(s.bring?field(s,'dish','What are they bringing?',50)+field(s,'pan','Pan size',24)+
 pair(num(s,'duration','Bake minutes',1,300),num(s,'rest','Minutes after baking',0,180))+
 choices(s,'tempStatus','Guest’s oven setting',[['known','I know it'],['unknown','Need to ask']])+(s.tempStatus==='known'?num(s,'guestTemp','Guest °F',100,550):''):''))
 const tryPark=s.bring&&!plan&&r.park>=0&&r.park<1435&&s.unload&&(late||yes)?
 `<div class="park-choices"><button data-set='{"arrival":${r.park}}' aria-pressed="${s.arrival===r.park}">Park at ${clock(r.park)}</button><button data-set='{"arrival":${r.park+5}}' aria-pressed="${s.arrival===r.park+5}">5 min later</button></div>`:''
 const park=s.bring?pair(time(s,'arrival',s.unload?'Guest parks':'Pan ready'),num(s,'unload','Minutes to unload',0,180))+
 `<div class="arrival"><span>Pan ready · <b>${r.ready>=1440?'next day':clock(r.ready)}</b></span>${(late||yes)?`<span>${s.unload?'Park by':'In by'} <b>${clock(r.park)}</b></span>`:''}</div>`+
 tryPark+(late&&!tryPark?`<button data-set='{"arrival":${r.park}}'>Try ${s.unload?'parking':'pan ready'} at ${clock(r.park)}</button>`:''):''
 const dinner=pair(time(s,'dinner','Dinner today'),num(s,'heads','People',1,100))
 const main=group('Before the sides',check(s,'main','A main dish uses the whole oven first')+(s.main?
 field(s,'mainName','Main dish',45)+num(s,'mainTemp','Main oven °F',100,550)+pair(num(s,'prep','Prep minutes',0,360),num(s,'roast','In oven (min)',1,720))+num(s,'change','Minutes to reset oven for sides',0,120)+
 `<p class="hint">${r.reason==='date'?'Check the start time.':'The main comes out '+(s.space+s.change)+' minutes before dinner. Check that gap against your recipe.'}</p>`:''))
 const portions=[...(s.main?[[s.mainName,'serves']]:[]),[s.first,'sidesServe'],...(s.include?[[s.last,'rollServe']]:[])]
 const more=portions.filter(([,k])=>s[k]<s.heads)
 const quantities=portions.map(([name,k])=>`${name} · ${s[k]} servings${s[k]<s.heads?' · '+(s.heads-s[k])+' short':''}`).join('\n')
 const shopping=group('Menu for '+s.heads,portions.map(([name,k])=>num(s,k,name+' · servings in this pan',1,200)).join('')+
 '<p class="hint">Count what your recipes yield. Adding guests won’t resize a pan. Confirm any changes to your recipe times.</p>'+
 field(s,'shopping','Grocery list',240,false)+field(s,'prepAhead','Do ahead',180,false))
 const sample=s.sampleHost?`<div class="box">The guest supplied their times. The host’s dishes, racks and settings are examples. <button data-set='{"sampleHost":false}'>I’ve checked the host’s oven plan</button></div>`:''
 const controls=plan?sample+dinner+pans+main+host+shopping+guest+park:sample+park+dinner+guest+pans+host+main
 let detail=table(s,r)
 if(s.bring)detail+=`<p class="hint">${esc(s.dish)} · ${s.duration} min in the oven${s.rest?' + '+s.rest+' min afterward':''}. ${yes?'Confirm the change before promising the rack.':'The guest pan has no reservation.'}</p>`
 if(s.bring&&yes)detail+=`<p>Check that the ${esc(s.pan)} pan fits one rack and leaves room for the other dishes.</p>`
 if(plan)detail+=`<div class="box"><b>Shopping & prep</b><p style="white-space:pre-line">${esc(quantities+(s.extras?'\nAlso on the menu · '+s.extras:''))}</p><p>${esc(s.shopping.trim()||'Check the pantry against the recipes before shopping.')}</p><p>${esc(s.prepAhead.trim()||'The day before, label the pans and set out serving gear.')}</p></div>`
 if(plan)detail+=`<div class="box"><b>Before the oven opens</b><p>Count ${s.heads} seats and place settings. Confirm who brings each side and which pans you’ll need. ${r.begin>=0?'Have the oven ready at '+s.temp+'°F by '+clock(r.begin)+'.':''}</p></div>`
 const next=[[plan?'oven':'thanksgiving',plan?'Check a guest’s arrival':'See the kitchen schedule',plan?{...s,bring:true}:s],['host','Count seats and supplies',{heads:s.heads,dinner:s.dinner,arrival:Math.max(0,s.dinner-60)}],['store',s.sampleHost?'Offer a no-oven swap':'Find a no-oven swap',s.sampleHost?{heads:s.heads,send:'swap',dish:s.dish}:s.bring?{heads:s.heads,send:'request',dish:s.dish}:{heads:s.heads}]]
 const headline=!plan&&yes&&s.unload?`Yes, if they park by ${clock(r.park)}`:plan&&s.main&&(yes||r.reason==='alone')?`Start prep at ${clock(r.begin-s.change-s.roast-s.prep)}`:plan&&yes?`First pan in at ${clock(Math.min(...r.slots.map(t=>t.a)))}`:r.headline
 const sub=!plan&&yes&&s.unload?`${r.headline.startsWith('Yes, move')?'Move '+r.headline.slice(10)+'. ':''}${r.sub}`:plan&&s.main&&r.reason==='alone'?`Dinner for ${s.heads} at ${clock(s.dinner)}. ${s.mainName} out at ${clock(r.begin-s.change)}. ${s.space} minutes for sides after resetting the oven.`:plan&&yes?`Dinner at ${clock(s.dinner)}. ${r.headline}. Rack for ${s.dish} at ${clock(r.start)}.`:r.sub
 const gap=plan&&more.length?more.map(([name,k])=>name+' · '+(s.heads-s[k])+' more serving'+(s.heads-s[k]===1?'':'s')).join(', '):''
 const ask=gap?`For ${s.heads} at ${clock(s.dinner)}, ${gap}. Could you cover the extra portions without using our oven? Let me know before I confirm the schedule.`:''
 const review=s.sampleHost&&s.bring
 return {opening:plan?Dinner.holiday.thanksgiving(s,r):Dinner.holiday.oven(s,r),headline:review?'Check the host’s oven first':gap?'Check portions for '+s.heads:headline,sub:review?'With the example racks and pans · '+r.headline:gap?gap+'. '+headline+'.':sub,controls,art:plan?ticket(s,r):drawing(s,r),detail,next,
 caption:r.slots.length?`Racks from ${range(r.begin,s.dinner)} · ${yes?'Proposed with guest':'Host pans only'}`:'No pan times confirmed',
 recipient:review?'Ask the host':gap?'Ask for extra portions':s.bring?'Text the guest':'Text a kitchen helper',message:review?`Can we check oven space for ${s.dish}? My ${s.pan} pan needs ${s.duration} minutes${s.tempStatus==='known'?' at '+s.guestTemp+'°F':''}${s.rest?' plus '+s.rest+' minutes afterward':''}. ${r.ready<1440?'I can have it ready by '+clock(r.ready)+'. ':''}Will that work for dinner at ${clock(s.dinner)}?`:ask||(!s.bring&&s.main&&r.reason==='alone'?`Could you help with the kitchen for ${s.heads}? Dinner at ${clock(s.dinner)}. Prep ${s.mainName} at ${clock(r.begin-s.change-s.roast-s.prep)}, oven at ${s.mainTemp}°F from ${range(r.begin-s.change-s.roast,r.begin-s.change)}. Reset to ${s.temp}°F by ${clock(r.begin)}. ${steps(r.slots)}`:r.message)}
}
register('oven',{title:'Can I offer a rack?',color:'#155f54',paper:'#f4e9d7',defaults,render:s=>render(s,false),resolve,fit})
register('thanksgiving',{title:'Thanksgiving dinner',color:'#873c1c',paper:'#f7e9cf',defaults:{...defaults,bring:false,space:45,main:true,mainName:'Turkey',extras:'Green beans, cranberry sauce, cider, pumpkin pie'},render:s=>render(s,true)})
})();
