(() => {
  const {jobs,escape:esc,signature,restore,parse,transfer}=window.Curtains
  const $=id=>document.getElementById(id), all=(q,root=document)=>[...root.querySelectorAll(q)]
  const href=hash=>new URL('#'+hash,location.href).href
  const controls=()=>all('[data-field]')
  let estimate=null
  let id,route,spec,s,edited,custom='',prev='',draft='',invalid=new Map(),result,ready=false,stamp=''
  const text=(k,value)=>$(k).textContent=value||''
  const hide=(k,yes)=>$(k).hidden=!!yes
  const resize=()=>{const a=$('message');a.style.height='auto';a.style.height=(a.scrollHeight+6)+'px'}
  function start(hash,record){
    const read=restore(hash || 'width')
    const state=read||restore('width')
    id=state.id;route=state.route; spec=jobs.get(id); s=state.s; edited=new Set(state.entered)
    estimate=id==='gap' && typeof record?.estimate==='string' ? restore(record.estimate):null
    if(estimate?.id!=='hem')estimate=null
    invalid.clear(); custom=record?.draft||''; prev=record?.previous||''; draft=''
    document.body.dataset.job=id
    text('label','At the Window')
    hide('warning',read)
    text('warning',read?'':'This plan could not be read. Showing an example.')
    try{render()}catch(e){
      if(!hash || hash===id)throw e
      start(id);hide('warning',false);text('warning','This plan needs new measurements. Check the example before using it.')
    }
    window.scrollTo(0,0)
    follow()
  }
  // Leave a focused input in place while a decimal or a sentence is being typed.
  function update(part,markup,active) {
    const host=$(part)
    if(host._markup===markup)return
    host._markup=markup
    const temp=document.createElement('template')
    temp.innerHTML=markup||''
    const next=temp.content
    if(active && host.contains(active)){
      const key=active.dataset.field
      const fresh=all('[data-field]',next).find(el=>el.dataset.field===key)
      if(fresh){
        const anchor=active.getBoundingClientRect().top
        const old=active.closest('label')||active
        const field=fresh.closest('label')||fresh
        if(old.parentNode===host && field.parentNode===next && old.tagName===field.tagName){
          while(old.previousSibling)old.previousSibling.remove()
          while(old.nextSibling)old.nextSibling.remove()
          while(field.previousSibling)old.before(next.firstChild)
          while(field.nextSibling)old.after(next.lastChild)
          window.scrollBy(0,active.getBoundingClientRect().top-anchor)
          return
        }
        fresh.replaceWith(active)
      }
    }
    host.replaceChildren(next)
  }
  function invalidEntry(el) {
    const name=el.getAttribute('aria-label')
    const why=el.validity.stepMismatch?`Use steps of ${el.step} for “${name}”.`:`Enter a number from ${el.min} to ${el.max} for “${name}”.`
    return {raw:el.value,why}
  }
  function render(active=null) {
    const r=result=spec.render({...s},edited)
    const pos=active?.getBoundingClientRect().top
    const open=all('details').filter(d=>d.open).map(d=>d.querySelector('summary')?.textContent)
    const first=window.Curtains.arrival(route,s,r)
    const parts=window.Curtains.prioritize(first,r)
    text('ask',first.question)
    text('how',first.tip)
    document.title=first.question+' · At the Window'
    text('scope',(edited.size?'Update':'Try the example')+' · '+first.scope)
    for(const key of ['quick','visual','controls','detail'])update(key,parts[key],active)
    for(const d of all('details'))if(open.includes(d.querySelector('summary')?.textContent))d.open=true
    const fields=controls()
    for(const k of invalid.keys())if(!fields.some(e=>e.dataset.field===k))invalid.delete(k)
    for(const el of fields){
      const key=el.dataset.field
      if(el!==active)el.value=invalid.get(key)?.raw??s[key]??''
      if(!el.validity.valid&&!invalid.has(key))invalid.set(key,invalidEntry(el))
      const error=invalid.get(key)
      el.setAttribute('aria-invalid',String(!!error))
      const label=el.closest('label')
      label?.querySelector('.invalid')?.remove()
      if(error&&label){
        const prompt=document.createElement('span')
        prompt.className='invalid';prompt.textContent=error.why;label.append(prompt)
      }
    }
    const wrong=invalid.size>0, issues=[...invalid.values()].map(v=>v.why).concat(r.issues||[])
    ready=!issues.length
    text('headline',wrong?'Check your entry':first.headline)
    text('sub',wrong?issues[0]:first.sub)
    text('total',first.breakdown);hide('total',wrong||!first.breakdown)
    const paid=['hem','hang','sew'].includes(id)
    text('state',paid?(edited.has('rate')?'Your hourly goal':'Example goal')+' · '+window.Curtains.dollars(s.rate)+'/h USD':first.label)
    text('share',paid?'The link includes your costs and pay goal. Send just the message to someone else.':'Includes your choices and measurements. Use the saved file to keep a handwritten note as well.')
    if(estimate)text('share','The file also keeps your hemming estimate and costs. The link contains only the fit plan.')
    text('summary',(wrong?issues[0]:r.summary||first.headline)+' ↑')
    text('copy',r.recipient==='Shopping list'?'Copy list':'Copy message')
    text('note',wrong?'':r.note)
    text('issues',issues.join(' '))
    document.body.classList.toggle('pending',wrong)
    hide('reply',!ready); hide('next',!ready)
    if(custom && draft && draft!==r.message){prev=custom;custom=''}
    draft=r.message
    text('recipient',r.recipient)
    text('sample',edited.size?'Draft':'Example')
    $('message').value=ready?(custom||draft):''
    $('prior').querySelector('blockquote').textContent=prev
    hide('prior',!prev); hide('resetText',!custom)
    text('sent','')
    const examples=fields.filter(el=>{const key=el.dataset.field;return !edited.has(key) && s[key]===spec.defaults[key]&&el.type==='number'})
    const named=examples.map(el=>esc(el.getAttribute('aria-label').split(' (')[0]+' '+el.value))
    $('exampleList').innerHTML=named.length?`<details><summary>Still using examples · ${named.slice(0,2).join(' · ')}${named.length>2?' +'+(named.length-2):''}</summary><p>${named.join(' · ')}</p></details>`:''
    const jump=document.querySelector('.jump')
    jump.textContent=ready?r.recipient+' ↓':'Check entries ↓'
    $('next').innerHTML=ready?(r.next||[]).filter(([to])=>jobs.has(to)).map(([to,label])=>
      estimate&&to==='hem'?'<button data-resume>Update my hemming estimate →</button>':
      `<a data-route="${to}" href="#${esc(transfer(to,s,r.carry,[...edited]))}">${esc(label)} →</a>`).join(''):''
    resize()
    if(active?.isConnected) {
      if(document.activeElement!==active)active.focus({preventScroll:true})
      window.scrollBy(0,active.getBoundingClientRect().top-pos)
    }
    stamp=signature(id,s,[...edited],route)
    if(location.hash.slice(1)!==stamp||history.state?.estimate!==estimateKey()) {
      try{ history.replaceState({estimate:estimateKey()},'','#'+stamp) }catch{}
    }
  }
  function estimateKey(){
    return estimate?signature('hem',estimate.s,estimate.entered):undefined
  }
  $('next').onclick=e=>{
    const el=e.target.closest('a,button')
    if(!ready||!el)return
    const checking=id==='hem'&&el.dataset.route==='gap'
    const resuming=estimate&&el.hasAttribute('data-resume')
    if(!checking&&!resuming)return
    e.preventDefault()
    const hash=checking?el.hash:'#'+transfer('hem',s,result.carry,[...edited],estimate)
    const state=checking?{estimate:stamp}:null
    try {history.pushState(state,'',hash)}catch{}
    start(hash,state)
  }
  function change(key,value,active){
    if(!Object.hasOwn(s,key))return
    s[key]=value; edited.add(key);invalid.delete(key)
    spec.change?.(s,key)
    render(active)
  }
  document.addEventListener('input',e=>{
    const el=e.target,key=el.dataset.field
    if(!key)return
    if(!el.validity.valid){
      invalid.set(key,invalidEntry(el))
      render(el);return
    }
    change(key,parse(spec.defaults[key],el.value),el)
  })
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-set]')
    if(!b)return
    const {set:key,value}=b.dataset, pos=b.getBoundingClientRect().top
    change(key,parse(spec.defaults[key],value))
    const replacement=all('button[data-set]').find(el=>el.dataset.set===key && el.dataset.value===value)
    if(replacement){
      replacement.focus({preventScroll:true})
      const y=replacement.getBoundingClientRect().top
      if(y<0||y>innerHeight-40||Math.abs(y-pos)>110)window.scrollBy(0,y-pos)
    }
  })
  $('destinations').innerHTML=[...jobs].map(([route,item])=>`<a href="#${route}">${esc(item.title)}</a>`).join('')
  $('destinations').onclick=()=>$('pick').close()
  $('menu').onclick=()=>$('pick').showModal()
  $('back').onclick=()=>window.scrollTo(0,0)
  $('reset').onclick=()=>{if(!edited.size&&!custom&&!invalid.size||confirm('Replace this plan with the starting example?'))start(route)}
  document.querySelector('.jump').onclick=()=>{
    const dest=ready?$('reply'):document.querySelector('input[aria-invalid=true]')||$('issues')
    dest.scrollIntoView({block:'center'});dest.focus({preventScroll:true})
  }
  $('message').oninput=e=>{custom=e.target.value;hide('resetText',false);resize();text('sent','')}
  $('resetText').onclick=()=>{custom='';prev='';render()}
  async function copy(el,status){
    try{await navigator.clipboard.writeText(el.value);text(status,'Copied.')}
    catch{el.focus();el.select();text(status,'Selected. Use Copy on this device.')}
  }
  $('copy').onclick=()=>copy($('message'),'sent')
  $('link').onclick=()=>copy($('permalink'),'fileStatus')
  $('save').onclick=$('keep').onclick=()=>{
    $('permalink').value=href(stamp);text('fileStatus','')
    hide('valid',!ready);hide('incomplete',ready);$('file').showModal()
  }
  $('print').onclick=()=>{$('file').close();window.print()}
  $('download').onclick=()=>{
    const data={plan:stamp,draft:custom,previous:prev,estimate:estimateKey()}
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
    a.download='curtains-'+id+'.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    text('fileStatus','Open this .json file here to continue.')
  }
  $('load').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file)return
    try{
      if(file.size>150000)throw Error()
      const data=JSON.parse(await file.text())
      if(typeof data.plan!=='string'||!restore(data.plan)||typeof data.draft!=='string'||typeof data.previous!=='string')throw Error()
      start(data.plan,data);$('file').close()
    }catch{text('fileStatus','Choose a .json plan saved here.')}
  }
  window.addEventListener('hashchange',()=>start(location.hash,history.state))
  window.addEventListener('resize',resize)
  const follow=()=>{hide('follow',innerWidth>=800||$('intro').getBoundingClientRect().bottom>0||$('reply').getBoundingClientRect().top<110)}
  $('summary').onclick=$('back').onclick
  window.addEventListener('scroll',follow,{passive:true})
  window.addEventListener('resize',follow)
  document.querySelector('main').hidden=false
  start(location.hash,history.state)
  $('loading').remove()
  follow()
})()
