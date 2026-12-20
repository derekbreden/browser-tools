'use strict'
function proof(f,r,n){
 const key=f.id+'/'+r.id, root='#flow/'+key
 const designs=Object.entries(r.views), examples=scenes(r)
 const index=examples[+n]?+n:0
 const routes=examples[index][2]
 const second=r.entry||1
 const observation=r.brief.observations?.[0]
 const queryOptions=round.families.flatMap(g=>g.rows.filter(v=>v.brief).map(v=>opt(g.id+'/'+v.id,v.words,v===r))).join('')
 const panel=(i,heading)=>`<section class="pane">
   <div class="frame-top"><b>${heading}</b>${i===0?`<a href="#${key}/page/0${index?'/'+index:''}">Open ↗</a>`:
    `<select id="other" aria-label="Alternative">${designs.map(([name],i)=>i?opt(i,name,i===second):'').join('')}</select>`}</div>
   <div class="viewport"><iframe title="${esc(designs[i][0])}" src="${esc(routes[i])}"></iframe></div>
  </section>`
 document.body.className='stage'
 const initialEntrance=(r.serpVisits||r.visits)[designs.length>1?second:0]
 let useSerp=Boolean(r.serpVisits)
 main.innerHTML=`<div class="bar proofbar">
 <div class="tools"><a href="${root}">← Search map</a><select aria-label="Search to review" id="review-query">${queryOptions}</select></div>
 <div class="controls">${examples.length>1?`<select aria-label="Example" id="example">${examples.map(([name],i)=>opt(i,name,i===index)).join('')}</select>`:''}
 ${(r.connections||[]).map(c=>`<a href="${esc(c.study)}">Both searches ↗</a>`).join('')}
 <a href="${root}/case">Decision notes</a><a href="${root}/method">${round.method.length} stages →</a></div></div>
 <div class="bench compare proof">
 <section class="pane">
 <div class="frame-top"><b>01 &nbsp; ${useSerp?'Competing SERP':'Their search & ad'}</b><div class="serp-actions">${r.serpVisits?'<button id="toggle-serp">Isolated ad</button>':''}<button id="reset">${useSerp?'Reset ↺':'Show ad ↺'}</button></div></div>
 <div class="cut"><iframe id="result" title="Proposed ad" src="${esc(initialEntrance)}"></iframe></div>
 <div class="reasoning"><small>${observation?'First reading · '+esc(observation[0]):'Expected on arrival'}</small>
 <p>${esc(observation?.[1]||r.brief?.promise||r.challenge||'')}</p>
 <small>${index?'Changed case':'Next test'}</small>
 <p>${esc(index?examples[index][1]:(r.brief?.next||''))}</p>
 ${link(initialEntrance,useSerp?'Start a competing-SERP visit':'Start a clean visit')}</div></section>
 ${panel(0,'02 &nbsp; Checkpoint')}
 ${designs.length>1?panel(second,'03 &nbsp; Alternative'):`<section class="pane"><div class="frame-top"><b>03 &nbsp; Read the opening</b></div>
 <div class="reasoning"><ol>${(r.brief?.scan||[]).map(v=>'<li>'+esc(v)+'</li>').join('')}</ol><p>${esc(r.brief?.change||'')}</p><a href="#round/${key}/2">Commission alternatives →</a></div></section>`}
 </div>`
 $('review-query').onchange=()=>location.hash='flow/'+$('review-query').value+'/proof'
 if($('example'))$('example').onchange=()=>location.hash=root+'/proof/'+$('example').value
 const reset=()=>{
  const list=useSerp&&r.serpVisits?r.serpVisits:r.visits
  const path=list[+($('other')?.value||0)]
  $('result').src=path
  const anchor=main.querySelector('.reasoning a')
  anchor.href=path
  anchor.textContent=(useSerp?'Start a competing-SERP visit':'Start a clean visit')+' ↗'
 }
 $('reset').onclick=reset
 if($('toggle-serp'))$('toggle-serp').onclick=()=>{
  useSerp=!useSerp
  $('toggle-serp').textContent=useSerp?'Isolated ad':'Competing SERP'
  $('reset').textContent=useSerp?'Reset ↺':'Show ad ↺'
  main.querySelector('.pane:first-child .frame-top b').innerHTML='01 &nbsp; '+(useSerp?'Competing SERP':'Their search & ad')
  reset()
 }
 if($('other'))$('other').onchange=()=>{
  const i=+$('other').value
  const frame=main.querySelector('.pane:last-child iframe')
  frame.title=designs[i][0]
  frame.src=routes[i]
  reset()
 }
 fit()
}
