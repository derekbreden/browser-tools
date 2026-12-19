'use strict'
const $=id=>document.getElementById(id)
const route=location.hash.slice(1)
const scenario=new URLSearchParams(location.search).get('case')
const photo=(id,place,left,right)=>({id,place,marks:[
  {x:151/480,y:265/360,clue:left,notes:[]},
  {x:311/480,y:249/360,clue:right,notes:[]}
]})
const samples=[photo('P','Pier','in stripes','in the straw hat'),photo('G','Garden','in glasses','with a flower')]
let album=structuredClone(samples),current=scenario==='move'?1:0,person=0,placing=false
if(['move','conflict'].includes(scenario))album[current].marks[0].notes=[
 {name:'Jo',source:'Lee',maybe:true},{name:'Nell',source:'Pat',maybe:false}
]
const shot=()=>album[current], target=()=>shot().marks[person]
const code=(i=person)=>shot().id==='U'?shot().ref+'-'+(i+1):shot().id+(i+1)
const pinText=i=>shot().id==='U'?String(i+1):code(i)
function pictureRef(){
  const letters='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>letters[v%letters.length]).join('')
}
const line=n=>(n.source?n.source+' says ':'')+(n.maybe?'maybe ':'')+n.name
const identity=name=>name.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase()
function caption(m){
  const names=new Map()
  for(const n of m.notes){
    const key=identity(n.name)
    if(!names.has(key)||!n.maybe)names.set(key,n)
  }
  return Array.from(names.values(),n=>(n.maybe?'Maybe ':'')+n.name).join(' / ')
}
const disputed=m=>new Set(m.notes.map(n=>identity(n.name))).size>1
const original=s=>s.id==='U'?s.src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(prints[s.place.toLowerCase()])
let timer
function status(text){
  clearTimeout(timer)
  $('status').textContent=text
  timer=setTimeout(()=>$('status').textContent='',4600)
}
function element(tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
function button(text,go,active){
  const b=element('button',text)
  b.type='button'
  b.onclick=go
  if(active!==undefined)b.setAttribute('aria-pressed',active)
  return b
}
const drafts=new Map()
function pending(all=false){
  for(const [ref,values] of drafts){
    if(!values[0].trim()&&!values[1].trim())continue
    const index=ref.includes('-')?2:album.findIndex(s=>s.id===ref[0])
    if(!all&&index!==current)continue
    placing=false
    show(index,Number(ref.includes('-')?ref.split('-')[1]:ref.slice(1))-1)
    $('name').focus()
    status('Finish adding the name for '+ref+' or clear that entry before saving.')
    return true
  }
  return false
}
$('edit').oninput=()=>drafts.set(code(),[$('name').value,$('source').value,$('certainty').value])
function show(index,selected){
  current=index
  person=selected
  const s=shot(), m=target(), demo=s.id!=='U'
  $('job').textContent=({group:'Label a group photo',photos:'Add names to photos',pictures:'Label people in pictures'})[route]||'Label a group photo'
  document.title=$('job').textContent+' · At the Album'
  if($('image').getAttribute('src')!==original(s))$('image').src=original(s)
  $('image').alt=demo?s.place+' · two people, one '+s.marks[0].clue+' and one '+s.marks[1].clue:'Your picture'
  for(const id of ['pins','key','tabs','accounts','quick'])$(id).replaceChildren()
  $('scene').textContent=demo?'Example · '+s.place+' / 0001.png':s.place+' · '+s.ref
  $('person').textContent=m?code()+(m.clue?' · The person '+m.clue:' · Who is this?'):'Mark the first person'
  for(const id of ['edit','question','record'])$(id).hidden=!m
  $('mark').textContent=placing?(s.marks.length?'Cancel':'Tap the photo'):'Add a number'
  $('mark').disabled=s.marks.length>=20||!s.marks.length
  $('stage').classList.toggle('moving',placing)
  $('help').textContent=placing?'Tap below a face on the photo, or focus it and use the arrow keys and Enter.':demo?'Pick a number or choose your own photo. The original stays untouched.':'Number up to 20 people. The editable file includes this picture and your notes.'
  $('stage').tabIndex=placing?0:-1
  $('stage').setAttribute('aria-label',$('help').textContent)
  s.marks.forEach((mark,i)=>{
    const choose=()=>{placing=false;show(index,i);if(!mark.notes.length){$('name').focus();$('name').select()}else $('quick').scrollIntoView({block:'nearest'})}
    const pin=button(pinText(i),choose,i===selected)
    pin.setAttribute('aria-label',code(i)+(mark.clue?' · '+mark.clue:''))
    Object.assign(pin.style,{left:mark.x*100+'%',top:mark.y*100+'%'})
    $('pins').append(pin)
    const text=caption(mark)
    $('key').append(button(code(i)+' · '+(text||'Add name')+(disputed(mark)?' · open':''),choose,i===selected))
  })
  if(placing)cursor()
  if(m&&route==='photos')$('quick').append(button('Preview '+s.place+' with labels',()=> $('record').click()))
  if(m&&route==='pictures')$('quick').append(button('Ask about '+code()+' without names',()=> $('question').click()))
  if(m?.notes.length&&route!=='pictures')$('quick').append(button('Preview question about '+code(),()=> $('question').click()))
  album.forEach((item,i)=>$('tabs').append(button(item.place,()=>{placing=false;show(i,0)},i===index)))
  $('record').textContent=s.marks.some(p=>p.notes.length)?'Labeled photo · PNG':'Numbered photo · PNG'
  $('scope').textContent=m?'Photo includes sources and guesses. Question leaves all labels off except the number. Save the editable file to change names later.':'Place a number to start your copy.'
  if(!m)return
  $('who').firstChild.textContent='Name for '+code()
  ;[$('name').value,$('source').value,$('certainty').value]=drafts.get(code())||['','','Sure']
  if(disputed(m))$('accounts').append(element('b','Different names · still open'))
  m.notes.forEach((note,i)=>{
    const row=element('div','')
    row.className='row'
    const remove=button('Remove',()=>{m.notes.splice(i,1);show(index,selected)})
    remove.setAttribute('aria-label','Remove '+line(note))
    row.append(element('span',line(note)), remove)
    $('accounts').append(row)
  })
  if(!m.clue&&selected===s.marks.length-1&&!m.notes.length){
    const b=button('Undo last number',()=>{drafts.delete(code());s.marks.pop();placing=!s.marks.length;show(index,Math.max(0,selected-1))})
    b.className='under'
    $('accounts').append(b)
  }
  $('question').textContent='Ask about '+code()
  const next=s.marks.findIndex((other,i)=>i!==selected&&!other.notes.length)
  $('add').textContent=m.notes.length?'Add another suggestion for '+code():'Add name for '+code()+(next>=0?' · Next '+code(next):'')
}
$('edit').onsubmit=e=>{
  e.preventDefault()
  const n={name:$('name').value.trim(),source:$('source').value.trim(),maybe:$('certainty').value==='Maybe'}
  if(!n.name){$('name').focus();return}
  if(target().notes.length>=8){status('This sample holds eight accounts per person.');return}
  const advance=!target().notes.length
  if(!target().notes.some(other=>line(other)===line(n)))target().notes.push(n)
  drafts.delete(code())
  const next=shot().marks.findIndex(other=>!other.notes.length)
  show(current,advance&&next>=0?next:person)
  if(advance&&next>=0)$('name').focus()
  else $('add').focus()
}
let x=.5,y=.5
const within=v=>Math.max(.07,Math.min(.93,v))
function cursor(){
  const spot=$('spot')||element('span','+')
  spot.id='spot'
  Object.assign(spot.style,{left:x*100+'%',top:y*100+'%'})
  $('pins').append(spot)
}
function place(a,b){
  if(!placing)return
  placing=false
  shot().marks.push({x:within(a),y:within(b),clue:'',notes:[]})
  show(current,shot().marks.length-1)
  $('name').focus()
}
$('mark').onclick=()=>{placing=!placing;x=y=.5;show(current,person);if(placing)$('stage').focus()}
$('stage').onclick=e=>{
  const b=$('image').getBoundingClientRect()
  if(e.target===$('image'))place((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)
}
$('stage').onkeydown=e=>{
  if(!placing||e.target!==$('stage'))return
  if(e.key.startsWith('Arrow')){
    e.preventDefault()
    x=within(x+({ArrowLeft:-.02,ArrowRight:.02}[e.key]||0))
    y=within(y+({ArrowUp:-.02,ArrowDown:.02}[e.key]||0))
    cursor()
  }else if(e.key==='Enter')place(x,y)
}
const save=(name,data)=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(data)
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
$('choose').onclick=()=>$('upload').click()
$('upload').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  if(album.length===3&&!confirm('Replace your local photo and its labels? Save the editable file first if you need them.'))return
  try{
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000)throw Error()
    const img=await createImageBitmap(file)
    const scale=Math.min(1,1600/Math.max(img.width,img.height)), canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    img.close()
    album[2]={id:'U',place:'My photo',ref:pictureRef(),src:canvas.toDataURL('image/jpeg',.92),marks:[]}
    for(const key of drafts.keys())if(key.includes('-'))drafts.delete(key)
    placing=true;x=y=.5
    show(2,0)
  }catch{status('Choose a PNG, JPEG or WebP under 12 MB.')}
}
$('save').onclick=()=>{
  if(pending(true))return
  save('album-work.json',new Blob([JSON.stringify({version:1,album,current,person})],{type:'application/json'}))
  status('Saved the photos and added names. Open the editable file to change them later.')
}
$('open').onclick=()=>$('file').click()
function valid(s,i){
  const base=samples[i]
  const text=(t,n)=>typeof t==='string'&&t.length<=n
  return s.id===(base?.id||'U')&&s.place===(base?.place||'My photo')&&
    (base||/^[A-HJ-NP-Z2-9]{5}$/.test(s.ref)&&typeof s.ref==='string')&&
    (base||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(s.src))&&
    Array.isArray(s.marks)&&s.marks.length>=(base?2:0)&&s.marks.length<=20&&s.marks.every((m,j)=>{
      const fixed=base?.marks[j]
      return [m.x,m.y].every(v=>Number.isFinite(v)&&v===within(v))&&m.clue===(fixed?.clue||'')&&
        (!fixed||fixed.x===m.x&&fixed.y===m.y)&&Array.isArray(m.notes)&&m.notes.length<=8&&
        m.notes.every(n=>text(n.name,32)&&n.name.trim()&&text(n.source,30)&&typeof n.maybe==='boolean')
    })
}
$('file').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
    if(file.size>14000000)throw Error()
    const d=JSON.parse(await file.text()), a=d.album
    if(d.version!==1||!Array.isArray(a)||![2,3].includes(a.length)||!a.every(valid)||
      !Number.isInteger(d.current)||!Number.isInteger(d.person)||d.person<0||d.person>=Math.max(a[d.current].marks.length,1))throw Error()
    if(a[2]){const img=new Image();img.src=a[2].src;await img.decode()}
    if((drafts.size||((album.length===3||album.some(s=>s.marks.length>2||s.marks.some(m=>m.notes.length)))&&JSON.stringify(album)!==JSON.stringify(a)))&&!confirm('Replace all photos and notes in this window with the saved file?'))return
    album=a
    drafts.clear()
    placing=!album[d.current].marks.length
    show(d.current,d.person)
    status('Opened saved work.')
  }catch{status('Please choose an album-work file from this tool. Your work is unchanged.')}
}
async function exportCard(question){
  if(!question&&pending())return
  const s=shot(), ref=code(), n=person, m=target(), rows=[]
  const image=$('image')
  await image.decode()
  if(shot()!==s||person!==n)return
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d')
  const w=1080, h=Math.max(1,Math.round(Math.min(1160,1000*image.naturalHeight/image.naturalWidth)))
  const width=1000*Math.min(1,h*image.naturalWidth/(1000*image.naturalHeight))
  const left=(w-width)/2
  if(question){
    if(s.id==='U')rows.push('Who is number '+pinText(n)+'?', 'Please reply with '+ref+' and your guess.')
    else rows.push('Who is '+ref+(m.clue?', '+m.clue:'')+'?', 'Please reply with '+ref+'. It’s fine to say you’re unsure.')
  }else s.marks.forEach((mark,i)=>{
    const prefix=code(i)+'   '
    if(disputed(mark))rows.push(prefix+'Different names · still open')
    if(!mark.notes.length)rows.push(prefix+'Unnamed')
    mark.notes.forEach(note=>rows.push(prefix+line(note)))
  })
  canvas.width=w;canvas.height=h+100+rows.length*58
  ctx.fillStyle='#fffdf2';ctx.fillRect(0,0,w,canvas.height)
  ctx.drawImage(image,left,36,width,h)
  ctx.textAlign='center'
  const radius=Math.min(43,width*.068,h*.068)
  s.marks.forEach((mark,i)=>{
    if(question&&n!==i)return
    const a=left+width*mark.x,b=36+h*mark.y
    ctx.beginPath();ctx.arc(a,b,radius,0,Math.PI*2);ctx.fillStyle=question?'#aa351d':'#153e36';ctx.fill()
    ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke()
    ctx.fillStyle='white';ctx.font='bold '+radius*.8+'px system-ui';ctx.fillText(pinText(i),a,b+radius*.25,radius*1.65)
  })
  ctx.fillStyle='#173931';ctx.textAlign='left'
  rows.forEach((r,i)=>{ctx.font=(question&&!i?'bold 48':'39')+'px Georgia';ctx.fillText(r,40,h+107+58*i,1000)})
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',rows.join('. '))
  $('preview').replaceChildren(canvas)
  $('title').textContent=question?'Ask about '+ref:$('record').textContent
  $('included').textContent=question?'Only the selected number and the question appear here.':'This is a flat image. Save the editable file separately to revise names and sources.'
  $('download').onclick=()=>canvas.toBlob(blob=>blob?save((question?'ask-'+ref:'labels-'+s.id)+'.png',blob):status('Couldn’t save the image.'))
  $('close').onclick=()=>document.querySelector('dialog').close()
  document.querySelector('dialog').showModal()
}
$('record').onclick=()=>exportCard(false)
$('question').onclick=()=>exportCard(true)
show(current,person)
