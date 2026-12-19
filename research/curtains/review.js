(() => {
if(!location.hash){location.replace('../start.html#curtains');return}
  const {jobs,signature,escape:esc}=window.Curtains, data=window.curtainCases, notes=window.curtainNotes
  const ids=Object.keys(data), $=id=>document.getElementById(id)
  const n=id=>String(1+ids.indexOf(id)).padStart(2,'0')
  let wide=false,mode=0
  const options=(k,items,selected)=>`<div class="filters">${items.map((x,i)=>`<button data-opt="${k}" value="${i}" aria-pressed="${i===selected}">${x}</button>`).join('')}</div>`
  function caseAt(id,level){
    const job=jobs.get(id)
    const [label,base,revision]=data[id]
    const changes=level===2?{...base,...revision}:level===1?base:{}
    const values={...job.defaults,...changes}
    const entered=Object.keys(changes)
    return {...job.render(values,new Set(entered)),url:'index.html#'+signature(id,values,entered),name:job.title,label}
  }
  function gallery(){
    $('gallery').innerHTML=`<div class="kicker">20 searches &nbsp; / &nbsp; 12 working comparisons</div>
     <h1>What would you do at the window?</h1>
     <p class="intro">Choose a question. Try the first sketch beside the working planner, change the job and see what the other person receives.</p>
     <div class="cards">${ids.map(id=>{
        const item=caseAt(id,1), note=notes[id]
        const svg=[...item.visual.matchAll(/<svg[\s\S]*?<\/svg>/g)].slice(0,['color','width'].includes(id)?2:1).map(m=>m[0].replaceAll('id="','id="'+id+'-').replaceAll('url(#','url(#'+id+'-')).join('')
        return `<a href="#${id}"><div class="art" aria-hidden="true">${svg}</div><div class="caption"><span class="kicker">${n(id)} / ${item.name} ↗</span><h3>${note[0]}</h3><small>${note[1]}</small></div></a>`
     }).join('')}</div>`
  }
  function frame(label,url,earlier=false){
    return `<div class="${earlier?'first':'final'}"><div class="frame-title"><span>${label}</span><a href="${esc(url)}" target="_blank" rel="noopener">Open full size ↗</a></div><div class="viewport"><iframe title="${label}" width="${wide?1216:390}" height="${wide?850:844}" src="${esc(url)}"></iframe></div></div>`
  }
  function scale(){
    for(const iframe of document.querySelectorAll('iframe')){
      const parent=iframe.parentNode
      const scale=parent.clientWidth/Number(iframe.width)
      iframe.style.transform='scale('+scale+')'
      parent.style.height=(scale*Number(iframe.height)+2)+'px'
    }
  }
  const excerpt=(k,t)=>`<div class="kicker">${k}</div><p>${t}</p>`
  function show(){
    const [id,type,screen]=location.hash.slice(1).split('/')
    if(id==='method'){$('method').scrollIntoView();return}
    const found=ids.includes(id)
    $('gallery').hidden=found;$('story').hidden=!found
    window.scrollTo(0,0)
    if(!found){$('story').replaceChildren();return}
    const spec=jobs.get(id), pos=ids.indexOf(id), previous=ids[(pos+11)%12], next=ids[(pos+1)%12]
    mode=type==='case'?1:type==='return'?2:0
    wide=screen==='wide'
    const [title,short,lead,predicted,first,read,search,changed,trial,waiting,answer,again]=notes[id]
    const plan=caseAt(id,1), reopen=caseAt(id,2), chosen=mode===2?reopen:plan
    const [before,after,revisedTitle]=window.curtainRevisions[id]
    const entry=['rod','measure','size','width'].includes(id)?[' · 45″ trim',' · 64″ trim']:id==='hem'?[' · 12 panels',' · 4 panels']:['','']
    const links=Object.entries(window.curtainSearches).filter(([k])=>k.split('-')[0]===id)
    const steps=`<div class="steps"><a href="#${previous}">← ${jobs.get(previous).title}</a><a href="#${next}">${jobs.get(next).title} →</a></div>`
    $('story').innerHTML=`<div class="bar"><span class="kicker">${n(id)} of 12</span>
    <select aria-label="Choose another comparison">${ids.map(k=>`<option ${k===id?'selected':''} value="${k}">${jobs.get(k).title}</option>`).join('')}</select>
    <a href="${mode===0?'../start.html#curtains/'+id:esc(chosen.url)}" class="open">${mode===0?'See ad':'Try it'} ↗</a></div>
    <h1>${spec.question}</h1><p class="intro">${mode===2?again:mode===1?short:changed}</p>
    <div class="choose">${options('mode',['Before & after','Changed job','Reopen'],mode)}${options('screen',['Phone','Desktop'],Number(wide))}</div>
    <div class="screens ${wide?'wide':'phone'} ${mode===1?'single':''}">${mode===0?frame('First sketch'+entry[0],'earlier.html#'+id,true)+frame('Current planner'+entry[1],'index.html#'+id):mode===1?frame(plan.label,plan.url):frame(before,plan.url,true)+frame(after,reopen.url)}</div>
    <section><div class="kicker">The first reading · AI simulation</div><h2>${title}</h2>
    <div class="columns">
    <div>${excerpt('What I caught',lead)}
    <details class="hypothesis"><summary>What I expected them to look for</summary><p>${predicted}</p></details>
    ${excerpt('What other AI readers caught',trial)}</div>
    <div class="lesson"><div class="kicker">Before touching the planner</div><blockquote>“${first}”</blockquote><p>${read}</p>${excerpt('Proposed next search',search)}</div></div>
    </section>
    <section><div class="kicker">Saved draft · ${esc(chosen.headline)}</div><h2>${mode===2?revisedTitle:plan.label}</h2>
    <div class="columns">
    <div><p id="messageCard">${esc(chosen.message)}</p><a href="${esc(chosen.url)}" target="_blank" rel="noopener">Edit ${mode===2?'the reopened':'this'} plan ↗</a></div>
    <div>${mode===2?excerpt('One change',before+' → '+after)+excerpt('Result',esc(plan.headline)+' → '+esc(reopen.headline))+'<a href="#'+id+'/case">See the original recipient’s question ↗</a>':excerpt('Simulated recipient’s question',waiting)+excerpt('What changes the answer',answer)+'<p class="hint">The AI reader saw the draft under review. The saved draft uses the current calculation.</p>'}</div>
    </div>
    </section>
    <section>${mode===2?excerpt('What to look for',changed):excerpt('Reopening with one change',again)}
    <div class="facts"><a href="#${id}/case">${esc(plan.headline)} ↗</a><a href="#${id}/return">${esc(reopen.headline)} ↗</a></div></section>
    <section><div class="kicker">Search wording · click to try</div><div class="traces">${links.map(([key,q])=>`<a href="../start.html#curtains/${key}">${esc(q)} ↗</a>`).join('')}</div>${steps}</section>`
    const view=$('story').querySelector('select')
    view.onchange=()=>location.hash=view.value
    $('story').onclick=e=>{
      if(!e.target.dataset.opt)return
      if(e.target.dataset.opt==='mode')mode=+e.target.value
      else wide=!!+e.target.value
      location.hash=id+'/'+['compare','case','return'][mode]+(wide?'/wide':'')
    }
    scale()
  }
  gallery()
  window.addEventListener('resize',scale)
  window.addEventListener('hashchange',show)
  show()
})()
