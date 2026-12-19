(function () {
  const {register, esc, num, field, select, choices, check, group} = Dinner
  const repeat = (count, draw) => Array.from({length:count}, (_,i) => draw(i)).join('')
  const pair = (first, second) => '<div class="pair">'+first+second+'</div>'
  const plural = (n, one, many=one+'s') => n+' '+(n===1 ? one : many)
  const people = n => plural(n, 'person', 'people')
  const money = cents => '$'+(cents/100).toFixed(2)
  const cost = dollars => Math.round(dollars*100)
  const list = xs => xs.length<3 ? xs.join(' and ') : xs.slice(0,-1).join(', ')+', and '+xs.at(-1)
  const button = (data, text) => '<button type="button" data-set="'+esc(JSON.stringify(data))+'">'+text+'</button>'

  // Shelf illustrations share a baseline so a different price never shifts the goods.
  const packet = {
    skewers: `<ellipse cx="65" cy="75" rx="63" ry="49" fill="#7b5642"/><ellipse cx="65" cy="71" rx="63" ry="50" fill="#fffbec"/><ellipse cx="65" cy="71" rx="53" ry="40" fill="#f6e7c8"/>
      ${repeat(3,i=>`<g transform="translate(${31+i*34} ${i===1?6:13}) rotate(${(i-1)*22} 0 55)">
      <rect x="-2" width="4" height="104" rx="2" fill="#92502e"/><rect x="-4" width="8" height="12" rx="4" fill="#b5804a"/>
      ${[24,86].map(y=>`<circle cy="${y+2}" r="16" fill="#ad2916"/><circle cy="${y}" r="15" fill="#e34022"/><ellipse cy="${y-6}" cx="-6" rx="5" ry="3" fill="#ffb16a"/>`).join('')}
      <circle cy="58" r="17" fill="#e4bb81"/><circle cy="56" r="16" fill="#fff8da"/><path d="M-11 51Q-9 45 1 44" stroke="white" stroke-width="4" fill="none"/>
      <path d="M-11 70L11 70" stroke="#e5bc7a" stroke-width="1.5"/></g>`)}
      `,
    hummus: `<ellipse cx="67" cy="74" rx="66" ry="54" fill="#355749"/><ellipse cx="67" cy="70" rx="66" ry="55" fill="#58846c"/>
      ${repeat(26,i=>`<g transform="translate(67 70) scale(1 .83) rotate(${i*360/26})"><rect x="-5.5" y="-62" rx="5" width="11" height="35" fill="${['#f99b35','#e0672a','#96cb82'][i%3]}"/><path d="M-2 -59V-38" stroke="#ffdfa6" stroke-width="2"/></g>`)}
      <ellipse cx="67" cy="71" rx="36" ry="30" fill="#704d35"/><ellipse cx="67" cy="69" rx="36" ry="30" fill="#ebc17f" stroke="#fffbdd" stroke-width="5"/>
      <path d="M41 66C44 31 117 53 91 81S36 70 55 61S77 70 64 72" stroke="#ffe1a5" fill="none" stroke-width="5" stroke-linecap="round"/>
      <path d="M55 69l8 3m0 -15l4 3m5 11l5 -2m-19 8l8 3" stroke="#804525" stroke-width="3"/>
      `,
    chips: `<g transform="rotate(-9 59 75)">
      <path fill="#ad3c2d" d="M20 14H99L93 36Q104 64 93 104L99 120H20L24 105Q11 66 24 28Z"/>
      <path fill="#df5436" d="M20 14H99L90 36Q97 78 86 104L93 116H26L30 106Q14 70 24 28Z"/>
      <path d="M21 20H97M22 114H95" stroke="#78311f" stroke-width="3" stroke-dasharray="2 2"/>
      <path fill="#ffbf51" d="M24 28Q57 38 91 28L90 37Q54 50 21 40ZM23 92Q64 110 89 92L90 101Q58 116 24 103Z"/>
      <circle fill="#fef4ca" cx="56" cy="68" r="27"/>
      <path d="M32 72L52 47L65 76Z" fill="#f6aa28" stroke="#d28419" stroke-width="2" stroke-linejoin="round"/>
      <path d="M46 62L76 58L59 88Z" fill="#ffd96b" stroke="#d28419" stroke-width="2" stroke-linejoin="round"/>
      <path d="M44 65l2 1m4-11l1 2m9 18l2-1m2-9l-1 1m-9 1l2 1" stroke="#895019" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g transform="translate(74 64)">
        <rect x="2" y="5" width="50" height="52" rx="9" fill="#883022"/>
        <rect x="5" y="10" width="42" height="44" rx="5" fill="#c84426"/>
        <path d="M2 18H52V45H2Z" fill="#ffebaf"/>
        <path d="M4 13V48" stroke="#fff" opacity=".6" stroke-width="3"/>
        <rect width="54" height="10" rx="3" fill="#23493a"/>
        <circle cx="27" cy="33" r="10" fill="#e74125"/>
        <path fill="#2d7646" d="M27 27L17 23L26 23L30 16L29 23L36 22Z"/>
      </g>`,
    cookies: `<g transform="rotate(6 66 72)">
      <rect x="9" y="25" width="116" height="96" rx="5" fill="#9d5939"/>
      <rect x="9" y="19" width="116" height="95" rx="5" fill="#d89152"/>
      <rect x="16" y="25" width="102" height="80" rx="8" fill="#66351d" stroke="#fcefcb" stroke-width="3"/>
      ${repeat(6,i=>`<g transform="translate(${35+i%3*31} ${47+Math.floor(i/3)*34}) rotate(${i*37})">
        <circle r="18" fill="#af532a"/>
        <circle cx="-1" cy="-1" r="16" fill="#ffbf63"/>
        <path d="M-10 -10a14 14 0 0 1 15 -3" fill="none" stroke="#ffe09a" stroke-width="2"/>
        <path fill="#773016" d="M-4 -8l5 1 -2 5 -4 -2ZM6 -2h5v5H7ZM-11 2l6 2 -3 5 -4 -2ZM1 8l2 -3 4 3 -3 4Z"/>
      </g>`)}
      <path d="M9 57H125V77H9Z" fill="#ae3e43"/>
      <path d="M10 60H124M10 74H124" stroke="#ffd88d" stroke-dasharray="3 3"/>
      <circle cx="67" cy="67" r="19" fill="#fff4c9" stroke="#ae3e43" stroke-width="3"/>
      <path d="M67 54l4 8 9 2 -7 6 2 8 -8 -4 -8 4 2 -8 -7 -6 9 -2Z" fill="#cf4e3d"/>
    </g>`,
    fruit: `<defs><pattern id="fruit-net" width="12" height="15" patternUnits="userSpaceOnUse"><path d="M0 8L6 0L12 8L6 15Z" stroke="#ad4a21" stroke-width="1" fill="none"/></pattern></defs>
      <path d="M53 26L40 6L60 12L76 6L84 13L69 26L117 74Q136 117 99 120H34Q0 111 19 72Z" fill="#cd6328"/>
      ${[[59,49],[87,65],[38,75],[68,81],[99,99],[39,101],[71,104]].map(([x,y],i)=>`<g transform="translate(${x} ${y})">
        <ellipse rx="22" ry="20" fill="#cc5112"/>
        <ellipse cx="-2" cy="-3" rx="20" ry="17" fill="${i%2?'#ff9b24':'#ffb02b'}"/>
        <path d="M-16 -8q5 -8 12 -7" fill="none" stroke="#ffdb75" stroke-width="3" stroke-linecap="round"/>
        <path d="M0 -13Q-6 -29 -17 -22Q-10 -13 0 -13Z" fill="#327445"/>
      </g>`).join('')}
      <path d="M53 26L40 6L60 12L76 6L84 13L69 26L117 74Q136 117 99 120H34Q0 111 19 72Z" fill="url(#fruit-net)" opacity=".7"/>
      <path d="M49 26H73" stroke="#154b3c" stroke-width="8"/>
      <g transform="rotate(-12 60 65)"><rect x="24" y="47" width="80" height="36" rx="6" fill="#204e3c"/><path fill="#ffecac" d="M45 59H85V63H45ZM52 68H78V71H52Z"/></g>`,
    water: repeat(2,i=>`<g transform="translate(${15+i*48} ${10+18*i})">
      <path d="M6 3H49L55 13V81L49 91H6L0 81V13Z" fill="#2e7294"/>
      <path d="M8 5H40L46 12V83L41 88H8L3 80V13Z" fill="${i?'#58bfd1':'#85c4b5'}"/>
      <path d="M4 3H51M5 90H50" stroke="#5c6669" stroke-width="5" stroke-linecap="round"/>
      <path d="M5 2H49M6 89H47" stroke="#f9fff3" stroke-width="2"/>
      <path d="M1 58Q13 48 25 58T54 58V68Q40 78 25 68T1 68Z" fill="#fffdf2"/>
      <path d="M7 15V77" stroke="#fff" stroke-width="4" opacity=".32"/>
      <circle cx="27" cy="37" r="14" fill="#ffcf5b"/>
      <path fill="#1c6245" d="M25 25Q29 9 43 14Q39 27 25 25"/>
      <g fill="#fff"><circle cx="42" cy="73" r="3"/><circle cx="37" cy="80" r="2"/><circle cx="45" cy="35" r="2"/></g>
    </g>`)
  }
  const shelf = [
    {id:'chips', title:'Chips & salsa', name:'tortilla chips and salsa', aisle:'Snack aisle',
      kitLabel:'two bowls, a spoon and napkins', extras:4,
      setup:'Pour out a little at a time. Keep the spoon in the salsa bowl and the spare bags under the table.',
      rows:[['chips','Tortilla chips','bag','oz',12,1,3.49], ['salsa','Salsa','jar','oz',16,1,3.29]]},
    {id:'hummus', title:'Hummus & veggies', name:'hummus and sliced veggies', aisle:'Produce & deli',
      kitLabel:'a platter, tongs and a spoon', extras:4,
      setup:'Pick up ready-to-eat veggie sticks. Set the open hummus tub in the middle of the platter and fan the veggies around it.',
      rows:[['dip','Hummus','tub','oz',12,1,3.99],['veg','Pre-cut veggie sticks','bag','oz',24,2,4.49]]},
    {id:'skewers', title:'Caprese bites', name:'tomato and mozzarella bites', aisle:'Produce & deli',
      kitLabel:'a plate and cocktail picks', extras:3,
      setup:'Slip a pearl of mozzarella between two grape tomatoes on each pick. Set any extras around the edge of the plate.',
      rows:[['tomatoes','Grape tomatoes','box','tomatoes',24,4,2.99],['cheese','Mozzarella pearls','tub','pearls',24,2,4.99]]},
    {id:'fruit', title:'Clementines', name:'clementines', aisle:'Produce',
      kitLabel:'a basket and a bag for peels', extras:3,
      setup:'Count the fruit through the net. Tip the whole clementines into the basket and tuck the open peel bag beside it.',
      rows:[['fruit','Clementines','bag','fruit',8,1,4.5]]},
    {id:'cookies', title:'Cookies', name:'bakery cookies', aisle:'Bakery',
      kitLabel:'tongs and napkins', extras:3,
      setup:'Choose a box with a flat base. Carry it level and fold the lid under the box to serve.',
      rows:[['cookies','Cookies','box','cookies',18,2,5.99]]},
    {id:'water', title:'Seltzer', name:'cans of sparkling water', aisle:'Drinks',
      kitLabel:'a tub and a bag for empties', extras:5,
      setup:'Choose pull tabs. Stand the cans in the tub, leave the flavor labels facing out and hang the empties bag on the side.',
      rows:[['water','Sparkling water','case','cans',12,1,5.49]]}
  ]
  const defaults = {heads:12, budget:12, item:'chips', kit:'home', fees:0, send:'auto',helper:'',dish:'green bean casserole'}
  for (const item of shelf) {
    defaults[item.id+'Kit'] = item.extras
    for (const [key,,,,size,portion,price] of item.rows) {
      defaults[key+'Size'] = size
      defaults[key+'Portion'] = portion
      defaults[key+'Price'] = price
      defaults[key+'Home'] = 0
    }
  }
  function basket(s, item, heads=s.heads) {
    const rows = item.rows.map(([key,title,pack,unit]) => {
      const size = s[key+'Size'], portion = s[key+'Portion'], price = cost(s[key+'Price'])
      const need = heads*portion, packs = Math.ceil(need/size), home = Math.min(packs,s[key+'Home']), buy = packs-home
      return {key,title,pack,unit,size,portion,price,need,packs,home,buy,extra:packs*size-need,subtotal:buy*price}
    })
    const kit = s.kit==='buy' ? cost(s[item.id+'Kit']) : 0
    const fees = s.kit==='buy' || rows.some(row=>row.buy) ? cost(s.fees) : 0
    const total = rows.reduce((sum,r)=>sum+r.subtotal,kit+fees)
    let {kitLabel, setup} = item
    if (item.id==='skewers') {
      const n = Math.min(Math.floor(rows[0].need/2),rows[1].need)
      kitLabel = n ? 'a plate and '+plural(n,'cocktail pick') : 'a plate'
      setup = n ? 'Make '+plural(n,'bite')+'. '+setup : 'Serve the tomatoes and mozzarella side by side on a plate.'
    }
    return {...item, kitLabel, setup, rows, kit, fees, total, left:cost(s.budget)-total}
  }
  const packCount = (r,n) => plural(n,r.pack,r.pack==='box'?'boxes':r.pack+'s')
  const units = (r,n) => n+' '+(n===1 && r.unit.endsWith('s') ? (r.unit==='tomatoes'?'tomato':r.unit.slice(0,-1)) : r.unit)
  const sizeLabel = r => r.size+' '+(r.unit==='oz'?'oz':'ct')
  const servingStyle={chips:'Pour into two bowls',hummus:'Use pre-cut veggies',skewers:'Thread tomatoes & cheese',fruit:'Peel at the table',cookies:'Serve from the box',water:'Bring pull-tab cans'}
  function frontInput(s,k,label,min,max,step=1) {
    return num(s,k,label,min,max,step).replace('id="f-', 'id="front-')
  }
  const jump=(send,label)=>`<button class="primary" data-set="${esc(JSON.stringify({send}))}" data-go="reply">${label} ↓</button>`
  function marketOpening(s,baskets,item,split,hostMode) {
    const confirmed=split?.confirmed
    const buy=order(item.rows,r=>r.buy)
    const fullOrder=hostMode||item.left<0
    const bring=fullOrder?'The full order needs ':'Buy '
    const pack=s.kit==='buy'?'Buy':fullOrder?'Allow for':'Pack'
    const warning=item.left<0?' · '+money(-item.left)+' over budget':''
    const basketAction=hostMode
      ? jump('request','Ask the guest to swap')
      : jump('list',split&&!confirmed?'Split shopping list':'Shopping list')
    const followUp=item.left<0
      ? '<button data-go="intro">Budget options ↓</button>'
      : hostMode?'':jump(s.send==='swap'?'swap':'host','Draft a host text')
    return `<section class="market-front">
      <div class="market-title"><h1>6 no-cook potluck ideas</h1>
        ${pair(frontInput(s,'heads','People',1,500),frontInput(s,'budget','Budget · USD',0,99999,.01))}</div>
      <p class="hint">Pick one to see what to buy. Prices and portions are examples.</p>
      <div class="market-shelf">${baskets.map(i=>shelfButton(s,i.id===item.id?item:i,item.left<0)).join('')}</div>
      <div class="market-order"><div aria-live="polite"><b>${item.title} for ${people(s.heads)}${confirmed?(hostMode?' · Guest’s share':' · Your share'):warning}</b>
        <p>${buy?bring+buy+'.':'Food on hand.'} ${item.rows.some(r=>r.home)?'Pack '+order(item.rows,r=>r.home)+' from home. ':''}${pack} ${item.kitLabel}.</p></div>
        <div class="line">${basketAction}${followUp}<button data-go="intro">Edit prices & portions ↓</button></div></div>
      </section>`
  }
  function shelfButton(s,item,showFit) {
    const active = item.id===s.item, over=item.left<0
    const pickup=item.rows.filter(r=>r.buy).map(r=>packCount(r,r.buy)).join(' + ')||'Food at home'
    return `<button type="button" id="basket-${item.id}" class="market-item market-${item.id}${over?' market-over':''}" data-pick="item" value="${item.id}" aria-pressed="${active}">
      <svg aria-hidden="true" viewBox="0 0 134 136"><ellipse cx="68" cy="121" rx="60" ry="9" fill="#502918" opacity=".14"/>${packet[item.id].replaceAll("fruit-net","fruit-net-front")}</svg>
      <span><b>${item.title}</b><span>${servingStyle[item.id]}</span><strong>${money(item.total)}</strong>
      <small class="${over?'warn':showFit?'good':''}">${over?money(-item.left)+' over budget':item.rows.some(r=>r.help)?'Your share':(showFit?'Fits · ':'')+pickup}</small></span>
      ${active?'<i aria-hidden="true">'+(over?'!':'✓')+'</i>':''}</button>`
  }
  function priceControls(s,r) {
    return group(r.title, pair(num(s,r.key+'Size',r.unit==='oz'?'Ounces per '+r.pack:'Count per '+r.pack,1,999,r.unit==='oz'?.5:1),
      num(s,r.key+'Portion',r.unit==='oz'?'Ounces each':'Pieces each',r.unit==='oz'?.5:1,100,r.unit==='oz'?.5:1)) +
      pair(num(s,r.key+'Price','USD per '+r.pack,0,999,.01),num(s,r.key+'Home','Full '+(r.pack==='box'?'boxes':r.pack+'s')+' at home',0,999,1)))
  }
  function receipt(s,item) {
    const line = (title,amount,detail) => `<div><b>${title}</b><strong>${money(amount)}</strong><small>${detail}</small></div>`
    return `<section class="market-slip"><h3>${item.aisle} · ${people(s.heads)}</h3>
      ${item.rows.map(r=>line(r.title+' × '+r.buy,r.subtotal,
        `${s.heads} × ${units(r,r.portion)} = ${units(r,r.need)}. ${packCount(r,r.packs)} × ${sizeLabel(r)} · ${r.extra?units(r,r.extra)+' extra':'exact fit'}.<br>
        ${r.help?'Helper brings '+packCount(r,r.help)+'. ':''}${r.home?'Pack '+packCount(r,r.home)+' from home. ':''}${r.buy?'Buy '+r.buy+' × '+money(r.price)+'.':'Already covered.'}`)).join('')}
      ${line(s.kit==='buy'?'Serving supplies':'From home',item.kit,s.kit==='home'?'Pack '+item.kitLabel+'.':'Pick up '+item.kitLabel+'.')}
      ${item.fees ? line('Other costs',item.fees,'Per shopping trip.') : ''}
      <div class="market-due"><b>To spend</b><strong>${money(item.total)}</strong><small>${money(cost(s.budget))} budget · ${item.left<0?money(-item.left)+' over':money(item.left)+' left'}</small></div>
      </section>`
  }
  function shoppingList(s,item,split) {
    const shop = [], home = []
    for(const r of item.rows) {
      if(r.buy) shop.push(r.title+' · '+packCount(r,r.buy)+' × '+sizeLabel(r)+' at '+money(r.price)+' each')
      if(r.home) home.push(r.title+' · '+packCount(r,r.home)+' × '+sizeLabel(r))
    }
    if(s.kit==='buy') shop.push(item.kitLabel+' · '+money(item.kit))
    else home.push(item.kitLabel)
    return [item.title+' for '+people(s.heads)+' · '+item.aisle,
      split ? (split.confirmed?'Helper confirmed · ':'Before shopping, confirm someone will bring ')+split.missing+
        (split.confirmed?'':'. Without help the full order is '+money(split.full.total)+', '+money(-split.full.left)+' over.') : '',
      shop.length?'Buy\n'+shop.map(item=>'□ '+item).join('\n'):'Nothing to buy.',
      home.length?'Pack from home\n'+home.map(item=>'□ '+item).join('\n'):'',
      (item.fees?'Other costs '+money(item.fees)+' · ':'')+'Estimated '+money(item.total)+' / '+money(cost(s.budget))+
        (item.left<0?' · '+money(-item.left)+' over':''),
      item.setup].filter(Boolean).join('\n\n')
  }
  function order(rows,quantity) {
    return list(rows.flatMap(row=>{
      const n=quantity(row)
      return n ? [packCount(row,n)+' of '+row.title.toLowerCase()+' ('+sizeLabel(row)+(n===1?'':' each')+')'] : []
    }))
  }
  function splitOrder(s,full,share) {
    const rows=full.rows.map((row,i)=>{
      const {buy,subtotal}=share.rows[i]
      return {...row,buy,subtotal,help:row.buy-buy}
    })
    const missing=order(rows,r=>r.help)
    const signature=JSON.stringify([s.item,s.heads,s.kit,s.budget,full.kit,full.fees,
      ...rows.map(r=>[r.key,r.size,r.portion,r.price,r.home,r.help])])
    const complete=rows.filter(r=>!r.help).map(r=>r.title.toLowerCase())
    const enough=complete.length?'I have enough '+list(complete)+' for all '+s.heads+'. ':''
    return {full,personal:{...share,rows,kitLabel:full.kitLabel,setup:full.setup},signature,confirmed:s.helper===signature,missing,
      mine:order(rows,r=>r.buy+r.home),enough}
  }
  function hostRequest(s,item,alternate,split) {
    const start='Could we swap out the '+s.dish.trim()+' to keep the oven free? '
    if (split) {
      const extra=split.confirmed?'Someone else is bringing ':'I’ll ask someone else to bring '
      return start+'Would you bring '+split.mine+' instead, along with '+item.kitLabel+'? '+extra+split.missing+' so we have enough for all '+s.heads+'.'
    }
    if(item.left<0&&!alternate) return start+'Could you help me set up instead? No need to bring food.'
    const pick=alternate||item
    return start+'Would you bring '+order(pick.rows,r=>r.packs)+' for '+people(s.heads)+' instead, along with '+pick.kitLabel+'? We can serve it right at the table.'
  }
  function affordablePeople(s, item) {
    let low=0, high=Math.floor(s.heads)
    while(low<high) {
      const mid=Math.ceil((low+high)/2)
      if(basket(s,item,mid).left>=0) low=mid
      else high=mid-1
    }
    return low
  }
  register('store', {
    title:'No-cook potluck', color:'#155541', paper:'#f3eed9', defaults,
    render(s) {
      const baskets = shelf.map(i=>basket(s,i)), item = baskets.find(i=>i.id===s.item)
      const cheapest = baskets.slice().sort((a,b)=>a.total-b.total)[0]
      const over = item.left<0
      const chosen = shelf.find(i=>i.id===s.item)
      const covered = over ? affordablePeople(s,chosen) : s.heads
      const alternate = cheapest.left>=0 && over
      const partial = over && !covered && !alternate && shelf.map(i=>({item:i,n:affordablePeople(s,i)}))
        .filter(i=>i.n>0).sort((a,b)=>b.n-a.n)[0]
      const split = over && covered ? splitOrder(s,item,basket(s,chosen,covered)) : null
      const confirmed = split?.confirmed
      const selected = confirmed ? split.personal : item
      const send = s.send==='auto' ? (split?'helper':'host') : s.send==='helper'&&!split ? 'host' : s.send
      const hostMode = send==='request', listMode = send==='list'
      const intro = send==='swap' ? 'Could we skip the '+s.dish.trim()+' so I can stay out of the kitchen? ' : ''
      const offer = !over ? `Could I bring ${item.name} for ${people(s.heads)}? I’ll bring ${item.kitLabel} too, so I won’t need kitchen space. Has anyone called that yet?`
        : confirmed ? `We’ve got ${item.name} covered for all ${s.heads}. I’ll bring ${split.mine}, plus ${item.kitLabel}. Another guest confirmed ${split.missing}. We can set everything out at the table.`
        : split ? `I can bring ${split.mine}, plus ${item.kitLabel}. ${split.enough}I still need a volunteer for ${split.missing}. I’ll let you know when that’s covered.`
        : alternate ? `Would ${cheapest.name} for ${people(s.heads)} work instead of ${item.name}? I can bring ${cheapest.kitLabel} too.`
        : 'Could I help set up or clean up instead of bringing food to the potluck? What would be most useful?'
      const helperText = !split ? '' : confirmed ?
        `Thanks for taking ${split.missing}! I’ll bring ${split.mine}, plus ${item.kitLabel}. That covers all ${s.heads} of us.` :
        `I can bring ${split.mine}. I’ll pack ${item.kitLabel} too. ${split.enough}Could you pick up ${split.missing}${split.enough?'':' so we have enough for all '+s.heads}?`
      const hostLabel = split ? 'Update the host' : !over ? 'Text the host'
        : alternate ? 'Offer '+cheapest.title.toLowerCase()+' to the host' : 'Offer the host setup or cleanup'
      const recipients = [
        ...(split ? [['helper',confirmed?'Thank the helper':'Ask a friend to help']] : []),
        ['host',hostLabel],['swap','Ask the host to replace my dish'],['request','Ask a guest to swap dishes'],['list','Shopping list']
      ]
      const outcome = split ? (confirmed?'Helper confirmed · ':'Ask a helper for ')+split.missing+'. '+(hostMode?'Guest’s share ':'Your share ')+money(split.personal.total)+'.'
        : listMode ? 'Your list is over budget.'
        : hostMode ? (alternate?'Ask the guest to bring '+cheapest.title.toLowerCase()+' instead.':'Ask the guest to help set up instead.')
        : alternate ? 'The draft offers '+cheapest.title.toLowerCase()+' instead.'
        : 'The draft offers setup or cleanup instead of food.'
      const change = alternate ? button({item:cheapest.id},'Switch to '+cheapest.title.toLowerCase()+' · '+money(cheapest.total))
        : partial ? button({item:partial.item.id},'Split '+partial.item.title.toLowerCase()+' · cover '+partial.n+' of '+s.heads)
        : ''
      const confirmation = !split ? '' : confirmed ? button({helper:''},'Undo split') : button({helper:split.signature},'Helper confirmed')
      const expired = s.helper && !confirmed ? '<p>The order changed. The previous split no longer applies.</p>'+button({helper:''},'Clear old split') : ''
      const action = over ? `<div class="market-fix${confirmed?' market-ok':''}">${expired}<b>${outcome}</b>
        ${confirmation}${confirmed?'':change}</div>`:expired
      const advice = confirmed ? 'Full basket '+money(item.total)+' before splitting.' : !over ? 'Adjust the pack sizes and prices to match your store.'
        : alternate ? cheapest.title+' for '+money(cheapest.total)+' would work.'
        : covered ? 'You can cover '+people(covered)+' at these portions.'
        : 'No full basket fits at these prices.'
      return {
        opening:marketOpening(s,baskets,selected,split,hostMode),
        headline:item.title+' · '+money(selected.total),
        sub:(selected.left<0?money(-selected.left)+' over':money(selected.left)+' left')+' for '+people(s.heads)+'. '+advice,
        art:`<div class="market-selected"><svg aria-hidden="true" viewBox="0 0 134 136">${packet[item.id]}</svg><div><h3>${item.aisle}</h3>${item.setup}</div></div>`+action,
        caption:'Basket totals in USD. Starting prices, pack sizes and portions are examples. Check the shelf and edit below.',
        controls:pair(num(s,'heads','People to cover',1,500),num(s,'budget','Budget · USD',0,99999,.01))+
          item.rows.map(r=>priceControls(s,r)).join('')+
          choices(s,'kit','Serving supplies',[['home',hostMode?'Guest has them':'Bring my own'],['buy','Buy them']])+
          '<p class="hint">Allow for '+item.kitLabel+'.</p>'+
          (s.kit==='buy'?pair(num(s,item.id+'Kit','Supplies · USD',0,999,.01),num(s,'fees','Tax, deposits · USD',0,999,.01)):num(s,'fees','Tax, deposits per trip · USD',0,999,.01))+
          choices({...s,send},'send','What do you need?',recipients)+
          (hostMode||s.send==='swap'?field(s,'dish',hostMode?'What was the guest bringing?':'What did you promise?',60):''),
        detail:receipt(s,selected),
        recipient:recipients.find(([key])=>key===send)[1],
        message:send==='helper'?helperText:listMode?shoppingList(s,split?.personal||item,split):hostMode?hostRequest(s,item,alternate&&cheapest,split):intro+offer,
        next:[['board','Split a snack board with friends',{heads:s.heads}]]
      }
    }
  })

  const put = (x,y,contents,scale=1,angle=0) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${contents}</g>`
  const snacks = {
    cracker:`<circle r="16" cy="3" fill="#502619" opacity=".42"/>
      <circle r="15.5" fill="#bd722f"/>
      <circle r="15" cy="-1" fill="#f5be61"/>
      <circle r="14" cy="-1" fill="none" stroke="#ffe695" stroke-width="3" stroke-dasharray="2.6 2"/>
      <path d="M-9 -8Q-4 -14 5 -11" stroke="#fff1a1" stroke-width="1.4" fill="none"/>
      ${repeat(6,i=>put(0,0,'<circle cx="7" r="1.4" fill="#9f5427"/>',1,i*60))}
      <circle r="1.8" fill="#af642e"/>`,
    pretzel:`<g fill="none" stroke-linecap="round">
      ${['#673016','#b9511a','#ffaf3d'].map((fill,i)=>`<path d="M-8 10C10 0 1 -18 14 -11S11 12 0 12S-26 -5 -14 -11S-11 1 8 10" stroke="${fill}" stroke-width="${[7,5,2][i]}" transform="translate(0 ${2-i*1.3})"/>`).join('')}
      <path d="M-16 -7l1 1m4 11l-1 1m5-11l1 1M12 7l1 -1M14 -8h1M2 11l-1 -1" stroke="#fff5d1" stroke-width="2"/></g>`,
    cheddar:`<path d="M-13 -11L10 -14L17 12L-4 18L-14 14Z" fill="#5b271a" opacity=".42"/>
      <path d="M-14 -10L7 -15L14 -8L14 12L-7 16L-14 11Z" fill="#da7417"/>
      <path d="M-7 -3L14 -8V12L-7 16Z" fill="#ffac22"/>
      <path d="M-14 -10L7 -15L14 -8L-7 -3Z" fill="#ffda69"/>
      <path d="M-10 -9L6 -13M-6 -2L12 -6" stroke="#fff69c" stroke-width="1.5"/>
      <path d="M3 3a2 2 0 1 1 4 -1a2 2 0 1 1 -4 1M-3 8h2v2h-2Z" fill="#ec8b20"/>`,
    chip:`<path d="M-14 -9L15 -12L0 17Z" fill="#733d18" stroke="#723615" stroke-width="6" stroke-linejoin="round" opacity=".6"/>
      <path d="M-14 -12L15 -14L0 14Z" fill="#fcd185" stroke="#d98738" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-11 -10Q-3 -8 9 -12M-9 -7L0 10" fill="none" stroke="#ffe5af" stroke-width="2"/>
      <path d="M-6 -7l2 1M5 -5h1M0 -1l1 2" stroke="#995324" stroke-width="2"/>`,
    apricot:`<path d="M-13 -4C-11 -18 8 -19 13 -8S10 18 -3 16S-16 7 -13 -4Z" fill="#732f16"/>
      <path d="M-13 -7C-11 -18 8 -19 13 -9S9 16 -3 14S-16 6 -13 -7Z" fill="#ec6d20"/>
      <path d="M-10 3Q-14 -15 4 -13M6 -10Q14 -7 9 4" fill="none" stroke="#ffb83c" stroke-width="3" stroke-linecap="round"/>
      <path d="M-1 11Q6 4 1 -8Q0 4 -5 8Z" fill="#b73d14"/>`,
    date:`<rect x="-11" y="-16" width="24" height="35" rx="11" fill="#381818"/>
      <rect x="-11" y="-16" width="22" height="33" rx="10" fill="#773326"/>
      <path d="M-8 -3Q-10 -11 -2 -13M-7 9Q-4 1 -5 -4M5 -12Q9 -8 6 4" stroke="#b6552b" fill="none" stroke-width="3"/>
      <path d="M1 -10Q-2 -7 0 5L-4 11M6 7L2 14" fill="none" stroke="#501f1e" stroke-width="2"/>`,
    chocolate:`<rect x="-16" y="-13" width="32" height="31" rx="3" fill="#30161a"/>
      <rect x="-16" y="-16" width="32" height="31" rx="3" fill="#612b23"/>
      <path d="M-14 -14H14L9 -9H-9Z" fill="#b86739"/>
      <path d="M-14 14V-14L-9 -9V9Z" fill="#904525"/>
      <path d="M-14 14H14V-14L9 -9V9H-9Z" fill="#3f1e1d"/>
      <rect x="-8" y="-8" width="16" height="16" fill="#753526"/>
      <path d="M-4 5Q-7 -5 5 -5Q6 5 -4 5M-4 5L2 -2" stroke="#a95939" fill="none"/>`,
    cookie:`<circle cy="4" r="16" fill="#37181a"/>
      <circle cy="2" r="15" fill="#fff3d9"/>
      <circle r="16" cy="-1.5" fill="#4a2523"/>
      <circle r="13" cy="-1.5" fill="none" stroke="#83503a" stroke-width="3" stroke-dasharray="2 2.1"/>
      <path d="M0 -11L3 -5L9 -2L3 1L0 7L-3 1L-9 -2L-3 -5Z" fill="none" stroke="#88543c" stroke-width="2"/>`
  }
  snacks.corn=`<g stroke="#ba6022" stroke-width="2" fill="#eda137"><path d="M-11 0C-25 -15 -3 -22 0 -12C12 -21 21 -9 13 1C23 17 0 17 -2 11C-14 23 -21 7 -11 0Z"/><path d="M-10 -7Q-1 -14 6 -4T7 7M-10 4L-3 0" fill="none" stroke="#ffe297" stroke-width="4" stroke-linecap="round"/></g>`
  snacks.berry=`<path d="M-11 -3Q-8 -15 5 -10Q18 -5 10 7Q5 14 -6 11Q-17 6 -11 -3" fill="#891832" stroke="#541629" stroke-width="2"/><path d="M-6 -3L1 -7L6 -5M-8 2L-3 7Q2 7 4 3" fill="none" stroke="#ca4b54" stroke-linecap="round" stroke-width="3"/>`
  snacks.donut=`<circle r="16" fill="#8d471f" cy="2"/><circle r="16" fill="#d88536"/><circle cx="-2" cy="-3" r="13" fill="#f1a74a"/><path d="M-10 -6Q-5 -14 5 -10" stroke="#ffce83" stroke-width="3" fill="none"/>${repeat(16,i=>put(Math.sin(i*5)*12,Math.cos(i*13.34)*10,'<circle r="1.15" fill="#fff0c6"/>'))}`
  const foods = {
    corn:['Caramel popcorn',.5,4],berry:['Dried cranberries',.5,5],donut:['Cider donut holes',2,12],
    cracker:['Round crackers',3,24], pretzel:['Mini pretzels',3,36],
    cheddar:['Cheddar cubes',2,20], chip:['Pita chips',3,24],
    apricot:['Dried apricots',1,16], date:['Pitted dates',1,8],
    chocolate:['Chocolate squares',1,12], cookie:['Sandwich cookies',1,12]
  }
  const weighed = new Set(['corn','berry'])
  const amount=(z,n)=>n+(z.weighted?' oz':'')
  const requiredFood=z=>amount(z,z.need)+' '+(z.need===1&&!z.weighted?z.title.slice(0,-1):z.title).toLowerCase()
  const regions = [
    ['Top left','cracker','pretzel','donut'],['Top right','cheddar','chip','corn'],
    ['Bottom right','apricot','date','berry'],['Bottom left','chocolate','cookie']
  ]
  const menus = [
    ['Cheese & fruit board','While the oven’s busy','tray',['cracker','cheddar','apricot','chocolate']],
    ['Cranberry party mix','Let everyone scoop their own','bowls',['pretzel','corn','berry','chocolate']],
    ['Cider donut dessert','Pass two plates after dinner','plates',['donut','corn','apricot','cookie']]
  ]
  const boardDefaults = {heads:12,surface:'tray',batch:6,send:'list',solo:true,chipWeight:''}
  regions.forEach(([,food],i)=>{
    const n=i+1
    boardDefaults['food'+n]=food
    boardDefaults['who'+n]=['Me','','Me',''][i]
    boardDefaults['agreed'+n]=''
  })
  for(const [key,[,per,size]] of Object.entries(foods)) {
    boardDefaults[key+'Each']=per
    boardDefaults[key+'Size']=size
    if(weighed.has(key)) continue
    boardDefaults[key+'ByLabel']=false
    boardDefaults[key+'Servings']=4
    boardDefaults[key+'Pieces']=size/4
  }

  function zone(s,[position],i) {
    const n=i+1, food=s['food'+n], name=s.solo?'Me':s['who'+n].trim()
    if(food==='skip') return {n,position,food}
    if(!regions[i].slice(1).includes(food)) throw Error('Unknown snack')
    const title=foods[food][0], per=s[food+'Each']
    const weighted=weighed.has(food), byLabel=s[food+'ByLabel']
    const size=byLabel ? Math.floor(s[food+'Servings']*s[food+'Pieces']) : s[food+'Size']
    const need=s.heads*per, packs=Math.ceil(need/size), first=Math.min(s.batch,s.heads)*per
    const me=/^(me|myself|i)$/i.test(name)
    const weight = food==='chip' ? s.chipWeight.trim() : ''
    const yes = JSON.stringify([name.toLowerCase(),food,size,packs,...(weight?[weight]:[])])
    const agreed=!!name && s['agreed'+n]===yes
    return {n,position,food,title,name,per,size,byLabel,need,packs,first,me,yes,agreed,weighted,
      status:me?'Me':agreed?name+' ✓':name?'Ask '+name:'Open',
      order:weighted ? plural(packs,'bag')+' of '+title.toLowerCase()+' ('+size+' oz each)' : weight ? plural(packs,'bag')+' of pita chips ('+weight+' each, about '+size+' chips per bag)' :
        plural(packs,'pack')+' of '+title.toLowerCase()+' ('+size+' per pack)'}
  }

  function layOut(z,x,y) {
    if(z.food==='skip') return ''
    const count=z.weighted ? Math.min(72,Math.ceil(z.first*12)) : z.first
    if(count<1||count>72) return ''
    const cols=Math.min(count,Math.ceil(Math.sqrt(count*1.75))), rows=Math.ceil(count/cols)
    const dx=Math.min(37,145/cols), dy=Math.min(37,86/rows)
    const scale=Math.min(1.12,dx/32,dy/32)
    return repeat(count,i=>{
      const row=Math.floor(i/cols), rowWidth=Math.min(cols,count-row*cols)
      const u=(i%cols-(rowWidth-1)/2)*dx, v=(row-(rows-1)/2)*dy
      const angle=z.food==='chocolate'?-8+row*12:(i*89+z.n*13)%66-33
      return put(x+u+Math.cos(i*12.25)*2,y+v+Math.sin(i*2.5)*3,snacks[z.food],scale,angle)
    })
  }
  const tray = `<rect x="22" y="24" width="394" height="244" rx="39" fill="#251613" opacity=".35"/>
    <path d="M395 113L458 116A25 25 0 0 1 458 166L395 169Z" fill="#753d28"/>
    <path d="M396 110L452 110A25 25 0 0 1 452 160L396 160Z" fill="#c87b44"/>
    <circle cx="454" cy="135" r="11" fill="#603320"/>
    <circle cx="455" cy="137" r="9" fill="#254437"/>
    <rect x="17" y="17" width="397" height="249" rx="40" fill="#764124"/>
    <rect x="17" y="13" width="397" height="246" rx="40" fill="#d18b50" stroke="#feb96f" stroke-width="2"/>
    <clipPath id="tray-surface"><rect x="17" y="13" width="397" height="246" rx="40"/></clipPath>
    <g clip-path="url(#tray-surface)">
      ${repeat(6,i=>`<path d="M16 ${i*43+12}H416V${i*43+55}H16Z" fill="${i%2?'#a2542b':'#fbca87'}" opacity=".26"/>`)}
      ${repeat(50,i=>`<path d="M12 ${i*5+12}q80 ${i%7-4} 139 0t138 0t140 0" fill="none" stroke="#904321" opacity=".27"/>`)}
      ${repeat(4,i=>put(i%2?293:69,40+i*66,'<path d="M-51 0Q-12 -14 50 0Q15 11 -51 0Z M-8 0Q-2 -6 9 0Q-1 6 -8 0Z" fill="none" stroke="#89411f" opacity=".4"/>'))}
    </g>
    <rect x="30" y="26" width="371" height="220" rx="31" stroke="#95502c" stroke-width="3" fill="none"/>
    <rect x="31" y="28" width="369" height="218" rx="30" stroke="#ffd59d" stroke-width="1.5" fill="none"/>
    <path d="M457 133q27 -24 30 -3t-30 5" stroke="#c89a5d" fill="none" stroke-width="3"/>`
  const plate = `<rect x="-100" y="-121" width="205" height="250" rx="65" fill="#2a170e" opacity=".37"/>
    <rect x="-102" y="-125" width="204" height="248" rx="65" fill="#fae7bf" stroke="#e8cb96" stroke-width="3"/>
    <rect x="-95" y="-118" width="190" height="234" rx="59" fill="none" stroke="#7b302b" stroke-width="3" stroke-dasharray="3 5"/>
    <rect x="-88" y="-111" width="176" height="220" rx="53" fill="#fff7dc" stroke="#bc703e" stroke-width="2"/>`
  const bowl=`<ellipse cy="6" rx="94" ry="63" fill="#371a18" opacity=".48"/><ellipse rx="94" ry="62" fill="#b84e2d" stroke="#ffce83" stroke-width="2"/><ellipse rx="90" ry="58" fill="#fae3be"/><ellipse rx="79" ry="50" fill="#e7bd84" stroke="#c6773d" stroke-width="2"/>`
  function menuArt(keys,surface) {
    const scene=surface==='tray'
      ? '<rect x="-133" y="-20" width="262" height="40" fill="#ad693e" rx="20"/><rect x="-97" y="-56" width="194" height="112" rx="19" stroke="#ffc689" fill="#cf8f52" stroke-width="4"/><rect x="-90" y="-49" width="180" height="98" rx="15" stroke="#a06339" fill="none" stroke-width="2"/>'
      : surface==='plates' ? put(-52,0,plate,.51)+put(52,0,plate,.51) : ''
    const pieces=keys.map((k,i)=>{
      const x=i===1||i===2?52:-52, y=i<2?-29:29
      return put(x,y,(surface==='bowls'?put(0,0,bowl,.49):'')+repeat(8,j=>put(30*Math.sin(j*2.25)*Math.sqrt(j/8),16*Math.cos(j*2.25)*Math.sqrt(j/8),snacks[k],.62+j*.022,j*33)))
    }).join('')
    return `<svg aria-hidden="true" viewBox="0 0 300 150">${put(150,76,scene+pieces,1,-5)}</svg>`
  }
  function boardOpening(s,active,kit) {
    const cards=menus.map(([title,why,surface,keys],index)=>{
      const plan={surface,...Object.fromEntries(keys.map((k,i)=>['food'+(i+1),k]))}
      const picked=Object.entries(plan).every(([k,v])=>s[k]===v)
      return `<button id="spread-choice-${index}" class="spread-menu" aria-pressed="${picked}" data-set="${esc(JSON.stringify(plan))}">
        ${menuArt(keys,surface)}<span><b>${title}</b><span>${why}</span></span>${picked?'<i aria-hidden="true">✓</i>':''}</button>`
    }).join('')
    return `<section class="spread-front">
      <div class="market-title"><h1>No-cook Friendsgiving ideas</h1>${frontInput(s,'heads','People',1,500)}</div>
      <div class="spread-menus">${cards}</div>
      <div class="spread-order"><div aria-live="polite">
        <h3>${active.length?'What to bring for '+people(s.heads):'No food selected'}</h3>
        <p>${active.length?list(active.map(requiredFood))+'. ':''}Pack ${kit}.</p>
        <p class="hint">${s.solo?'':'Amounts for the whole group. '}${s.surface==='bowls'?'Put each snack in its own bowl so friends can mix a handful.':'Choose ready-to-serve pieces and arrange them at the table.'} Adjust the sample portions below.</p>
      </div><div class="line">${jump('list','My packing list')}${jump('chat','Draft a group text')}<button data-go="intro">Swap snacks & split the shopping ↓</button></div></div></section>`
  }
  function spread(s,zones) {
    const split=s.surface!=='tray', bowls=s.surface==='bowls'
    const alt=zones.filter(z=>z.title).map(z=>z.position+', '+amount(z,z.first)+(z.weighted?' of ':' pieces of ')+z.title.toLowerCase()).join('. ')
    const contents=zones.map((z,i)=>{
      const right=i===1||i===2, top=i<2
      const x=split?(right?355:125):(right?300:131)
      const labelX=split?(right?449:31):(right?400:32)
      const y=bowls?(top?72:204):(top?83:190)
      const piece=bowls ? put(x,y,bowl)+put(x,y,layOut(z,0,0),.81) : layOut(z,x,y)
      return piece+put(labelX,top?57:217,`<circle r="19" fill="${z.title?'#782f30':'#795c47'}" stroke="#fff1d2" stroke-width="2"/>
        <text y="7" fill="#fff6e5" font-family="Georgia, serif" font-weight="bold" font-size="22" text-anchor="middle">${z.n}</text>`)
    }).join('')
    return `<svg role="img" aria-label="${esc(alt||'Empty serving space')}" class="spread-art" viewBox="0 0 480 276">
      <defs><pattern id="board-linen" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(-11)">
      <rect width="36" height="36" fill="#285348"/>
      <path d="M9 0V36M0 9H36" stroke="#132f2d" opacity=".35" stroke-width="18"/>
      <path d="M3 0V36M0 3H36" stroke="#f0d19c" opacity=".26" stroke-width="1.8"/>
      </pattern></defs><rect width="480" height="276" fill="url(#board-linen)"/>
      ${bowls?'':split?put(125,138,plate)+put(355,138,plate):tray}
      ${contents}</svg>`
  }
  function contribution(s,z) {
    const options=regions[z.n-1].slice(1).map(k=>[k,foods[k][0]]).concat([['skip','Leave empty']])
    const chooseFood=select(s,'food'+z.n,'Snack',options)
    if(!z.title) return group(z.n+' · '+z.position,chooseFood)
    const owner=field(s,'who'+z.n,'Who brings it?',28,false)
    const reply=z.me?'':(z.name?button({['agreed'+z.n]:z.agreed?'':z.yes},z.agreed?'Undo confirmation':'Mark confirmed'):'')+button({['who'+z.n]:'Me'},'I’ll bring it')
    const reminder=!z.me && z.name && !z.agreed && s['agreed'+z.n] ? '<p class="warn">This ask changed. Check with '+esc(z.name)+' again.</p>' : ''
    const bag = z.food==='chip' ? field(s,'chipWeight','Bag weight, optional (8 oz or 227 g)',24,false) : ''
    const portion = z.weighted ? '' : num(s,z.food+'Each','Pieces per person',1,6)
    const byLabel = z.weighted ? '' : check(s,z.food+'ByLabel','Calculate pieces from the serving label')
    const pack = z.weighted ?
      pair(num(s,z.food+'Each','Ounces per person',.25,6,.25),num(s,z.food+'Size','Ounces per bag',.25,999,.25)) :
      z.byLabel ?
      portion+byLabel+pair(num(s,z.food+'Servings','Servings per pack',1,999,.1),num(s,z.food+'Pieces','Pieces per serving',1,999))+
      `<p class="hint">${s[z.food+'Servings']} × ${s[z.food+'Pieces']} gives about ${z.size} whole pieces per pack. Uncheck to use your count of ${s[z.food+'Size']}.</p>` :
      pair(portion,num(s,z.food+'Size',z.food==='chip'?'Chips in a bag':'Pieces in a pack',1,999))+byLabel
    return group(z.n+' · '+z.position,(s.solo?chooseFood:pair(chooseFood,owner))+pack+bag+
      `<div class="spread-count"><b>${plural(z.packs,z.weighted?'bag':'pack')}</b> · ${s.heads} × ${amount(z,z.per)} = ${amount(z,z.need)}${z.weighted?'':' pieces'}${z.packs*z.size>z.need?' · '+amount(z,z.packs*z.size-z.need)+' extra':''}
      ${reply?'<div class="line">'+reply+'</div>':''}${reminder}</div>`)
  }
  function zoneCard(z) {
    return `<div><span aria-hidden="true">${z.n}</span><div><b>${z.title||'Leave empty'}</b>${z.title?'<small>'+esc(z.status)+' · '+plural(z.packs,z.weighted?'bag':'pack')+'</small>':''}</div></div>`
  }
  function menuName(s) {
    return menus.find(([, ,surface,keys])=>surface===s.surface&&keys.every((k,i)=>s['food'+(i+1)]===k))?.[0]
  }
  function boardChat(s,zones,kit) {
    if(!zones.length) return 'Are we all set for Friendsgiving snacks? I can bring '+kit+' if that helps.'
    const confirmed=new Map(), asks=new Map(), mine=[]
    for(const z of zones) {
      if(z.me) { mine.push(z.order); continue }
      const group=z.agreed?confirmed:asks, key=z.name.toLowerCase()
      if(!group.has(key)) group.set(key,{name:z.name,items:[]})
      group.get(key).items.push(z.order)
    }
    return [
      `How about ${menuName(s)?(s.surface==='bowls'?'':'a ')+menuName(s).toLowerCase():'a snack spread'} for ${people(s.heads)} at Friendsgiving? I’ll bring ${kit} and set it up at the table.`,
      mine.length?'I’ve got '+list(mine)+'.':'',
      ...Array.from(confirmed.values(),({name,items})=>'Thanks, '+name+', for taking '+list(items)+'!'),
      ...Array.from(asks.values(),({name,items})=>(name?name+', could you':'Could someone')+' bring '+list(items)+'?'),
      asks.size?'Let me know what you can take so we don’t double up.':'Does that work for everyone?'
    ].filter(Boolean).join('\n')
  }
  function boardList(s,zones,kit) {
    const mine=zones.filter(z=>z.me), pending=zones.filter(z=>!z.me&&!z.agreed)
    return ['Friendsgiving · '+people(s.heads),menuName(s),'Pack '+kit+'.',
      s.surface==='bowls'?'Put each snack in a separate bowl so friends can mix their own.':'',
      ...mine.map(z=>'□ '+z.order),
      ...pending.map(z=>'□ Check '+(z.name?'with '+z.name:'the group chat')+' about '+z.order),
      zones.length?'First round for '+people(Math.min(s.batch,s.heads))+'.':'',
      ...zones.map(z=>z.position+' · '+z.title+' × '+amount(z,z.first)+(z.need>z.first?' · hold '+amount(z,z.need-z.first)+' to refill':''))].filter(Boolean).join('\n')
  }
  register('board',{
    title:'No-cook Friendsgiving',color:'#772e36',paper:'#f1e4d5',defaults:boardDefaults,
    render(s) {
      const zones=regions.map((r,i)=>zone(s,r,i)), active=zones.filter(z=>z.title)
      const pending=active.filter(z=>!z.me&&!z.agreed), me=active.filter(z=>z.me)
      const kit=s.surface==='bowls'?'four bowls, scoops and napkins':(s.surface==='tray'?'a tray':'two plates')+', tongs and napkins'
      const batch=Math.min(s.heads,s.batch), refills=Math.ceil(s.heads/s.batch)-1
      const shopping=s.send==='list'
      const allMine=Object.fromEntries(pending.map(z=>['who'+z.n,'Me']))
      const party=button({solo:!s.solo,send:s.solo?'chat':'list'},s.solo?'Split the shopping with friends':'Just me')
      const setup=active.map(z=>`<div class="spread-plan"><span>${z.n}</span><div><b>${z.title}</b><small>${z.position} · ${esc(z.status)}</small></div>
        <b>${amount(z,z.first)} now</b>${refills?'<div>Hold '+amount(z,z.need-z.first)+'</div>':''}</div>`).join('')
      return {
        opening:boardOpening(s,active,kit),
        headline:!active.length?'Choose a snack for the table':s.solo?'How to serve '+people(s.heads):'Snacks for '+s.heads+' · '+(pending.length?plural(pending.length,'job')+' open':'all covered'),
        sub:active.length?'Bring '+(me.length?plural(me.reduce((n,z)=>n+z.packs,0),'pack')+' plus ':'')+kit+'. Set out enough for '+people(batch)+' at a time.':'Choose a snack for any spot or offer to bring the serving pieces.',
        art:spread(s,zones)+'<div class="spread-key">'+[0,1,3,2].map(i=>zoneCard(zones[i])).join('')+'</div><div class="spread-party">'+party+'</div>',
        caption:active.length?'First round for '+people(batch)+'. '+(active.some(z=>z.weighted)?'Use the ounces below for loose snacks. The drawing shows the layout. ':'Each piece shown goes on the table. ')+(refills?'Plan '+plural(refills,'refill')+'.':'No refill needed.'):'',
        controls:pair(num(s,'heads','People snacking',1,500),num(s,'batch','Shares per round',1,12))+
          choices(s,'surface','I can bring',[['tray','One tray'],['plates','Two plates'],['bowls','Four bowls']])+
          choices(s,'send','Take with you',[['chat','Group chat'],['list','My packing list']])+
          '<p class="hint">'+(s.solo?'':'Enter Me, a friend’s name, or leave it blank to ask the group. ')+'Portions and pack counts are examples. Check the package and choose pieces that come ready to serve.</p>'+
          zones.map(z=>contribution(s,z)).join(''),
        detail:(pending.length?'<div class="line">'+button(allMine,'I’ll cover all open spots')+'</div>':'')+
          '<section class="box"><h3>Set up at the table</h3><p>Bring '+kit+'. '+(active.length?'Open the packs there and keep the labels handy.':'Check who has the snacks.')+'</p>'+setup+
          (refills&&active.length?'<p>Refill for the remaining '+people(s.heads-batch)+', up to '+batch+' at a time. Leave extras in their packs.</p>':'')+'</section>',
        recipient:shopping?'My packing list':'Friendsgiving group chat',
        message:shopping?boardList(s,active,kit):boardChat(s,active,kit),
        next:[['store','Pick up a whole contribution at the store',{heads:s.heads}]]
      }
    }
  })
})();
