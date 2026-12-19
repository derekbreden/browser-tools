const get = id => root.getElementById(id)
const design = (width, drop, length) => {
  const span = width + 8
  const packs = Math.ceil(2 * span / (2 * 52))
  const count = 2 * packs
  const over = length - drop
  const fit = n => n === drop ? 'Meets the floor' : n > drop ? (n-drop)+'″ extra' : (drop-n)+'″ short'
  const question = !length
    ? 'The selected size says 90″ and the highlights say 96″. Can you confirm the finished length from the fabric’s top edge to the bottom hem, and that each pack contains two 52″ wide panels?'
    : over > 0
    ? `Could you quote shortening ${count} panels, each 52″ wide, from ${length}″ to a finished length of ${drop}″? That’s ${count*52}″ of bottom edge. Please confirm the lining and hem finish with me before starting.`
    : over === 0
    ? `The ${count} panels measure ${length}″ from top edge to hem. They should just meet the floor at the planned height. Let’s hang one and check the finish on both sides before finishing the room.`
    : `The ${count} panels measure ${length}″, leaving a ${-over}″ gap at our planned height. Can we exchange them for a finished length of ${drop}″? We’ll keep them unaltered until we know.`
  return {width,drop,length,span,packs,count,over,fit,question,
    amount:`${packs} ${packs===1?'pack':'packs'} · ${count} panels`,
    use:`${packs} per side · ${(count*52/span).toFixed(2)}× fullness`,
    status:!length?'Ask the seller first':over>0?`Shorten each by ${over}″`:over===0?'No alteration expected':`Gap of ${-over}″`,
    audience:!length?'For the seller':over>0?'For the person hemming':'For the shopper'}
}
const paints={
  Moss:['#263f38','#4c654c','#779169','#a5b081'],
  Clay:['#6c3024','#a45334','#c46e48','#ecac76'],
  Indigo:['#263749','#364f68','#587b96','#8ca4b1']
}
function room(plan, closed, tone) {
  const {width,span,drop,length,count,packs}=plan
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
  const w=width*4, x=350-w/2, l=x-16, r=700-l
  const top=448-4*drop
  const fabric=paints[tone]
  const hem=top+(length||90)*4
  const bottom=Math.min(448,hem)
  const foldWidth=closed?span*2:Math.min(span*1.6,28+22*packs)
  function drape(edge,direction){
    const n=packs*5, step=foldWidth/n
    return `<g transform="translate(${edge},${top}) scale(${direction},1)">
    <path fill="#493721" opacity=".16" d="M-6 4h${foldWidth+10}l9 ${bottom-top-3}H-14Z"/>
    <path fill="${fabric[1]}" d="M0 0h${foldWidth}l${closed?0:6} ${bottom-top}H-7Z"/>
    ${repeat(n,i=>{
      const a=i*step,b=a-7+i/n*(closed?7:13),h=bottom-top-(i%3)*1.15
      return `<path fill="url(#pleat)" d="M${a} 0q${step/2} -2 ${step+.25} 0L${b+step+13/n} ${h}q-${step*.55} 3 -${step+13/n} 0Z"/>
      <path d="M${a+step*.63} 12 L${b+step*.63} ${h-8}" stroke="#ffefbd" stroke-opacity=".18" stroke-width="1.2"/>`
    })}
    <path d="M0 10h${foldWidth}M-6 ${bottom-top-8}h${foldWidth+9}" stroke="#dcd7a0" stroke-opacity=".45" stroke-dasharray="2 2"/>
    ${hem>448?`<path fill="url(#extra)" d="M-7 ${448-top}h${foldWidth+12}l9 ${hem-448}H-17Z"/>`:''}</g>`
  }
  const arrow=(x1,y1,x2,y2)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#25483e" stroke-width="1.4" marker-start="url(#tick)" marker-end="url(#tick)"/>`
  const tag=(cx,cy,text,width)=>`<rect x="${cx-width/2}" y="${cy-14}" width="${width}" height="28" rx="5" fill="#fffcf0"/><text x="${cx}" y="${cy+5.5}" font-size="16" font-weight="600" text-anchor="middle" fill="#243e34">${text}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 514" role="img" aria-label="A ${width} inch window with a ${span} inch rod and a ${drop} inch planned fabric drop. ${length?plan.fit(length):'Comparing two stock lengths.'}" font-family="Arial,sans-serif">
  <defs>
    <linearGradient id="plaster" x2=".85" y2=".3"><stop stop-color="#d7c7ad"/><stop offset=".52" stop-color="#f8eed6"/><stop offset="1" stop-color="#e8d9bc"/></linearGradient>
    <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#96c0c6"/><stop offset="1" stop-color="#ffe9bc"/></linearGradient>
    <linearGradient id="pleat"><stop stop-color="${fabric[0]}"/><stop offset=".32" stop-color="${fabric[1]}"/><stop offset=".66" stop-color="${fabric[2]}"/><stop offset=".86" stop-color="${fabric[3]}"/><stop offset="1" stop-color="${fabric[1]}"/></linearGradient>
    <pattern id="extra" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="8" height="8" fill="#f7c47c"/><rect width="3" height="8" fill="#a14925"/></pattern>
    <clipPath id="outside"><rect x="${x+6}" y="118" width="${w-12}" height="180"/></clipPath>
    <marker id="tick" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M4 0V8" stroke="#25483e" stroke-width="1.4"/></marker>
  </defs>
  <path fill="url(#plaster)" d="M0 0H700V514H0Z"/>
  <path d="M0 422H700V448H0Z" fill="#ded2b9"/><path stroke="#fff8dc" stroke-width="4" d="M0 425H700"/>
  <path d="M0 448H700V514H0Z" fill="#b08661"/>
  ${repeat(12,i=>`<path d="M${i*65} 448l${(i-5.5)*14} 66" stroke="#805e48" opacity=".6"/>`)}
  <path d="M0 468H700M0 497H700" stroke="#87644f"/><path d="M${x} 305L${x+125} 448L${x+70} 514H${x+w+65}L${x+w+105} 448L${x+w} 305" fill="#fff7c5" opacity=".27"/>
  <rect x="${x-4}" y="116" width="${w+8}" height="195" fill="#918468" opacity=".4"/>
  <rect x="${x}" y="112" width="${w}" height="192" fill="#fffbee"/>
  <g clip-path="url(#outside)">
    <rect x="${x}" y="112" width="${w}" height="192" fill="url(#glass)"/>
    <circle cx="385" cy="161" r="22" fill="#fff5c4"/>
    <path d="M150 238 Q235 160 290 203 T422 205 T550 206 V306H150" fill="#86a89c"/>
    <path d="M130 204 Q210 191 309 241 Q400 200 565 247V306H130" fill="#568a7e"/>
    <path d="M170 254 Q278 225 360 254T530 250V306H170" fill="#d5b670"/>
    ${repeat(22,i=>`<path fill="${['#376056','#456b51','#6f8750'][i%3]}" d="M${160+18*i} 302l12 -${34+(i*73)%43} 14 ${34+(i*73)%43}z"/>`)}
    <path d="M310 293v-46h54v46z" fill="#ffefce"/><path d="M304 247l33-23 33 23z" fill="#ab6148"/><rect x="322" y="257" width="10" height="16" fill="#425d55"/>
    <path d="M${x} 292Q340 259 540 288V303H130" fill="#375d4e"/>
    <path d="M${x+8} 118L${x+112} 300h20L${x+33} 118" fill="#fff" opacity=".16"/>
    <path stroke="#fefbec" stroke-width="6" d="M350 112V304M${x} 208h${w}"/>
  </g>
  <path stroke="#fffbed" stroke-width="8" d="M${x-7} 304h${w+14}"/>
  <path stroke="#927d5e" stroke-opacity=".3" stroke-width="6" d="M${x-4} 311h${w+8}"/>
  <g transform="translate(88,365)">
    <ellipse cx="0" cy="86" rx="58" ry="8" fill="#594231" opacity=".25"/>
    ${repeat(11,i=>`<g transform="rotate(${(i-5)*11})"><path stroke="#384d35" stroke-width="2" fill="none" d="M0 8Q-15 -50 0 -${75+(i*31)%72}"/><path fill="${['#365947','#7e925c','#50765b'][i%3]}" d="M0 -${75+(i*31)%72} q-38 -35 2 -71 q29 43 -2 71"/></g>`)}
    <path fill="#aa5c3b" d="M-38 0h76l-10 80h-56Z"/><path fill="#cc8053" d="M-37 0h53L6 80h-33Z"/><rect x="-41" width="82" height="13" rx="3" fill="#dd9769"/>
  </g>
  <g transform="translate(${l},${top})" fill="#383a32"><rect x="-13" y="-3" width="${span*4+26}" height="6" rx="3"/><circle r="6" cx="-13"/><circle r="6" cx="${span*4+13}"/></g>
  ${drape(l,1)}${drape(r,-1)}
  ${arrow(l,top-26,r,top-26)}${tag(350,top-26,span+'″ span',100)}
  <path d="M${r+17} ${top}H634M${r+15} 448H634" stroke="#726b55" stroke-dasharray="4 4"/>
  ${arrow(620,top,620,448)}${tag(620,(top+448)/2,drop+'″ drop',100)}
  ${!closed?tag(350,340,width+'″ window',126):''}
  ${(!length||hem>448)?`<path d="M${r+9} 448v${Math.max(0,(length||96)-drop)*4}" stroke="#a44b1f" stroke-width="3"/>`:''}
  ${!length?`<path d="M${l-8} ${hem}h${foldWidth+16}M${r-foldWidth-8} ${hem}h${foldWidth+16}" stroke="#fff" stroke-width="2" stroke-dasharray="5 3"/><rect x="${l-8}" y="${hem}" width="${foldWidth+16}" height="24" fill="url(#extra)"/><rect x="${r-foldWidth-8}" y="${hem}" width="${foldWidth+16}" height="24" fill="url(#extra)"/>`:''}
  ${tag(350,488,!length?'Striped edge = the disputed 6″':hem>448?'Striped edge = '+(length-drop)+'″ excess':plan.fit(length),!length?270:hem>448?242:166)}
  </svg>`
}

