'use strict'
const main=document.getElementById('main'), notes=document.getElementById('notes')
const findFamily=id=>round.families.find(f=>f.id===id)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const link=(href,label)=>'<a target="_blank" rel="noopener" href="'+esc(href)+'">'+esc(label)+' ↗</a>'
const opt=(value,title,selected)=>'<option value="'+esc(value)+'" '+(selected?'selected':'')+'>'+esc(title)+'</option>'
const action=(id,title)=>'<button id="'+id+'">'+esc(title)+'</button>'
const $=id=>document.getElementById(id)
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function art(id){
  const pic={
    curtains:`<rect width="320" height="188" fill="#accdce"/>
      <path fill="#e8eee0" d="M76 29h168v124H76z"/><path fill="#759fa3" d="M84 35h152v110H84z"/>
      <circle cx="196" cy="65" r="20" fill="#ffe1a2"/>
      <path d="M84 119Q115 78 160 114T236 86V145H84" fill="#507e75"/>
      <path stroke="#f6f4e6" stroke-width="6" d="M160 31V151M81 90H242"/>
      <path d="M60 29H115Q106 112 95 161H43Q57 101 60 29M204 29H260Q262 123 274 161H223Q207 77 204 29" fill="#f8edd5"/>
      <path d="M78 30Q72 120 62 158M97 31Q89 109 81 158M220 30Q227 99 238 158M246 30Q246 106 255 158" stroke="#d5be8a" stroke-width="6" fill="none"/>
      <path d="M36 27H284M29 166L291 158" stroke="#143831" stroke-width="5" stroke-linecap="round"/>
      <path d="M112 43H208M112 37v12M208 37v12M187 48V160M181 48h12M181 160h12" stroke="#ab361b" stroke-width="2.5"/>`,
    pricing:`<rect width="320" height="188" fill="#efb184"/>
      <g transform="translate(45 20) rotate(-5 86 70)"><rect width="180" height="142" rx="12" fill="#60412e"/><rect x="4" y="4" width="172" height="134" rx="9" fill="#ffe5bb"/>
      ${repeat(20,i=>'<g transform="translate('+(10+i%5*32)+' '+(10+Math.floor(i/5)*31)+')"><rect width="29" height="29" rx="4" fill="#562917"/><rect width="29" height="23" rx="4" fill="#904424"/><path d="M4 7L9 4L15 8M20 16L25 12" stroke="#d8854b" stroke-width="2.6" fill="none"/><circle cx="9" cy="17" r="2.8" fill="#54200d"/></g>')}</g>
      <g transform="translate(161 72) rotate(9 60 44)"><path d="M0 0H116V83H0Z" fill="#fff2ce" stroke="#ab341d" stroke-width="3"/><path d="M12 12H104M12 70H104" stroke="#ac3218" stroke-width="3"/>
      <text x="58" y="56" font-family="Georgia" text-anchor="middle" fill="#a32f17" font-size="39" font-weight="bold">$2.50</text></g>`,
    dinner:`<rect width="320" height="188" fill="#883e34"/>
      ${repeat(10,i=>'<path d="M'+i*36+' 0v188" stroke="#a65946" stroke-width="14"/>')}
      ${repeat(6,i=>'<path d="M0 '+(i*36)+'h320" stroke="#c17d62" stroke-width="7" opacity=".55"/>')}
      <circle cx="139" cy="93" r="82" fill="#ffefd2"/><circle cx="139" cy="93" r="70" stroke="#214338" stroke-width="3" fill="#f5ddbc"/>
      <g fill="#346843">${repeat(11,i=>'<ellipse transform="rotate('+i*32+' 139 93)" cx="137" cy="45" rx="20" ry="13"/>')}</g>
      <g transform="rotate(-25 138 95)"><ellipse cx="138" cy="95" rx="57" ry="39" fill="#773318"/><ellipse cx="137" cy="89" rx="53" ry="37" fill="#ce7133"/><path d="M104 65l13 39m5-47 16 46m3-42 15 45m4-37 9 31" stroke="#f3a755" stroke-width="5" fill="none"/></g>
      <g transform="translate(197 30) rotate(8 45 60)"><rect width="92" height="130" rx="2" fill="#fff9e6"/><text x="46" y="29" font-family="Georgia" font-size="19" fill="#983e26" font-style="italic" text-anchor="middle">Menu</text>
      ${repeat(4,i=>'<path d="M17 '+(48+i*21)+'h55m-55 5h35" stroke="#486356" stroke-width="2"/>')}</g>`,
    album:`<rect width="320" height="188" fill="#b59774"/><g transform="rotate(-6,160,94)">
      <rect x="47" y="14" width="228" height="167" fill="#876f57"/><rect x="43" y="10" width="228" height="167" fill="#fff4da"/>
      <rect x="51" y="18" width="212" height="122" fill="#a4b7ad"/><circle cx="233" cy="46" r="20" fill="#f7e4bb"/>
      <path d="M51 88L105 60L180 92L263 69V140H51Z" fill="#607d72"/><path d="M51 107H263V140H51Z" fill="#395761"/>
      ${[110,193].map((x,i)=>`<g transform="translate(${x},80)"><path d="M-34 60Q-34 9 0 12Q34 9 34 60Z" fill="${i?'#b66543':'#fff2d4'}"/>
      <ellipse cy="-3" rx="21" ry="25" fill="#76452e"/><ellipse cy="1" rx="18" ry="22" fill="${i?'#995741':'#e4ac78'}"/>
      ${i?'<path d="M-23-14L-15-33H14L22-14Z" fill="#f8da95"/><ellipse cy="-14" rx="35" ry="6" fill="#edbd65"/>':'<path d="M-20-3Q-28-35 1-31Q20-31 20-10Q1-8-5-19Z" fill="#533424"/><path d="M-25 36h50M-30 45h60M-32 54h64" stroke="#264c52" stroke-width="5"/>'}
      <path d="M-7 5Q0 12 7 5" fill="none" stroke="#563024" stroke-width="2"/><circle cx="-8" cy="-3" r="2"/><circle cx="8" cy="-3" r="2"/>
      <circle cx="23" cy="38" r="12" fill="#17392f"/><text x="23" y="43" fill="white" font-size="14" text-anchor="middle">${i+1}</text>
      <path d="M-29 75h58" stroke="#9a7a62" stroke-width="2"/></g>`).join('')}</g>`,
    coaching:`<rect width="320" height="188" fill="#1b654e"/>${repeat(5,i=>'<rect x="'+i*71+'" width="33" height="188" fill="#247354"/>')}
      <g fill="none" stroke="#add2ad" stroke-width="2"><path d="M15 16h290v156H15ZM160 16v156M15 53h39v82H15M305 53h-39v82h39"/><circle cx="160" cy="94" r="34"/></g>
      ${[[96,60,2],[104,139,6],[221,97,10]].map(([x,y,n])=>'<circle cx="'+x+'" cy="'+y+'" r="20" fill="'+(n===10?'#ffe697':'#fffcdf')+'"/><text x="'+x+'" y="'+(y+7)+'" fill="#18322a" font-size="19" font-family="system-ui" font-weight="bold" text-anchor="middle">'+n+'</text>').join('')}
      <path d="M133 117Q165 95 187 96M177 88l11 8-11 9" fill="none" stroke="#ffcf63" stroke-width="4" stroke-linecap="round"/>`,
    print:`<rect width="320" height="188" fill="#233742"/>
      <polygon points="36,126 168,78 286,118 154,166" fill="#3a5260" stroke="#9ec0cc" stroke-width="2"/>
      <path d="M72 113l118 40M108 100l118 40M144 87l118 40M92 146l132-48M132 159l132-48" stroke="#537282" stroke-width="1.4"/>
      <g transform="translate(110 70)"><ellipse cx="38" cy="48" rx="28" ry="12" fill="#d97a3a"/><rect x="10" y="16" width="56" height="32" fill="#e6914f"/><ellipse cx="38" cy="16" rx="28" ry="12" fill="#f7b778"/><ellipse cx="38" cy="16" rx="18" ry="7" fill="#7f3d16"/></g>
      <circle cx="242" cy="54" r="34" fill="#182730" stroke="#f5c48a" stroke-width="6"/><circle cx="242" cy="54" r="14" fill="#233742" stroke="#9ec0cc" stroke-width="2"/>
      <rect x="22" y="20" width="90" height="34" rx="5" fill="#fffcf5"/><text x="67" y="42" font-family="ui-monospace,monospace" font-size="16" font-weight="700" fill="#182f29" text-anchor="middle">127g · 5h</text>`,
    bomcad:`<rect width="320" height="188" fill="#1b323b"/>
      <path d="M0 32h320M0 64h320M0 96h320M0 128h320M0 160h320M40 0v188M80 0v188M120 0v188M160 0v188M200 0v188M240 0v188M280 0v188" stroke="#284652" stroke-width="1"/>
      <polygon points="54,132 132,96 206,126 128,162" fill="#5d8c9a"/>
      <polygon points="54,132 54,72 132,36 132,96" fill="#9bc2cc"/>
      <polygon points="132,36 154,45 154,105 132,96" fill="#3a6674"/>
      <ellipse cx="93" cy="84" rx="12" ry="16" fill="#1b323b"/><ellipse cx="131" cy="129" rx="14" ry="8" fill="#1b323b"/>
      <path d="M54 56L132 20M54 49v14M132 13v14" stroke="#f5c48a" stroke-width="2.2"/>
      <text x="86" y="30" transform="rotate(-24.8 86 30)" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#f5c48a" text-anchor="middle">109.0 mm</text>
      <g transform="translate(198 30)"><rect width="98" height="118" rx="6" fill="#fffcf5"/><rect width="98" height="26" rx="6" fill="#b33b21"/>
      <text x="49" y="18" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#fffcf5" text-anchor="middle">BOM · 50x</text>
      <path d="M12 44h74M12 62h58M12 80h74M12 98h46" stroke="#182f29" stroke-width="3" stroke-linecap="round"/></g>`
  }
  return '<div class="art"><svg aria-hidden="true" viewBox="0 0 320 188">'+(pic[id]||'<rect width="320" height="188" fill="#accdce"/>')+'</svg></div>'
}

