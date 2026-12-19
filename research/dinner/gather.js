(function(){
  'use strict'
  if(!Dinner.holiday && typeof require==='function')require('./holiday.js')
  if(!Dinner.bird && typeof require==='function')require('./turkey.js')
  const {register,esc,num,field,select,choices,check,group,time,clock}=Dinner
  const pair=(a,b)=>`<div class="pair">${a}${b}</div>`
  const hint=text=>`<p class="hint">${esc(text)}</p>`
  const action=(values,label)=>`<button type="button" data-set="${esc(JSON.stringify(values))}">${esc(label)}</button>`
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const list=(values,joiner='and')=>values.length>1?values.slice(0,-1).join(', ')+' '+joiner+' '+values.at(-1):values.join('')
  const qty=(n,label)=>n+' '+label+(n===1?'':'s')
  const people=n=>n===1?'1 person':n+' people'
  const greeting=name=>name.trim()?`Hi ${name.trim()}! `:'Hi! '
  const section=(title,content)=>`<section class="ga-section"><h2>${esc(title)}</h2>${content}</section>`
  const lines=rows=>`<dl class="ga-lines">${rows.map(([left,right])=>`<div><dt>${esc(left)}</dt><dd>${esc(right)}</dd></div>`).join('')}</dl>`

  const tableware=[
    ['places','table space','Table spaces'],['chairs','chair','Chairs'],
    ['plates','plate','Plates'],['cups','glass','Glasses or cups'],
    ['forks','fork','Forks'],['knives','knife','Knives'],['napkins','napkin','Napkins']
  ]
  const serving=[['platters','platter','Platters'],['tongs','pair of tongs','Pairs of tongs'],
    ['bowls','serving bowl','Bowls'],['spoons','serving spoon','Serving spoons']]
  const gear=[
    ['platter','Platter + tongs'],['bowl','Bowl + spoon'],['tong','Just tongs'],
    ['spoon','Just a spoon'],['none','Comes equipped']
  ]
  const menu=[
    ['Turkey','me','platter',''],['Stuffing','me','spoon',''],
    ['Mashed potatoes','me','bowl',''],['Green beans','open','bowl',''],
    ['Rolls','open','tong',''],['Pie','open','none',''],['Cider','me','none',''],
    ['','me','none',''],['','me','none','']
  ]
  const portions=new Map([
    ['turkey',['recipe',10]],['stuffing',['recipe',8]],['mashed potatoes',['recipe',8]],['green beans',['recipe',8]],
    ['rolls',['bag',8,'roll']],['pie',['pie',8,'slice']],['cider',['bottle',8,'glass']]
  ])
  function amount(s,i,dish){
    const example=portions.get(dish.toLowerCase())
    const [unit,size,piece='serving']=example||[s['unit'+i],0]
    const each=s['each'+i],need=each*s.heads,yieldSize=s['yield'+i]||size
    const target=piece==='glass'&&need!==1?need+' glasses':qty(need,piece)
    const label=piece==='glass'?'Glasses':piece[0].toUpperCase()+piece.slice(1)+'s'
    const data={unit,example:!!example,label,yieldSize,target}
    if(dish.toLowerCase()==='turkey'){
      if(!s['recipe'+i])return {...data,...Dinner.bird.portion(s,i)}
      const lb=s['pounds'+i],serves=s['yield'+i]
      if(!(lb>0&&serves>0))return {...data,total:target,basis:'Estimate weight',note:target+' · check recipe for weight'}
      const pounds=Math.ceil(Math.round(lb*100)*need/serves)/100
      const basis=lb+' lb for '+serves
      return {...data,total:'≈ '+pounds+' lb',basis:target,note:target+' · ≈ '+pounds+' lb from '+basis,ratio:basis}
    }
    if(!yieldSize)return {...data,total:target,basis:'Add a yield',note:target+' · check '+unit+' size'}
    if(unit==='recipe'){
      const scale=Math.ceil(need*100/yieldSize)/100
      const basis=(need*100%yieldSize?'≈ ':'')+scale+'× recipe for '+yieldSize
      return {...data,total:target,basis,note:target+' · '+basis}
    }
    const packs=Math.ceil(need/yieldSize)
    const total=qty(packs,unit),basis=target+' · '+yieldSize+'/'+unit
    return {...data,total,basis,note:target+' · '+total+' × '+yieldSize,spare:packs*yieldSize-need}
  }
  function reviseHost(s,values){
    const updated={...values}
    for(const key of Object.keys(values)){
      if(!/^dish[0-8]$/.test(key)||values[key].trim().toLowerCase()===s[key].trim().toLowerCase())continue
      const i=key.slice(-1)
      Object.assign(updated,Dinner.bird.fields(i))
      updated['each'+i]=1
      updated['yield'+i]=0
      updated['pounds'+i]=0
      updated['unit'+i]='recipe'
      if(s['who'+i]==='yes')updated['who'+i]='open'
      updated['name'+i]=''
    }
    return updated
  }
  const loanSlots=Array.from({length:24},(_,i)=>'loan'+i)
  const emptyLoan=key=>({[key]:'',[key+'Qty']:0,[key+'From']:'',[key+'When']:'',[key+'Collected']:false})
  const equipment=[...tableware,...serving]
  function gearCount(id,n){
    const unit=equipment.find(([key])=>key===id)[1]
    return id==='places'?`table space for ${n}`:n===1?qty(1,unit):
      id==='cups'?`${n} glasses`:id==='knives'?`${n} knives`:id==='tongs'?`${n} pairs of tongs`:qty(n,unit)
  }
  function loansFor(s){
    const totals={...s},loans=[]
    for(const key of loanSlots){
      const id=s[key]
      if(!id)continue
      const n=s[key+'Qty']
      if(!equipment.some(([item])=>item===id)||!Number.isInteger(n)||n<1||n>100)throw Error('Invalid loan')
      totals[id]+=n
      const from=s[key+'From']||'Confirm lender',when=s[key+'When']||'Arrange pickup'
      const item=gearCount(id,n),label=item+' · '+from
      loans.push({key,item,label,lender:s[key+'From'],text:label+' · '+when,collected:s[key+'Collected']})
    }
    return {totals,loans,free:loanSlots.find(k=>!s[k])}
  }
  function ovenLink(s,dishes){
    const names=dishes.slice(0,3)
    if(!names.length)return []
    const main=names.length>1,include=names.length===3
    return [['thanksgiving','Check oven needs and times for '+list(names),{
      heads:s.heads,dinner:s.dinner,main,include,
      ...(main?{mainName:names[0]}:{}),first:names[main?1:0],...(include?{last:names[2]}:{})
    }]]
  }
  const hostDefaults={
    counted:false,loanLimit:0,...Object.assign({},...loanSlots.map(emptyLoan)),
    heads:10,arrival:900,dinner:960,chairs:8,places:8,plates:12,cups:10,forks:12,knives:12,napkins:16,
    platters:1,tongs:2,bowls:2,spoons:2,helper:'',request:'gear',focus:'all',
    place:'our place',pickup:'Wednesday evening',invitees:false,
    supplies:'Ice, drinks, foil, containers for leftovers',editDish:-1,
    ...Object.assign({},...menu.map(([dish,who,kit,name],i)=>({
      ...Dinner.bird.fields(i),['dish'+i]:dish,['who'+i]:who,['kit'+i]:kit,['name'+i]:name,['each'+i]:1,['pounds'+i]:0,['yield'+i]:0,['unit'+i]:'recipe'
    })))
  }
  function stock(s){
    const items=menu.map((_,i)=>({
      dish:s['dish'+i].trim(),owner:s['who'+i],kit:s['kit'+i],name:s['name'+i].trim(),i
    })).filter(m=>m.dish).map(m=>({...m,amount:amount(s,m.i,m.dish)}))
    const counts={platters:0,tongs:0,bowls:0,spoons:0}
    for(const {kit} of items){
      if(kit==='platter')counts.platters++
      if(kit==='platter'||kit==='tong')counts.tongs++
      if(kit==='bowl')counts.bowls++
      if(kit==='bowl'||kit==='spoon')counts.spoons++
    }
    const inventory=equipment.map(([id,,label])=>{
      const need=counts[id]??s.heads, short=Math.max(0,need-s[id])
      const missing=gearCount(id,short)+(id==='places'?' more':'')
      return {id,label,need,short,missing,have:s[id]}
    })
    const gaps=inventory.filter(g=>g.short)
    const full=Math.min(s.heads,...tableware.map(([key])=>s[key]))
    return {items,gaps,inventory,full}
  }

  function feast(s,full){
    const n=Math.min(s.heads,14),cols=Math.ceil(n/2),pitch=Math.min(103,454/cols)
    const scale=Math.min(1,pitch/87),start=s.heads-n
    const leaf=`<g id="gaLeaf"><path d="M0 0Q-5-12 16-15Q14-1 0 0" fill="#6b7f49"/>
      <path d="M-3 3L12-11" stroke="#394b37" fill="none"/></g>`
    const pumpkin=`<g id="gaGourd"><ellipse cx="2" cy="3" rx="16" ry="14" fill="#9e5522" opacity=".24"/>
      ${repeat(8,i=>`<ellipse rx="7" ry="14" transform="rotate(${45*i}) translate(0 -2)" fill="${i%2?'#d9682e':'#eb8a3d'}" stroke="#b05225"/>`)}
      <path d="M-5-5L0-3 3-7 3-2 7 1 2 1 0 6 -3 2 -6 3 -3 0Z" fill="#815131"/>
      <path d="M0 0Q-1-7 5-6" stroke="#4d542d" stroke-width="3" fill="none"/></g>`
    const sprig=`<g id="gaSprig"><path d="M-36 2Q-7-8 35 1" stroke="#65502b" fill="none"/>
      ${repeat(6,i=>`<use href="#gaLeaf" transform="translate(${i*10-31} -2) scale(1 ${i%2?1:-1})"/>`)}
      <circle cx="-12" cy="-6" r="4" fill="#ae3b32"/><circle cx="-6" cy="-9" r="3" fill="#972834"/>
      <circle cx="11" cy="5" r="4" fill="#bd3828"/></g>`
    const setting=i=>{
      const k=start+i, bottom=i%2, row=Math.floor(i/2)
      const x=250+(row-(cols-1)/2)*pitch+(bottom&&n%2?pitch/2:0)
      if(!s.counted)return `<g transform="translate(${x} ${bottom?214:86}) scale(${scale})">
        <circle r="32" fill="#fff9ec" fill-opacity=".7" stroke="#916138" stroke-width="2" stroke-dasharray="5 4"/>
        <g transform="rotate(${i%3*4-4})">
          <path d="M-24-14H24L30 12H-18Z" fill="#b17950"/>
          <rect x="-26" y="-15" width="50" height="32" rx="2" fill="#794b29" opacity=".25"/>
          <rect x="-27" y="-17" width="51" height="32" rx="2" fill="#fffbee" stroke="#c19047" stroke-width="1.5"/>
          <text x="-1" y="8" font-family="Georgia,serif" font-size="26" fill="#663724" text-anchor="middle">${k+1}</text>
          <use href="#gaLeaf" transform="translate(17 -10) scale(.65)"/>
          <circle cx="17" cy="-10" r="3.5" fill="#ac3e2b"/>
        </g></g>`
      const chair=k<s.chairs, space=k<s.places
      return `<g transform="translate(${x} ${bottom?214:86}) rotate(${bottom?0:180}) scale(${scale})">
        <g transform="translate(0 ${42/scale-42})">
        ${chair?`<rect x="-31" y="42" width="62" height="26" rx="10" fill="#654332"/>
          <rect x="-27" y="43" width="54" height="17" rx="8" fill="#6e8b73"/>
          <path d="M-30 60Q0 69 30 60" fill="none" stroke="#ad7651" stroke-width="5"/>`:
          '<rect x="-29" y="42" width="58" height="26" rx="9" fill="#ffe6ce" stroke="#a74526" stroke-dasharray="5 4" stroke-width="3"/>'}
        </g>
        ${space?'':'<rect x="-42" y="-40" width="84" height="77" rx="9" fill="#ffe9ca" stroke="#ac4629" stroke-width="2" stroke-dasharray="4 5"/>'}
        <circle cy="2" r="29" fill="#8a4d33" opacity=".15"/>
        <circle r="28" ${k<s.plates?'fill="#fffcf3" stroke="#779584"':'fill="#ffead8" stroke="#ab3a20" stroke-dasharray="4 4"'} stroke-width="2"/>
        ${k<s.plates?'<circle r="21" fill="none" stroke="#bfcabe"/><circle r="25" fill="none" stroke="#d6ac5b"/>':''}
        <g stroke="${k<s.forks?'#565d4c':'#af3927'}" stroke-width="2" stroke-linecap="round" fill="none" ${k<s.forks?'':'stroke-dasharray="4 4"'}>
          <path d="M-34-21V20M-37-21V-10Q-34-3-31-10V-21"/></g>
        <path d="M34 21V-22Q28-18 31-4H34" stroke="${k<s.knives?'#495849':'#ad3324'}" stroke-width="2.8" stroke-linecap="round" fill="#c4bc97" ${k<s.knives?'':'stroke-dasharray="4 4"'}/>
        <circle cx="28" cy="-31" r="8" fill="#fffdfa" fill-opacity=".7" stroke="${k<s.cups?'#76867c':'#ac3929'}" stroke-width="2" ${k<s.cups?'':'stroke-dasharray="3 3"'}/>
        ${k<s.napkins?`<g transform="rotate(-16)"><rect x="-9" y="-19" width="18" height="38" rx="2" fill="#ad4a37"/>
          <path d="M-6-19V19M-9-15H9M-9 15H9" stroke="#f7ba76" stroke-width="1.3"/>
          <path d="M-10 0H10" stroke="#f0c16b" stroke-width="6"/><use href="#gaLeaf" transform="scale(.56)"/></g>`:
          '<rect x="-8" y="-15" width="16" height="30" fill="none" stroke="#ac3929" stroke-width="2" stroke-dasharray="4 3"/>'}
        ${k>=full?`<g transform="translate(0 ${42/scale+13}) rotate(${bottom?0:180})"><circle r="12" fill="#a03924"/>
         <path d="M-6 0H6M0-6V6" stroke="white" stroke-width="3.3" stroke-linecap="round"/></g>`:''}</g>`
    }
    const description=!s.counted?`Table for ${people(s.heads)}. Inventory unchecked.`:
      `${full} of ${s.heads} complete settings.`+(full<s.heads?' Plus signs mark places with something missing.':'')
    return `<svg class="ga-art" role="img" aria-label="${description}" viewBox="0 0 500 300">
      <defs><pattern id="gaWood" width="58" height="300" patternUnits="userSpaceOnUse">
        <rect width="58" height="300" fill="#efdabc"/><path d="M0 0V300M8-10Q20 40 9 135T12 300M41 0Q55 44 42 97T39 300" fill="none" stroke="#d8b686" opacity=".52"/>
      </pattern><pattern id="gaCloth" width="18" height="18" patternUnits="userSpaceOnUse">
        <rect width="18" height="18" fill="#fff0d5"/><path d="M4 0V18M0 4H18" stroke="#edb98c" stroke-width="8" opacity=".28"/>
      </pattern>${leaf}${pumpkin}${sprig}</defs>
      <rect width="500" height="300" fill="url(#gaWood)"/>
      <rect x="10" y="51" width="480" height="211" rx="22" fill="#744933" opacity=".33"/>
      <rect x="9" y="45" width="482" height="210" rx="20" fill="url(#gaCloth)" stroke="#c08a53" stroke-width="2"/>
      <path d="M10 150H490" stroke="#f9d790" stroke-width="42"/><path d="M10 133H490M10 167H490" stroke="#bf813b" stroke-width="2" stroke-dasharray="4 2"/>
      ${repeat(6,i=>`<use href="#gaSprig" transform="translate(${55+i*78} 150) scale(${i%2?-1:1} 1)"/>`)}
      ${repeat(3,i=>`<use href="#gaGourd" transform="translate(${95+i*155} 150) rotate(${i*26})"/>`)}
      ${repeat(2,i=>`<g transform="translate(${173+i*154} 150)"><circle r="14" fill="#b66932"/><circle r="11" fill="#fffcdf"/><circle r="5" fill="#f9d783"/><path d="M1 1L-1-3" stroke="#5f4737" stroke-width="2"/></g>`)}
      ${repeat(n,setting)}</svg>`
  }

  function hostRender(s){
    const {totals,loans,free}=loansFor(s)
    const {items,gaps,inventory,full}=stock(totals)
    const open=items.filter(m=>m.owner==='open'),mine=items.filter(m=>m.owner==='me'),others=items.filter(m=>m.owner==='yes')
    const early=s.arrival<=s.dinner
    const missing=s.counted?gaps.map(g=>g.missing):[]
    const short=missing.length>0
    const focus=open.length===1?open[0]:open.find(m=>String(m.i)===s.focus)
    const target=s.helper.trim()
    const at=s.place.trim()?' at '+s.place.trim():''
    const timing=`Join us${at} from ${clock(s.arrival)}. We’ll eat at ${clock(s.dinner)}.`
    const outstanding=open.map(m=>m.dish)
    const needs=short?list(missing):'No equipment gaps'
    const hostJobs=mine.map(m=>m.dish)
    const count=people(s.heads)
    const hostPlan=mine.map(m=>['Host plan',m.dish+' · '+m.amount.note])
    const unclaimed=open.map(m=>['Ask for',m.dish+' · '+m.amount.note])
    const commitments=others.map(m=>['Guest confirmed',(m.name||'Name needed')+' · '+m.dish+'. Check amount with them — '+m.amount.note])
    const todo=[
      ['This week',s.invitees?`Count confirmed for ${count}.`:'Confirm the headcount and food restrictions before shopping.'],
      ...(items.length?[['Food & drinks','Check example portions against recipes and package sizes.']]:[]),
      ...hostPlan,
      ...(open.length?[['Still open',list(outstanding)+'. Ask who can cover each and what kitchen space they need.']]:[]),
      ...unclaimed,...commitments,
      ['Have ready',inventory.filter(g=>g.need).map(g=>gearCount(g.id,g.need)).join(', ')+'.'],
      ...(short?[['Borrow',needs+'.']]:[]),
      ...loans.map(l=>[l.collected?'Collected':'Pick up',l.text]),
      ...(mine.length?[['Oven','Check each recipe against the oven schedule.']]:[]),
      ['Shopping',s.supplies.trim()||'Check drinks, ice and cleanup supplies.'],
      ['Day before',`Lay out ${s.heads} settings. Match each dish to its serving gear. Clear counter and fridge space.`],
      [clock(s.arrival),'Meet guests. Show them where to set down dishes, coats and drinks.'],
      [clock(s.dinner),'Sit down together.'],
      ...loans.map(l=>['Return',l.label])
    ]
    const options=[...(short?[['gear','Borrow gear']]:[]),['invite','Invite'],...(open.length?[['help','Ask for a dish']]:[]),['plan','My checklist']]
    const request=options.some(([v])=>v===s.request)?s.request:'plan'
    const issues=early?[]:['Choose an arrival time no later than dinner.']
    if(!items.every(m=>gear.some(([key])=>key===m.kit)&&['me','open','yes'].includes(m.owner)))issues.push('Choose serving gear and a host or guest for every dish.')
    const role={gear:'Ask to borrow',invite:'Invite a guest',help:'Ask for a dish',plan:'Thanksgiving checklist'}
    let message
    if(request==='gear'){
      const when=s.pickup.trim()?' '+s.pickup.trim():' before Thanksgiving'
      const need=missing.map((word,i)=>gaps[i].id==='places'?'folding table space for '+gaps[i].short:word)
      const lent=loans.filter(l=>target&&l.lender.toLowerCase()===target.toLowerCase()).map(l=>l.item)
      const intro=lent.length?'Thanks for lending me '+list(lent)+' for Thanksgiving. I still need ':
        'I’m hosting '+count+' for Thanksgiving and could use '
      message=`${greeting(target)}${intro}${list(need)}. Could I borrow any of that${lent.length?' too':''}? I can pick up${when} and arrange a return time. Let me know which items and how many so I can cover the rest.`
    }else if(request==='invite'){
      message=`${greeting(target)}Would you join us for Thanksgiving${at}? Come over from ${clock(s.arrival)}. Dinner is at ${clock(s.dinner)}. Will you let me know how many are coming and any foods to avoid?${open.length?' If you’d like to bring something, we still need '+list(outstanding)+'. Check with me first about oven space.':''}`
    }else if(request==='help'){
      message=`${greeting(target)}Could you bring ${focus?focus.dish:list(outstanding,'or')} for Thanksgiving? We’re planning for ${count}.${focus?' Could you cover '+focus.amount.target+'?':''} ${timing} Please tell me ${focus?'if that works':'which one you’d like'} and if you need oven time here, including when your dish can go in and how long it needs.`
    }else message=`Thanksgiving${at} · ${count}\n`+todo.map(([title,text])=>`${title==='Collected'?'✓':'□'} ${title} — ${text}`).join('\n')
    const headline=!early?'Set arrival before dinner':!s.counted?'Count what you have for '+s.heads:full<s.heads?`${full} complete settings for ${s.heads}`:
      short?'The table is set. Check serving gear.':open.length?`${qty(open.length,'menu item')} still open`:'A place for everyone'
    const sub=!early?'Guests would arrive after dinner. Check the two times.':!s.counted?'Replace the sample counts below. Confirm them to see what’s missing.':short?`You still need ${list(missing.slice(0,3))}${missing.length>3?' and '+(missing.length-3)+(missing.length===4?' more item':' more kinds of supplies'):''}.`:
      open.length?`Still to cover — ${list(outstanding)}.`:`You have gear for ${count} and ${qty(items.length,'menu item')}.`
    const promised=g=>{
      const n=Math.min(s.loanLimit||g.short,g.short)
      return action({[free]:g.id,[free+'Qty']:n,[free+'From']:target,[free+'When']:s.pickup.trim(),loanLimit:0},
        g.id==='places'?'Add room for '+n+' more':'Add '+gearCount(g.id,n))
    }
    const recorded=loans.map(l=>'<div class="ga-loans">'+
      '<p><strong>'+esc(l.collected?'Collected':'Pick up')+'</strong> · '+esc(l.text)+'</p>'+
      action({[l.key+'Collected']:!l.collected},l.collected?'Needs pickup':'Mark collected')+
      action(emptyLoan(l.key),'Undo loan')+'</div>').join('')
    const borrow=short?'<div class="ga-loans"><h3>What did they promise?</h3>'+
      (!free?hint('All 24 loan entries are in use.'):request==='gear'?
        hint((target||'Lender to confirm')+' · '+(s.pickup.trim()||'Arrange pickup'))+gaps.map(promised).join(''):
        action({request:'gear'},'Record a loan'))+'</div>':''
    const row=g=>`<tr><th scope="row">${g.label}</th><td>${g.need}</td><td>${g.have}</td><td class="${s.counted&&g.short?'warn':'good'}">${s.counted?g.short||'✓':'—'}</td></tr>`
    const detail=section('Count before you shop',
      '<table class="ga-stock"><thead><tr><th>Equipment</th><th>Need</th><th>'+(s.counted?'Covered':'Example')+'</th><th>Short</th></tr></thead><tbody>'+
      inventory.map(row).join('')+'</tbody></table>'+
      hint('One of each at every place. Shared bowls, platters and utensils come from your menu.')+
      borrow+recorded)+
      section('Who’s bringing what',items.length?lines(items.map(m=>[m.owner==='me'?'Host plan':m.owner==='open'?'Still open':(m.name||'Guest')+' · check amount',m.dish+' · '+m.amount.note+' · '+gear.find(([id])=>id===m.kit)?.[1]])):hint('Add a main dish, sides, drinks or dessert to plan the meal.'))+
      (early?section('Through dinner',lines(todo.filter(([k])=>!['Host plan','Ask for','Guest confirmed','Still open'].includes(k)))):'')
    const counters=items=>`<div class="ga-counters">${items.map(([key,,label])=>num(s,key,label,0,500,1)).join('')}</div>`
    const controls=group(s.counted?'Your counts':'Enter your counts',
      pair(num(s,'heads','People, including you',1,100,1),num(s,'places','Table spaces',0,500,1))+
      pair(num(s,'chairs','Chairs',0,500,1),num(s,'plates','Plates',0,500,1))+
      hint('Count your own places and chairs. Promised loans are added separately.')+
      counters(tableware.slice(3))+counters(serving)+check(s,'counted','I checked these counts. Show what’s missing.')+
      pair(time(s,'arrival','Guests arrive'),time(s,'dinner','Dinner'))+
      field(s,'place','Where to meet',65,false)+
      check(s,'invitees','Headcount and food restrictions confirmed'))+
      group('Write to someone',choices({...s,request},'request','What do you need?',options)+
        (request!=='plan'?field(s,'helper','Who’s this for? (optional)',32,false):'')+
        (request==='gear'?field(s,'pickup','When can you collect it?',55,false)+
          num(s,'loanLimit','Next loan quantity (0 covers the whole gap)',0,100,1)+
          hint('Use Add under the equipment count to record each promised item.'):'')+
        (request==='help'&&open.length>1?select({...s,focus:focus?String(focus.i):'all'},'focus','Ask for', [['all','Let them choose'],...open.map(m=>[String(m.i),m.dish])]):''))+
      '<button data-go="host-menu">Edit dishes, portions &amp; serving gear ↑</button>'+
      group('Before guests arrive',field(s,'supplies','Drinks, cleanup & extras to buy',200,false))
    const caption=(s.heads>14?'Last 14 places shown. ':'')+(!s.counted?`${qty(s.heads,'place')} to check.`:
      (full<s.heads?'A + marks a place missing at least one item.':'Every place has a seat and a full setting.')+(open.length?` ${qty(open.length,'menu item')} still open.`:''))
    return {opening:Dinner.holiday.hosting(s,items,gaps,inventory,loans,gear),headline,sub,art:feast(totals,full),caption,
      controls,detail,recipient:role[request],message,issues,
      next:early?ovenLink(s,hostJobs):[]}
  }
  register('host',{title:'Hosting Thanksgiving',color:'#923823',paper:'#fff8ed',defaults:hostDefaults,render:hostRender,revise:reviseHost})

  const tasks=[
    ['Set the table','early',25,'Candles, napkins'],
    ['Spiced cider','early',15,'Cider, cinnamon sticks'],
    ['Glazed ham','late',95,'Ham, glaze'],
    ['Potatoes & green beans','late',25,'Green beans, potatoes'],
    ['Apple pie','eve',35,'Pie, cream'],
    ['','late',15,''],['','late',15,'']
  ]
  const stamp=(slot,task,mins,extra)=>[slot,mins,extra,task].join('|')
  const christmasDefaults={
    arrival:990,
    heads:8,dinner:1020,trip:false,view:'menu',edit:'',start:555,leave:690,home:900,finish:15,
    helper:'',offer:'3',request:'plan',extra:'Ice, gift bags, foil',
    ...Object.assign({},...tasks.map(([task,slot,mins,buy],i)=>({['task'+i]:task,['slot'+i]:slot,['mins'+i]:mins,['buy'+i]:buy,
      ['extra'+i]:0,['confirmed'+i]:stamp(slot,task,mins,0)})))
  }
  const duration=jobs=>jobs.reduce((sum,job)=>sum+job.mins,0)
  function calculate(s){
    const jobs=tasks.map((_,i)=>({
      task:s['task'+i].trim(),mins:s['mins'+i],slot:s['slot'+i],buy:s['buy'+i].trim(),extra:s['extra'+i],i
    })).filter(j=>j.task)
    const stage=k=>jobs.filter(j=>j.slot===k)
    const early=stage('early'),eve=stage('eve'),guest=stage('guest')
    const ahead=[...early,...eve].map(j=>({...j,stamp:stamp(j.slot,j.task,j.mins,j.extra)}))
    const pending=ahead.filter(j=>s['confirmed'+j.i]!==j.stamp)
    const late=stage('late').concat(ahead.filter(j=>j.extra>0).map(j=>({
      task:'Finish '+j.task,mins:j.extra
    })))
    const earlyMin=duration(early),lateMin=duration(late)+s.finish
    const earlyEnd=s.start+earlyMin
    const before=s.trip?Math.max(0,earlyEnd-s.leave):0
    const anchor=s.trip?s.home:earlyEnd
    const available=Math.max(0,s.dinner-anchor)
    const soonest=anchor+lateMin, after=Math.max(0,soonest-s.dinner)
    const lateStart=Math.max(anchor,s.dinner-lateMin)
    const target=lateStart+lateMin
    const remaining=jobs.filter(j=>j.slot!=='guest')
    const fixes=remaining.filter(j=>s.trip?(before&&!after&&j.slot==='early'&&j.mins>=before||
      after&&!before&&j.slot==='late'&&j.mins>=after):j.slot!=='eve'&&j.mins>=after).sort((a,b)=>a.mins-b.mins)
    const offer=remaining.find(j=>String(j.i)===s.offer)||fixes[0]||remaining[0]
    const issues=[]
    if(s.trip&&s.home<=s.leave)issues.push('Set the return later than the departure on Christmas Day.')
    if(s.trip&&s.start>s.leave)issues.push('Choose a morning start no later than departure.')
    if(duration(eve)>1440)issues.push('These tasks need more than a full day on Christmas Eve. Move some to another day.')
    if(!jobs.every(j=>['early','late','guest','eve'].includes(j.slot)))issues.push('Choose a time for each task.')
    return {jobs,early,late,eve,ahead,pending,guest,earlyMin,lateMin,earlyEnd,before,after,anchor,available,soonest,lateStart,target,remaining,fixes,offer,issues}
  }

  function winter(s,plan){
    const {available,lateMin,after,before,issues}=plan
    const mark=456*Math.min(1,available/Math.max(1,lateMin))
    const sunset=`<linearGradient id="gaSky" x2="0" y2="1">
        <stop stop-color="#123440"/><stop offset=".52" stop-color="#426b7d"/><stop offset="1" stop-color="#efa98c"/></linearGradient>
      <g id="gaPine">
        <path d="M-3 0V-19H3V0Z" fill="#462d29"/>
        ${repeat(4,i=>`<path d="M0 ${-70+12*i}l${12+i*3} ${22+i*3}q-${12+i*3} 6 -${24+i*6} 0Z" fill="${i%2?'#14403d':'#265651'}"/>
          <path d="M0 ${-70+12*i}l${10+i*3} ${19+i*3}l-${6+i*2} -4 -4 3 -3 -5 -${7+i*4} 6Z" fill="#e6f2fa"/>`)}
      </g>
      <g id="gaHouse">
        <rect x="-32" y="-45" width="64" height="45" fill="#ae4433"/><path d="M-32-45L0-69 32-45Z" fill="#9b3c31"/>
        <path d="M14-55V-69H23V-50" fill="#733433"/><path d="M12-69H25" stroke="#e9f2f4" stroke-width="4"/>
        <path d="M-40-41L0-72 40-41" fill="none" stroke="#412f32" stroke-width="9"/>
        <path d="M-41-45L0-76 41-45" fill="none" stroke="#edfbfc" stroke-width="8" stroke-linecap="round"/>
        ${[-20,20].map(x=>`<g transform="translate(${x} -22)"><rect x="-7" y="-9" width="14" height="18" fill="#ffdc84" stroke="#84392d" stroke-width="3"/>
          <path d="M-7 0H7M0-9V9" stroke="#ac6b3d" stroke-width="2"/><path d="M-9 10H9" stroke="white" stroke-width="3"/></g>`).join('')}
        <rect x="-7" y="-27" width="14" height="27" fill="#183c36"/>
        <circle cy="-18" r="5" fill="none" stroke="#93ae6a" stroke-width="4"/>
        <circle cy="-42" r="6" fill="#ffd590"/>
        <path d="M-36 0H34" stroke="#e8f5f3" stroke-width="5" stroke-linecap="round"/>
      </g>`
    const car=`<g transform="translate(248 147)">
        <ellipse cy="4" rx="54" ry="6" fill="#4e7587" opacity=".4"/>
        <path d="M-46-5V-18Q-46-23-35-24L-24-43H12L30-24Q49-24 48-11V-5Z" fill="#bb362a" stroke="#7e2921" stroke-width="2"/>
        <path d="M-31-25L-21-39H-9V-25ZM-5-39H10L23-25H-5Z" fill="#d2edea"/>
        <path d="M-37-20H41" stroke="#e9975c" stroke-width="2"/>
        <path d="M-5-18H2M-48-7H-41M39-7H50" stroke="#f7cab2" stroke-width="3"/>
        <circle cx="44" cy="-17" r="4" fill="#ffd982"/>
        ${[-28,28].map(x=>`<circle cx="${x}" cy="-6" r="10" fill="#21363f"/><circle cx="${x}" cy="-6" r="4" fill="#e9f2ec"/>`).join('')}
        <path d="M-29-45H15" stroke="#183443" stroke-width="4"/>
        <rect x="-23" y="-61" width="21" height="15" fill="#edac49"/><path d="M-13-61V-46" stroke="#a3382e" stroke-width="4"/>
        <rect x="-1" y="-57" width="13" height="11" fill="#245641"/><path d="M6-57V-46" stroke="#fcdd88" stroke-width="2"/>
      </g>`
    const heading=s.trip?`Away ${clock(s.leave)} – ${clock(s.home)}`:'Christmas Day at home'
    const left=before?`${before} min short before leaving`:`${available} min free`
    const right=before?'':`${lateMin} min needed`
    return `<svg class="ga-art" viewBox="0 0 500 264" role="img" aria-label="${esc(issues[0]||heading+'. '+left+'. '+right)}">
      <defs>${sunset}</defs>
      <rect width="500" height="170" fill="url(#gaSky)"/>
      ${repeat(57,i=>`<circle cx="${i*271%499}" cy="${42+i*79%82}" r="${i%3*.52+.65}" fill="#fff" opacity=".86"/>`)}
      <circle cx="383" cy="65" r="20" fill="#fff3c8"/><circle cx="383" cy="65" r="25" fill="#ffebbe" opacity=".18"/>
      <path d="M0 116Q116 47 240 100T500 83V184H0Z" fill="#abc3d1"/>
      ${repeat(24,i=>`<use href="#gaPine" transform="translate(${i*23} ${117+i*13%22}) scale(${.34+i*19%7*.046})"/>`)}
      <path d="M0 123Q171 96 290 122T500 102V192H0Z" fill="#dceef0"/>
      <use href="#gaHouse" transform="translate(94 147) scale(1.17)"/>
      <use href="#gaHouse" transform="translate(415 129) scale(.75)"/>
      ${[9,33,151,177,343,364,465,497].map((x,i)=>`<use href="#gaPine" transform="translate(${x} ${154-i%3*7}) scale(${.85+i*13%4*.18})"/>`).join('')}
      <path d="M0 153Q140 122 245 151T500 138V195H0Z" fill="#fffdf3"/>
      <path d="M0 176Q185 121 328 152T510 148" stroke="#b1ced8" stroke-width="25" fill="none"/>
      <path d="M0 176Q185 121 328 152T510 148" stroke="#fffef7" stroke-width="2" stroke-dasharray="12 8" fill="none"/>
      ${s.trip?car:''}
      <text x="250" y="30" text-anchor="middle" font-size="21" font-weight="600" fill="#fffbef">${esc(heading)}</text>
      <path d="M0 173Q110 161 248 180T500 164V264H0Z" fill="#103f40"/>
      ${issues.length?'':`<g fill="#fff7df" font-size="20" font-weight="600">
        <text x="22" y="217">${left}</text><text x="478" y="217" text-anchor="end">${right}</text>
        ${before?'':`<rect x="22" y="232" width="456" height="12" rx="5" fill="#47716a"/>
          <rect x="22" y="232" width="${after?456:456*lateMin/Math.max(1,available)}" height="12" rx="5" fill="#e5ce89"/>
          ${after?`<rect x="${22+mark}" y="232" width="${456-mark}" height="12" rx="4" fill="#ef825e"/><path d="M${22+mark} 227v22" stroke="#fffdf3" stroke-width="3"/>`:''}`}
      </g>`}
    </svg>`
  }

  function christmasRender(s){
    const p=calculate(s)
    const {jobs,early,late,eve,ahead,pending,guest,earlyMin,lateMin,before,after,anchor,lateStart,target,remaining,fixes,offer,issues}=p
    const helper=s.helper.trim()||'A guest'
    const count=people(s.heads)
    const isValid=!issues.length
    const nextDay=target>=1440
    const blocked=before||after
    const dinner=clock(s.dinner)
    const when=clock(target)
    const labelDay=s.trip?'after you get home':'after morning jobs'
    const arrivals=Math.min(target,Math.max(s.arrival,s.trip?s.home:0))
    const arrivalLine='Please come at '+clock(arrivals)+'.'
    const unchecked=list(pending.map(j=>j.task))
    const provisional=pending.length>0
    const recipientName=s.helper.trim()
    const returnLine=s.trip?`We’re away from ${clock(s.leave)} until ${clock(s.home)}.`:''
    const minDiff=lateStart-anchor
    const earliest=nextDay?'The work spills into tomorrow.':`The earliest dinner is ${when}.`
    const headline=!isValid?'Check Christmas Day times':before?`${before} min short before the visit`:after?`${after} min short for ${dinner}`:provisional?'Check the remaining work':`Dinner fits at ${dinner}`
    const sub=!isValid?issues[0]:before?`Morning jobs need ${earlyMin} min. You have ${s.leave-s.start} before leaving.`:after?
      `${earliest} You need ${lateMin} min ${labelDay}.`:
      provisional?`${dinner} leaves ${pending.reduce((a,j)=>a+j.extra,0)+minDiff} min ${labelDay} for ${unchecked}. Confirm the time needed below.`:
      `Start the last ${lateMin} min at ${clock(lateStart)}. ${minDiff?`You have ${minDiff} min free ${labelDay}.`:'There’s no spare time.'}`
    const canStartSooner=before&&s.start-before>=0
    const firstLate=fixes.find(j=>j.slot==='late')
    const canUseMorning=s.trip&&after&&!before&&firstLate&&firstLate.mins<=s.leave-p.earlyEnd
    const change=before?(canStartSooner?action({start:s.start-before},'Start at '+clock(s.start-before)):''):
      after&&!nextDay?action({dinner:target},'Move dinner to '+when):''
    const relief=canUseMorning?action({['slot'+firstLate.i]:'early'},'Move '+firstLate.task+' to morning'):''
    const earlier=fixes[0]
    const suggestions=blocked&&isValid?`<div class="ga-fix">${change}${relief}${!relief&&earlier?action({['slot'+earlier.i]:'eve'},'Move '+earlier.task+' to Dec 24'):''}
      ${hint(earlier?'Move a task only if it can be done earlier. You can also ask a guest below.':'Move work to an earlier day or ask for help below.')}</div>`:''
    const shopping=remaining.filter(j=>j.buy||j.i!==0).map(j=>[j.task,Dinner.holiday.grocery(s,j)])
    if(s.extra.trim())shopping.push(['Extras',s.extra.trim()])
    const shoppingText=shopping.map(([what,buy])=>'□ '+what+' — '+buy).join('\n')||'Check your menu for anything to buy.'
    const setup=[['Dec 23',`Check labels, quantities for ${count} and store hours. Pick up the shopping list.`],
      ...eve.map(j=>['Dec 24',j.task+' · '+j.mins+' min']),
      ['Dec 24','Confirm guest plans and clear the work surfaces.']]
    function intervals(at,block){
      const rows=[]
      for(const j of block){
        const until=at+j.mins
        rows.push([clock(at)+' – '+clock(until),j.task])
        at=until
      }
      return rows
    }
    const timeline=[]
    if(isValid&&!before&&!nextDay){
      timeline.push(...intervals(s.start,early))
      if(s.trip)timeline.push([clock(s.leave)+' – '+clock(s.home),'Away · include travel time'])
      if(minDiff)timeline.push([clock(anchor)+' – '+clock(lateStart),'Free · '+minDiff+' min'])
      timeline.push(...intervals(lateStart,late))
      for(const j of guest)timeline.push(['By '+clock(target-s.finish),helper+' · '+j.task+' ready'])
      timeline.push([clock(target-s.finish)+' – '+when,'Set out dishes and serve'],[when,'Dinner for '+count])
    }
    const caution=provisional?'Tentative. Confirm time before serving for '+unchecked+'.':''
    const detail=(caution?'<p class="warn">'+esc(caution)+'</p>':timeline.length?hint('Guests arrive at '+clock(arrivals)+'.'):'')+section(timeline.length?(after?'If you eat at ':'Christmas Day · ')+when:'Christmas Day',
        timeline.length?lines(timeline):hint(!isValid?issues[0]:before?'Make room for morning jobs before setting the rest of the clock.':'Move work off Christmas Day to finish before midnight.'))+
      section('Shopping · Dec 23',shopping.length?lines(shopping):hint(shoppingText))+
      section('Christmas Eve'+(eve.length?' · '+duration(eve)+' min of tasks':''),lines(setup.slice(1)))
    const selected=offer?String(offer.i):''
    const canAsk=offer&&isValid
    const afterAsk=offer?calculate({...s,['slot'+offer.i]:'guest'}):null
    const askSaves=canAsk&&!afterAsk.after&&!afterAsk.before&&!afterAsk.pending.length
    const deadline=canAsk&&!afterAsk.pending.length&&!afterAsk.before&&afterAsk.target<1440?clock(afterAsk.target-s.finish):null
    const menuOptions=[['family','Tell family'],...(deadline?[['help','Ask for help']]:[]),['shopping','Shopping'],['plan','My schedule']]
    const request=menuOptions.some(([key])=>key===s.request)?s.request:'plan'
    const guestControls=group('One guest can help',field(s,'helper','Guest name',32,false)+
      (canAsk?select({...s,offer:selected},'offer','Ask them to cover',remaining.map(j=>[String(j.i),j.task]))+
        hint(`If they cover ${offer.task}, you save ${offer.mins+(offer.slot==='late'?0:offer.extra)} min overall. ${afterAsk.pending.length?'Confirm remaining work before asking.':askSaves?'Dinner fits at '+dinner+'.':'You’ll still need to change the schedule.'}`)+
        (deadline?action({['slot'+offer.i]:'guest',request:'family'},'They confirmed '+offer.task):''):hint(remaining.length?'Check the times before asking for help.':'You’ve handed off every listed task.'))+
      choices({...s,request},'request','Take this with you',menuOptions))
    const finishControls=ahead.length?group(s.trip?'Minutes still needed after returning':'Minutes still needed before dinner',
      hint('These blocks follow the other dinner tasks. Include all remaining work. Confirm zero only if nothing is left to do.')+
      [...pending,...ahead.filter(j=>s['confirmed'+j.i]===j.stamp)].map(j=>
        pair(num(s,'extra'+j.i,j.task+' (min)',0,720,1),s['confirmed'+j.i]===j.stamp?
          hint(j.extra+' min counted'):action({['confirmed'+j.i]:j.stamp},'Confirm '+j.extra+' min for '+j.task))).join('')):''
    const controls=group('Christmas Day',pair(time(s,'dinner','Dinner at'),num(s,'heads','People, including you',1,100,1))+
      time(s,'arrival','Guests arrive')+
      (s.arrival!==arrivals&&!before&&!nextDay?hint('Suggesting '+clock(arrivals)+' so guests arrive while you’re home and by dinner.'):'')+
      check(s,'trip','We’ll be out for a family visit')+
      (s.trip?pair(time(s,'leave','Leave home'),time(s,'home','Back home'))+hint('Include both drives. No work at home during the visit.'):'')+
      pair(time(s,'start','Morning start'),num(s,'finish','Set out food (min)',1,180,1))+
      suggestions)+(provisional?finishControls:'')+guestControls+
      group('Your tasks, in order',hint('One cook, one block at a time. Replace examples with your full times, including setup and waits. If jobs overlap in your kitchen, enter them together as one block. Clear a task to drop it.')+
      repeat(Math.min(tasks.length,Math.max(...jobs.map(j=>j.i),-1)+2),i=>{
        const named=s['task'+i].trim()
        return `<div class="ga-menu">${pair(field(s,'task'+i,named?'Task '+(i+1):'Add a task',48,false),num(s,'mins'+i,'Minutes',1,720,1))}
          ${named?select(s,'slot'+i,'When', [['early',s.trip?'Before the visit':'Morning'],['late',s.trip?'After the visit':'Before dinner'],['eve','Christmas Eve'],['guest','Guest confirmed']])+
          (s['slot'+i]!=='guest'?field(s,'buy'+i,'What to buy',120,false):hint(helper+' handles this away from your kitchen.')):''}</div>`
      })+field(s,'extra','Other shopping',150,false))+(provisional?'':finishControls)
    let message
    const recipient={family:'Text the family',help:'Ask '+(recipientName||'a guest')+' for help',shopping:'Shopping list',plan:'My Christmas schedule'}[request]
    const guests=guest.length?` ${helper} is covering ${list(guest.map(j=>j.task))}.`:''
    if(request==='family'){
      message=provisional?`I’m checking how much work is left for ${unchecked}. Please hold off on setting an arrival time for Christmas dinner. I’ll confirm when to come and when we’ll eat.`:before||nextDay?`I’m still working out Christmas dinner. ${returnLine} I can’t confirm ${dinner} yet. Please hold off on planning around it. Can anyone take on a task?`:
        after?`Could we move Christmas dinner from ${dinner} to ${when}? ${returnLine} I need ${lateMin} minutes at home from ${clock(anchor)} to get everything on the table. ${arrivalLine}${guests} Would that work for everyone?`:
        `Let’s eat at ${dinner} on Christmas Day. ${arrivalLine} ${returnLine} I’ll start the final stretch at ${clock(lateStart)}.${guests} Can you confirm how many are coming and any foods to avoid?`
    }else if(request==='help'){
      message=`${greeting(recipientName)}Could you take care of ${offer.task} for Christmas dinner for ${count}?${offer.buy?' Can you also pick up '+offer.buy+'?':''} We’d need everything ready by ${deadline} on Christmas Day without using our kitchen.${guest.length?' This would be in addition to '+list(guest.map(j=>j.task))+'.':''} ${askSaves?'That lets us eat at '+dinner+'.':'I’d still need to move dinner to '+clock(afterAsk.target)+'.'} Does that work?`
    }else if(request==='shopping'){
      message=`Christmas dinner · ${count} · Dec 23\n${shoppingText}${guest.length?'\n'+helper+' is covering '+list(guest.map(j=>j.task))+'.':''}`
    }else message=`Christmas dinner · ${count}${caution?'\n'+caution:(!before&&!nextDay?'\nGuests arrive at '+clock(arrivals):'')}\n\nShopping · Dec 23\n${setup[0][1]}\n${shoppingText}\n\nChristmas Eve\n${setup.slice(1).map(([,v])=>'□ '+v).join('\n')}\n\nChristmas Day${after&&!before&&!nextDay?' · proposed later dinner':''}\n${timeline.length?timeline.map(([t,w])=>t+'  '+w).join('\n'):headline+'. '+sub}`
    return {opening:Dinner.holiday.xmas(s,p),headline,sub,controls,detail,recipient,message:message.replace(/  +/g,' '),issues,
      art:winter(s,p),caption:isValid?(provisional?caution:before?'Morning tasks run into the visit.':after?'Coral marks work that won’t fit before dinner.':'Gold shows time reserved for the final stretch.'):'',
      next:[['christmas','Plan a Christmas potluck contribution',{heads:s.heads}]]}
  }
  register('xmas',{title:'Christmas dinner',color:'#164d50',paper:'#f3f7f4',defaults:christmasDefaults,render:christmasRender,revise:Dinner.holiday.revise})
})();
