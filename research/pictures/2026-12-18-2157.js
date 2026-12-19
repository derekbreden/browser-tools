const base={dinner:960,ready:930,minutes:30,flex:15,racks:2,same:true}
const pad=n=>String(n).padStart(2,'0')
const clock=m=>((Math.floor(m/60)%12)||12)+':'+pad(m%60)
const when=m=>clock(m)+(m<720?' am':' pm')
const full=m=>pad(Math.floor(m/60))+':'+pad(m%60)
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3))
const range=(a,b)=>(a<720&&b>=720?when(a):clock(a))+'–'+when(b)
function solve({dinner:d,ready,minutes:n,flex,racks,same}){
  const last=d-n, early=d-45
  const host={name:'Stuffing',start:d-30,end:d,type:'stuff'}
  const rolls={name:'Rolls',start:d-15,end:d,type:'rolls'}
  const no=(title,why,reply)=>({title,why,reply,trays:[host,rolls]})
  const instead=`Could you bring something that doesn’t need the oven here? We’re eating at ${when(d)}.`
  if(ready>last)return no(`${ready-last} min too late`,
    `The tray needs ${n} minutes. It has to go in by ${when(last)}, even with an empty oven.`,
    `If the beans are ready for the rack at ${when(ready)}, there’s too little time before dinner. ${instead}`)
  if(racks===1)return no('The only rack is booked',
    'Stuffing and rolls take all 45 minutes. Moving them can’t create more time.',
    `My only rack is full from ${range(early,d)}. ${instead}`)
  if(!same)return no('Check the oven setting',
    'Both racks share one temperature. This plan only works at the setting the host has already chosen.',
    `We have one oven and I can’t change the setting during the last 45 minutes. Does your recipe use the same setting as ours? If it differs, could you bring a side that doesn’t need the oven here?`)
  // Try the original host plan first. Keep each pan on one rack for its whole slot.
  for(let shift=0;shift<=flex;shift++){
    const stuffing={...host,start:host.start-shift,end:d-shift}
    for(let g=last;g>=Math.max(early,ready,last-15);g--){
      const beans={name:'Green beans',start:g,end:g+n,type:'beans'}
      const before=beans.end<=rolls.start
      if(!before && stuffing.end>rolls.start)continue
      const trays=before?[{...beans,rack:1},{...rolls,rack:1},{...stuffing,rack:2}]:
        [{...stuffing,rack:1},{...rolls,rack:1},{...beans,rack:2}]
      const why=shift?`Move stuffing ${shift} minutes earlier. Rolls take its rack at ${when(rolls.start)}. The beans get the other rack.`:
        `The beans come out by ${when(rolls.start)}, in time for the rolls. Stuffing keeps its original slot.`
      const margin=g-ready
      const reply=`Yes, I can give the green beans a rack from ${range(g,beans.end)}. Please have the pan ready to go in by ${when(g)}, including time to unload. ${shift?'I’ll move the stuffing up.':'The rolls need that rack next.'} ${g===last?'Even five minutes later would push us past dinner. ':''}If you’re running late, please tell me before you leave.`
      return {trays,reply,why,title:shift?'Yes, if we move the stuffing':'Yes, stuffing stays put',margin,shift}
    }
  }
  const tooLate=last-15
  const alt=tooLate>=early?`The beans would have to go in by ${when(tooLate)}, before they’re ready.`:'The beans need more than the first 30 minutes.'
  return no('Three trays, two racks',`${alt} The last 15 minutes belong to stuffing and rolls.`,
    `I can’t fit the beans in after ${when(ready)}. Both racks are booked for the last 15 minutes. ${instead}`)
}
function schedule(p){
  return p.trays.slice().sort((a,b)=>a.start-b.start||a.end-b.end)
    .map(t=>range(t.start,t.end)+'   '+t.name+'   ·   Rack '+t.rack)
}
function plan(s){
  const p=solve(s)
  if(!p.trays[0].rack){
    p.trays[0].rack=1
    if(s.racks===1){
      p.trays[0].start-=15;p.trays[0].end-=15
      p.trays[1].rack=1
      if(!s.flex){
        p.trays=[p.trays[1]]
        p.title='Even the host needs a change'
        p.why='On one rack the stuffing needs to finish 15 minutes early for the rolls. That change is off limits.'
        p.reply='My own two trays won’t fit together at the end. Could you please bring something that needs no oven here?'
        p.unresolved=true
      }
    }else p.trays[1].rack=2
  }
  return p
}
function card(s,p){
  return [`Dinner at ${when(s.dinner)}   /   ${s.racks} usable ${s.racks===1?'rack':'racks'}`,
    `Green beans ready at ${when(s.ready)} · ${s.minutes} min requested · ${s.same?'same oven setting':'setting different or unknown'}`,
    `Stuffing ${s.flex?'can finish up to 15 minutes early':'must finish at dinner'}.`,'',p.title,p.why,'',
    'Reply for the guest',p.reply,'',p.unresolved?'Host schedule unresolved. Check both dishes before promising any space.':schedule(p).join('\n'),'',
    'One pan per rack. Instant swaps. Check actual recipes, pan fit and loading time separately. Times are for reserving space only.',
    'Reopen this file in the dinner study to change the plan.','Dinner card v1 '+JSON.stringify(s)].join('\n')
}
function decode(text){
  const data=JSON.parse(text.trim().split('\n').at(-1).replace(/^Dinner card v1 /,''))
  if(!text.includes('\nDinner card v1 ')||!Number.isInteger(data.dinner)||data.dinner<60||data.dinner>=1440||
    !Number.isInteger(data.ready)||data.ready<0||data.ready>=1440||![15,20,25,30,35,40,45].includes(data.minutes)||
    ![0,15].includes(data.flex)||![1,2].includes(data.racks)||typeof data.same!=='boolean')throw Error()
  return Object.fromEntries(Object.keys(base).map(k=>[k,data[k]]))
}
const get=id=>root.getElementById(id)
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function pan(type,y){
  const rolls=type==='rolls', beans=type==='beans'
  const food=rolls?repeat(7,i=>`<path d="M${81+i*29} ${y-18}q-1-20 16-20t15 20" fill="url(#bun)" stroke="#934920" stroke-width="1.5"/><path d="M${90+i*29} ${y-31}l8-3" stroke="#ffebad" stroke-width="2"/>`):
    beans?repeat(38,i=>`<path d="M${96+(i*37%164)} ${y-24-(i%4)*3}q10 -5 21 ${i%2?4:-6}" stroke="${['#4c7134','#b5c95a','#678c3a','#90b943'][i%4]}" fill="none" stroke-width="5" stroke-linecap="round"/>`):
      repeat(58,i=>`<rect width="${7+i%6}" height="10" x="${91+(i*35%181)}" y="${y-26-i%10}" rx="2" fill="${['#dd9045','#985027','#fbcb7d','#b97730','#ebad59'][i%5]}" transform="rotate(${i%3*18-18} ${95+(i*35%181)} ${y-20-i%10})"/>`)
  return `${food}<path d="M76 ${y-23}h225l-10 20H87Z" fill="${rolls?'#868781':beans?'#498476':'#ac4d32'}"/><path d="M70 ${y-23}h235" stroke="#fce5b9" stroke-width="5" stroke-linecap="round"/><text x="187" y="${y-7}" font-size="13" font-weight="700" text-anchor="middle" fill="white">${beans?'Green beans':rolls?'Rolls':'Stuffing'}</text>`
}
function oven(p,s,at){
  const visible=p.trays.filter(t=>t.start<=at&&t.end>at)
  return `<svg viewBox="0 0 376 206" role="img" aria-label="${when(at)} · ${visible.map(t=>t.name).join(' and ')||'empty oven'}">
   <defs>
    <linearGradient id="metal" x1="0" y1="0" x2=".1" y2="1"><stop stop-color="#85897c"/><stop offset=".35" stop-color="#d3cec0"/><stop offset=".85" stop-color="#989987"/><stop offset="1" stop-color="#605f58"/></linearGradient>
    <linearGradient id="bun" x2="0" y2="1"><stop stop-color="#ffe6a5"/><stop offset="1" stop-color="#be5f19"/></linearGradient>
    <radialGradient id="light"><stop stop-color="#ae632c"/><stop offset="1" stop-color="#382e28"/></radialGradient>
   </defs>
   <rect width="376" height="206" rx="12" fill="#2e312c"/>
   <rect x="5" y="5" width="366" height="40" rx="8" fill="url(#metal)"/>
   ${[43,87,289,333].map(x=>`<circle cx="${x}" cy="25" r="15" fill="#353831"/><circle cx="${x}" cy="23" r="12" fill="#65675c" stroke="#cec9b9"/><path d="M${x} 12v7" stroke="white" stroke-width="3"/>`).join('')}
   <rect x="132" y="10" width="112" height="30" fill="#1d2c24" rx="4"/>
   <text x="188" y="32" font-family="monospace" font-size="20" fill="#d8efad" text-anchor="middle">${when(at).toUpperCase()}</text>
   <rect x="14" y="53" width="348" height="142" rx="12" fill="url(#light)" stroke="#797763" stroke-width="3"/>
   <rect x="41" y="62" width="294" height="120" rx="7" stroke="#f5bf7833" fill="none"/>
   <circle cx="317" cy="81" r="9" fill="#ffc365" opacity=".45"/><circle cx="317" cy="81" r="5" fill="#ffedb7"/>
   ${repeat(s.racks,i=>{
     const y=s.racks===1?142:113+i*61,tray=visible.find(t=>t.rack===i+1)
     return `<path d="M27 ${y}h322l-14-9H41Z" fill="#a8a796" opacity=".5"/><path d="M27 ${y}h322" stroke="#ccc6af" stroke-width="4"/>${tray?pan(tray.type,y):''}<text x="49" y="${y-12}" fill="#efe6ce" font-size="14">${i+1}</text>`
   })}
   </svg>`
}
root.innerHTML=`<style>
:host{display:block;color:#312d23;--ink:#312d23;--teal:#215c52;--warm:#a5492d;font:16px/1.43 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}p,h3{margin:0}button,input,select,textarea{font:inherit;color:inherit;min-width:0}
button,.open,select,input[type=time]{background:#fffefa;border:1px solid #bdb6a5;border-radius:8px;min-height:42px;font-weight:600;cursor:pointer;padding:8px 11px;font-size:.92rem}
:focus-visible,.open:focus-within{outline:3px solid #bb612a;outline-offset:2px}button:hover,.open:hover{border-color:var(--teal)}
button[aria-pressed=true],.primary{background:var(--teal);color:white;border-color:var(--teal)}
main{background:#fffdf7;border:1px solid #cfc7b7;border-radius:16px;overflow:hidden;container-type:inline-size}
.row{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.k{font-size:.74rem;text-transform:uppercase;letter-spacing:.13em;font-weight:750;color:#6d4630}
header{padding:20px 24px 18px;background:#efe4d2;border-bottom:1px solid #d7c7ae}
header .row{justify-content:space-between}h3{font:400 clamp(24px,3.5cqw,36px)/1.12 Georgia,serif;letter-spacing:-.03em}
#top{margin-top:9px}.kitchen{display:grid;grid-template-columns:1.03fr 1fr}
section,aside{padding:20px 24px;min-width:0}section{background:#f7f2e7;border-right:1px solid #dbd4c3}
#oven{max-width:400px;margin:0 auto 12px}svg{width:100%;display:block}
#clock{display:flex;justify-content:space-between;gap:4px;margin:6px 0 10px}#clock button{flex:1;min-height:35px;padding:6px}
.track{height:34px;background:#e4ddcf;border-radius:6px;position:relative;margin:5px 0;overflow:hidden}
.block{position:absolute;top:0;height:100%;color:white;display:grid;place-items:center;font-size:.86rem;line-height:1;font-weight:650;border-radius:6px;border-right:1px solid white}
.stuff{background:#924027}.beans{background:#23645a}.rolls{background:#655745}.moment{position:absolute;top:0;bottom:0;border-left:2px dashed #f5d67c;box-shadow:-1px 0 #815f29}
#timeline p{font-size:.9rem;margin-top:8px}.line{display:grid;grid-template-columns:4em 1fr;align-items:center;gap:6px}.line small{color:#655944;font-weight:600}
.divider{border-top:1px solid #d6ccba;margin:14px 0}.fine{font-size:.86rem;color:#695f4d}.form{display:grid;grid-template-columns:1fr 1fr;gap:11px}
label{display:grid;gap:4px;font-size:.9rem;font-weight:620;min-width:0}select,input[type=time]{width:100%}
#readyRow button{flex:1;font-size:.9rem}#readyRow{margin:5px 0 13px;gap:6px}#jump{display:none}#presets{margin-top:10px}
#verdict{color:var(--teal);margin-bottom:7px}#verdict.stop{color:var(--warm)}#why{line-height:1.45}#margin{margin-top:8px;color:#94512b;font-weight:650;font-size:.93rem}
footer{padding:18px 24px;background:#e9eee4;border-top:1px solid #ced7c9}
textarea{background:transparent;color:#173a33;width:100%;border:0;padding:8px 0 0;line-height:1.45;resize:vertical;min-height:84px}
.open{display:inline-flex;align-items:center;position:relative}.open input{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer}
#toast{font-size:.88rem}#toast:not(:empty){margin-top:10px}.primary{font-weight:650}
[hidden]{display:none!important}
@container (max-width:720px){#jump{display:block;margin-top:10px}#reset{min-height:34px;padding:5px 10px}.kitchen{grid-template-columns:1fr}section{border:0;border-top:1px solid #dbd4c3}aside{grid-row:1}header,section,aside,footer{padding:15px}h3{font-size:25px}#oven{max-width:330px}.form{gap:9px}input[type=time],select{font-size:.87rem;padding:6px}#readyRow{gap:4px}#readyRow button{padding:7px 5px}.line{grid-template-columns:3.1em 1fr}#clock button{font-size:.8rem}.block{font-size:.78rem}}
@container (max-width:305px){.form{grid-template-columns:1fr}#readyRow{display:grid;grid-template-columns:1fr 1fr 1fr}}
</style>
<main>
<header><div class="row"><span class="k">Guest · example</span><button id="reset">Reset</button></div><h3 id="top"></h3></header>
<div class="kitchen">
<section>
<div id="oven"></div>
<div class="k" id="scope">Look inside the oven</div>
<div id="clock" aria-label="Show the oven at this time"></div>
<div id="timeline"></div>
<div class="divider"></div>
<p class="fine">One pan per rack. The oven is available for the last 45 minutes. Allow 30 minutes for stuffing and the last 15 for rolls. These example slots assume instant swaps. Check pan fit, cooking instructions and loading time separately.</p>
</section>
<aside>
<div aria-live="polite"><h3 id="verdict"></h3><p id="why"></p><p id="margin"></p></div><button id="jump">Read the reply ↓</button>
<div class="divider"></div>
<div class="form">
<label>Ready for the rack<input id="ready" type="time" required></label><label>Dinner today<input id="dinner" type="time" min="01:00" required></label>
</div>
<p class="fine" id="presets">Try a different time for the beans to go in</p><div class="row" id="readyRow"></div>
<div class="form">
<label>Beans need<select id="minutes">${repeat(7,i=>`<option value="${15+i*5}">${15+i*5} minutes</option>`)}</select></label>
<label>Usable racks<select id="racks"><option value="2">Two racks</option><option value="1">One rack</option></select></label>
<label>Stuffing can finish<select id="flex"><option value="15">Up to 15 min early</option><option value="0">Only at dinner</option></select></label>
<label>Oven setting<select id="same"><option value="true">Same for all</option><option value="false">Different / unsure</option></select></label>
</div>
<p class="fine" style="margin-top:13px">Use the time the pan can go in, including unloading. The guest can finish up to 15 minutes early. All times are on the same day.</p>
</aside>
</div>
<footer>
<label for="reply" class="k">Reply to the guest</label><textarea id="reply" readonly rows="2"></textarea>
<div class="row"><button id="copy" class="primary">Copy reply</button><button id="save">Save dinner card ↓</button><label class="open">Reopen card<input id="file" type="file" accept="text/plain,.txt"></label></div>
<p id="toast" role="status"></p>
</footer>
</main>`
let s={...base}, moment=-15
const show=(id,msg)=>get(id).textContent=msg
function sizeDraft(){
  const t=get('reply')
  t.style.height='auto'
  t.style.height=(t.scrollHeight+10)+'px'
}
function drawOven(p){
  const at=s.dinner+moment
  show('scope',p.unresolved?'Only the rolls are placed':p.margin==null?'Host trays only · check a time':'Both racks · check a time')
  get('oven').innerHTML=oven(p,s,at)
  const timeline=Array.from({length:s.racks},(_,i)=>{
    const slots=p.trays.filter(t=>t.rack===i+1).sort((a,b)=>a.start-b.start)
    return `<div class="line"><small>Rack ${i+1}</small><div class="track">${slots.map(t=>`<span class="block ${t.type}" style="left:${100*(t.start-s.dinner+45)/45}%;width:${100*(t.end-t.start)/45}%">${t.type==='beans'?'Beans':t.name}</span>`).join('')}<span class="moment" style="left:${100*(moment+45)/45}%"></span></div></div>`
  }).join('')
  get('timeline').innerHTML=timeline+`<p>${schedule(p).join('<br>')}</p>`
  const times=[...new Set([-45,-30,-15,...p.trays.map(t=>t.start-s.dinner)])].sort((a,b)=>a-b)
  get('clock').innerHTML=times.map(m=>`<button data-m="${m}" aria-label="View oven at ${when(s.dinner+m)}" aria-pressed="${m===moment}">${clock(s.dinner+m)}</button>`).join('')
}
function draw(){
  const p=plan(s)
  const valid=get('ready').validity.valid&&get('dinner').validity.valid
  show('toast','')
  show('top',valid?`“Can I use your oven for the green beans? I can have them in by ${when(s.ready)}. They take ${s.minutes} minutes.”`:'When can the tray go in?')
  show('verdict',valid?p.title:'Check both times')
  get('verdict').className=valid&&p.margin!=null?'':'stop'
  show('why',valid?p.why:'Enter both times on the same day, with dinner at 1 am or later.')
  show('margin',!valid||p.margin==null?'':p.margin?`${p.margin} min to spare before the tray goes in.`:'No time to spare for this slot. Include unloading.')
  get('reply').value=valid?p.reply:''
  get('jump').disabled=get('save').disabled=get('copy').disabled=!valid
  root.querySelector('section').hidden=!valid
  get('readyRow').innerHTML=[45,30,25].map(n=>`<button data-lead="${n}" aria-pressed="${s.ready===s.dinner-n}">${clock(s.dinner-n)}</button>`).join('')
  if(valid)drawOven(p)
  sizeDraft()
}
function setForm(){
  for(const k of Object.keys(base))get(k).value=['ready','dinner'].includes(k)?full(s[k]):s[k]
  moment=-15;draw()
}
for(const k of Object.keys(base))get(k).oninput=()=>{
  const v=get(k).value
  if(get(k).validity.valid)s[k]=['ready','dinner'].includes(k)?minutes(v):k==='same'?v==='true':Number(v)
  moment=-15;draw()
}
get('readyRow').onclick=e=>{
  const v=e.target.dataset.lead
  if(!v)return
  s.ready=s.dinner-Number(v);get('ready').value=full(s.ready);draw()
  get('readyRow').querySelector('[data-lead="'+v+'"]').focus({preventScroll:true})
}
get('clock').onclick=e=>{
  const v=e.target.dataset.m
  if(!v)return
  moment=Number(v);drawOven(plan(s));get('clock').querySelector('[data-m="'+v+'"]').focus({preventScroll:true})
}
get('jump').onclick=()=>{get('reply').scrollIntoView({block:'center'});get('reply').focus({preventScroll:true})}
get('reset').onclick=()=>{s={...base};setForm()}
get('save').onclick=()=>save('dinner-card.txt',card(s,plan(s)))
get('file').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    if(file.size>8000)throw Error()
    s=decode(await file.text());setForm();show('toast','Plan recalculated from the saved inputs.')
  }catch{show('toast','Choose a text card saved from this dinner study.')}
}
get('copy').onclick=async()=>{
  const text=get('reply').value
  try{await navigator.clipboard.writeText(text);show('toast','Reply copied.')}
  catch{get('reply').focus();get('reply').select();show('toast','Select Copy on your device.')}
}
setForm()
let previousWidth=0
new ResizeObserver(([entry])=>{
  if(entry.contentRect.width!==previousWidth){previousWidth=entry.contentRect.width;sizeDraft()}
}).observe(get('reply').parentElement)