function directory(choice){
 const order=['bomcad','print','pricing','curtains','dinner','album','coaching']
 const rank=f=>order.includes(f.id)?order.indexOf(f.id):order.length
 const groups=[...round.families].sort((a,b)=>rank(a)-rank(b))
 const current=findFamily(choice)||groups[0]
 main.innerHTML=`<div class="wrap"><div class="heading"><h1>Start with their words<span class="red">.</span></h1>
 <p>Try a search, follow its ad and use the result. Compare the designs on the same job.</p></div>
 <div class="gallery">${groups.map(f=>{
  const r=f.rows.find(r=>r.id===f.first)||f.rows[0]
  return `<a class="tile" href="#${f.id}/${r.id}">${art(f.id)}<small>${esc(f.title)} · ${r.trial?Object.keys(r.views).length+' designs':r.kind==='search'?'Search':esc(r.state||r.label)}</small><h3>${esc(r.words)} <span class="arrow">↗</span></h3></a>`
 }).join('')}</div>
 <div class="directory"><div class="row"><h3>All starting points</h3><div class="tags">${groups.map(f=>`<button aria-pressed="${current===f}" data-group="${f.id}">${esc(f.title)} · ${f.rows.length}</button>`).join('')}</div></div>
 <div class="queries">${current.rows.map(r=>`<a href="#${current.id}/${r.id}">${esc(r.words)}<span>${r.trial?'Compare ':r.kind==='message'?'Message ':r.kind==='field'?'Field ':''}↗</span></a>`).join('')}</div>
 <footer>${link(current.source,'See the evidence')}<span>Local experiments · Proposed ads · No paid clicks</span></footer></div></div>`
 main.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{history.replaceState(null,'','#work/'+b.dataset.group);directory(b.dataset.group);main.querySelector('[aria-pressed=true]').focus({preventScroll:true})})
}

 function arrival(f,r){
 const key=f.id+'/'+r.id
 const search=r.kind==='search'
 const deviceNote=r.device==='desktop'?'Desktop-first · ':r.device==='phone'?'Phone-first · ':''
 const serpNote=r.serp?`${r.serp.rivalCount} competing results · Ad at #${r.serp.proposedPosition}`:'Ad preview · No live campaign'
 main.innerHTML=`<div class="ad"><a href="#work/${f.id}">← ${esc(f.title)}</a>
 <h1>${search?'⌕ &nbsp; ':''}${esc(r.words)}</h1>
 ${search?`<article><b>Sponsored</b>${esc(f.brand)}<div class="host">${esc(f.host)} › ${esc(r.ad[2].replaceAll('/',' › '))}</div>
 <a id="enter" href="#${key}/page/${r.entry}">${esc(r.ad[0])}</a><p>${esc(r.ad[1])}</p></article>`:
 `<p>${esc(r.context)}</p><br><a class="cta" id="enter" href="#${key}/page/0">${esc(r.action)} →</a>`}
 <div class="row"><span>${search?deviceNote+serpNote:esc(r.label)}</span>
 ${r.trial?'<label>Open <select id="version">'+Object.keys(r.views).map((v,i)=>opt(i,v,i===(r.entry||0))).join('')+opt('compare','All side by side',false)+'</select></label>':''}</div>
 <footer>${r.brief?'<a href="#flow/'+key+'/case">Trace this search</a>':''}${r.serpVisits?'<span id="serp-visit">'+link(r.serpVisits[r.entry],'Competing Google results')+'</span>':''}${r.visits?'<span id="visit">'+link(r.visits[r.entry],'Clean ad visit')+'</span>':''}<a href="#round/${key}">Commission a new design</a>${link(f.source,'Research')}</footer></div>`
 if($('version')) $('version').onchange=()=>{
  const v=$('version').value
  $('enter').href='#'+key+(v==='compare'?'/compare/0':'/page/'+v)
  if($('visit'))$('visit').innerHTML=v==='compare'?'':link(r.visits[+v],'Clean ad visit')
  if($('serp-visit'))$('serp-visit').innerHTML=v==='compare'?'':link(r.serpVisits[+v],'Competing Google results')
 }
}

