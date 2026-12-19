(function(){
const {esc,num,time,field,check,clock,select}=Dinner
const here=html=>html.replaceAll('id="f-','id="top-')
const set=(label,state={},go='',attr='')=>`<button ${attr} data-set="${esc(JSON.stringify(state))}" ${go?'data-go="'+go+'"':''}>${esc(label)}</button>`
const jump=(label,go)=>`<button data-go="${go}">${esc(label)} ↓</button>`
function lead(title,s,tip,first='People, including you'){
 return `<div class="occasion"><div><h1>${title}</h1><p>${tip}</p></div><div class="pair">${here(num(s,'heads',first,1,100)+time(s,'dinner','Dinner at'))}</div></div>`
}
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const garland=many(10,i=>`<g transform="translate(${16+50*i} ${11+i%3*4}) rotate(${i%2?175:10})"><path d="M-28 0Q-3 -4 30 3" stroke="#1e4634" stroke-width="3"/><path d="M-22 -1q7 -15 21 0q-9 10 -21 0M-8 0q11 17 22 5q-8 -9 -22 -5M4 1q8 -17 22 -2q-11 7 -22 2" fill="${i%2?'#567f4d':'#264f41'}"/><circle r="4.6" fill="#c0342b"/><circle cx="6" cy="-6" r="3.6" fill="#ed6350"/></g>`)
const plate=(x,y,content,r=63)=>`<g transform="translate(${x} ${y}) scale(${r/63})"><circle cy="5" r="63" fill="#49321c" opacity=".24"/><circle r="63" fill="#fffceb"/><circle r="57" stroke="#cea64f" fill="none" stroke-width="2"/><circle r="50" fill="#eee0bf"/>${content}</g>`
const napkin=`<g transform="rotate(-24)"><rect x="-21" y="-34" width="45" height="76" rx="3" fill="#523420" opacity=".22"/>
<rect x="-23" y="-38" width="45" height="76" rx="3" fill="#245649"/><path d="M-17-38V38M-22-30H22M-22 30H22" stroke="#8ab095" stroke-width="2"/>
<rect x="-25" y="-6" width="49" height="12" rx="3" fill="#cd9b43"/><path d="M-24-3H23" stroke="#fff1b2" stroke-width="2"/>
<path d="M1 0Q1-20 17-20Q18-5 1 0M0 1Q-11 16-18 3Q-10-7 0 1" fill="#6a974e"/><circle r="5" fill="#be4433"/></g>`
const ham=`<path d="M-78 4Q-78 -46 -9 -49Q53 -54 63 -12L52 30Q-9 64 -66 33Z" fill="#8d3220"/><ellipse cx="-16" cy="-6" rx="60" ry="39" fill="#b64e23"/>${many(6,i=>`<path d="M${-70+i*16} -15l30 35M${-58+i*16} 24l28 -42" stroke="#e99246" stroke-width="3"/>`)}${many(4,i=>`<ellipse cx="${25+i*16}" cy="${2+i*4}" rx="16" ry="34" transform="skewX(-11)" fill="#ef9878" stroke="#9c3a28" stroke-width="4"/>`)}`
const turkey=`<ellipse rx="74" ry="45" fill="#833111"/><ellipse cy="-5" rx="69" ry="40" fill="#bd571e"/><ellipse cx="-5" cy="-11" rx="53" ry="31" fill="#dc8025"/><path d="M-43 -24q23 -19 52 -9" stroke="#ffc869" stroke-width="6" fill="none"/>${[-1,1].map(sign=>`<g transform="scale(${sign} 1) rotate(24 66 8)"><path fill="#fff3cd" d="M73 -12L83 -31q-5 -10 5 -10q12 2 5 11L81 -8Z"/><path d="M80 -19Q63 -21 40 5Q25 42 62 34Q80 33 80 -19" fill="#9e431a"/><ellipse cx="59" cy="9" rx="17" ry="21" fill="#ce691f"/><path d="M46 11q1 -11 13 -16" stroke="#efa443" stroke-width="5" fill="none"/></g>`).join('')}`
const beef=`<rect x="-85" y="-35" width="115" height="72" rx="31" fill="#572814"/>
<rect x="-83" y="-38" width="110" height="64" rx="28" fill="#874321"/>
${many(3,i=>`<g transform="translate(${-60+23*i})"><path d="M0-35Q-14-7 2 32" stroke="#daa664" stroke-width="3" fill="none"/><path d="M4-17L12-22M5 4L13 1" stroke="#50230f" stroke-width="4" stroke-linecap="round"/></g>`)}
${many(4,i=>`<g transform="translate(${7+20*i} ${i*3-3}) rotate(${i*7-12})"><ellipse rx="22" ry="34" fill="#d99e68" stroke="#5b2617" stroke-width="5"/><ellipse rx="17" ry="28" fill="#b64e45"/><path d="M-12-10Q-3-24 12-11M-12 2Q-4 11 8 3" fill="none" stroke="#e68570" stroke-width="2.5"/></g>`)}`
const cover=`<defs><linearGradient id="silver"><stop stop-color="#67837e"/><stop offset=".24" stop-color="#f5fff8"/><stop offset=".52" stop-color="#b3c9c3"/><stop offset=".8" stop-color="#728c87"/><stop offset="1" stop-color="#d3e4db"/></linearGradient></defs>
<ellipse cy="4" rx="109" ry="48" fill="#526c63"/><ellipse rx="109" ry="48" fill="url(#silver)" stroke="#536f64" stroke-width="2"/>
<ellipse cy="-4" rx="99" ry="40" fill="none" stroke="#fffcde" stroke-width="2"/><path d="M-85-15Q-69-37-25-37" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>
<ellipse cy="-9" rx="19" ry="10" fill="#47605c" opacity=".65"/><path d="M-13-13V-23Q0-30 13-23V-13" stroke="#83521b" fill="none" stroke-width="8"/><path d="M-13-16V-24Q0-30 13-24V-16" stroke="#f8cb68" fill="none" stroke-width="5"/>`
const garnish=many(38,i=>`<ellipse cx="${Math.cos(i*.167)*97}" cy="${Math.sin(i*.167)*44}" rx="9" ry="7" fill="${['#506830','#86281d','#769451','#e8a135'][i%4]}"/>`)
const pie=`<circle r="50" fill="#995028"/><circle r="44" fill="#d17837"/>${many(28,i=>`<circle transform="rotate(${i*360/28})" cy="47" r="5.5" fill="#fac16b"/>`)}${many(8,i=>`<g transform="rotate(${i*45})"><path d="M0 0V42" stroke="#964827" stroke-width="2"/><path d="M-11 23q9 -10 16 -1q6 10 -4 13q-14 -2 -12 -12" fill="#fff4db" transform="rotate(22)"/></g>`)}`
const beans=many(21,i=>`<g transform="rotate(${i*107}) translate(${(i*9)%43} 0) rotate(${i*41})"><rect x="-12" y="-5" width="25" height="10" rx="5" fill="${['#8ea747','#446937','#d67622','#658b39'][i%4]}"/><path d="M-8 -2H7" stroke="#ffefa1" opacity=".48" stroke-width="2"/></g>`)
const roasts=new Map([['ham',ham],['glazed ham',ham],['turkey',turkey],['roast turkey',turkey],['roast beef',beef]])
function spread(winter,mainName,dishes){
 const name=mainName.trim().toLowerCase()
 const roast=roasts.get(name)
 const menu=new Set(dishes.map(dish=>dish.trim().toLowerCase()))
 const side=plate(44,76,menu.has('potatoes & green beans')||menu.has('green beans')?beans:napkin,55)
 const dessert=plate(454,80,menu.has('apple pie')||menu.has('pumpkin pie')?pie:napkin,57)
 return `<svg class="dishes" aria-hidden="true" viewBox="0 0 500 146"><defs><pattern id="cloth" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="${winter?'#862831':'#955123'}"/><path fill="#f5c5a4" opacity=".17" d="M0 0H14V32H0Z"/><path fill="#fff5dd" opacity=".14" d="M0 0H32V14H0Z"/></pattern></defs><rect width="500" height="146" fill="url(#cloth)"/>
 ${garland}${side}${dessert}<g transform="translate(250 80) rotate(-4)"><ellipse cy="6" rx="127" ry="61" fill="#392113" opacity=".3"/><ellipse rx="127" ry="61" fill="#fffcec"/><ellipse rx="120" ry="56" fill="none" stroke="#b79147" stroke-width="2"/><ellipse rx="107" ry="49" fill="#ded1a1"/>
 ${roast?garnish+roast:name?cover:''}</g></svg>`
}
const when=(date,label,txt,go)=>`<div class="when"><b>${esc(date)}</b><div><strong>${esc(label)}</strong><p>${esc(txt)}</p>${go||''}</div></div>`
const wrap=(lead,card,side)=>lead+`<div class="holiday"><article>${card}</article><div class="days">${side}</div></div>`
function revise(s,values){
 const next={...values}
 for(const k of Object.keys(values)){
  if(!/^task[0-6]$/.test(k))continue
  const buy='buy'+k.slice(-1)
  if(s[buy]===Dinner.jobs.xmas.defaults[buy]&&!Object.hasOwn(values,buy))next[buy]=''
 }
 return next
}
function grocery(s,j){
 const defaults=Dinner.jobs.xmas.defaults
 const key='buy'+j.i
 const same=s['task'+j.i]===defaults['task'+j.i]
 const item=j.buy===defaults[key]&&!same?'':j.buy
 if(j.i===0)return item
 if(same&&item===defaults[key]){
  if(j.i===4)return Math.ceil(s.heads/8)+' × 8-slice pie + cream'
  if(j.i===1)return Math.ceil(s.heads/8)+' × 64 fl oz cider + cinnamon sticks'
 }
 return (item||j.task)+' · '+s.heads+' serving'+(s.heads===1?'':'s')
}
function times(at,jobs){
 return jobs.map(j=>{const label=clock(at)+' '+j.task;at+=j.mins;return label}).join(' · ')
}
function xmas(s,p){
 const {lateStart,target,before,after,eve,early,late,issues,pending,guest,remaining}=p
 const names=jobs=>jobs.map(j=>j.task).join(', ')
 const ready=!issues.length&&!before&&target<1440
 const tab=(key,label)=>set(label,{view:key},'','id="view-'+key+'" aria-pressed="'+(s.view===key)+'"')
 const tasks=p.jobs.filter(j=>j.i!==0)
 const showList=s.view==='list'
 const rows=showList?remaining.filter(j=>j.buy||j.i!==0).map(j=>[grocery(s,j),j.task,'buy'+j.i]).concat(s.extra.trim()?[[s.extra,'Extras','extra']]:[]):
 tasks.map(j=>[j.task,j.slot==='guest'?s.helper||'Guest':j.slot==='early'?'Morning':j.slot==='eve'?'Dec 24':j.mins+' min','task'+j.i])
 const firstFree=[1,2,3,4,5,6].find(i=>!s['task'+i].trim())
 if(!showList&&/^task[1-6]$/.test(s.edit)&&!s[s.edit].trim())rows.push(['New dish','',s.edit])
 function editor(k){
  const i=k.slice(4)
  const drop={edit:'',[k]:'',['buy'+i]:'',['mins'+i]:15,['slot'+i]:'late',['extra'+i]:0}
  const controls=showList?field(s,k,'What to buy',k==='extra'?150:120,false):
   field(s,k,'Menu item',48,false)+num(s,'mins'+i,'Time needed (minutes)',1,720)+field(s,'buy'+i,'What to buy',120,false)
  return `<div class="write">${here(controls)}<div class="moves">${set('Done',{edit:''})}${!showList&&s[k].trim()?set('Remove dish',drop):''}</div></div>`
 }
 const labels=showList?'Shopping list':'Menu'
 const buttons=`<div class="paper-tabs">${tab('menu','Menu')}${tab('list','Shopping list')}</div>`
 const panel=`${spread(true,s.task2,tasks.map(j=>j.task))}<div class="page">${buttons}<div class="paper-title">${labels} for ${s.heads} · tap to edit</div>${showList?'<p class="hint">Example portions · one slice and 8 fl oz of cider each. Check your recipes and package sizes.</p>':''}
 ${rows.map(([label,sub,k])=>`<button class="dish" id="edit-${k}" data-pick="edit" value="${s.edit===k?'':k}" aria-expanded="${k===s.edit}"><span>${esc(label)}</span><small>${esc(sub)}</small><b>${k===s.edit?'−':'✎'}</b></button>${k===s.edit?editor(k):''}`).join('')}
 <div class="moves">${firstFree!==undefined?set('Add a dish',{edit:'task'+firstFree,view:'menu'},'top-task'+firstFree):''}${set(showList?'Review shopping list':'Full schedule',{request:showList?'shopping':'plan'},'reply')}</div></div>`
 const shop=remaining.filter(j=>j.i>0).map(j=>grocery(s,j))
 const action=ready&&!pending.length?(after?'Earliest dinner at ':'Dinner at ')+clock(target):'Check the schedule'
 const side=`<h2>Christmas week</h2>${when('Today','Set the menu','Ask about dietary needs. Plan '+s.heads+' serving'+(s.heads===1?'':'s')+' of each dish.'+(guest.length?' '+(s.helper||'A guest')+' has '+names(guest)+'.':''))}
 ${when('Dec 23','Shop for dinner',shop.slice(0,2).join(' · ')+(shop.length>2?' and more.':''),set('See shopping list',{view:'list'},'view-list'))}
 ${when('Dec 24','Get ahead',eve.length?eve.map(j=>j.task+' · '+j.mins+' min').join(', '):'Lay out serving dishes and clear the counters.')}
 ${when('Dec 25',action,(early.length?times(s.start,early)+'. ':'')+(s.trip?'Away '+clock(s.leave)+' – '+clock(s.home)+'. ':'')+(!ready?issues[0]||'Change the times below.':pending.length?'Check how long the make-ahead work will take to finish.':(late.length?times(lateStart,late)+'. ':'')+'Set out food at '+clock(target-s.finish)+'.'),jump('Adjust the timeline','intro'))}
 `
 return wrap(lead('Plan Christmas dinner',s,'Try this menu or swap in your favorites. Set dinner time to work back to your first task.'),panel,side)
}
function thanksgiving(s,r){
 const courses=[...(s.main?[[s.mainName,'mainName','serves','roast']]:[]),[s.first,'first','sidesServe','one'],...(s.include?[[s.last,'last','rollServe','two']]:[])]
 const list=courses.map(([name])=>name).join(', ')
 const short=courses.filter(([,,k])=>s[k]<s.heads)
 const panel=`${spread(false,s.main?s.mainName:'',[...courses.map(([name])=>name),...s.extras.split(',')])}<div class="page"><h2>Thanksgiving menu</h2><div class="paper-title">Oven dishes · tap to edit sample yields</div>
 ${courses.map(([name,k,y,t])=>`<button class="dish" id="cook-${k}" data-pick="edit" value="${s.edit===k?'':k}" aria-expanded="${s.edit===k}"><span>${esc(name)}</span><small class="${s.heads>s[y]?'warn':''}">${s.heads>s[y]?(s.heads-s[y])+' short':'Serves '+s[y]}</small><b>${s.edit===k?'−':'✎'}</b></button>
 ${s.edit===k?`<div class="write">${here(field(s,k,'Dish',45)+num(s,y,'How many does it serve?',1,200)+num(s,t,'Oven time (min)',1,t==='roast'?720:360))}${set('Done',{edit:''})}</div>`:''}`).join('')}
 ${short.length?`<div class="write"><strong>Scale these recipes for ${s.heads}</strong>${short.map(([name,k,y])=>set(name+' · '+s.heads+' ÷ '+s[y]+' ≈ '+Number((s.heads/s[y]).toFixed(2))+'× ingredients',{edit:k},'top-'+y)).join('')}<p class="hint">Check the pan size and cooking time before updating the yield. Or ask a guest to cover the extra portions below.</p></div>`:''}
 ${here(field(s,'extras','Other sides, drinks & dessert',160,false))}
 <div class="moves">${jump('Edit oven times','intro')}${jump('Add groceries','f-shopping')}</div></div>`
 const beginning=s.main?r.begin-s.change-s.roast-s.prep:Math.min(...r.slots.map(t=>t.a))
 const ok=r.slots.length&&beginning>=0&&r.reason!=='date'
 const side=`<h2>Your countdown</h2>
 ${when('Today','Confirm the guest list','Ask about foods to avoid and agree who brings '+(s.extras.trim()||'any extra dishes')+'.')}
 ${when('This week','Check recipes & shop','Plan for '+s.heads+' servings each of '+list+'. '+s.shopping)}
 ${when('Day before','Prep ahead',s.prepAhead||'Set the table, label the pans and clear fridge space.')}
 ${when('Thursday',ok?'Start at '+clock(beginning):'Check oven space',ok?(s.main?'Prep '+s.mainName+'. ':'')+r.slots.toSorted((a,b)=>a.a-b.a).map(t=>clock(t.a)+' · '+t.name).join(', ')+'. Dinner at '+clock(s.dinner)+'.':r.headline,jump('See the full oven plan','intro'))}`
 return wrap(lead('Plan Thanksgiving dinner',s,'Choose your menu, check portions and work back from dinner. Use your recipe times.'),panel,side)
}
const plateIcons=new Map([
 ['turkey',`<g transform="scale(.51)">${turkey}</g>`],['green beans',beans],['pie',pie],
 ['rolls',[[0,-22],[-22,14],[22,14]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle r="23" fill="#a85322"/><circle cy="-3" r="21" fill="#e39744"/><path d="M-16-6Q-7-16 4-17M-4-1L12-11" stroke="#ffe3a2" stroke-width="7" stroke-linecap="round"/></g>`).join('')],
 ['stuffing',many(18,i=>`<g transform="rotate(${i*139}) translate(0 ${Math.sqrt(i)*9}) rotate(${i*17})"><rect x="-14" y="-11" width="25" height="21" rx="5" fill="${['#955123','#da8838','#f0bb72'][i%3]}" stroke="#8e572d" stroke-width="2"/><path d="M-8-6L5-3" stroke="#ffe2a3" stroke-width="4"/><path d="M8 9L14 1" stroke="#58702f" stroke-width="6"/></g>`)],
 ['mashed potatoes',many(7,i=>`<circle transform="rotate(${i*60})" cy="${i===6?0:-21}" r="24" fill="#ffefbe" stroke="#e1bf7a" stroke-width="2"/>`)+'<rect x="-15" y="-12" width="30" height="23" fill="#ffbf33" transform="rotate(18)"/>'],
 ['cider','<rect x="-12" y="-46" width="24" height="28" rx="4" fill="#b0661b"/><rect x="-14" y="-46" width="28" height="10" rx="4" fill="#3d6440"/><rect x="-27" y="-27" width="54" height="70" rx="14" fill="#bc5a18"/><rect x="-24" y="-10" width="48" height="36" rx="5" fill="#fff4cc"/><circle cy="9" r="11" fill="#b73920"/><path d="M-2-1Q0-13 12-7Q10 0-2-1" fill="#496328"/>']
])
function portionRow(s,item,gear){
 const {dish,i,amount:a,owner,name}=item
 const expanded=s.editDish===i
 const who=owner==='me'?'Host plan':owner==='open'?'Unassigned':(name||'Guest')+' · check amount'
 const picture=plateIcons.get(dish.toLowerCase())||napkin
 const row=`<button class="portion" id="portion-${i}" data-pick="editDish" value="${expanded?-1:i}" aria-expanded="${expanded}">
 <svg aria-hidden="true" viewBox="-65 -65 130 130">${plate(0,0,picture)}</svg>
 <span><b>${esc(dish)}</b><small class="${owner==='open'?'warn':''}">${esc(who)}</small></span>
 <span><strong>${esc(a.total)}</strong><small>${esc(a.basis)}</small></span><i aria-hidden="true">✎</i></button>`
 const size=dish.toLowerCase()==='turkey'?`<button class="bird-link" data-trip="size" data-slot="${i}">${a.check?'Check turkey size':s['weight'+i]?'Check my bird':'Size a whole turkey'} <span>${a.check?'Review count & weight':s['shopNote'+i]||s['shopPrior'+i]?'Shopping note':s['left'+i]?'With leftovers':'People & leftovers'} →</span></button>`:''
 return row+size+(expanded?portionEdit(s,i,item,gear):'')
}
function portionEdit(s,i,item,gear){
 const a=item?.amount,key='yield'+i
 const target=a?`${s.heads} × ${s['each'+i]} = ${a.target}. `:''
 const advice=!a?'':!a.yieldSize?'Enter your yield to size the '+a.unit+'.':
   a.unit==='recipe'?'Check your pan size and cooking time.':a.total+' × '+a.yieldSize+' = '+(Number(s.heads)*s['each'+i]+a.spare)+'. '+(a.spare?a.spare+' extra.':'Exact fit.')
 const turkey=item?.dish.toLowerCase()==='turkey'
 const optional=(k,label,max,step=1)=>num({...s,[k]:s[k]||''},k,label,step,max,step).replace('required ','')
 const turkeyFields=()=>!s['recipe'+i]?set('Scale my own recipe instead',{['recipe'+i]:true}):`
   ${set('Use whole turkey estimate',{['recipe'+i]:false})}<div class="pair">${optional('pounds'+i,'Turkey in your recipe (lb)',500,0.01)}${optional(key,'Recipe serves',500)}</div>
   ${num(s,'each'+i,'Servings per person',1,20)}
   <p class="hint" aria-live="polite">${esc(a.ratio?a.ratio+' scaled to '+a.target+' gives '+a.total+'.':'Enter the weight and servings from the same recipe to estimate pounds for '+a.target+'.')}</p>`
 const amountField=a?num({...s,[key]:a.yieldSize||''},key,a.label+' per '+a.unit,1,500):''
 const editor=field(s,'dish'+i,'Dish or drink',45,false)+(a?
   (!a.example?select(s,'unit'+i,'Measure by',[['recipe','Recipe'],['pack','Pack']]):'')+
   (turkey?turkeyFields():`<div class="pair">${num(s,'each'+i,a.label+' per person',1,20)}${a.example?amountField:amountField.replace('required ','')}</div>
   <p class="hint" aria-live="polite">${esc(target+advice)}</p>`)+
   select(s,'who'+i,'Who’s covering it?',[['me','Host plan'],['open','Still open'],['yes','Guest confirmed']])+
   (item.owner==='yes'?field(s,'name'+i,'Guest name',32,false)+'<p class="hint">The guest agreed to the dish. Check the amount with them.</p>':'')+
   select(s,'kit'+i,'Serving gear you’ll supply',gear):'')
 return `<div class="write">${here(editor)}<div class="moves">${set('Done',{editDish:-1},item?'portion-'+i:'host-menu','class="primary"')}${item?set('Remove dish',{['dish'+i]:'',['who'+i]:'me',['kit'+i]:'none',editDish:-1},'host-menu'):''}</div></div>`
}
function hosting(s,items,gaps,inventory,loans,gear){
 const needs=gaps.map(g=>g.missing).join(', ')
 const open=items.filter(i=>i.owner==='open').map(i=>i.dish)
 const ready=s.arrival<=s.dinner
 const free=Array.from({length:9},(_,i)=>i).find(i=>!s['dish'+i].trim())
 const adding=s.editDish>=0&&!s['dish'+s.editDish]?.trim()
 const head=`<div class="host-title"><h1>What you need to host Thanksgiving</h1>
 <div class="moves">${ready?set('My full checklist',{request:'plan'},'reply','class="primary"'):''}${jump('Seats & supplies','host-table')}</div></div>`
 const food=`<div class="page" id="host-menu" tabindex="-1">
 <div class="pair">${here(num(s,'heads','People, including you',1,100)+time(s,'dinner','Dinner at'))}</div>
 <h2>Food &amp; drinks for ${s.heads}</h2>
 <p class="hint">Tap a dish to edit the example portions or choose who’s bringing it.</p>
 ${items.map(m=>portionRow(s,m,gear)).join('')}
 ${adding?portionEdit(s,s.editDish,null,gear):''}
 <div class="moves">${free!==undefined&&!adding?set('Add a dish',{editDish:free},'top-dish'+free):''}${open.length&&ready?set('Ask for a dish',{request:'help'},'reply'):''}</div>
 </div>`
 const side=`<h2>Hosting checklist</h2>
 ${when('01','Guests & dietary needs',ready?'':'Set arrival at or before '+clock(s.dinner)+'.',here(time(s,'arrival','Guests arrive')+check(s,'invitees','Confirmed headcount & food needs'))+(ready?set('Draft invitation',{request:'invite'},'reply'):''))}
 <div id="host-table" tabindex="-1">
 ${when('02','Seats & serving gear for '+s.heads,!s.counted?'Set a place for each guest and plan serving pieces for shared dishes.':needs?'Check for '+needs+'.':'Every item is covered.',jump('Count what I have','intro'))}
 <div class="gear-list">${inventory.map(g=>`<span>${g.need} × ${g.label.toLowerCase()}</span>`).join('')}</div>
 ${loans.length?when('Loans','Pickups & returns',loans.map(l=>l.text).join(', ')):''}
 ${when('03','Shopping & cleanup',s.supplies,jump('Edit supplies','f-supplies'))}</div>
 ${open.length&&ready?when('Help','Still open',open.join(', '),set('Ask for a dish',{request:'help'},'reply')):''}`
 return wrap(head,food,side)
}
function oven(s,r){
 return lead(s.sampleHost?'Will my dish fit the host’s oven?':'Can a guest use my oven?',s,'Check the pan, arrival time and other dishes before promising a rack.')+`<div class="guest-check">${s.bring?here(field(s,'dish','Guest dish',50)+time(s,'arrival',s.unload?'Parking at':'Ready at')+num(s,'unload','Unload (min)',0,180)+num(s,'duration','Bake (min)',1,300)):jump('Add a guest pan','f-bring')}</div>`
}
Dinner.holiday={xmas,thanksgiving,hosting,oven,grocery,revise}
})();
