'use strict';
/* study pictures */
/* curtain openings */
/* dinner openings */
/* album openings */
const albumPaths=new Map(Object.entries(window.albumSearches).map(([key,q])=>[q,key]))
const dinnerPaths=new Map(Object.entries(window.dinnerSearches).map(([key,q])=>[q,key]))
const curtainPaths=new Map(Object.entries(window.curtainSearches).map(([key,q])=>[q,key]))
const $=id=>document.getElementById(id)
const {jobs,discoveries,words,states,lanes,bands,sets,kits,inquiries,openings,families,repeats,pricingNames,pricingLabels}=JSON.parse($('data').textContent)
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
const labels=Object.fromEntries(Object.entries(sets).sort(([,a],[,b])=>Number(!!b.suggestions)-Number(!!a.suggestions)).map(([k,v])=>[k,v.label]))
$('set').innerHTML=options(labels,'All samples')
$('band').innerHTML=options(Object.fromEntries(bands.map(b=>[b,b])),'Any monthly band')
function save(name,data,type='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([data],{type}))
 const a=document.createElement('a')
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function bandText(q){return [...new Set(queries.get(q).map(r=>r[2]).filter(Boolean))].join(' / ')}
const badge=b=>'<span class="band '+(b.match(/Unreported|No separate/)?'na':'')+'">'+safe(b)+'</span>'
const pill=j=>'<span class="pill '+j.state+'">'+states[j.state]+'</span>'
function note(title,s){return '<div><b class="caption">'+title+'</b>'+safe(s)+'</div>'}
const sourceLinks=j=>j.sources.map(([n,url])=>link(url,n)).join('')
function checkGraphic(j){
 const pane=(cap,val,sub)=>'<div><small>'+cap+'</small><strong>'+val+'</strong><small>'+sub+'</small></div>'
 if(j.check.comparison)return '<div class="preview">'+j.check.comparison.map(row=>pane(...row.map(safe))).join('')+'</div>'
 const compare={
 'blanket-rounds':pane('Same length · 34 g left','33.00 g','Three rounds fit with 10% extra')+pane('Growing rounds · 34 g left','35.64 g','Short by <b class="wrong">1.64 g</b> with 10% extra'),
 'calendar-last-day':pane('Last open date','March 8','Seven days starting March 2')+pane('End date in the ICS','March 9','First day outside the fair'),
 'holiday-draw-slips':pane('5 names · 3 housemates','0 draws','Three people, only two eligible recipients')+pane('6 names · 3 housemates','12 draws','With two-person swaps turned off'),
 'check-certificates':pane('Synthetic page 1','Mira Quill','Roster row 1 · <b class="wrong">Oren Vale</b>')+pane('Synthetic page 2','Oren Vale','Roster row 2 · <b class="wrong">Mira Quill</b>'),
 'shirt-tally':pane('3 lines with quantities','5 adult + 1 youth','6 shirts confirmed')+pane('Add one missing quantity','6 + <b class="wrong">?</b>','1 open question for the organizer'),
 'six-up-event-badges':pane('Starting slot','3 of 6','2 used labels')+pane('Guest list','500 / 500','84 pages · no missing numbers'),
 'my-maps-shared-pins':pane('Springfield · Illinois','Art + Music','One pin, two entries')+pane('Springfield · Massachusetts','History','Different region, different pin')
 }
 return compare[j.id]?'<div class="preview">'+compare[j.id]+'</div>':''
}
const instructions=[
 'Explore the wider activity first. Look across question openings, find what happens next and see who else needs the result. Sketch different approaches and show a worked example of the one worth trying. Keep the strongest reason to choose an existing solution.',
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
 if(j.searchesTried?.length)lines.push('','Searches tried',...j.searchesTried.map(q=>'- '+q))
 if(j.check)lines.push('',j.check.kind,j.check.trial,j.check.next)
 lines.push('','Hypothesis',j.bet,'Trial — '+j.test,'Workload to test — '+j.cost,'Possible next visit — '+j.again,'Possible search wording — '+j.query)
 for(const q of j.phrases||[]) for(const r of queries.get(q)) lines.push('- '+q+' · '+evidence(r))
 if(j.interpretation)lines.push(j.interpretation)
 if(kits[j.id])lines.push('Test kit — '+kits[j.id].files.join(', '))
 return lines.join('\n')+'\n\n'+assign(routes[j.lane][0]+'. '+routes[j.lane][1])
}
function show(j){
 const d=$('detail')
 if(!j){d.innerHTML='<h2>No matches in this group</h2><p class="story">Try fewer words or reset the filters.</p>';return}
 const check=j.check?'<div class="trial">'+note(j.check.kind,j.check.trial)+checkGraphic(j)+'<p><b>Next check</b> &nbsp;'+safe(j.check.next)+'</p></div>':''
 const attached=(j.phrases||[]).map(q=>'<div class="row"><button class="linked" data-term="'+safe(q)+'">'+safe(q)+' ↗</button>'+badge(bandText(q)||'Suggestion')+'</div>').join('')
 const pack=kits[j.id]
 d.innerHTML='<div class="row"><div class="tags">'+pill(j)+'<span class="mini">'+lanes[j.lane]+'</span></div><span class="mini">'+(j.check?'Direct check':j.state==='built'?'Prior study':'Source leads')+'</span></div>'+
 (j.round?'<a class="origin" href="#discoveries/'+j.round+'">Discovery · '+j.round.slice(0,10)+'</a>':'')+
 '<h2>'+safe(j.title)+'</h2><p class="story">'+safe(j.who)+'</p>'+
 '<div class="actions"><button id="brief" class="primary">Save agent brief ↓</button>'+(pack?'<button id="kit">Test kit · '+pack.files.length+' files ↓</button>':'')+'<button class="plain" id="copy">Copy brief</button></div>'+
 '<div class="flow">'+note('In hand',j.input)+note('Useful result',j.output)+'</div>'+
 '<div class="pair">'+note('What happened',j.signal)+note('What exists',j.rival)+'</div>'+
 '<div class="links">'+sourceLinks(j)+'</div>'+
 (j.searchesTried?.length?'<details class="trace"><summary>Searches tried · '+j.searchesTried.length+'</summary>'+j.searchesTried.map(q=>'<p>'+google(q)+'</p>').join('')+'</details>':'')+check+
 '<div class="lesson">'+note('Our hypothesis',j.bet)+'<p><b>Test it</b> &nbsp;'+safe(j.test)+'</p></div>'+
 '<div class="pair">'+note('Possible next visit',j.again)+note('Workload to test',j.cost)+'</div>'+
 (pack?'<p class="hint">The synthetic kit includes '+safe(pack.files.join(', '))+'.</p>':'')+
 '<div class="rule"><div class="caption">Possible search wording</div>'+link('https://www.google.com/search?q='+encodeURIComponent(j.query),j.query)+
 (attached?'<div class="caption" style="margin:16px 0 4px">Related searches</div>'+attached+'<p class="hint">'+safe(j.interpretation||'These are clues to wording. Verify the particular task separately.')+'</p>':'<p class="hint">Suggested wording only. No measured phrase linked yet.</p>')+'</div>'
 $('brief').onclick=()=>save(j.id+'.md',brief(j))
 $('copy').onclick=async e=>{
  try{await navigator.clipboard.writeText(brief(j));e.target.textContent='Copied'}
  catch{save(j.id+'.md',brief(j));e.target.textContent='Saved instead'}
 }
 if(pack)$('kit').onclick=()=>saveKit(j.id)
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
 opportunity:s=>studiesByTerm.has(s),studied:s=>byTerm.has(s),open:s=>!byTerm.has(s)
}
const kinds={yours:'Depends on their situation',decide:'A choice to weigh',steps:'A string of steps',wrong:'Something is wrong',fact:'One answer for everyone',other:'Other'}
const byOpening=new Map(Object.entries(openings).map(([id,text])=>[text,{id,text,groups:[],shared:[],total:0}]))
for(const [i,f] of families.entries()){
 f.rows=[]
 f.index=i
 byOpening.get(openings[f.o]).groups.push(f)
}
for(const row of words){
 if(row[3]!=='plain')continue
 const f=families[row[4]]
 f.rows.push(row)
 byOpening.get(openings[f.o]).total++
 for(const text of repeats[row[0]]||[])byOpening.get(text).shared.push([row[0],f])
}
const factOrOther=f=>Number(f.k==='fact'||f.k==='other')
for(const o of byOpening.values())o.groups.sort((a,b)=>factOrOther(a)-factOrOther(b)||b.rows.length-a.rows.length)
const firstTotal=[...byOpening.values()].reduce((n,o)=>n+o.total,0)
$('summary').innerHTML='<a href="#searches?set=plain">First batch · '+fmt(firstTotal)+'</a> &nbsp; / &nbsp; <a href="#searches">All collections · '+fmt(queries.size)+'</a>'
$('opening').innerHTML=options(Object.fromEntries([...byOpening.values()].sort((a,b)=>a.text.localeCompare(b.text)).map(o=>[o.id,o.text+' … ('+o.total+')'])),'Browse '+byOpening.size+' openings')
function searchExample(q){
 if(albumPaths.has(q))return 'start.html#album/'+albumPaths.get(q)
 if(dinnerPaths.has(q))return 'start.html#dinner/'+dinnerPaths.get(q)
 if(curtainPaths.has(q))return 'start.html#curtains/'+curtainPaths.get(q)
}
const google=q=>searchExample(q)?'<a href="'+searchExample(q)+'">'+safe(q)+' ↗</a>':link('https://www.google.com/search?q='+encodeURIComponent(q),q)
const studiesByTerm=new Map()
function addStudyLinks(phrases,path,title){
 for(const q of phrases){
  if(!studiesByTerm.has(q))studiesByTerm.set(q,new Map())
  studiesByTerm.get(q).set(path,title)
 }
}
for(const {id,study,title} of discoveries)if(study){
 for(const [,questions] of study.stages)addStudyLinks(questions,id,title)
 for(const [i,[heading,questions]] of (study.directions||[]).entries())addStudyLinks(questions,id+'/ideas/'+i,heading)
}
const studyLinks=q=>(searchExample(q)?'<a class="relatedCase" href="'+searchExample(q)+'">See the proposed ad →</a>'+link('https://www.google.com/search?q='+encodeURIComponent(q),'Search Google'):'')+[...(studiesByTerm.get(q)||[])].map(([id,title])=>'<a class="relatedCase" href="#discoveries/'+id+'">'+safe(title)+' →</a>').join('')
function evidence([q,group,band,id,i]){
 const source=sets[id]
 return [source.label,source.market,source.period,i==null?'':openings[families[i].o],group,band].filter(Boolean).join(' · ')
}
const tidy=s=>s.toLowerCase().trim().replace(/\s+/g,' ')
const asOpening=s=>s.replace(/[?.…\s]+$/,'')
const pageSize=35
let filtered=[],p=0,mode='',activeOpening=null
function rememberSearch(){
 const params=new URLSearchParams()
 if(mode==='first'){
  params.set('opening',activeOpening.id)
  if($('set').value)params.set('set',$('set').value)
 }
 else{
  if($('words').value)params.set('q',$('words').value)
  if(mode==='prefix'||activeOpening)params.set('view',mode)
  for(const k of ['set','slice','band'])if($(k).value)params.set(k,$(k).value)
 }
 const hash='#searches'+(params.size?'?'+params:'')
 if(hash!==location.hash)history.replaceState(null,'',hash)
 document.querySelector('[data-page=searches]').setAttribute('href',hash)
}
function readSearch(){
 const params=new URLSearchParams(location.hash.split('?')[1]||'')
 const opening=Object.hasOwn(openings,params.get('opening'))?openings[params.get('opening')]:null
 $('words').value=opening||params.get('q')||''
 for(const k of ['set','slice','band'])$(k).value=params.get(k)||''
 if(sets[$('set').value]?.suggestions)$('band').value=''
 searchData(opening?'first':params.get('view'))
}
function searchData(view){
 const source=$('set').value,kind=$('slice').value,b=$('band').value,query=tidy($('words').value)
 activeOpening=byOpening.get(asOpening(query))
 $('opening').value=''
 const group=activeOpening
 const useFirst=group&&(view==='first'||(!view&&(!source||source==='plain')&&!kind&&!b))
 mode=useFirst?'first':group&&view==='prefix'?'prefix':'words'
 const first=mode==='first'
 $('modes').hidden=!group
 $('ideas').hidden=!!query||!!source||!!kind||!!b
 $('familyView').hidden=!first
 $('phraseView').hidden=first
 $('band').disabled=!!sets[source]?.suggestions
 const parts=(group?.text||query).split(' ')
 const matches=[],starts=[]
 for(const [q,rows] of queries){
  if(query&&!parts.every(t=>q.includes(t)))continue
  if(group){
   const tokens=q.split(/[^\p{L}\p{N}]+/u)
   if(!parts.every(t=>tokens.includes(t)))continue
  }
  if(kind&&!categoriesOfPhrase[kind](q))continue
  const saved=source||b?rows.filter(r=>(!source||r[3]===source)&&(!b||b===r[2])):rows
  if(!saved.length)continue
  matches.push([q,saved])
  if(group && q.startsWith(group.text+' '))starts.push([q,saved])
 }
 if(group){
  const buttons=[['first','First batch',group.total,'suggestions'],['prefix','Starts with',starts.length,'continuations'],['words','Any order',matches.length,'matches']]
  $('modes').innerHTML=buttons.map(([id,name,count,unit])=>'<button data-mode="'+id+'" aria-pressed="'+(mode===id)+'"><span>'+name+'</span><b>'+fmt(count)+'</b> <small>'+unit+'</small></button>').join('')
 }
 p=0
 if(first)showFamilies(group)
 else{
  filtered=mode==='prefix'?starts:matches
  $('num').textContent=fmt(filtered.length)+(filtered.length===1?' distinct phrase':' distinct phrases')
  const observations=filtered.reduce((n,[,rows])=>n+rows.length,0)
  $('scope').textContent=source?sets[source].market+' · '+sets[source].period:fmt(observations)+' source rows in CSV'
  $('search-note').textContent=source?sets[source].desc:mode==='prefix'?'Across collections, each phrase starts with these words followed by a space and more text.':group?'All of these words appear, sometimes separated or rearranged.':'Each phrase appears once. Only Keyword Planner supplies US monthly bands.'
  showPage()
 }
 $('exportList').disabled=!filtered.length
 rememberSearch()
}
function showFamilies(o){
 const rows=o.groups.flatMap(f=>f.rows)
 filtered=rows.map(row=>[row[0],[row]])
 const literal=rows.filter(([q])=>q.startsWith(o.text+' ')).length
 const extra=o.shared.length
 $('familyStats').textContent=o.groups.length+' families · '+rows.length+' suggestions'
 $('familyNote').innerHTML=literal+' start with these words. '+(literal===rows.length?'':'Google returned '+(rows.length-literal)+' with different wording. ')+
  (extra?'<details class="overlap"><summary>'+fmt(o.total+extra)+' returned · '+extra+' filed under '+(extra===1?'an earlier opening':'earlier openings')+'</summary>'+
   o.shared.map(([q,f])=>'<p>'+google(q)+' · <a href="#searches?opening='+f.o+'">'+safe(openings[f.o])+' …</a> · '+safe(f.n)+'</p>').join('')+'</details>':'')
 const max=Math.max(...o.groups.map(f=>f.rows.length))
 $('familyList').innerHTML=o.groups.map(f=>{
  const n=f.rows.length
  const examples=f.rows.slice(0,3).map(([q])=>safe(q.startsWith(o.text+' ')?q.slice(o.text.length+1):q)).join(' · ')
  return '<details class="family"><summary><span class="familyTitle"><b>'+safe(f.n)+'</b><span class="tally"><i style="width:'+100*n/max+'%"></i></span><b>'+n+'</b></span>'+
   '<span class="examples">'+examples+'</span></summary>'+
   '<div class="familyBody"><span class="hint">'+safe(f.a)+' · '+safe(kinds[f.k])+(f.r?' · May recur':'')+'</span>'+
   (f.sit?'<p>'+safe(f.sit)+'</p>':'')+(f.cb?'<p><b>Possible tool</b> &nbsp;'+safe(f.cb)+'</p>':'')+
   (f.nx?'<p><b>Next question</b> &nbsp;'+safe(f.nx)+'</p>':'')+
   '<div class="row"><span class="caption">'+n+' suggestions</span><button class="sm" data-family="'+f.index+'">Save family CSV ↓</button></div>'+
   f.rows.map(([q])=>'<div class="exampleQuery">'+google(q)+(q.startsWith(o.text+' ')?'':'<small>Different wording</small>')+
    (byTerm.get(q)||[]).map(j=>'<a class="relatedCase" href="#job/'+j.id+'">'+safe(j.title)+' →</a>').join('')+studyLinks(q)+'</div>').join('')+
   '</div></details>'
 }).join('')
 expandLabel(false)
}
function expandLabel(all){
 $('expandAll').textContent=all?'Collapse all':'Expand all'
 $('expandAll').setAttribute('aria-expanded',String(all))
}
$('expandAll').onclick=()=>{
 const open=$('expandAll').getAttribute('aria-expanded')!=='true'
 for(const el of $('familyList').children)el.open=open
 expandLabel(open)
}
$('familyList').addEventListener('toggle',()=>expandLabel([...$('familyList').children].every(el=>el.open)),true)
function sourceInfo(row){
 const [,group,,set,i]=row
 return (set==='plain'?'<a href="#searches?opening='+families[i].o+'">First batch · '+safe(openings[families[i].o])+' …</a>':'<b>'+safe(sets[set].label)+'</b>')+' · '+safe(group)
}
function showPage(){
 const head='<div class="phrase"><b>Search phrase</b><b>US monthly</b><b>Source and group</b><b>Next step</b></div>'
 const body=filtered.slice(p*pageSize,p*pageSize+pageSize).map(([q,rows],i)=>{
  const found=byTerm.get(q)
  const action=found?found.map(j=>'<a href="#job/'+j.id+'">'+safe(j.title)+'</a>').join(' · '):'<button data-i="'+(p*pageSize+i)+'" class="sm">Save inquiry ↓</button>'
  const volumes=[...new Set(rows.map(r=>r[2]).filter(Boolean))]
  const family=pricingNames[pricingLabels[q]]
  const title=family && rows.some(r=>['charge','expansion','pricing-ads'].includes(r[3]))?'<small class="pricing">'+safe(family)+'</small>':''
  return '<div class="phrase"><strong>'+google(q)+title+'</strong><div>'+(volumes.map(badge).join(' ')||'<span class="band na">Suggestion</span>')+'</div><small>'+rows.map(sourceInfo).join('<br>')+'</small><div>'+studyLinks(q)+action+'</div></div>'
 }).join('')
 $('termList').innerHTML=head+(body||'<p class="story">No phrase in this selection. Try all samples or fewer words.</p>')
 $('pagen').textContent=filtered.length?'Page '+(p+1)+' of '+Math.ceil(filtered.length/pageSize):'No results'
 $('prev').disabled=p===0;$('more').disabled=(p+1)*pageSize>=filtered.length
}
$('termList').onclick=e=>{
 const b=e.target.closest('[data-i]');if(!b)return
 const [q,rows]=filtered[Number(b.dataset.i)]
 save('investigate-'+q.replace(/[^a-z0-9]+/g,'-').slice(0,72)+'.md',assign('Search wording — '+q+'\n'+rows.map(evidence).join('\n')+'\nThis is a lead. Find out which words change what someone actually needs, and check a different interpretation.'))
}
for(const [id,d] of [['prev',-1],['more',1]])$(id).onclick=()=>{p+=d;showPage();$('searches').scrollIntoView({block:'start'})}
const csvCell=x=>'"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+x.replaceAll('"','""')+'"'
function exportPhrases(selection,filename='keyword-evidence'){
 const rows=[['Phrase','Group','US monthly band','Sample','Period','Setting','Linked jobs','Opening','Also returned under','Area','Kind','May recur','Pricing family','Opportunity links']]
 for(const [q,list] of selection)for(const [,group,b,set,i] of list){
  const f=families[i]
  rows.push([q,group,b,sets[set].label,sets[set].period,sets[set].market,(byTerm.get(q)||[]).map(j=>j.id).join(' '),
   f?openings[f.o]:'',f?(repeats[q]||[]).join(' | '):'',f?.a||'',f?kinds[f.k]:'',f?String(f.r):'',['charge','expansion','pricing-ads'].includes(set)?pricingNames[pricingLabels[q]]||'':'',
   [...(studiesByTerm.get(q)||[])].map(([path,title])=>title+' · #discoveries/'+path).join(' | ')])
 }
 save(filename+'.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
$('exportList').onclick=()=>exportPhrases(filtered,mode==='first'?'first-batch-'+activeOpening.text.replaceAll(' ','-'):'keyword-evidence')
$('familyList').onclick=e=>{
 const b=e.target.closest('button[data-family]')
 if(b)exportPhrases(families[b.dataset.family].rows.map(r=>[r[0],[r]]),'family-'+b.dataset.family)
}
function clearFilters(){for(const k of ['slice','band','set'])$(k).value=''}
function findPhrase(q){
 clearFilters()
 $('words').value=q
 if(location.hash.startsWith('#searches'))searchData()
 else location.hash='searches?'+new URLSearchParams({q})
}
$('words').oninput=()=>searchData()
$('opening').onchange=()=>findPhrase(openings[$('opening').value]||'')
$('modes').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.mode==='first')clearFilters()
 searchData(b.dataset.mode)
}
for(const id of ['set','slice','band'])$(id).onchange=()=>{
 if(sets[$('set').value]?.suggestions)$('band').value=''
 searchData(mode)
}
$('rreset').onclick=()=>findPhrase('')
$('ideas').innerHTML=['how much should i charge for','what size','how to keep track of','separate sheets','one sheet','printable','calculator'].map(s=>'<button>'+s+'</button>').join('')
$('ideas').onclick=e=>{if(e.target.matches('button'))findPhrase(e.target.textContent)}
let round=0
const rounds=Math.max(...Object.values(inquiries).map(g=>g.length))
function drawRound(){
 const files=[]
 $('roundLabel').textContent='Round '+(round+1)+' of '+rounds+' · These are open questions. The linked examples show the kind of evidence to find.'
 $('routes').innerHTML=Object.entries(routes).map(([k,[method,tip,id]])=>{
  const [title,q,prompt]=inquiries[k][round%inquiries[k].length]
  const lead=q?'Phrase to explore — '+q+' · '+(bandText(q)?bandText(q)+' US monthly, including possible close variants.':'Google suggestion. Frequency unknown.'):'Start from a person’s account of a specific lost action. No measured search term attached.'
  const plan=[title,lead,prompt,method+'. '+tip,'Save direct source links and dates, a concrete first-use test and the best reason not to build. Report to the person who gave you this brief.'].join('\n')
  files.push([k,plan])
  return '<div><span class="caption">'+lanes[k]+'</span><h3>'+safe(title)+'</h3><p>'+safe(prompt)+'</p>'+
   (q?'<div class="row"><button class="linked" data-term="'+safe(q)+'">'+safe(q)+' ↗</button>'+badge(bandText(q)||'Suggestion')+'</div>':'<small>Find an account of a lost action first.</small>')+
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
function drawStudy(report){
 const host=$('study'),s=report.study
 host.replaceChildren()
 $('roundLabelTop').textContent=s?'Opportunity study':'What we learned'
 if(!s)return
 const strand=([heading,phrases,detail])=>'<div><h3>'+safe(heading)+'</h3><p>'+safe(detail)+'</p>'+
   phrases.map(q=>searchExample(q)?google(q)+'<a class="relatedCase" href="#searches?'+new URLSearchParams({q})+'">Archive & sources →</a>':'<a href="#searches?'+new URLSearchParams({q})+'">'+safe(q)+' →</a>').join('')+
   (s.related?.[heading]||[]).map(id=>'<a class="relatedCase" href="#job/'+id+'">Earlier case · '+safe(mapById.get(id).title)+' →</a>').join('')+'</div>'
 const notes=rows=>rows.map(([heading,body,url])=>'<div><h3>'+(url?link(url,heading):safe(heading))+'</h3><p>'+safe(body)+'</p></div>').join('')
 const trials=report.id==='2026-12-19-0158'?'<div class="trialLinks"><a href="start.html#album">Start with the 3 photo searches →</a><a href="album/review.html#comparisons">Compare three designs</a><a href="album/review.html#handoff">See what a relative gets</a></div>':report.id==='2026-12-18-2157'?'<div class="trialLinks"><a href="start.html#dinner">Start with the 8 dinner searches →</a><a href="dinner/review.html#comparisons">Compare all 9 plans</a><a href="dinner/index.html#oven">Check a guest’s oven request</a><a href="dinner/review.html#guest/case">Try the guest’s side</a></div>':report.id==='2026-12-18-1948'?'<div class="trialLinks"><a href="start.html#curtains">Start with the 20 curtain searches →</a><a href="curtains/review.html#comparisons">Compare all 12 tools</a><a href="curtains/review.html#sew/case">Try a sewing quote</a></div>':''
 const paths=[...new Set(s.stages.flatMap(([,qs])=>qs).filter(searchExample))]
 const start=paths.length?'<div class="startQueries">'+paths.map(google).join('')+'</div>':''
 const sketch='<div id="picture"></div>'
 host.innerHTML=trials+start+(trials?'<details class="sketch"><summary>Try the original study sketch</summary>'+sketch+'</details>':sketch)+'<div class="studyText">'+
   '<h2>'+safe(s.thread)+'</h2><p>'+safe(s.context)+'</p><div class="strands">'+s.stages.map(strand).join('')+'</div>'+
   '<h2>What people ran into</h2><div class="strands">'+notes(s.people)+'</div>'+
   '<h2>Where we could help</h2><div class="strands">'+notes(s.options)+'</div>'+
   '<div class="nextTest"><div>'+note('The experiment',s.experiment)+'</div><div>'+note('A reason to come back',s.return)+'</div></div>'+
   (s.directions?.length?'<h2 id="studyIdeas">Where else this might work</h2><div class="strands directions">'+s.directions.map(strand).join('')+'</div>':'')+
   (report.findings.length?'<h2>Trials and evidence</h2>':'')+'</div>'
 pictures[report.id]($('picture').attachShadow({mode:'open'}),save)
}
function showRound(id){
 const selected=discoveries.find(r=>r.id===id)||discoveries[0]
 if(!selected)return
 $('whichRound').value=selected.id
 $('latest').hidden=selected===discoveries[0]
 $('roundTitle').textContent=selected.title
 $('roundLesson').textContent=selected.lesson
 drawStudy(selected)
 const cards=selected.findings.map(row=>{
  const j=mapById.get(row.id)
  const result='<span class="pill '+row.state+'">'+safe(states[row.state])+'</span>'
  const phrase=j.phrases?.[0]
  const source=phrase?'<a class="origin" href="#searches?'+new URLSearchParams({q:phrase})+'">'+safe(phrase)+' ↗</a>':''
  return '<article class="finding"><div class="row">'+result+'<span class="mini">'+safe(lanes[j.lane])+'</span></div>'+
   '<h3><a href="#job/'+j.id+'">'+safe(j.title)+' →</a></h3><p>'+safe(row.finding)+'</p>'+source+
   '<div class="links"><a href="#job/'+j.id+'">See evidence</a>'+(kits[j.id]?'<button class="sm" data-download="'+j.id+'">Test kit ↓</button>':'')+'</div></article>'
 })
 $('findings').innerHTML=cards.join('')
 $('passes').innerHTML=selected.passes.length?'<h3>Set aside</h3>'+selected.passes.map(x=>'<p><b>'+safe(x.phrase)+'</b> · '+safe(x.reason)+'</p>').join(''):''
}
$('whichRound').innerHTML=discoveries.map(r=>'<option value="'+safe(r.id)+'">'+safe(r.at.slice(0,10)+' · '+r.at.slice(11,16)+' · '+r.title)+'</option>').join('')
$('whichRound').onchange=()=>location.hash='discoveries/'+$('whichRound').value
$('findings').onclick=e=>{
 const btn=e.target.closest('[data-download]')
 if(btn)saveKit(btn.dataset.download)
}
function saveKit(id){
 save(id+'.zip',Uint8Array.from(atob(kits[id].bytes),c=>c.charCodeAt(0)),'application/zip')
}
function route(){
 const [key,id,part,idea]=location.hash.slice(1).split('?')[0].split('/')
 const tab=['method','searches','discoveries'].includes(key)?key:'jobs'
 for(const s of ['jobs','searches','method','discoveries'])$(s).hidden=tab!==s
 for(const b of document.querySelectorAll('[data-page]'))b.classList.toggle('active',b.dataset.page===tab)
 if(tab==='jobs'){
  if(id)resetJobs()
  cards(id||current)
  if(id&&mapById.has(id))selectCard(id)
 }
 if(tab==='searches')readSearch()
 if(tab==='discoveries')showRound(id)
 if(tab==='discoveries'&&part==='ideas'&&$('studyIdeas')){
  const card=idea&&document.querySelector('.directions').children.item(Number(idea))
  const target=card||$('studyIdeas')
  target.scrollIntoView()
 }else window.scrollTo(0,0)
}
window.addEventListener('hashchange',route)
if(location.hash.includes('/ideas/'))history.scrollRestoration='manual'
route()