function scenes(r){
 return [['First visit','',Object.values(r.views)],...r.replays]
}

function detail(f,r){
 const t=r.trial,key=f.id+'/'+r.id
 notes.querySelector('div').innerHTML=`<small>${esc(f.title)} · Review</small><h3>${esc(t?.question||r.words)}</h3><p>${esc(r.challenge)}</p>
 ${t?['preserve','risk','decision','retry'].map((item,i)=>'<p><b>'+['Hold fixed','Watch for','Design judgment','Try next'][i]+'</b><br>'+esc(t[item])+'</p>').join('')+link(t.evidence,'Study and comparisons'):''}
 ${r.brief?'<b>Checkpoint · in sight order</b><ol>'+r.brief.scan.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p>'+esc(r.brief.next)+'</p><a href="#flow/'+key+'/case">Follow this search →</a>':''}
 ${link(r.evidence,'Original evidence')}${link(f.source,'Where the job came from')}
 ${Object.entries(r.related).map(([name,url])=>link(url,name)).join('')}
 <a href="#round/${key}">Run another round →</a><small>Offline study · AI reviews and examples</small>`
 notes.showModal()
}

function fit(){
 document.querySelectorAll('.compare .viewport').forEach(box=>{
   const scale=Math.min(box.clientWidth/390,box.clientHeight/844,1)
   box.firstElementChild.style.transform='translateX(-50%) scale('+scale+')'
 })
}
function stage(f,r,view,value,replay){
 const options=Object.keys(r.views),key=f.id+'/'+r.id,tests=scenes(r)
 let active=view==='page'&&options[+value]?+value:0
 let mode=view==='compare'?'compare':'wide',test=Number((view==='compare'?value:replay)||0)
 if(!tests[test])test=0
 main.innerHTML=`<div class="bar"><div class="tools"><a href="#${key}">← ${r.ad?'Ad':'Start'}</a><strong>${esc(r.words)}</strong></div>
 <div class="controls">${options.length>1?'<select id="switch" aria-label="Design">'+options.map((v,i)=>opt(i,v,i===active)).join('')+'</select>'+action('compare','Compare'):''}
 ${action('size','Phone')}${action('review','Review')}<a href="#work" aria-label="All starting points">All ↗</a></div></div>
 ${tests.length>1?`<div class="scenes"><select aria-label="Case" id="case">${tests.map(([label],i)=>opt(i,label,i===test)).join('')}</select><span id="hint"></span></div>`:''}
 <div id="bench" class="bench"></div>`
 function display(){
   const grid=mode==='compare'
   const route=grid?'compare/'+test:'page/'+active+(test?'/'+test:'')
   history.replaceState(null,'','#'+key+'/'+route)
   $('bench').className='bench '+mode
   if($('switch')){
    $('switch').value=String(active)
    $('switch').hidden=grid
    $('compare').textContent=grid?'One at a time':'Compare'
   }
   $('size').hidden=grid
   $('size').textContent=mode==='wide'?'Phone':'Full width'
   ;[...$('bench').children].forEach((pane,i)=>{
     pane.hidden=!grid&&i!==active
     pane.querySelector('.frame-top').style.display=grid?'flex':'none'
     const frame=pane.querySelector('iframe')
     if(!grid)frame.style.transform=''
   if(!pane.hidden&&!frame.src)frame.src=tests[test][2][i]
   })
   if($('hint'))$('hint').textContent=tests[test][1]||(grid?'Each version keeps its edits. Pick a case to reload all.':'')
   fit()
 }
 function mount(){
   $('bench').innerHTML=options.map((v,i)=>`<div class="pane"><div class="frame-top"><button><b>${i?'0'+i:'•'}</b>${esc(v)} ↗</button></div><div class="viewport"><iframe title="${esc(v)}" allow="clipboard-write"></iframe></div></div>`).join('')
   ;[...$('bench').querySelectorAll('button')].forEach((button,i)=>button.onclick=()=>{mode='wide';active=i;display()})
   display()
 }
 if($('case'))$('case').onchange=()=>{test=+$('case').value;mount()}
 if($('switch')){
  $('switch').onchange=()=>{active=+$('switch').value;display()}
  $('compare').onclick=()=>{mode=mode==='compare'?'wide':'compare';display()}
 }
 $('size').onclick=()=>{mode=mode==='wide'?'phone':'wide';display()}
 $('review').onclick=()=>detail(f,r)
 mount()
}

