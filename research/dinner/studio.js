(function(){
const {jobs,esc,make,path,decode}=Dinner
const $=id=>document.getElementById(id)
const initial=JSON.parse($('kept').textContent)
$('kept').textContent='""'
const original='<!doctype html>'+document.documentElement.outerHTML
let id,s,result,draft,prior,changed,blocked,related={}
const order=['friends','guest','christmas','thanksgiving','host','xmas','store','board','oven']
function text(key,value){$(key).textContent=value||''}
function adjust(){ $('note').style.height='auto';$('note').style.height=($('note').scrollHeight+6)+'px' }
function hash(){return path(id,s,{draft,prior,related:Object.keys(related).length?related:undefined})}
function onward(to,params){return Dinner.onward({id,s,draft,prior,related},to,params)}
function warn(value){
 blocked=!!value
 $('keep').disabled=blocked
 $('reply').hidden=$('next').hidden=blocked
 $('warning').hidden=!blocked
 for(const option of document.querySelectorAll('[data-trip]:not([data-trip=cancel])'))option.disabled=blocked
 text('warning',value)
 $('follow').textContent=blocked?value:result.headline+' ↑'
}
function onscroll(){
 $('follow').hidden=$('intro').getBoundingClientRect().bottom>0||$('reply').getBoundingClientRect().top<100
}
function paint(edit=false){
 const job=jobs[id],old=result,focused=document.activeElement
 const keepY=focused?.getBoundingClientRect().top
 const before=focused?.closest('#controls,#opening,#visual,#detail')?focused.id:null
 const cursor=focused?.selectionStart
 result=job.render(s)
 if(edit&&draft!=null&&old?.message!==result.message){prior=draft;draft=undefined}
 const {headline,sub,art,caption,detail,controls,message,recipient,next=[]}=result
 document.title=job.title+' · At the table'
 $('name').textContent='At the Table'
 $('menu').hidden=id==='turkey'
 $('backDinner').hidden=!(id==='turkey'&&s.table)
 $('birdBrand').hidden=!(id==='turkey'&&!s.table)
 $('keep').textContent=id==='turkey'?'Save a copy':'Save plan'
 $('state').textContent=changed?'Your plan · check example values':'Example · make it yours'
 text('headline',headline);text('sub',sub)
 $('visual').innerHTML=art;text('caption',caption)
 $('detail').innerHTML=detail||''
 for(const [container,html] of [['opening',result.opening||''],['controls',controls]]){
  const temp=document.createElement('template')
  temp.innerHTML=html
  if(before&&focused.matches('input:not([type=checkbox])')&&$(container).contains(focused)){
   const node=temp.content.getElementById(before)
   if(node&&node.dataset.key===focused.dataset.key)node.replaceWith(focused)
  }
  $(container).replaceChildren(temp.content)
 }
 document.querySelector('.jump').textContent=/list|label|plan|schedule/i.test(recipient)?'Review '+recipient.toLowerCase()+' ↓':'Review message ↓'
 text('recipient',recipient);text('draftLabel',draft!=null?'Your wording':changed?'Draft':'Example draft')
 $('note').value=draft??message??''
 if(id==='turkey'&&$('show-list')&&draft!=null)$('show-list').textContent='My edited shopping note ↓'
 $('copy').disabled=!$('note').value.trim()
 text('copied','')
 text('copy',/list|label|plan|schedule/i.test(recipient)?'Copy text':'Copy message')
 $('resetText').hidden=draft==null
 $('prior').hidden=prior==null
 $('prior').querySelector('blockquote').textContent=prior??''
 $('next').innerHTML=next.filter(([to])=>jobs[to]).map(([to,label,params])=>`<a href="${esc(onward(to,params))}">${esc(label)} →</a>`).join('')
 warn((result.issues||[]).join(' '))
 if(before&&$(before)){
  const el=$(before)
  el.focus({preventScroll:true})
  if(cursor!=null)el.setSelectionRange(cursor,cursor)
  if(edit&&el.getBoundingClientRect().top!==keepY)window.scrollBy(0,el.getBoundingClientRect().top-keepY)
 }
 adjust()
 onscroll()
}
function begin(target){
 const data=decode(target)
 related=data.related
 id=data.id;s=data.s;draft=data.draft;prior=data.prior;changed=target.includes('?')
 $('plans').close();$('file').close()
 $('alert').hidden=true
 document.querySelector('main').dataset.job=id
 document.documentElement.style.setProperty('--accent',jobs[id].color)
 document.documentElement.style.setProperty('--paper',jobs[id].paper)
 paint()
 window.scrollTo(0,0)
}
function open(){
 const backTo=id==='turkey'&&related.host?s.slot:null
 try{
  begin(location.hash||initial||'#oven')
  if(id==='host'&&backTo!=null){
   const row=$('portion-'+backTo)
   row?.focus({preventScroll:true})
   if(row&&row.getBoundingClientRect().bottom>innerHeight-65)row.scrollIntoView({block:'center'})
  }
 }catch{
  begin('#oven');$('alert').hidden=false;text('alert','This plan couldn’t open. Showing an example instead.')
 }
}
function apply(values){
 if(jobs[id].revise)values=jobs[id].revise(s,values)
 s=make(id,{...s,...values});changed=true;paint(true)
}
function invalid(){
 const bad=document.querySelector('main input:invalid')
 if(bad){
   warn('Check '+(bad.closest('label')?.querySelector('span')?.textContent||bad.getAttribute('aria-label')||'your entry')+' · '+bad.validationMessage)
   text('state','Last complete result · check the field below')
   return true
 }
 return false
}
function read(e){
 const el=e.target,key=el.dataset.key
 if(!key||invalid())return
 const values={}
 for(const input of document.querySelectorAll('#opening [data-key],#controls [data-key]')){
   const k=input.dataset.key
   if(k===key?input!==el:!blocked)continue
   const value=input.type==='time'?input.valueAsNumber/60000:input.type==='checkbox'?input.checked:typeof s[k]==='number'?Number(input.value):input.value
   if(value!==s[k])values[k]=value
 }
 if(Object.keys(values).length||blocked)apply(values)
}
for(const part of ['opening','controls']){
 $(part).addEventListener('input',read)
 $(part).addEventListener('change',read)
}
document.addEventListener('click',e=>{
 const trip=e.target.closest('[data-trip]')
 if(trip){
  if(trip.dataset.trip!=='cancel'&&invalid()){document.querySelector('input:invalid').reportValidity();return}
  const url=Dinner.bird.trip({id,s,related,draft,prior},trip.dataset.trip,Number(trip.dataset.slot||0))
  try{
   history.replaceState(null,'',hash())
   history.pushState(null,'',url)
  }catch{location.hash=url;return}
  open()
  return
 }
 const targetId=e.target.closest('[data-go]')?.dataset.go
 const el=e.target.closest('[data-pick],[data-set]')
 if(el){
  if(invalid()){document.querySelector('input:invalid').reportValidity();return}
  const key=el.dataset.pick,v=el.getAttribute('value')
  apply(key?{[key]:typeof s[key]==='number'?Number(v):typeof s[key]==='boolean'?v==='true':v}:JSON.parse(el.dataset.set))
  if(el.id==='plan-more'&&s.planning)document.querySelector('.bird-out').scrollIntoView({block:'nearest'})
 }else if(e.target.closest('a.jump')){
  e.preventDefault()
  const target=blocked?document.querySelector('input:invalid')||$('warning'):$('reply')
  target.focus({preventScroll:true});target.scrollIntoView({block:'start'})
 }else if(e.target.closest('#destinations a,#next a')){
  if(invalid()){e.preventDefault();document.querySelector('input:invalid').reportValidity();return}
  const link=e.target.closest('a')
  const destination=decode(link.hash).id
  const transfer=link.closest('#next')?result.next.find(([key])=>key===destination)?.[2]:undefined
  link.setAttribute('href',onward(destination,transfer))
  try{history.replaceState(null,'',hash())}catch{}
  $('plans').close()
 }
 if(targetId){
  e.preventDefault()
  const dest=document.querySelector('main input:invalid')||(blocked&&targetId==='reply'?$('warning'):$(targetId))
  if(dest){
    if(dest.matches('input:invalid'))dest.reportValidity()
    else{
     dest.focus({preventScroll:true})
     dest.scrollIntoView({block:dest.matches('input,select')?'center':'start'})
    }
  }
 }
})
document.addEventListener('keydown',e=>{
 if(e.target.matches('svg [role=button]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
})
$('note').oninput=()=>{
 draft=$('note').value
 if($('show-list'))$('show-list').textContent='My edited shopping note ↓'
 $('copy').disabled=!draft.trim()
 text('draftLabel','Your wording');$('resetText').hidden=false;text('copied','');adjust()
}
$('dismiss').onclick=()=>{prior=undefined;paint()}
$('resetText').onclick=()=>{draft=undefined;paint()}
async function copy(el,status){
 try{await navigator.clipboard.writeText(el.value);text(status,'Copied')}
 catch{el.focus();el.select();text(status,'Selected. Use Copy on your device.')}
}
$('copy').onclick=()=>copy($('note'),'copied')
$('save').onclick=$('keep').onclick=()=>{
 if(blocked)return
 $('link').value=location.href.split('#')[0]+hash()
 text('saved','');$('file').showModal()
}
$('copyLink').onclick=()=>copy($('link'),'saved')
$('download').onclick=()=>{
 const a=document.createElement('a')
 const source=original.replace('id="kept">""',()=> 'id="kept">'+JSON.stringify(hash()).replaceAll('<','\\u003c'))
 a.href=URL.createObjectURL(new Blob([source],{type:'text/html'}))
 a.download='dinner-'+id+'.html';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 text('saved','Open dinner-'+id+'.html from your downloads to continue.')
}
$('print').onclick=()=>{$('file').close();adjust();window.print()}
$('menu').onclick=()=>{
 $('destinations').innerHTML=order.filter(k=>k!==id&&jobs[k]).map(k=>`<a href="${esc(onward(k))}">${related[k]?'Resume · ':''}${esc(jobs[k].title)} →</a>`).join('')
 $('plans').showModal()
}
$('reset').onclick=()=>{
 if(id==='turkey'&&related.host){
  const host=make('host',related.host.values)
  begin(path(id,Dinner.bird.fromHost(host,s.slot),{related}))
  return
 }
 if(changed||draft!=null){if(!confirm('Start over with the example and discard these changes?'))return}
 try{history.replaceState(null,'','#'+id)}catch{}
 begin('#'+id)
}
$('top').onclick=$('follow').onclick=()=>{const bad=document.querySelector('input:invalid');if(bad)bad.reportValidity();else window.scrollTo(0,0)}
window.addEventListener('scroll',onscroll,{passive:true})
window.addEventListener('resize',adjust);window.addEventListener('hashchange',open)
open()
})();
