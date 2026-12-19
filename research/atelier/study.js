(function(){
'use strict'
const $=id=>document.getElementById(id)
const stage=$('stage'),bar=$('toolbar')
const terms=Object.keys(curtainAds).filter(k=>/^measure(-[abc])?$/.test(k))
const views={room:'The room',hand:'Tape deck',fold:'Field guide',base:'Checkpoint'}
const glass='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'
let active,mode,ref,edit=''
function show(){
  const [id,view,size]=location.hash.slice(1).split('/')
  const requested=new URLSearchParams(location.search).get('design')
  const q=terms.includes(id)?curtainSearches[id]:''
  document.title=(q||'Measure for curtains')+' · Design study'
  document.body.className=!q?'directory':view==='page'?'studio':'preview'
  stage.className=''
  scrollTo(0,0)
  if(!q){
    bar.innerHTML='<a class="home" href="../start.html#curtains">← All curtain searches</a><span>At the Window</span><a href="review.html">Design review →</a>'
    stage.innerHTML=`<h1>Start with a search</h1>
    <p>Pick a phrase. Click the ad you’d see. Try the page before comparing the other designs.</p>
    <div class="queries">${terms.map(k=>`<a class="query" href="#${k}">${glass}<span>${curtainSearches[k]}</span><span>↗</span></a>`).join('')}</div>
    <footer>Four searches · Three designs and the original</footer>`
    return
  }
  if(view!=='page'){
    const [headline,body,slug]=curtainAds[id]
    bar.innerHTML=`<a href="#" class="home">← Searches</a><span>Ad preview · ${terms.indexOf(id)+1} of 4</span><a href="#${terms[(terms.indexOf(id)+1)%terms.length]}">Next search →</a>`
    stage.innerHTML=`<div class="search">${glass}<h1>${q}</h1></div>
      <article class="ad"><strong>Sponsored</strong>
      <div class="advertiser"><div class="icon" aria-hidden="true">W</div><div>At the Window<small>atthewindow.example › ${slug.replaceAll('/',' › ')}</small></div></div>
      <a id="result" class="headline" href="#${id}/page">${headline}</a><p>${body}</p></article>
      <div class="devices"><span>Open the ad in</span><button aria-pressed="true">${requested==='compare'?'Compare all four':'This window'}</button><button aria-pressed="false">Phone</button></div>
      <div class="fine">Design preview · No live ad or paid click</div>`
    const buttons=stage.querySelectorAll('button')
    buttons.forEach((b,i)=>b.onclick=()=>{
      buttons.forEach(n=>n.setAttribute('aria-pressed',n===b))
      $('result').href='#'+id+'/page'+(i?'/phone':'')
    })
    return
  }
  active=Object.hasOwn(views,requested)?requested:({measure:'room','measure-a':'fold','measure-b':'hand','measure-c':'room'})[id]
  ref=id
  edit=''
  mode=size==='phone'?'phone':'wide'
  bar.innerHTML=`<a href="#${id}" class="home">← Ad</a><a class="label" href="#">${q}</a>
    <nav aria-label="Try a design">${Object.keys(views).map(k=>`<button id="go-${k}" data-show="${k}">${views[k]}</button>`).join('')}</nav>
    <button id="compare">Compare</button><button id="phone">Phone</button><a id="review" href="review.html?term=${id}">Review</a>`
  stage.innerHTML=`<div id="actions">
    <label>Try the same window <select id="case"><option value="">First visit</option><option value="read">Three drops · 90″ / 91″ / 89″</option><option value="flip">Same length · different floor</option><option value="new">Return · right is 88½″</option></select></label>
    <span id="summary"></span></div>
    <div id="bench">${Object.entries(views).map(([k,v])=>`<section data-design="${k}"><button data-show="${k}">${v} <span>Open ↗</span></button><div class="screen"><iframe title="${v}"></iframe></div></section>`).join('')}</div>`
  document.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{active=b.dataset.show;if(mode==='grid')mode=lastMode;display()})
  let lastMode=mode
  if(requested==='compare'&&mode!=='phone')mode='grid'
  $('compare').onclick=()=>{if(mode==='grid')mode=lastMode;else {lastMode=mode;mode='grid'}display()}
  $('phone').onclick=()=>{mode=mode==='phone'?'wide':'phone';display()}
  $('case').onchange=()=>{edit=$('case').value;load()}
  const windowCase=new URLSearchParams(location.search).get('case')
  if(mode==='grid'&&['read','flip','new'].includes(windowCase))$('case').value=edit=windowCase
  load()
  display()
}
function load(){
  const rod=ref==='measure-b'
  const first=edit==='flip'?89:90
  const last=edit==='new'?88.5:edit==='flip'?90:89
  const fields=rod?'span':'width,extra'
  const values=rod?'span=68':'width=60&extra=4'
  const changed='?fromRod='+rod+'&'+values+'&leftDrop='+first+'&drop=91&rightDrop='+last+'&gap=0'
  $('summary').textContent=edit?'68″ between stops · '+(edit==='new'?'88½″':'89″')+' finished · where will the hem touch?':'Each version keeps its own edits. Pick a case to reload all four.'
  for(const frame of stage.querySelectorAll('iframe')){
    const k=frame.closest('section').dataset.design
    const base=k==='base'
    const file=base?'checkpoint.html':k+'.html'
    const url=file+'#'+ref+(edit?changed+(base?'&checkEnds=true&_='+fields+',leftDrop,drop,rightDrop,gap':''):'')
    // A fresh document also resets each tool’s private editing state.
    const replacement=frame.cloneNode(false)
    replacement.src=url
    frame.replaceWith(replacement)
  }
}
function display(){
  stage.className=mode
  $('compare').textContent=mode==='grid'?'Back':'Compare'
  $('phone').textContent=mode==='phone'?'Full width':'Phone'
  $('phone').hidden=mode==='grid'
  for(const pane of stage.querySelectorAll('section')){
    const k=pane.dataset.design
    const chosen=active===k
    pane.hidden=mode!=='grid'&&!chosen
    $('go-'+k).setAttribute('aria-pressed',chosen&&mode!=='grid')
  }
  fit()
}
function fit(){
  if(!document.body.classList.contains('studio'))return
  for(const box of stage.querySelectorAll('.screen')){
    const scale=mode==='grid'?Math.min(box.clientWidth/390,box.clientHeight/812,1):1
    box.firstElementChild.style.transform='scale('+scale+')'
  }
}
window.addEventListener('resize',fit)
window.addEventListener('hashchange',show)
show()
})()