function lessons(index){
 const list=round.lessons,item=list[index]||list[0]
 main.innerHTML=`<div class="wrap"><div class="heading"><h1>What travels<span class="red">.</span></h1><p>A discovery earns a place here when it changes a decision in another family. Try the cases that put it to the test.</p></div>
 <div class="steps"><nav>${list.map((x,i)=>`<a href="#lessons/${i}" aria-current="${item===x}"><small>0${i+1}</small>${esc(x.title)}</a>`).join('')}</nav>
 <section class="sheet"><small class="red">Question for the next team</small><h2>${esc(item.question)}</h2><p>${esc(item.limit)}</p>
 ${item.connection?link(item.connection.study,'Try both directions'):''}
 <div class="examples">${item.cases.map(([path,title,body])=>{
 const [k,id]=path.split('/'),f=findFamily(k),r=f.rows.find(x=>x.id===id)
 return `<div><a href="#${path}">${art(k)}<small>${esc(f.title)} ↗</small><h3>${esc(title)}</h3></a><p>${esc(body)}</p>${item.try?.[path]?'<a href=\"#'+path+'/'+item.try[path]+'\">Try it →</a> &nbsp; ':''}${link(r.connections?.[0]?.study||r.trial?.evidence||r.evidence,'Evidence')}</div>`
 }).join('')}</div><div class="take"><small class="red">What could overturn it?</small><p>${esc(item.next)}</p>${item.discovery?`<p>${link(item.discovery.source,"Return to discovery")} · ${esc(item.discovery.task)}</p>`:""}</div>
 <footer><span>Worked examples and AI readings · Human preference remains open</span><a href="#lessons/${(list.indexOf(item)+1)%list.length}">Next question →</a></footer></section></div></div>`
}
const steps=[
 ['Discover','Which piece of work deserves software?','Follow someone from the event before the search to the action after it. Try the same job with the strongest specialist and the ordinary workaround. Give the job to an existing solution when it wins. Keep other searches open.'],
 ['Checkpoint','What do we trust enough to keep?','The lead follows each entry, names what the ad promises, and changes the job. Read what leaves the page, then reopen it. Save the working version and the mistakes it must never repeat. The lead owns this decision even when no one complains.'],
 ['Design','What else could this experience be?','Bring a researcher, a designer, an engineer and the specialist this decision needs. Give independent designers the same promise and facts. Let one start without seeing a screen. Change what someone can see, do or decide. The plainest solution gets a fair try.'],
 ['Challenge','What did everyone assume?','First the designer reads every element on a phone and a wide screen. Then independent readers try the search alone, the ad journey, a withheld case, the picture, the handoff and a plausible misuse on return. Keep those roles separate.'],
 ['Decide','Would we give up the original?','Compare the first unaided prediction, the changed result and what someone else understood. Keep the checkpoint, advance an idea for a specific need, combine and retest, or start fresh. Name the tradeoff and the evidence that would reverse the call.'],
 ['Carry forward','Which other job gets better today?','Apply the lesson to a different family. Look for a case where it should fail. Revise both the current work and the shared question. Route a missed need back to discovery. A reopened file proves restoration. Only a new occasion can show voluntary return.']
]
function commission(f,r,i){
 const path=f.id+'/'+r.id, entry=steps[i]||steps[0]
 const related=round.lessons.filter(l=>l.cases.some(([route])=>route===path))
 const q=related.find(l=>l.connection?.directions[path])?.question||related[0]?.question||'Which fact can change the right action without changing the headline answer?'
 const words='“'+r.words+'”'
 const ask=r.kind==='search'?'The person searched for '+words+'. The proposed ad reads “'+r.ad[0]+'. '+r.ad[1]+'”':words+' '+r.context
 const desktop=r.device==='desktop'
 const onDevice=desktop?'a desktop browser':'a phone'
 const altDevice=desktop?'a phone':'a wide screen'
 const staff=[
  ['Researcher',words+'\nFind accounts of two different decisions behind these words. What was in hand? Who was waiting? Preserve surprises for an independent trial. Name the existing tool or workaround that could settle each decision. Separate recorded facts from guesses.'],
  ['Lead',ask+'\nFollow the first action through one real output, a change and a return. '+r.challenge+' Record the first wrong belief. The saved baseline is '+(r.revisions?.[0]||f.checkpoint)+'. Name the facts to preserve, the open question and the next design commission.'],
  ['Fresh designer',ask+'\n'+(r.trial?.preserve||'Get the case facts and constraints from research.')+'\nInvent a working way to do this from first contact to a result another person can use. Make a prediction about the first gesture and where your approach might lose. Complete the Stage A naive-reader element walk at '+onDevice+' and '+altDevice+' before inviting independent visits.'],
  ['First visit',r.kind==='search'?'You searched Google on '+onDevice+' for '+words+' and opened this result.':ask],
  ['Decision owner',ask+'\n'+q+' Compare with the strongest alternative on the same facts, including a new case. Name a loss as well as a gain. Which direction would you keep for whom? Where does it break? Send one part back for a fresh attempt.'],
  ['Next family',q+' Test this on another job and try to break it. Show the before and after actions, who benefited, the exception and where the evidence lives. Feed a new need or changed decision back to discovery.']
 ]
 for(const c of r.connections||[]){
  staff[4][1]+='\nFollow “'+c.words+'” through its own proposed ad. '+c.carry+' Try cancel, apply, a changed fact and a saved return. Judge each direction separately. '+new URL(c.visit,location.href).href
 }
 const reads=[...(r.serpVisits?['Competing SERP visit']:[]),...(r.ad?['Ad journey']:[]),'First visit','Visual critic','Challenge the revision']
 const options=round.families.flatMap(g=>g.rows.map(x=>opt(g.id+'/'+x.id,g.title+' · '+x.words,g===f&&x===r))).join('')
 main.innerHTML=`<div class="wrap"><div class="heading"><h1>Run a round<span class="red">.</span></h1><p>The lead decides when a draft is ready to challenge. A fresh attempt can always start from the same saved work.</p></div>
 <div class="row"><select aria-label="Starting point" id="route">${options}</select>${r.brief?'<a href="#flow/'+path+'/method">Full search procedure →</a>':''}<a href="#${path}">Try the entry ↗</a></div>
 <div class="steps"><nav>${steps.map(([name],n)=>`<a href="#round/${path}/${n}" aria-current="${i===n}"><small>0${n+1}</small>${name}</a>`).join('')}</nav><section class="sheet">
 <small class="red">${esc(f.title)} · ${entry[0]}</small><h2>${entry[1]}</h2><p>${entry[2]}</p>
 <div class="brief"><div class="row"><small>Assignment · ${i===3?'Independent review':staff[i][0]}</small>${i===3?'<select id="reader" aria-label="Reader">'+reads.map(role=>opt(role,role,false)).join('')+'</select>':''}${i===3?'<select id="target" aria-label="Page to read">'+Object.keys(r.views).map((v,n)=>opt(n,v,n===(r.entry||0))).join('')+'</select>':''}</div>
 <p id="text"></p><button id="copy">Copy brief</button></div>
 ${i===3?'<p>Use a different fresh reader for each visit. After the ad prediction, have them click and pause again for a first reaction. Ask what they expect their first move to do, then observe. Keep the team’s notes out of both visits.</p>':''}
 ${i===4?'<p>'+esc(r.trial?.decision||r.challenge)+'</p>':''}
 ${i===5?related.map(l=>'<p><a href="#lessons/'+round.lessons.indexOf(l)+'">'+esc(l.title)+' →</a></p>').join(''):''}
 <footer>${link(i===0?f.source:r.connections?.[0]?.study||r.trial?.evidence||r.evidence,'Open the study')}<a href="#round/${path}/${(i+1)%steps.length}">${steps[(i+1)%steps.length][0]} →</a></footer></section></div></div>`
 function brief(){
  const url=new URL(Object.values(r.views)[Number($('target')?.value)||0],location.href)
  $('text').textContent=staff[i][1]+(i===3?'\n'+url.href+'\nBefore you tap or scroll, tell me your first reaction in your own words. Pause there.':'')
  if(i===3){
    const role=$('reader').value
    if(role==='Competing SERP visit') $('text').textContent='Open these competing search results on '+onDevice+'. '+new URL(r.serpVisits[+$('target').value],location.href).href+'\nChoose whichever result earns your click — including a rival, a new search, or stopping. Pause before clicking and after landing.'
    if(role==='Ad journey') $('text').textContent='Open this search on '+onDevice+'. '+new URL(r.visits[+$('target').value],location.href).href+'\nBefore clicking, tell me whether you would click and what you expect. Pause there.'
    if(role==='Visual critic') $('text').textContent=words+'\n'+url.href+'\nRead the picture on '+onDevice+' before scrolling. What does it suggest you can do? Predict the effect of your first gesture. Try it, then inspect the same work on '+altDevice+'. Show the first misleading detail.'
    if(role==='Challenge the revision') $('text').textContent=ask+'\n'+url.href+'\nFind an assumption this team may have made about the person or the situation. Construct a different case that exposes it. Reopen a saved result after a change. Who would trust the wrong thing, and what actually happened?'
  }
  $('text').textContent+='\nOnly the main agent spawns subagents. Report directly to the main agent.'
  $('copy').textContent='Copy brief'
 }
 brief()
 if($('target'))$('target').onchange=$('reader').onchange=brief
 $('route').onchange=()=>location.hash='round/'+$('route').value+'/'+i
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('text').textContent);$('copy').textContent='Copied'}
  catch{getSelection().selectAllChildren($('text'));$('copy').textContent='Selected · copy manually'}
 }
}

function render(){
 notes.close()
 const [a,b,c,d,e]=location.hash.slice(1).split('/')
 const group=findFamily(a==='round'?b:a)
 const row=group?.rows.find(x=>x.id===(a==='round'?c:b))
 const screen=!!row&&a!=='round'&&['page','compare'].includes(c)
 document.body.className=screen?'stage':''
 document.title=(row?.words||'Design rounds')+' · Product families'
 document.querySelectorAll('#top nav a').forEach(x=>x.setAttribute('aria-current',x.hash==='#'+(['lessons','round','flow'].includes(a)?a:'work')))
 if(a==='flow')flow(b,c,d,e)
 else if(a==='lessons')lessons(Number(b))
 else if(a==='round'){
  const f=group||findFamily('pricing')||round.families[0]
  commission(f,row||f.rows[0],steps[Number(d)]?Number(d):0)
 }else if(screen)stage(group,row,c,d,e)
 else if(row)arrival(group,row)
 else directory(b)
 scrollTo(0,0)
}
window.addEventListener('hashchange',render)
window.addEventListener('resize',fit)
render()
