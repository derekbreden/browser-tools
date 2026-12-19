'use strict'
const prompts=[
 'What led this person to search? Which evidence supports it?',
 'Before clicking, would they open this ad? What are they expecting?',
 'First words on arrival, before a prompt, tap or scroll',
 'First gesture, predicted result and actual effect',
 'Visible items in order, what each implied and the first misleading detail',
 'What did the separate search-only control reveal?',
 'Changed case, outgoing work, recipient’s interpretation and return',
 'Different design directions, rival result, withheld case and dissent',
 'Which promise earns this choice? What evidence would reverse it?',
 'Earliest step to reopen, next owner and affected terms',
 'What travels to another family? What came back?'
]
function recordForm(r){
 const choice=(label,items)=>`<label>${label}<select name="${label}">${items.map((x,i)=>opt(x,x,label==='Design'&&r.entry===i)).join('')}</select></label>`
 return `<p class="hint">Use de-identified notes. Each export covers one reader and one version. Download before leaving this screen. No responses are sent or stored by the viewer.</p>
 <form id="log"><div class="row">
 ${choice('Design',Object.keys(r.views))}
 ${choice('Evidence',['Team hypothesis','Implementation check','Independent AI','Human observation'])}
 ${choice('Visit',['Ad journey','Search-only control','Visual critique','Return','Lead decision'])}
 ${choice('View',['Phone','Wide','Both'])}</div>
 <label>Evidence reference and date<input name="source"></label>
 ${prompts.map(q=>`<label>${esc(q)}<textarea name="${esc(q)}" rows="2"></textarea></label>`).join('')}
 <div class="row">${choice('Decision',['Open','Repair','Revisit theme','Keep checkpoint','Commission again','Advance and retest','Hold','Recommend release','Retire'])}
 <button class="dark">Download record</button></div></form>`
}
function bindRecord(f,r){
 $('log').onsubmit=event=>{
  event.preventDefault()
  const notes=Object.fromEntries(new FormData(event.target))
  const view=notes.Design, i=Object.keys(r.views).indexOf(view)
  const record={exported:new Date().toISOString(),family:f.id,route:r.id,words:r.words,
   sources:f.theme.sources[r.words],group:r.brief.group,checkpoint:f.checkpoint,revision:r.revisions[i],
   brand:f.brand,host:f.host,proposedAd:r.ad,visit:r.visits[i],destination:r.views[view],notes}
  const anchor=document.createElement('a')
  anchor.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)+'\n'],{type:'application/json'}))
  anchor.download=f.id+'-'+r.id+'-'+i+'-visit.json'
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(anchor.href),30000)
 }
}
