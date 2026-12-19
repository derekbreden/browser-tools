'use strict'

function provenance(t,words){
 return t.sources[words].map(s=>[s.source,s.date,s.market,s.band].filter(Boolean).map(esc).join(' · ')).join('<br>')
}
function flow(id,route,part,number){
 const themes=round.families.filter(f=>f.theme)
 const f=themes.find(g=>g.id===id)||themes.find(g=>g.id==='dinner')||themes[0]
 if(!f)return directory()
 const t=f.theme, rows=f.rows.filter(x=>x.brief)
 const r=rows.find(x=>x.id===route)||rows.find(x=>x.id===f.first)||rows[0]
 const key=f.id+'/'+r.id, root='#flow/'+key
 const nav=`<div class="row selector"><div class="choices">${themes.map(g=>
   `<a href="#flow/${g.id}" aria-current="${g===f}">${esc(g.title)} <span>${Object.keys(g.theme.sources).length}</span></a>`).join('')}</div>
 <a class="how" href="${part==='method'?root:root+'/method'}">${part==='method'?'See the search map':'Follow all '+round.method.length+' steps'} →</a></div>`
 document.title=(part?r.words:t.title)+' · Search to landing'
 if(part==='method')return method(f,r,nav,Number(number)||0)
 if(part==='case')return termCase(f,r,nav)
 if(part==='proof')return proof(f,r,number)
 const groups=Object.entries(t.groups)
 const left=Object.entries(t.outside)
 const total=Object.keys(t.sources).length
 const lanes=groups.map(([name,why])=>[name,why,rows.filter(x=>x.brief.group===name)])
 main.innerHTML=`<div class="wrap study">${nav}
 <div class="map">
 <section><small>01 &nbsp; Research</small><h2>${Object.keys(t.sources).length} searches</h2><p>${esc(t.scope)}</p>
 <button class="under" data-jump="sample">See the sources ↓</button></section>
 <svg class="lines" viewBox="0 0 65 144" aria-hidden="true">${repeat(total,i=>'<path d="M1 '+((i+0.5)*144/total)+'C33 '+((i+0.5)*144/total)+' 30 72 64 72"/>')}</svg>
 <section class="theme">${art(f.id)}<small>02 &nbsp; One theme</small><h2>${esc(t.title)}</h2></section>
 <svg class="lines" viewBox="0 0 65 144" aria-hidden="true">${repeat(lanes.length,i=>'<path d="M1 72C33 72 30 '+((i+0.5)*144/lanes.length)+' 64 '+((i+0.5)*144/lanes.length)+'"/>')}</svg>
 <section><small>03 &nbsp; Separate decisions</small><h2>${rows.length} ad journeys</h2>
 <ul>${lanes.map(([name,,list])=>`<li>${esc(name)} <b>${list.length}</b></li>`).join('')}</ul>
 ${left.length?`<button class="under" data-jump="outside">${left.length} set aside · See why ↓</button>`:''}</section>
 </div>
 <details class="reason"><summary>Why these belong together &nbsp;·&nbsp; Where to split</summary>
 <div class="columns"><p>${esc(t.shared)}</p><p>${esc(t.split)}</p><p>${esc(t.rival)}</p></div></details>
 <div class="row start"><h2>Take a search through its ad<span class="red">.</span></h2><a href="${root}/proof">See “${esc(r.words)}” side by side →</a></div>
 ${(r.connections||[]).map(c=>link(c.study,'Follow the decision between tools')).join(' ')}
 <div class="lanes" style="--count:${Math.min(4,lanes.length)}">${lanes.map(([name,why,list])=>`<section>
 <h3>${esc(name)}</h3><p>${esc(why)}</p>
 ${list.map(x=>`<div class="phrase${x===r?' featured':''}"><a href="${esc(x.visits[x.entry])}" target="_blank" rel="noopener">${esc(x.words)} <span>↗</span></a>
 <a href="#flow/${f.id}/${x.id}/case">Trace the decision →</a></div>`).join('')}</section>`).join('')}</div>
 <p class="hint">Each search opens a proposed result in a clean tab. Click the headline to reach its page. The decision notes stay here.</p>
 <details id="outside"><summary>Why ${left.length} searches are set aside</summary>${left.map(([q,[action,reason]])=>`<div class="line"><strong>${esc(q)}</strong><div><small>${esc(action)}</small> &nbsp; ${esc(reason)}</div></div>`).join('')}</details>
 <details id="sample"><summary>All source observations · ${Object.keys(t.sources).length} exact searches</summary>
 <p class="hint">This is a selected sample. Suggestions give us language. They leave intent and demand open.</p>
 ${Object.keys(t.sources).map(q=>`<div class="line"><b>${esc(q)}</b><div>${provenance(t,q)}</div></div>`).join('')}</details>
 <footer>${link(f.source,'Family research')}<a href="#work/${f.id}">All starting points →</a></footer></div>`
 main.querySelectorAll('[data-jump]').forEach(btn=>btn.onclick=()=>{
   const destination=$(btn.dataset.jump)
   destination.open=true
   destination.scrollIntoView()
   destination.querySelector('summary').focus({preventScroll:true})
 })
}