root.innerHTML=`<style>
:host{display:block;container-type:inline-size;font:15px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#193e32}
*{box-sizing:border-box}
.layout{background:#fffef9;border:1px solid #c5cdbf;border-radius:15px;overflow:hidden;display:grid;grid-template-columns:1.42fr 1fr}
.window{display:flex;flex-direction:column;justify-content:center;background:#efe6d1;min-width:0}
figure{margin:0;display:grid;place-items:center}
svg{display:block;width:100%;height:auto}
p{margin:0}strong{font-weight:650}
button,select{cursor:pointer;line-height:1.25;border-radius:7px;padding:9px 12px;background:#fffef9;border:1px solid #c2cbbd;color:inherit;line-height:1.3;font-family:inherit;font-size:14px;font-weight:600;min-height:38px}
button:hover,select:hover{border-color:#075947}button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #d0782e;outline-offset:2px}
[aria-pressed=true],.solid{background:#134c3d;color:white;border-color:#134c3d}
.stack{padding:clamp(17px,2cqw,27px);display:flex;flex-direction:column;gap:14px;justify-content:center;min-width:0}
.tag{text-transform:uppercase;font-size:11px;font-weight:700;letter-spacing:.11em;color:#5e7163}
.head,.row,.actions,.swatches{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}
.actions,.swatches{justify-content:flex-start}
small,.sub{font-size:13px;color:#536352}
.head{padding:10px 15px;background:#f8f3e6}
.swatches button{height:30px;min-height:30px;width:30px;border-radius:100%;background:var(--tone);border:3px solid #f8f3e6;outline:1px solid #beb6a2}
.swatches button[aria-pressed=true]{outline:2px solid #254d3f}
.swatches button:focus-visible{outline:3px solid #d0782e}
.num{font:normal 27px/1.1 Georgia,serif;letter-spacing:-.03em}
.range{display:grid;grid-template-columns:1fr auto;align-items:center;gap:0 10px;font-size:14px;font-weight:600}
output{grid-area:1/2/3;min-width:60px;text-align:right;font:normal 25px Georgia,serif;font-variant-numeric:tabular-nums}
input{width:100%;margin:0;height:25px;accent-color:#1a6651;cursor:pointer}
.listing{background:#fbefdb;padding:13px 15px;border-radius:9px;color:#773518}
.listing .tag,.listing a{color:inherit}
.choice{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:9px}
.cell{display:grid;gap:1px;border-top:1px solid #d5b68e;padding-top:7px}
.cell span{font-size:13px}
.cell b{font:normal 23px Georgia,serif}
label[for=actual]{font-weight:600;font-size:14px}
#actual{width:100%;margin-top:6px;min-height:41px}
#message{max-width:80ch}
.note{display:grid;grid-template-columns:1fr auto;align-items:center;gap:12px 22px;background:#e8eee1;padding:20px 24px;grid-column:1/-1}
.note .tag{margin-bottom:5px;color:#195e48}
#feedback:empty{display:none}
#feedback{margin-top:6px;font-size:14px}
.row .actions button{padding:6px 9px;font-size:13px}
#amount{margin-bottom:5px}
.tint{padding:9px 14px;line-height:1.35;text-align:center;color:#555342;font-size:13px}
@container(max-width:790px){.layout{grid-template-columns:1fr}.window{display:block}figure{max-width:560px;margin:auto}.note{grid-template-columns:1fr;padding:16px}.stack{gap:11px}.head{padding:10px}.num{font-size:25px}}
@container(max-width:410px){.head .tag{display:none}.stack{padding:14px}.tint{font-size:12px}.actions button{flex:auto}.row button{padding:7px}}
</style>
<div class="layout">
<div class="window">
 <div class="head"><span class="tag">Try the room</span><div class="swatches">${Object.entries(paints).map(([color,range])=>`<button data-color="${color}" style="--tone:${range[2]}" title="${color}" aria-label="${color}"></button>`).join('')}</div><button id="toggle">Close curtains</button></div>
 <figure id="drawing"></figure>
 <p class="tint">Front view · Top of fabric to floor · Folds and colors are illustrative</p>
</div>
<div class="stack">
 <div><div class="row"><span class="tag">Living room · Example</span><div class="actions"><button id="reopen">Open saved drawing</button><button id="resetScene">Reset</button></div></div>
 <input type="file" id="saved" accept=".svg" hidden><p id="feedback" role="status"></p></div>
 <label class="range">Window including trim<input id="frame" type="range" min="36" max="88" step="1" value="64" aria-label="Window including trim"><output id="frameText" for="frame"></output></label>
 <label class="range">Top of fabric above floor<input id="drop" type="range" min="86" max="94" step="1" value="90" aria-label="Top of fabric above floor"><output id="dropText" for="drop"></output></label>
 <div><div id="amount" class="num"></div><p id="use" class="sub"></p><p class="sub">4″ past each side · Minimum 2× fullness · Even split</p></div>
 <div class="listing">
  <div class="tag"><a target="_blank" rel="noopener noreferrer" href="https://www.target.com/p/joydeco-2pk-light-filtering-linen-blend-curtains-with-back-tabs-rod-pocket-52-x-90-loden/-/A-1011023725">One listing, two lengths ↗</a></div>
  <p>Two 52″ wide panels per pack</p>
  <div class="choice"><div class="cell"><span>Selected size</span><b>90″</b><strong id="short"></strong></div><div class="cell"><span>Highlights</span><b>96″</b><strong id="long"></strong></div></div>
 </div>
 <div><label for="actual">What arrived? Try a measured length.</label>
 <select id="actual"><option value="0">Still shopping · check the listing</option><option value="90">Each panel measures 90″</option><option value="96">Each panel measures 96″</option><option value="84">Each panel measures 84″</option></select>
 </div>
</div>
<div class="note" aria-live="polite"><div><div id="outcome" class="tag"></div><p id="message"></p></div>
<div class="actions"><button class="solid" id="drawingSave">Save drawing ↓</button><button id="noteSave">Save note ↓</button></div></div>
</div>`
let tone='Moss',closed=false
const read=()=>design(+get('frame').value,+get('drop').value,+get('actual').value)
function redraw(){
  const p=read()
  get('drawing').innerHTML=room(p,closed,tone)
  get('toggle').textContent=closed?'Open curtains':'Close curtains'
  for(const button of root.querySelectorAll('[data-color]'))button.setAttribute('aria-pressed',String(tone===button.dataset.color))
  for(const [k,t] of Object.entries({frameText:p.width+'″',dropText:p.drop+'″',amount:p.amount,use:p.use,
    short:p.fit(90),long:p.fit(96),outcome:p.audience+' · '+p.status,message:p.question}))get(k).textContent=t
}
function sheet(p) {
  const lines=[]
  let line=''
  for(const word of p.question.split(' ')){
    if((line+word).length>72){lines.push(line.trim());line=''}
    line+=word+' '
  }
  lines.push(line.trim())
  return `<svg xmlns="http://www.w3.org/2000/svg" data-window-plan="1,${p.width},${p.drop},${p.length},${tone},${+closed}" width="700" height="832" viewBox="0 0 700 832" font-family="Arial,sans-serif" fill="#183c30">
   <rect width="700" height="832" fill="#faf7ed"/>
   ${room(p,closed,tone).replace('<svg ','<svg width="700" height="514" ')}
   <text x="30" y="548" font-size="14" letter-spacing="1.3">LIVING ROOM   /   ${p.width}″ WINDOW   /   ${p.span}″ SPAN   /   ${p.drop}″ TO FLOOR</text>
   <text x="30" y="587" font-size="27" font-family="Georgia,serif">${p.amount} · ${p.use}</text>
   <text x="30" y="616" font-size="16">${p.length?'Measured '+p.length+'″':'Length unconfirmed'} · 52″ per panel · 4″ past each side · 2× minimum</text>
   <path d="M30 636H670" stroke="#a4b6aa"/>
   <text x="30" y="665" font-size="18" font-weight="bold">${p.audience} · ${p.status}</text>
   ${lines.map((l,i)=>`<text x="30" y="${695+i*23}" font-size="16">${l}</text>`).join('')}
   <text x="30" y="808" font-size="13" fill="#556b60">Concept study · Verify each hanging panel before alteration. Finished dimensions only.</text></svg>`
}
get('noteSave').onclick=()=>{
  const p=read()
  save('living-room-note.txt',p.audience+' · Living room\n'+p.question+'\n\n'+p.width+'″ window · '+p.span+'″ span · '+p.drop+'″ from fabric top to floor\n'+p.amount+' at 52″ wide each · '+p.use+'\nConfirm all panel lengths before alteration.\n')
}
get('drawingSave').onclick=()=>save('living-room-plan.svg',sheet(read()),'image/svg+xml')
get('toggle').onclick=()=>{closed=!closed;redraw()}
for(const b of root.querySelectorAll('[data-color]'))b.onclick=()=>{tone=b.dataset.color;redraw()}
function restore(width,drop,length,color,shut){
  get('frame').value=width;get('drop').value=drop;get('actual').value=length
  tone=color;closed=shut;redraw()
}
get('reopen').onclick=()=>get('saved').click()
get('saved').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  try{
    const header=await file.slice(0,250).text()
    const m=header.match(/^<svg [^>]*data-window-plan="1,(\d{2}),(\d{2}),(0|84|90|96),(Moss|Clay|Indigo),([01])"/)
    if(!m||+m[1]<36||+m[1]>88||+m[2]<86||+m[2]>94)throw new Error()
    restore(+m[1],+m[2],+m[3],m[4],m[5]==='1')
    get('feedback').textContent='Drawing reopened. Check the measured length below.'
  }catch{
    get('feedback').textContent='Choose an original SVG saved from this window study. Your current drawing is unchanged.'
  }
}
get('resetScene').onclick=()=>{get('feedback').textContent='';restore(64,90,0,'Moss',false)}
root.addEventListener('input',e=>{if(e.target!==get('saved')){get('feedback').textContent='';redraw()}})
redraw()
