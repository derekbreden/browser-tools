(function(){
'use strict'
const keys=['width','extra','span','leftDrop','drop','rightDrop','gap']
const titles={width:'Outside trim',extra:'Past each side',span:'Rod between stops',leftDrop:'Left',drop:'Center',rightDrop:'Right',gap:'Minimum floor gap'}
const round=n=>+n.toFixed(6)
const inch=n=>round(n)+'″'
function markFor(top,space,kit,panel,gap){
  if(![top,space,kit,panel,gap].every((x,i)=>isNumber(['drop','extra','extra','drop','gap'][i],x)))return null
  const rise=round(panel+gap-top)
  return {rise,spare:round(space-kit-rise),ceiling:round(top+space),limit:round(top+space-kit-gap)}
}
const routes=['measure','measure-a','measure-b','measure-c']
const isNumber=(k,x)=>Number.isFinite(x)&&x>=(k==='extra'||k==='gap'?0:1)&&x<=(k==='gap'?24:k==='extra'?100:500)&&round(x)===x
function create(route,query='',changed=()=>{}){
  if(!routes.includes(route))route='measure'
  const validName=value=>typeof value==='string'&&value.length<=60&&!/[\x00-\x1f]/.test(value)
  const init={room:'',width:60,extra:4,span:68,fromRod:route==='measure-b',leftDrop:90,drop:91,rightDrop:89,gap:0}
  const s={...init}
  // A pencil mark and installed rings can put the fabric top at different heights.
  const vertical=['leftDrop','drop','rightDrop','gap']
  let marked=new Set(),rod=68,trial=null,other={}
  function heights(current){
    return Object.fromEntries(vertical.map(k=>[k,current[k]??init[k]]))
  }
  function fits(v){return v.gap<Math.min(v.leftDrop,v.drop,v.rightDrop)}
  function reset(){Object.assign(s,init);trial=null;other={};marked.clear();rod=68;changed()}
  const active=()=>[...(s.fromRod?['span']:['width','extra']),'leftDrop','drop','rightDrop']
  function result(){
    const values=[s.leftDrop,s.drop,s.rightDrop]
    const shortest=Math.min(...values)
    const length=round(shortest-s.gap)
    const pending=active().filter(k=>!marked.has(k))
    return {span:s.span,length,shortest,gaps:values.map(n=>round(n-length)),sample:pending.length===active().length&&!marked.has('gap'),pending}
  }
  function set(patch){
    const switching=Object.hasOwn(patch,'fromRod')&&patch.fromRod!==s.fromRod
    const next=switching?{...s,...heights(other)}:{...s}
    for(const [k,v] of Object.entries(patch)){
      if(k==='room'?!validName(v):k==='fromRod'?typeof v!=='boolean':(!keys.includes(k)||!isNumber(k,v)))return false
      next[k]=v
    }
    if(!fits(next))return false
    if(!next.fromRod&&Object.hasOwn(patch,'span'))return false
    const nextRod=next.fromRod?(patch.span??(marked.has('span')?rod:Math.min(s.span,500))):rod
    next.span=next.fromRod?nextRod:round(next.width+2*next.extra)
    if(switching){
      const prior=Object.fromEntries(vertical.filter(k=>marked.has(k)).map(k=>[k,s[k]]))
      for(const k of vertical)if(Object.hasOwn(other,k))marked.add(k);else marked.delete(k)
      other=prior
    }
    Object.assign(s,next)
    rod=nextRod
    for(const key of Object.keys(patch))if(keys.includes(key))marked.add(key)
    changed()
    return true
  }
  function serialize(){
    const q=new URLSearchParams({fromRod:s.fromRod})
    for(const [k,v] of Object.entries(other))q.set('other.'+k,v)
    if(trial)q.set('test',trial.join(','))
    if(s.room)q.set('room',s.room)
    for(const k of keys)if(marked.has(k))q.set(k,k==='span'?rod:s[k])
    if(!marked.has('span')&&s.fromRod)q.set('estimate',s.span)
    return q.toString()
  }
  function restore(raw){
    const q=new URLSearchParams(raw),patch={},savedOther={}
    let savedTrial=null
    if(!['true','false'].includes(q.get('fromRod')))return false
    const fromRod=q.get('fromRod')==='true'
    for(const [k,v] of q){
      if(k==='fromRod')continue
      if(k.startsWith('other.')){
        const key=k.slice(6)
        if(!vertical.includes(key)||!v.trim()||!isNumber(key,Number(v)))return false
        savedOther[key]=Number(v)
        continue
      }
      if(k==='test'){
        const values=v.split(',').map(Number)
        if(values.length!==4||!markFor(...values,0))return false
        savedTrial=values
        continue
      }
      if(k==='room'&&validName(v)){patch.room=v;continue}
      if(!v.trim()||!isNumber(k==='estimate'?'span':k,Number(v))||(!keys.includes(k)&&k!=='estimate'))return false
      patch[k]=Number(v)
    }
    const next={...init,...patch,fromRod}
    if(!fits(next))return false
    if(!fits(heights(savedOther)))return false
    other=savedOther
    trial=savedTrial
    rod=patch.span??patch.estimate??init.span
    next.span=fromRod?rod:round(next.width+2*next.extra)
    delete next.estimate
    Object.assign(s,next)
    marked=new Set(Object.keys(patch).filter(k=>keys.includes(k)))
    return true
  }
  function rewind(raw){
    const name=s.room
    if(!restore(raw))return false
    s.room=name
    changed()
    return true
  }
  const restored=!query||restore(query)
  if(!restored)trial=null
  function setTrial(values){
    if(values!==null&&(!Array.isArray(values)||values.length!==4||!markFor(...values,s.gap)))return false
    trial=values
    changed()
    return true
  }
  function checkpoint(){
    const q=new URLSearchParams({_:result().pending.length?'':active().concat('gap').join(','),...s,checkEnds:true})
    q.delete('room')
    return '../curtains/index.html#'+route+'?'+q
  }
  function note(){
    const {pending,length,gaps}=result()
    const readings=active().map(k=>titles[k]+' '+(marked.has(k)?inch(s[k]):'_____')).join(' · ')
    const test=trial&&!s.fromRod?markFor(...trial,s.gap):null
    let plan=''
    if(test){
      const panel=inch(trial[3])+' panel'
      if(test.rise<0)plan='This '+panel+' would start '+inch(-test.rise)+' below the trim top.'
      else if(test.spare<0)plan='This '+panel+' needs '+inch(-test.spare)+' more space for the hardware.'
      else plan='For a '+panel+', test the fabric top '+inch(test.rise)+' above the trim. Check all three drops at this mark.'
      plan='\nTrial only · '+plan
    }
    const first='Curtains · '+(s.room.trim()?s.room.trim()+' · ':'')+(pending.length?'measurements still needed':'outside mount')+'\n'+readings+(s.fromRod?'\nFrom the fabric top on the installed hardware to the floor.':'\nFrom the planned fabric top to the floor. Recheck after installation.')+' Minimum gap '+inch(s.gap)+'.'
    if(pending.length)return first+plan+'\nPlease check the blanks before choosing a length.'
    const where=['left','center','right'].filter((_,i)=>gaps[i]===0)
    const touch=!where.length?'The hem clears the floor at all three marks.':where.length===3?'The hem touches at all three marks.':'The hem touches at the '+where.join(' and ')+'.'
    return first+'\n'+inch(s.span)+' usable rod between stops, excluding decorative ends. '+inch(length)+' finished length from fabric top to hem. '+touch+' Left, center and right clearances are '+gaps.map(inch).join(', ')+'.\nPlease check the high spot and hardware before we order.'
  }
  return {s,route,restored,reset,rewind,result,set,inch,markFor,setTrial,get trial(){return trial},edited:k=>marked.has(k),serialize,checkpoint,note}
}
if(typeof module!=='undefined'){module.exports={create,markFor};return}
if(document.currentScript?.hasAttribute('data-model')){
  window.createWindowPlan=create
  return
}
const [route,raw]=location.hash.slice(1).split('?')
function sync(){
  const hash='#'+t.route+'?'+t.serialize()
  try{history.replaceState(null,'',hash)}catch{}
}
const t=window.Tape=create(route,raw,sync)
if(!t.restored)window.addEventListener('DOMContentLoaded',()=>{const p=document.createElement('p');p.role='alert';p.textContent='Could not read those measurements. Showing an example.';document.body.prepend(p)})
function keep(){
  const root=document.createElement('div')
  document.body.append(root)
  const ui=root.attachShadow({mode:'open'})
  ui.innerHTML=`<style>
    *{box-sizing:border-box} dialog{width:min(460px,95vw);padding:23px;background:#fffef7;border:1px solid #8d928c;border-radius:9px;color:#162b25;font:16px/1.45 system-ui;max-height:92dvh;overflow:auto;text-align:left;letter-spacing:normal;text-transform:none}
    dialog::backdrop{background:#1018119c}h2{font:28px/1.15 Georgia;margin:3px 0 18px}
    p{margin:8px 0 16px}button,a{font:600 15px/1.35 system-ui;color:inherit;border:1px solid #b6bfb9;border-radius:5px;background:#fff;padding:10px 12px;cursor:pointer}
    a{display:block;text-align:center;margin-top:10px}form{float:right}#save{background:#173c33;color:white}#done{float:right}
    textarea{font:16px/1.4 system-ui;background:#f5f3ec;border:1px solid #d6d4cd;width:100%;color:inherit;padding:12px;border-radius:5px}
    .row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}summary{cursor:pointer}details{margin:14px 0;font-size:14px}input{max-width:100%}#window-name{font:inherit;min-width:0;width:68%;padding:5px 8px;background:white;color:#163225;border:1px solid #b6bfb9;border-radius:4px}#msg{font-size:14px}
    </style><dialog aria-labelledby="keep-title"><form method="dialog"><button>Close</button></form>
    <h2 id="keep-title">Keep readings</h2>
    <label>Window <input id="window-name" maxlength="60" placeholder="e.g. front bedroom"></label>
    <p id="ready"></p><textarea aria-label="Measurement note" readonly rows="7"></textarea>
    <div class="row"><button id="save">Save file</button><button id="open">Open file</button><button id="copy">Copy note</button></div>
    <input hidden type="file" accept=".txt,text/plain"><p id="msg" role="status">Open the saved text file here to continue later.</p>
    <details id="paste"><summary>Open from pasted text</summary><textarea id="pasted" rows="3" aria-label="Text from saved file" placeholder="Paste the saved file, including its last line"></textarea><button id="resume">Restore readings</button><div id="bad" role="alert"></div></details>
    <a id="full"  target="_blank" rel="noopener">Open full curtain planner ↗</a>
    <details><summary>What’s in the file?</summary><p>The measurements above and a line to restore them. The note leaves unconfirmed numbers blank. The full planner also handles heights from the sill and extra fabric on the floor.</p></details></dialog>`
  const $=sel=>ui.querySelector(sel)
  $('dialog').onclose=()=>root.remove()
  const pending=t.result().pending
  $('#ready').textContent=pending.length?'Check '+pending.map(k=>titles[k].toLowerCase()).join(', ')+'. The note leaves those examples blank.':inch(t.s.span) + ' usable rod · ' + inch(t.result().length) + ' finished length'
  $('#full').href=t.checkpoint()
  if(pending.length)$('#full').textContent='Explore full planner with examples ↗'
  $('textarea').value=t.note()
  const room=$('#window-name')
  room.value=t.s.room
  room.oninput=()=>{
    t.set({room:room.value})
    $('textarea').value=t.note()
    window.dispatchEvent(new CustomEvent('tape-name',{detail:room.value}))
  }
  $('#copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(t.note());$('#msg').textContent='Copied the note.'}
    catch{$('textarea').select();$('#msg').textContent='The note is selected. Use Copy on your device.'}
  }
  $('#save').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([t.note()+'\n\nWindow plan · '+t.route+'?'+t.serialize()+'\n'],{type:'text/plain'}))
    a.download='curtain-measurements.txt'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    $('#msg').textContent='Use Open file in any of the three designs to restore these readings.'
  }
  const fileInput=$('input[type=file]')
  $('#open').onclick=()=>fileInput.click()
  fileInput.onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    fileInput.value=''
    restoreText(file.size<=16384?await file.text():'')
  }
  $('#resume').onclick=()=>restoreText($('#pasted').value)
  function restoreText(txt){
    const row=txt.match(/^Window plan · (measure(?:-[abc])?)\?([^\n\r]+)$/m)
    if(!row||!create(row[1],row[2]).restored){$($('#paste').open?'#bad':'#msg').textContent='Choose a saved curtain measurements text file.';return}
    const next=create(row[1],row[2])
    const hash='#'+t.route+'?'+next.serialize()
    const reopened=new URL(location.href)
    reopened.hash=hash
    reopened.searchParams.set('open',Date.now())
    location.replace(reopened)
  }
  $('dialog').showModal()
  const area=$('textarea')
  area.style.height=(area.scrollHeight+4)+'px'
}
t.keep=keep
})()