function journey(f,r){
 const rows=f.rows.filter(x=>x.brief)
 return `<div class="row where"><a href="#flow/${f.id}/${r.id}">← ${esc(f.title)} map</a>
 <select id="which" aria-label="Exact search">${rows.map(x=>opt(x.id,x.words,x===r)).join('')}</select></div>`
}
function serpPreview(r,versions){
 if(!r.serp)return ''
 const s=r.serp
 const mismatch=s.capturedQuery&&s.capturedQuery.toLowerCase()!==r.words.toLowerCase()
 const note=[s.device==='desktop'?'Desktop':'Phone',s.capturedAt.slice(0,10)+' UTC',s.source].filter(Boolean).join(' · ')
 return `<div class="take serp-box"><small>Competing Google results · ${esc(note)}</small>
 ${s.note?`<p class="hint">${esc(s.note)}</p>`:mismatch?`<p class="hint">Captured on sibling wording “${esc(s.capturedQuery)}”. Recapture on “${esc(r.words)}” before live spend.</p>`:''}
 <div class="visits">${versions.map((name,i)=>link(r.serpVisits[i],'Competing SERP · '+name)).join('')}</div>
 <ol class="serp-list">${s.list.slice(0,6).map(item=>`<li class="${item.proposed?'proposed':''}">
 <span class="rank">#${item.position}</span>
 <div><div class="meta">${item.sponsored?'<b>Sponsored</b> ':''}${esc(item.host)}</div>
 <strong>${esc(item.title)}</strong>${item.description?`<p>${esc(item.description)}</p>`:''}</div></li>`).join('')}</ol></div>`
}
function blindVisitSummary(r){
 if(!r.blindVisits?.length)return ''
 return `<div class="take"><small>Recorded blind SERP visits</small><div class="columns">${r.blindVisits.map(v=>`<section>
 <h3>${esc(v.person||'Reader')} · ${esc(v.earliestStop?.summary||v.outcome||'Recorded')}</h3>
 <p>${esc(v.result||v.doubt||'')}</p>
 <p class="hint">${esc([v.device,v.verdict,v.selected?'Clicked #'+v.selected.position+' ('+v.selected.host+')':''].filter(Boolean).join(' · '))}</p>
 </section>`).join('')}</div></div>`
}
function termCase(f,r,nav){
 const b=r.brief, t=f.theme, key=f.id+'/'+r.id,versions=Object.keys(r.views)
 const deviceTag=r.device==='desktop'?' · Desktop-first':r.device==='phone'?' · Phone-first':''
 main.innerHTML=`<div class="wrap study">${nav}${journey(f,r)}
 <div class="casehead"><small>${esc(b.group)}${deviceTag} · Team notes</small><h1>${esc(r.words)}</h1>
 <div class="row"><p>${provenance(t,r.words)}</p><a href="#flow/${key}/proof">See ad and opening together →</a></div></div>
 <div class="split">
 <section><small>Read the proposed result</small><div class="ad"><article><b>Sponsored</b>${esc(f.brand)}
 <div class="host">${esc(f.host)} › ${esc(r.ad[2].replaceAll('/',' › '))}</div>
 <a href="#${key}/page/${r.entry}">${esc(r.ad[0])}</a><p>${esc(r.ad[1])}</p></article></div>
 <small>Give a new reader only this visit</small>
 <div class="visits">${versions.map((name,i)=>link(r.visits[i],name)).join('')}${r.serpVisits?versions.map((name,i)=>link(r.serpVisits[i],'SERP · '+name)).join(''):''}</div>
 <a class="cta" href="#round/${key}/3">Prepare independent visits →</a></section>
 <section><small>What we think they need</small><h3>${esc(b.need)}</h3><p>${esc(b.alternative)}</p>
 <small>What the click owes them</small><p>${esc(b.promise)}</p>
 <small>Try the neighbor’s ad</small><p>${esc(b.swap)}</p></section></div>
 ${serpPreview(r,versions)}
 ${blindVisitSummary(r)}
 <div class="split read">
 <section><small>Read the checkpoint in sight order</small><ol>${b.scan.map(v=>'<li>'+esc(v)+'</li>').join('')}</ol></section>
 <section><small>Make a consequential change</small><p>${esc(b.change)}</p>
 <small>Hand it off and return</small><p>${esc(b.leave)}</p></section></div>
 ${b.observations?.length?`<div class="take"><small>What happened on the visit</small>
 <div class="columns">${b.observations.map(([label, finding])=>`<section><h3>${esc(label)}</h3><p>${esc(finding)}</p></section>`).join('')}</div></div>`:''}
 ${(r.connections||[]).map(c=>`<section class="take"><small>Another search in this decision</small><h3>${link(c.visit,esc(c.words))}</h3><p>${esc(c.carry)}</p>${link(c.study,'Try the trip both ways')} &nbsp; <a href="#flow/${c.key}/case">Read the other decision →</a></section>`).join('')}
 <div class="split read"><section><small>Next test</small><p>${esc(b.next)}</p>
 <a href="#flow/${key}/method/5">Run the visit step by step →</a></section>
 <section><small>${r.trial?'Design judgment':'Open design question'}</small><p>${esc(r.trial?.decision||r.challenge)}</p>
 ${r.trial?`<a class="cta" href="#${key}/compare/0">Compare ${versions.length} working designs →</a>`:`<a href="#round/${key}/2">Commission alternatives →</a>`}</section></div>
 <p class="hint">These are team interpretations and proposed tests. Record the unprompted visit separately. No release decision is implied.</p>
 <details id="record"><summary>Record a visit and export the decision</summary>${recordForm(r)}</details>
 <footer>${link(r.connections?.[0]?.study||r.trial?.evidence||r.evidence,'Study and evidence')}<a href="#flow/${key}/method">Full procedure →</a></footer></div>`
 $('which').onchange=()=>location.hash='flow/'+f.id+'/'+$('which').value+'/case'
 bindRecord(f,r)
}

