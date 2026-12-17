'use strict';
const $=id=>document.getElementById(id)
const {jobs,words,states,lanes,bands,sets,kits,inquiries}=JSON.parse($('data').textContent)
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+safe(url)+'">'+safe(title)+' ↗</a>'
const options=(obj,first)=>'<option value="">'+first+'</option>'+Object.entries(obj).map(([k,s])=>'<option value="'+safe(k)+'">'+safe(s)+'</option>').join('')
const search=(value,query)=>query.toLowerCase().trim().split(/\s+/).every(t=>value.includes(t))
const routes={
 tutorial:['Find a long tutorial','Look for a precise output buried in a sequence of menu commands. Try both the official steps and the best free alternative.','check-certificates'],
 complaint:['Trace a complaint to the file','Find the export or pasted text the person already has. Change one thing that broke their next step.','zoom-vocabulary'],
 destination:['Start at the receiving end','Read a real importer’s instructions. Make one valid example and one rejection. Verify the corrected result at the destination when possible.','my-maps-shared-pins'],
 spreadsheet:['Read a homemade spreadsheet as a brief','What is the owner counting or reconciling every week? Check whether a formula alone already answers the question.','shirt-tally'],
 classic:['Look for a lost habit','Find the exact command, default or gesture someone misses. Try the latest version. Sometimes the capability is back.','six-up-event-badges'],
 calculate:['Find a decision worth playing with','Which two inputs change the choice? Show the point where the answer flips and give the person something to take away.','pack-mix']
}
const mapById=new Map(jobs.map(j=>[j.id,j])), byTerm=new Map(), queries=new Map()
for(const row of words){
 const [q]=row
 if(!queries.has(q))queries.set(q,[])
 queries.get(q).push(row)
}
for(const j of jobs)for(const q of j.phrases||[]){
 if(!byTerm.has(q))byTerm.set(q,[])
 byTerm.get(q).push(j)
}
const fmt=n=>n.toLocaleString('en-US')
$('jobsN').textContent=jobs.length
$('termsN').textContent=fmt(queries.size)
const categories=(obj,key)=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,v+' · '+jobs.filter(j=>j[key]===k).length]))
$('lane').innerHTML=options(categories(lanes,'lane'),'All six approaches')
$('decision').innerHTML=options(categories(states,'state'),'All next actions')
$('set').innerHTML=options(Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,v.label])),'All samples')
$('band').innerHTML=options(Object.fromEntries(bands.map(b=>[b,b])),'Any monthly band')
const firstSet=Object.keys(sets)[0]
$('set').value=firstSet
function save(name,data,type='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([data],{type}))
 const a=document.createElement('a')
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function bandText(q){return [...new Set(queries.get(q).map(r=>r[2]))].join(' / ')}
const badge=b=>'<span class="band '+(b.match(/Unreported|No separate/)?'na':'')+'">'+safe(b)+'</span>'
const pill=j=>'<span class="pill '+j.state+'">'+states[j.state]+'</span>'
function note(title,s){return '<div><b class="caption">'+title+'</b>'+safe(s)+'</div>'}
const sourceLinks=j=>j.sources.map(([n,url])=>link(url,n)).join('')
function checkGraphic(j){
 const pane=(cap,val,sub)=>'<div><small>'+cap+'</small><strong>'+val+'</strong><small>'+sub+'</small></div>'
 const compare={
 'check-certificates':pane('Synthetic page 1','Mira Quill','Roster row 1 · <b class="wrong">Oren Vale</b>')+pane('Synthetic page 2','Oren Vale','Roster row 2 · <b class="wrong">Mira Quill</b>'),
 'shirt-tally':pane('3 lines with quantities','5 adult + 1 youth','6 shirts confirmed')+pane('Add one missing quantity','6 + <b class="wrong">?</b>','1 open question for the organizer'),
 'six-up-event-badges':pane('Starting slot','3 of 6','2 used labels')+pane('Guest list','500 / 500','84 pages · no missing numbers'),
 'my-maps-shared-pins':pane('Springfield · Illinois','Art + Music','One pin, two entries')+pane('Springfield · Massachusetts','History','Different region, different pin')
 }
 return compare[j.id]?'<div class="preview">'+compare[j.id]+'</div>':''
}
const instructions=[
 'Start with the person who has a browser and a file or clipboard. Find their account and the receiver’s actual requirements. Record what happened five minutes before the search.',
 'Compare the obvious Google result and a strong free specialist. Give both equivalent synthetic inputs. Save a deep link and the date, each detour and time to usable output. Independently open or import what came out.',
 'Try the most plausible silent error. Bound a small job and time reading, transforming and writing on one machine. Aim below 60 seconds with modest resources. No external API dependency. Prefer local handling. Avoid signups, ads and hunting for controls.',
 'Return a concrete recommendation and the evidence that would reverse it. Keep observations, inferences, search estimates and guesses separate. Explore the next occasion without waiting to investigate unrelated jobs.',
 'For a first-use test, give a fresh person or agent only the goal, example inputs and the released URL. Keep expected results private until afterward. Investigate actual repeat choices separately. Do not message anyone or upload personal files.'
]
function assign(seed){
 return ['# Investigate a browser task',seed,'',...instructions.map((t,i)=>(i+1)+'. '+t),'','Approaches',...Object.values(routes).map(([name,s])=>'- '+name+'. '+s)].join('\n')
}
function brief(j){
 const lines=['# '+j.title,'',j.who,'Input — '+j.input,'Useful output — '+j.output,'','What the evidence supports',j.signal,j.rival,...j.sources.map(([s,u])=>'- '+s+' · '+u)]
 if(j.check)lines.push('',j.check.kind,j.check.trial,j.check.next)
 lines.push('','Hypothesis',j.bet,'Trial — '+j.test,'Workload to test — '+j.cost,'Possible next visit — '+j.again,'Possible search wording — '+j.query)
 for(const q of j.phrases||[]) for(const r of queries.get(q)) lines.push('- '+q+' · '+r[2]+' · '+sets[r[3]].market+' · '+sets[r[3]].period)
 if(j.interpretation)lines.push(j.interpretation)
 if(kits[j.id])lines.push('Test kit — '+kits[j.id].files.join(', '))
 return lines.join('\n')+'\n\n'+assign(routes[j.lane][0]+'. '+routes[j.lane][1])
}
function show(j){
 const d=$('detail')
 if(!j){d.innerHTML='<h2>No matches in this group</h2><p class="story">Try fewer words or reset the filters.</p>';return}
 const check=j.check?'<div class="trial">'+note(j.check.kind,j.check.trial)+checkGraphic(j)+'<p><b>Next check</b> &nbsp;'+safe(j.check.next)+'</p></div>':''
 const attached=(j.phrases||[]).map(q=>'<div class="row"><button class="linked" data-term="'+safe(q)+'">'+safe(q)+' ↗</button>'+badge(bandText(q))+'</div>').join('')
 const pack=kits[j.id]
 d.innerHTML='<div class="row"><div class="tags">'+pill(j)+'<span class="mini">'+lanes[j.lane]+'</span></div><span class="mini">'+(j.check?'Direct check':j.state==='built'?'Prior study':'Source leads')+'</span></div>'+
 '<h2>'+safe(j.title)+'</h2><p class="story">'+safe(j.who)+'</p>'+
 '<div class="actions"><button id="brief" class="primary">Save agent brief ↓</button>'+(pack?'<button id="kit">Test kit · '+pack.files.length+' files ↓</button>':'')+'<button class="plain" id="copy">Copy brief</button></div>'+
 '<div class="flow">'+note('In hand',j.input)+note('Useful result',j.output)+'</div>'+
 '<div class="pair">'+note('What happened',j.signal)+note('What exists',j.rival)+'</div>'+
 '<div class="links">'+sourceLinks(j)+'</div>'+check+
 '<div class="lesson">'+note('Our hypothesis',j.bet)+'<p><b>Test it</b> &nbsp;'+safe(j.test)+'</p></div>'+
 '<div class="pair">'+note('Possible next visit',j.again)+note('Workload to test',j.cost)+'</div>'+
 (pack?'<p class="hint">The synthetic kit includes '+safe(pack.files.join(', '))+'.</p>':'')+
 '<div class="rule"><div class="caption">Possible search wording</div>'+link('https://www.google.com/search?q='+encodeURIComponent(j.query),j.query)+
 (attached?'<div class="caption" style="margin:16px 0 4px">Related searches · US monthly bands</div>'+attached+'<p class="hint">'+safe(j.interpretation||'These are clues to wording. Verify the particular task separately.')+'</p>':'<p class="hint">Suggested wording only. No measured phrase linked yet.</p>')+'</div>'
 $('brief').onclick=()=>save(j.id+'.md',brief(j))
 $('copy').onclick=async e=>{
  try{await navigator.clipboard.writeText(brief(j));e.target.textContent='Copied'}
  catch{save(j.id+'.md',brief(j));e.target.textContent='Saved instead'}
 }
 if(pack)$('kit').onclick=()=>save(j.id+'.zip',Uint8Array.from(atob(pack.bytes),c=>c.charCodeAt(0)),'application/zip')
 for(const b of d.querySelectorAll('[data-term]'))b.onclick=()=>findPhrase(b.dataset.term)
}
let list=[],current='',justKits=false
const hay=new Map(jobs.map(j=>[j.id,JSON.stringify(j).toLowerCase()]))
function cards(target){
 list=jobs.filter(j=>(!justKits||kits[j.id])&&(!$('decision').value||$('decision').value===j.state)&&(!$('lane').value||$('lane').value===j.lane)&&search(hay.get(j.id),$('find').value))
 current=list.find(j=>j.id===target)?.id||list[0]?.id||''
 $('found').textContent=list.length+' of '+jobs.length+' situations'
 $('next').disabled=list.length<2
 $('items').innerHTML=list.map(j=>'<button class="card" aria-current="'+(current===j.id)+'" data-id="'+j.id+'"><span class="row">'+pill(j)+'<span class="mini">'+lanes[j.lane]+(kits[j.id]?' · ZIP':'')+'</span></span><strong>'+safe(j.title)+'</strong></button>').join('')
 show(mapById.get(current))
}
function selectCard(id){
 current=id
 for(const b of $('items').children)b.setAttribute('aria-current',String(b.dataset.id===id))
 const b=$('items').querySelector('[aria-current=true]')
 if(b){
  const parent=$('items')
  const r=b.getBoundingClientRect(),box=parent.getBoundingClientRect()
  if(r.bottom>box.bottom)parent.scrollTop+=r.bottom-box.bottom
  if(r.top<box.top)parent.scrollTop+=r.top-box.top
  if(r.right>box.right||r.left<box.left)parent.scrollLeft+=r.left-box.left
 }
 show(mapById.get(id))
 if($('detail').getBoundingClientRect().top<0)$('detail').scrollIntoView({block:'start'})
 history.replaceState(null,'','#job/'+id)
}
$('items').onclick=e=>{const b=e.target.closest('button');if(b)selectCard(b.dataset.id)}
$('next').onclick=()=>selectCard(list[(list.findIndex(j=>j.id===current)+1)%list.length].id)
function resetJobs(){for(const k of ['find','lane','decision'])$(k).value='';justKits=false;$('showkits').setAttribute('aria-pressed','false')}
function filterJobs(){cards();history.replaceState(null,'',current?'#job/'+current:'#jobs')}
$('showkits').onclick=()=>{justKits=!justKits;$('showkits').setAttribute('aria-pressed',String(justKits));filterJobs()}
$('reset').onclick=()=>{resetJobs();filterJobs()}
$('find').oninput=filterJobs;$('decision').onchange=filterJobs;$('lane').onchange=filterJobs
const categoriesOfPhrase={
 long:s=>s.split(' ').length>=5,
 instruction:s=>/\b(how|instructions|step by step|formula|tutorial|vba|macro)\b/.test(s),
 sequence:s=>/\b(merge|per|multiple|batch|bulk|split|each|one|separate|combine|many)\b/.test(s),
 limits:s=>/\b(under|without|named|limit|less than|fit|with|starting|keep|only|by column|from|into|\d+ ?[km]b)\b/.test(s),
 money:s=>/\b(calc|calculator|calculate|compare|cost|how much|how many|price|break even|ratio)\b/.test(s),
 paper:s=>/\b(template|print|printing|printable|label|labels|sheet|pages)\b/.test(s),
 studied:s=>byTerm.has(s),open:s=>!byTerm.has(s)
}
const pageSize=35
let filtered=[],p=0
function searchData(){
 const source=$('set').value,kind=$('slice').value,b=$('band').value,words=$('words').value
 const data=new Map()
 for(const [q,rows] of queries){
  if(kind&&!categoriesOfPhrase[kind](q)||!search(q,words))continue
  const matches=rows.filter(r=>(!source||r[3]===source)&&(!b||b===r[2]))
  if(matches.length)data.set(q,matches)
 }
 filtered=[...data]
 p=0
 $('num').textContent=fmt(filtered.length)+(filtered.length===1?' distinct phrase':' distinct phrases')
 $('scope').textContent=source?sets[source].market+' · '+sets[source].period:'All samples · see research guide for periods'
 $('search-note').textContent=(source?sets[source].desc:'Phrases are deduplicated by wording. A term can appear in more than one sample.')+' Google may group close variants. Do not add the bands.'
 $('exportList').disabled=!filtered.length
 showPage()
}
function showPage(){
 let head='<div class="phrase"><b>Search phrase</b><b>US monthly</b><b>Discovery group</b><b>Next step</b></div>'
 const body=filtered.slice(p*pageSize,p*pageSize+pageSize).map(([q,rows],i)=>{
  const found=byTerm.get(q)
  const action=found?found.map(j=>'<a href="#job/'+j.id+'">'+safe(j.title)+'</a>').join(' · '):'<button data-i="'+(p*pageSize+i)+'" class="sm">Save inquiry ↓</button>'
  return '<div class="phrase"><strong>'+link('https://www.google.com/search?q='+encodeURIComponent(q),q)+'</strong><div>'+[...new Set(rows.map(r=>r[2]))].map(badge).join(' ')+'</div><small>'+safe([...new Set(rows.map(r=>r[1]))].join(' • '))+'</small><div>'+action+'</div></div>'
 }).join('')
 $('termList').innerHTML=head+(body||'<p class="story">No phrase in this selection. Try all samples or fewer words.</p>')
 $('pagen').textContent=filtered.length?'Page '+(p+1)+' of '+Math.ceil(filtered.length/pageSize):'No results'
 $('prev').disabled=p===0;$('more').disabled=(p+1)*pageSize>=filtered.length
}
$('termList').onclick=e=>{
 const b=e.target.closest('[data-i]');if(!b)return
 const [q,rows]=filtered[Number(b.dataset.i)]
 save('investigate-'+q.replace(/[^a-z0-9]+/g,'-').slice(0,72)+'.md',assign('Search wording — '+q+'\n'+rows.map(r=>[r[2],sets[r[3]].label,sets[r[3]].market,sets[r[3]].period].join(' · ')).join('\n')+'\nThis is a lead. Find out which words change what someone actually needs, and check a different interpretation.'))
}
for(const [id,d] of [['prev',-1],['more',1]])$(id).onclick=()=>{p+=d;showPage();$('searches').scrollIntoView({block:'start'})}
const csvCell=x=>'"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+x.replaceAll('"','""')+'"'
$('exportList').onclick=()=>{
 const rows=[['Phrase','Group','US monthly band','Sample','Period','Setting','Linked jobs']]
 for(const [q,list] of filtered)for(const [,group,b,set] of list)rows.push([q,group,b,sets[set].label,sets[set].period,sets[set].market,(byTerm.get(q)||[]).map(j=>j.id).join(' ')])
 save('keyword-evidence.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
function fields(q='',set=''){for(const k of ['slice','band'])$(k).value='';$('set').value=set;$('words').value=q}
function findPhrase(q){fields(q);if(location.hash==='#searches')searchData();else location.hash='searches'}
$('words').oninput=searchData
for(const id of ['set','slice','band'])$(id).onchange=searchData
$('rreset').onclick=()=>{fields();searchData()}
$('ideas').innerHTML=['separate sheets','one sheet','how many','starting','printable','split','calculator'].map(s=>'<button>'+s+'</button>').join('')
$('ideas').onclick=e=>{if(e.target.matches('button'))findPhrase(e.target.textContent)}
let round=0
const rounds=Math.max(...Object.values(inquiries).map(g=>g.length))
function drawRound(){
 const files=[]
 $('roundLabel').textContent='Round '+(round+1)+' of '+rounds+' · These are open questions. The linked examples show the kind of evidence to find.'
 $('routes').innerHTML=Object.entries(routes).map(([k,[method,tip,id]])=>{
  const [title,q,prompt]=inquiries[k][round%inquiries[k].length]
  const lead=q?'Phrase to explore — '+q+' · '+bandText(q)+' US monthly, including possible close variants.':'Start from a person’s account of a specific lost action. No measured search term attached.'
  const plan=[title,lead,prompt,method+'. '+tip,'Save direct source links and dates, a concrete first-use test and the best reason not to build. Report to the person who gave you this brief.'].join('\n')
  files.push([k,plan])
  return '<div><span class="caption">'+lanes[k]+'</span><h3>'+safe(title)+'</h3><p>'+safe(prompt)+'</p>'+
   (q?'<div class="row"><button class="linked" data-term="'+safe(q)+'">'+safe(q)+' ↗</button>'+badge(bandText(q))+'</div>':'<small>Find an account of a lost action first.</small>')+
   '<div class="links"><button class="sm" data-save="'+k+'">Save brief ↓</button><a href="#job/'+id+'">Example ↗</a></div></div>'
 }).join('')
 $('routes').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.term)return findPhrase(b.dataset.term)
  const [k,plan]=files.find(f=>f[0]===b.dataset.save)
  save(k+'-round-'+(round+1)+'.md',assign(plan))
 }
 $('scout').onclick=()=>save('six-inquiries-'+(round+1)+'.md',assign(files.map(([k,plan])=>'## '+lanes[k]+'\n'+plan).join('\n\n')))
}
$('rotate').onclick=()=>{round=(round+1)%rounds;drawRound()}
drawRound()
$('sets').innerHTML=Object.entries(sets).map(([k,s])=>'<div class="researchSet"><h3>'+safe(s.label)+' · '+fmt(words.filter(r=>r[3]===k).length)+'</h3><p>'+safe(s.desc)+'</p><p class="hint">'+safe([s.market,s.period,'Collected '+s.collected].join(' · '))+'</p></div>').join('')
function route(){
 const [key,id]=location.hash.slice(1).split('/')
 const tab=['method','searches'].includes(key)?key:'jobs'
 for(const s of ['jobs','searches','method'])$(s).hidden=tab!==s
 for(const b of document.querySelectorAll('[data-page]'))b.classList.toggle('active',b.dataset.page===tab)
 if(tab==='jobs'){
  if(id)resetJobs()
  cards(id||current)
  if(id&&mapById.has(id))selectCard(id)
 }
 if(tab==='searches')searchData()
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',route)
route()
