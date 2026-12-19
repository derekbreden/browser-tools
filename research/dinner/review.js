(function(){
if(!location.hash){location.replace('../start.html#dinner');return}
const {jobs,esc,path,make}=Dinner, $=id=>document.getElementById(id)
const ids=Object.keys(dinnerCases)
const num=id=>String(ids.indexOf(id)+1).padStart(2,'0')
function trial(id,version){
 const [,,base,,oneChange]=dinnerCases[id]
 const params=version===0?{}:version===1?base:{...base,...oneChange}
 return {...jobs[id].render(make(id,params)),url:'index.html'+path(id,params)}
}
function gallery(){
 $('gallery').innerHTML=`<div class="kicker">8 searches · 1 oven request</div>
 <h1>What can I bring?</h1><p class="intro">Start with the words someone searched. Try the plan, see what the other person would receive, then change one detail.</p>
 <div class="cards">${ids.map(id=>{
  const page=trial(id,0),job=jobs[id], [q]=dinnerCases[id]
  const picture=['xmas','thanksgiving'].includes(id)?page.opening:page.art
  let art=[...picture.matchAll(/<svg[\s\S]*?<\/svg>/g)].slice(0,id==='store'?3:1).map(m=>m[0]).join('')
  art=art.replaceAll('id="','id="'+id+'-').replaceAll('url(#','url(#'+id+'-').replaceAll('href="#','href="#'+id+'-').replaceAll('tabindex="0"','tabindex="-1"')
  return `<article><a class="card" href="${id==='oven'?'#oven':'../start.html#dinner/'+id}"><div inert class="art" style="background:${job.paper}" aria-hidden="true">${art}</div>
   <div class="caption"><span class="kicker">${num(id)} / ${job.title}</span><h3>${esc(q)}</h3><small>${esc(dinnerSearches[id]||'Can I put the green beans in your oven?')}</small></div></a>
   <div class="actions"><a href="#${id}">Compare →</a><a href="${id==='oven'?'index.html#oven':'../start.html#dinner/'+id}">${id==='oven'?'Open plan':'See ad'} ↗</a></div></article>`
 }).join('')}</div>`
}
function resize(){
 for(const f of document.querySelectorAll('iframe')){
  const scale=f.parentNode.clientWidth/Number(f.width)
  f.style.transform='scale('+scale+')'
  f.parentNode.style.height=(scale*Number(f.height)+2)+'px'
 }
}
function show(){
 const [id,mode='compare',screen]=location.hash.slice(1).split('/')
 const valid=ids.includes(id)
 $('gallery').hidden=valid;$('story').hidden=!valid
 if(!valid){$('story').replaceChildren();if(id==='method')$('method').scrollIntoView();else window.scrollTo(0,0);return}
 const wide=screen==='wide',back=mode==='return',changed=mode==='case'
 const [q,scenario,,revision,,focus,lead,prediction]=dinnerCases[id]
 const [first,read,fix,waiting,answer,reopen]=dinnerReadings[id]
 const current=trial(id,0),a=trial(id,1),b=trial(id,2)
 const phrase=dinnerSearches[id]
 function frame(title,src,old=false){
   return `<div class="${old?'first':'final'}"><div class="frame-title"><span>${title}</span><a href="${esc(src)}" target="_blank" rel="noopener">Open full size ↗</a></div><div class="viewport"><iframe title="${title}" src="${esc(src)}" width="${wide?1216:390}" height="${wide?850:844}"></iframe></div></div>`
 }
 const controls=(options,key)=>`<div class="filters">${options.map(([label,value])=>`<button aria-pressed="${value===key}" data-url="#${id}/${key===mode?value:mode}${(key===mode?wide:value==='wide')?'/wide':''}">${label}</button>`).join('')}</div>`
 const words=(label,o)=>`<div class="words"><div class="kicker">${label} · ${esc(o.recipient)}</div><p>${esc(o.message)}</p><a href="${esc(o.url)}">Edit this plan ↗</a></div>`
 const para=(label,p)=>`<div class="kicker">${label}</div><p>${esc(p)}</p>`
 const i=ids.indexOf(id),prev=ids[(i+ids.length-1)%ids.length],next=ids[(i+1)%ids.length]
 $('story').innerHTML=`<div class="bar"><span class="kicker">${num(id)} / 09</span><select aria-label="Choose a comparison">${ids.map(k=>`<option value="${k}" ${k===id?'selected':''}>${jobs[k].title}</option>`).join('')}</select>
 <a class="open" href="${esc(phrase&&!back&&!changed?'../start.html#dinner/'+id:(back?b:changed?a:current).url)}">${phrase&&!back&&!changed?'See ad':'Try it'} ↗</a></div>
 <div class="prompt">${phrase?'<a href="../start.html#dinner/'+id+'">'+esc(phrase)+' ↗</a>':'Guest request · Can I put the green beans in your oven?'}</div>
 <h1>${esc(q)}</h1><p class="intro">${esc(back?scenario+' '+revision:changed?scenario:lead)}</p>
 <div class="choose">${controls([['Before & after','compare'],['Changed job','case'],['Reopen','return']],mode)}${controls([['Phone','phone'],['Desktop','wide']],wide?'wide':'phone')}</div>
 <div class="screens ${wide?'wide':'phone'}">${back?frame('Saved plan',a.url,true)+frame('One change',b.url):changed?frame('Starting example',current.url,true)+frame('Changed job',a.url):frame('Original oven sketch','earlier.html',true)+frame(jobs[id].title,current.url)}</div>
 <section><div class="kicker">Saved drafts · starting values for each example</div><h2>What the other person reads</h2>
 <div class="columns">${words('Changed job',a)}${words('On return',b)}</div>
 <div class="columns"><div>${para('Recipient’s pushback',waiting)}${para('Answer from the plan',answer)}</div>
 <div class="note">${para('Reopened with one change',revision)}${para('What the return reader found',reopen)}<a href="#${id}/return">Compare those plans →</a></div></div></section>
 <section><div class="kicker">First readings · AI simulations</div><h2>${esc(focus)}</h2>
 <div class="columns"><div>${para('What I caught',lead)}${para('What I expected them to look for',prediction)}</div>
 <div class="lesson">${para('Independent first impression',first)}${para('Where they stopped',read)}</div></div>
 ${para('What changed in the tool',fix)}
 <p class="hint">The readings describe trials during development. The frames run the current planner alongside the original study or another case. Edits inside a frame update its own draft.</p>
 <div class="steps"><a href="#${prev}">← ${jobs[prev].title}</a>${phrase?`<a href="../index.html#searches?${new URLSearchParams({q:phrase})}">See the search ↗</a>`:''}<a href="#${next}">${jobs[next].title} →</a></div></section>`
 $('story').querySelector('select').onchange=e=>location.hash=e.target.value
 $('story').onclick=e=>{if(e.target.dataset.url)location.hash=e.target.dataset.url}
 resize();window.scrollTo(0,0)
}
gallery();show();window.addEventListener('resize',resize);window.addEventListener('hashchange',show)
})();