function method(f,r,nav,index){
 const b=r.brief,t=f.theme,key=f.id+'/'+r.id, root='#flow/'+key
 const n=round.method[index]?index:0, [title,owner,work,decision]=round.method[n]
 const cases=[t.scope,t.shared,t.split,r.ad[0]+' · '+r.ad[1],b.promise,b.need,b.scan.join(' '),b.change+' '+b.leave,
 r.trial?.preserve||r.challenge,r.trial?.question||b.alternative,b.swap,b.next,r.trial?.decision||b.leave,t.rival]
 for(const c of r.connections||[])cases[7]+=' Test the trip through “'+c.words+'”. '+c.carry
 const role=[0,0,0,0,2,3,3,3,1,2,4,2,4,5][n]
 main.innerHTML=`<div class="wrap study">${nav}${journey(f,r)}
 <select aria-label="Procedure step" id="phase">${round.method.map(([heading],i)=>opt(i,heading,n===i)).join('')}</select>
 <div class="steps method"><nav>${round.method.map(([heading],i)=>`<a aria-current="${i===n}" href="${root}/method/${i}">${esc(heading)}</a>`).join('')}</nav>
 <section class="sheet"><small>${esc(owner)}</small><h2>${esc(title.split(' · ')[1])}</h2><p>${esc(work)}</p>
 <small>Decision and handoff</small><p>${esc(decision)}</p>
 <div class="brief"><small>${esc(r.words)}</small><p>${esc(cases[n])}</p>
 <a href="${root}/case">Trace the decision →</a> &nbsp; <a href="#round/${key}/${role}">${n===5?'Prepare clean visits':'Team assignments'} →</a></div>
 ${n===5?'':'<button id="commission-step">Copy this step for the team</button>'}
 <footer>${link(r.visits[r.entry],'Clean ad visit')}<a href="${n+1<round.method.length?root+'/method/'+(n+1):root}">${esc(round.method[n+1]?.[0]||'Return to the map')} →</a></footer></section></div></div>`
 if($('commission-step'))$('commission-step').onclick=async()=>{
   const items=[title,owner,'Search · '+r.words]
   if(n>=3)items.push([f.brand,f.host,r.ad[2],...r.ad.slice(0,2)].join(' · '))
   if(n!==9)items.push(cases[n],new URL(n<3?f.source:r.visits[r.entry],location.href).href)
   else items.push(b.need,b.promise,'Use the same facts and outcome. Start with no existing screens.')
   if(n===7)for(const c of r.connections||[])items.push(new URL(c.visit,location.href).href)
   items.push(work,decision,'Only the main agent spawns subagents. Report directly to the main agent.')
   const text=items.join('\n\n')
   try{await navigator.clipboard.writeText(text);$('commission-step').textContent='Copied'}
   catch{notes.querySelector('div').innerHTML='<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(text)+'</p>';notes.showModal();getSelection().selectAllChildren(notes.querySelector('div'))}
 }
 $('phase').onchange=()=>location.hash=root+'/method/'+$('phase').value
 $('which').onchange=()=>location.hash='flow/'+f.id+'/'+$('which').value+'/method/'+n
}
