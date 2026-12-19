;(function(){
  'use strict'
  const {register,esc,num,field,select,choices,group,time,clock} = Dinner
  const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
  const pair = (a,b) => '<div class="pair">'+a+b+'</div>'
  const action = (change,text) => '<button type="button" data-set="'+esc(JSON.stringify(change))+'">'+esc(text)+'</button>'
  const hint = text => '<p class="hint">'+text+'</p>'
  const count = (n,singular,plural=singular+'s') => n+' '+(n===1?singular:plural)
  const people = n => count(n,'person','people')
  const heads = s => num(s,'heads','People eating, including you',1,500)
  const note = (title,text) => '<div class="inv-note"><strong>'+esc(title)+'</strong><p>'+esc(text)+'</p></div>'
  const place = (x,y,content,scale=1,turn=0) => '<g transform="translate('+x+' '+y+') rotate('+turn+') scale('+scale+')">'+content+'</g>'
  const label = (x,y,text,fill='#28312b',size=22) =>
    '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="650" fill="'+fill+'" text-anchor="middle">'+esc(text)+'</text>'
  const circle = (x,y,r,color) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>'
  const drawing = (alt,body,role="img",height=264) => `<svg class="inv-art" viewBox="0 0 480 ${height}" role="${role}" aria-label="${esc(alt)}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="invCloth" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
        <rect width="28" height="28" fill="#efdabc"/>
        <path d="M0 7H28M7 0V28" stroke="#c97043" stroke-width="14" opacity=".38"/>
        <path d="M0 7H28M7 0V28" stroke="#fff6e5" stroke-width=".9" opacity=".7"/>
      </pattern>
      <pattern id="invLinen" width="5" height="6" patternUnits="userSpaceOnUse">
        <path stroke="#fff" opacity=".2" d="M0 1H5M1 0V6"/>
      </pattern>
      <radialGradient id="invAmber" cx="34%" cy="24%" r="75%">
        <stop stop-color="#ffda7c"/><stop offset=".6" stop-color="#e6872b"/><stop offset="1" stop-color="#ab421b"/>
      </radialGradient>
      <linearGradient id="invSteel" x1="0" x2="1" y1="0" y2=".3">
        <stop stop-color="#9ba5a5"/><stop offset=".26" stop-color="#fffbe8"/><stop offset=".55" stop-color="#a3a9a5"/><stop offset="1" stop-color="#faf5d5"/>
      </linearGradient>
    </defs>${body}</svg>`
  const leaf = `<path fill="#466742" d="M0 0Q-8-19 22-19Q20 3 0 0"/><path d="M0 0L16-14" stroke="#b8bb65" fill="none"/>`
  const orange = circle(1,3,17,'#7f382e44')+circle(0,0,17,'url(#invAmber)')+
    `<path d="M-14-5Q-11-14-3-14" fill="none" stroke="#ffdd83" stroke-linecap="round" stroke-width="2"/>
    <path d="M-4-4l7-1 3 6-9 2" fill="#91511d"/>${place(1,-2,leaf,.7)}
    <path d="M6 12h1M9 9h1M13 4h1M-4 11h1" stroke="#ffa953" stroke-width="1.6"/>`
  const bun = circle(0,2,17,'#693316')+circle(0,0,17,'url(#invAmber)')+
    `<path d="M-12-3Q-8-13 3-13M-8 4Q-4-5 8-7" fill="none" stroke="#ffecb4" stroke-linecap="round" stroke-width="3.5"/>
    <path d="M-7 8l2-1M5 4l1-2M8 8l2-1M11 1l1-2" stroke="#ffe197" stroke-width="2"/>`
  const can = `<rect x="-17" y="-25" width="34" height="53" rx="7" fill="#4c3427" opacity=".35"/>
    <rect x="-17" y="-26" width="32" height="50" rx="6" fill="url(#invSteel)"/>
    <rect x="-17" y="-21" width="32" height="39" rx="3" fill="#247571"/>
    <path d="M-13-21V17" stroke="#7fcab9" stroke-width="3"/>${circle(0,1,9,'#f3cb58')}
    <path fill="none" d="M-5 4Q-5-5 4-5M-4-24h9" stroke="#fcf1d2" stroke-width="2"/>
    ${place(0,-3,leaf,.38)}`
  const pie = circle(0,0,42,'#aa551f')+
    repeat(26,i=>place(0,0,circle(40,0,5,'#e89c43'),1,i*360/26))+
    circle(0,0,37,'#944226')+circle(0,0,35,'#bd4f29')+
    repeat(2,i=>place(0,0,repeat(5,j=>{
      const x=13*(j-2), y=Math.round(Math.sqrt(1250-x*x))
      return `<path d="M${x} -${y}v${2*y}" stroke="#853e20" stroke-width="10"/>
        <path d="M${x} -${y}v${2*y}" stroke="#f7c576" stroke-width="7"/>`
    }),1,45+i*90))
  const cluster = food => place(0,0,food,.85)+repeat(6,i=>place(0,0,place(0,-29,food,.86),1,i*60+12))
  const greens=repeat(20,i=>place(0,0,place(-10,i%2?-15:5,leaf,i%2?1.25:1,i*23),1,i*137))+
    repeat(19,i=>circle(Math.cos(i*2)*((i%4)*9+6),Math.sin(i*2)*((i%4)*9+6),i%2?4:5,i%2?'#ad2432':'#f0b644'))
  const pretzel='<path d="M-5 5C-20-12 -5-13 3 2S20-7 7-7Q1-6 -2 0T-7 5Z" fill="none" stroke="#ac5c23" stroke-width="4"/>'
  const trail=repeat(19,i=>place(Math.cos(i*2.4)*(i%5*8+5),Math.sin(i*2.4)*(i%5*8+5),i%3?pretzel:circle(0,0,5,'#b73221')+circle(-5,-5,4,'#fea737'),1,i*24))
  const dishArt=(food,scale=1)=>`<svg aria-hidden="true" viewBox="-60 -60 120 120">
    ${circle(1,4,55,'#582d1f33')+circle(0,0,55,'#fff9e9')+circle(0,0,51,'#ad623c')+circle(0,0,49,'#fff9e9')+circle(0,0,43,'#edded0')+place(0,0,food,scale,-8)}</svg>`
  const firstCount=s=>`<label class="inv-heads">For <input type="number" id="i-heads" data-key="heads" aria-label="People eating, including you" required min="1" max="500" inputmode="numeric" value="${s.heads}"> people</label>`
  const pickButton=(id,change,current,body)=>`<button type="button" id="idea-${id}" data-set="${esc(JSON.stringify(change))}" aria-pressed="${current}">${body}</button>`
  const more=(label,go='intro')=>`<button type="button" class="primary" data-go="${go}">${label} ↓</button>`
  const menu = [
    {key:'bread',title:'Dinner rolls',why:'Easy for soaking up gravy.',name:'Rolls',food:cluster(bun),item:'dinner roll',unit:'bag',pack:8,kit:'Line a basket with a napkin. Bring tongs and serve the rolls as they come.'},
    {key:'fizz',title:'Citrus seltzer',why:'A bubbly alcohol-free toast.',name:'Drinks',food:repeat(4,i=>place(i%2?17:-17,i<2?-24:24,can,.91)),item:'can of seltzer',plural:'cans of seltzer',unit:'pack',pack:6,kit:'Use a handled tote. Set out the cans with a small bin for empties.'},
    {key:'fruit',title:'Clementines',why:'Easy to peel after dinner.',name:'Fruit',food:cluster(orange),item:'clementine',unit:'bag',pack:10,kit:'Take a bowl for the fruit and a smaller one for peels.'},
    {key:'pie',title:'Apple pie',why:'Buy it ready to slice.',name:'Dessert',food:pie,item:'slice of apple pie',plural:'slices of apple pie',unit:'pie',pack:8,kit:'Keep the box flat. Pack a knife, a pie server and small plates.'},
    {key:'salad',title:'Cranberry salad',why:'A tart side for a rich meal.',name:'Salad',food:greens,item:'serving of cranberry salad',plural:'servings of cranberry salad',unit:'kit',pack:6,kit:'Toss a green salad kit with dried cranberries and sliced apples. Bring a bowl, tongs and dressing on the side.'},
    {key:'mix',title:'Pretzel mix',why:'A snack before dinner.',name:'Snacks',food:trail,item:'serving of pretzel mix',plural:'servings of pretzel mix',unit:'bag',pack:6,kit:'Mix mini pretzels, dried cranberries and popcorn in a wide bowl. Bring a scoop.'}
  ]
  function friendsOpening(s,pick,gap){
    const dishes=['bread','salad','pie','fizz','mix','fruit'].map(key=>menu.find(x=>x.key===key))
    const ideas=dishes.map(x=>{
      const left=gap(x),chosen=pick===x&&left>0
      const total=left*s.each+s.extra
      const select=s.mark?{[x.key]:left?s.heads:0,pick:s.pick===x.key&&left?'auto':s.pick}:{pick:x.key}
      const desc=!left?people(s.heads)+' covered':left<s.heads?people(s[x.key])+' covered':x.why
      const amount=!left?'Already taken':count(total,({bread:'roll',fizz:'can',fruit:'piece',pie:'slice'})[x.key]||'serving')+' · '+count(Math.ceil(total/s[x.key+'Pack']),x.unit)
      return pickButton(x.key,select,s.mark?!left:chosen,dishArt(x.food)+`<span><b>${x.title}</b>
        <span>${desc}</span><strong>${s.mark?(!left?'✓ Taken':'Mark taken'):amount}</strong></span>`)
    }).join('')
    return `<div class="inv-first inv-friends"><h1>What to bring to Friendsgiving</h1>
    <div class="inv-row">${firstCount(s)}${pickButton('taken',{mark:!s.mark},s.mark,s.mark?'Done marking ✓':'Mark what’s taken')}</div>
    <div class="inv-spread">${ideas}</div>
    <div class="inv-end">${s.mark?'Tap dishes your friends already have covered.':gap(pick)?'<span><b>'+esc(pick.title||s.own)+'</b> for '+people(gap(pick))+'</span>':'This dish is covered. Check what’s left.'}${s.mark?'':more('Plan my offer')}</div></div>`
  }
  function spread(s,offer){
    const slots=menu.map(({key,name,food},i)=>{
      const mine=offer===key, gap=s.heads-s[key]
      const status=mine?'You · '+gap:gap<=0?'Covered':gap===s.heads?'Open':gap+' short'
      const plate=circle(3,5,55,'#632c2044')+circle(0,0,55,'#faf7dc')+circle(0,0,51,mine?'#2c5b46':'#a84b30')+
        circle(0,0,48,'#fdf5db')+circle(0,0,43,'#e7cfad')+food
      const tag=`<rect x="-58" y="-34" width="116" height="76" rx="3" fill="#622619" opacity=".22"/>
        <rect x="-58" y="-38" width="116" height="76" rx="3" fill="${mine?'#23523f':'#fff8e4'}"/>
        <path d="M-49 0H49" stroke="${mine?'#a6be99':'#dbc098'}"/>`+
        label(0,-9,name,mine?'white':'#3a3628')+label(0,26,status,mine?'#fce699':gap<=0?'#255740':'#993919',20)
      const alt=name+' · '+status
      const control='<g role="button" tabindex="0" aria-label="'+alt+'" aria-pressed="'+mine+'" data-pick="pick" value="'+key+'">'+
        '<rect x="-57" y="-58" width="230" height="116" rx="14" fill="transparent"/>'+
        place(0,0,plate,1,i%2?-10:11)+place(113,0,tag,1,i%2?2:-3)+'</g>'
      return {alt,art:place(i%2*234+63,Math.floor(i/2)*130+66,control)}
    })
    return drawing(slots.map(x=>x.alt).join(', '),'<rect width="480" height="394" fill="url(#invCloth)"/><rect width="480" height="394" fill="url(#invLinen)"/>'+slots.map(x=>x.art).join(''),'group',394)
  }
  register('friends',{
    title:'Friendsgiving',color:'#8c381e',paper:'#fff7ec',
    defaults:{heads:12,bread:0,fizz:0,fruit:0,pie:0,salad:0,mix:0,mark:false,pick:'auto',own:'green salad',ownPack:6,extra:0,each:1,
      ...Object.fromEntries(menu.map(x=>[x.key+'Pack',x.pack]))},
    render(s){
      const salad=s.own.trim().toLowerCase()==='green salad'
      const custom={key:'own',name:'Another dish',unit:salad?'kit':'batch',item:'serving of '+s.own.trim(),plural:'servings of '+s.own.trim(),kit:salad?'Buy salad kits. Check the serving count on the bag. Pack a bowl and tongs with dressing on the side.':'Bring a serving dish and utensil. Check kitchen space before promising the dish.'}
      const all=[...menu,custom]
      const gap=x=>x===custom?s.heads:Math.max(0,s.heads-s[x.key])
      const best=menu.slice().sort((a,b)=>gap(b)-gap(a))[0]
      const pick=s.pick==='auto'?best:all.find(x=>s.pick===x.key)
      const need=gap(pick), mine=need?pick.key:'', unit=pick.unit, size=s[mine+'Pack']
      const options=all.map(x=>[x.key,x.name+(x===custom?'':gap(x)?' · '+gap(x)+' open':' · covered')])
      const controls=heads(s)+
        '<div class="line">'+action({pick:'own',own:'green salad',ownPack:6},'Offer a green salad')+action({pick:'own',own:'rosemary snack mix',ownPack:8},'Offer snack mix')+'</div>'+group('How many people are covered?',
        hint('Use the group chat. Enter 0 for an open spot, or the full headcount if someone has it all.')+
        [0,2,4].map(i=>pair(...menu.slice(i,i+2).map(x=>num(s,x.key,x.name,0,500)))).join(''))+
        select(s,'pick','My offer',[['auto','Largest gap first'],...options])+
        (pick===custom?field(s,'own','My dish',42):'')
      const art=spread(s,mine)+(pick===custom?'<div class="inv-label"><strong>'+esc(s.own)+'</strong><p>'+people(need)+' · '+(salad?'Bring a bowl, tongs and dressing on the side.':'Confirm with the group first.')+'</p></div>':'')
      const next=[['store','Shop without cooking',{heads:need||s.heads}],['guest','Ask about kitchen space',
        pick===custom?{dish:s.own.trim(),heads:s.heads,invitation:'offer',heat:'ready',yieldPack:s.ownPack,per:s.each,format:'food'}:{heads:need||s.heads,invitation:'offer',heat:'ready',
          dish:({bread:'dinner rolls',fizz:'seltzer',fruit:'clementines',pie:'apple pie',salad:'cranberry salad',mix:'pretzel mix'})[pick.key],per:s.each,format:'food',yieldPack:s[pick.key+'Pack'],...(pick.key==='pie'?{piePack:s.piePack}:{})}]]
      const base={opening:friendsOpening(s,pick,gap),controls,art,recipient:'Text the group',next,caption:'Pick a dish on the table. Each number counts people.'}
      if(!need){
        const other=gap(best)>0
        return {...base,headline:other?pick.name+' already covered':'Offer to handle cleanup',
          sub:other?'We still need '+best.name.toLowerCase()+' for '+people(gap(best))+'. Pick that spot instead.':'All six spots cover the group. Check before adding more food.',
          detail:note('Before you shop','Check the main dish and any dietary requests with the host. These counts cover only the six extras on the table.'),
          message:other?'Looks like someone has '+pick.name.toLowerCase()+' covered. Do we still need '+best.name.toLowerCase()+' for '+people(gap(best))+'? I can take that.':'Looks like we’ve got rolls, drinks, fruit, dessert, salad and snacks for all '+s.heads+'. Can I take care of dishes and cleanup?'}
      }
      const total=need*s.each+s.extra, packs=Math.ceil(total/size), spare=packs*size-total
      const covered=pick===custom?0:s[pick.key]
      const qty=count(total,pick.item,pick.plural), buy=count(packs,unit,unit==='batch'?'batches':undefined), reason=covered?
        people(s.heads)+' − '+covered+' covered = '+need+' left.':pick===custom?'Check the group chat for duplicates.':'Ask your friends first so nobody doubles up.'
      return {...base,headline:'Offer '+qty,sub:reason+' '+buy+' will cover '+people(need)+' at '+s.each+' each.',
        caption:'Pick a dish on the table. Each number counts people.'+(s.pick==='auto'?' Ties go to the first open spot.':''),
        controls:controls+pair(num(s,'each',({bread:'Rolls',fizz:'Cans',fruit:'Clementines',pie:'Slices',salad:'Servings',mix:'Servings',own:'Servings'})[mine]+' per person',1,20),
          num(s,mine+'Pack',({bread:'Rolls per bag',fizz:'Cans per pack',fruit:'Fruit per bag',pie:'Slices per pie',salad:'Servings per kit',mix:'Servings per bag',own:salad?'Servings per kit':'Servings per batch'})[mine],1,500))+
          num(s,'extra','Extra pieces or servings to bring',0,500)+hint('Check the package or recipe. Use 1 for a single item.'),
        detail:note(buy+' × '+size+' = '+packs*size,need+' × '+s.each+(s.extra?' + '+s.extra+' extra':'')+' = '+qty+' to share. '+(spare?spare+' extra. ':'')+pick.kit),
        message:'I can bring '+qty+(covered?' to cover the remaining '+people(need):' for '+people(s.heads))+'. '+(pick===custom&&salad?'I’ll bring a bowl, tongs and dressing on the side. Does anyone have this covered?':pick===custom?'Does anyone have this covered? I can bring the serving utensils.':'I won’t need the oven. Any dietary requests before I shop?')}
    }
  })

  const car = `<g stroke="#32352b" stroke-width="2.5" stroke-linejoin="round">
    <path d="M-64 17l3-31 14-26h62l24 28 23 4q7 4 7 21l-4 5h-129Z" fill="#bd4826"/>
    <path d="M-53-15l10-20h20v20zm37 0v-20H11l19 20Z" fill="#fff1c8"/>
    <path d="M-56-40h75m-62-6v6m46-6v6" fill="none" stroke-width="4"/>
    <path d="M-52-46l5-14h56l5 14Z" fill="#c7944c"/>
    <path d="M-35-60v14M-4-60v14M-19-12v23M28-12l4 22" fill="none"/>
    <path d="M-60-6h115" stroke="#e5a346" stroke-width="4"/>
    <path d="M-13-2h10M-34-2h10M58 1h11" stroke="#fff3c5" stroke-width="5"/>
    ${[-41,43].map(x=>circle(x,17,14,'#303830')+circle(x,17,7,'url(#invSteel)')).join('')}
    </g>`
  const oven = `<g stroke="#27372d" stroke-width="2.6">
    <path d="M-51-60h102v115H-51z" fill="#dee0c8"/><rect x="-42" y="-29" width="84" height="73" rx="5" fill="#365249"/>
    <rect x="-34" y="-11" width="68" height="45" rx="4" fill="#d87637"/>
    <path d="M-34 5h68M-34 24h68" stroke-width="3"/><path d="M-40-21h80" stroke="#fdf6d9" stroke-width="5"/>
    ${[-35,-15,15,35].map(x=>circle(x,-45,6,'#b88551')).join('')}
    <path d="M-46 55v6m92 0v-6M-23-54V-65H-40M42-65H23v10" fill="none" stroke-width="5"/>
    </g>`
  const table = `<path d="M-50 10l-6 42m104 0-6-42" stroke="#693c26" stroke-width="7"/>
    <path d="M-64 30l7-32h114l8 32Z" fill="url(#invCloth)" stroke="#8f562f" stroke-width="2"/>
    <ellipse cy="-1" rx="58" ry="7" fill="#fffdeb"/><ellipse cy="-4" rx="38" ry="5" fill="#6b4930"/>
    <path d="M-38-5Q-34-51 0-51T38-5Z" fill="url(#invSteel)" stroke="#485b50" stroke-width="2"/>
    <path d="M-26-21Q-19-37-10-39" stroke="#fffcdb" stroke-width="4" fill="none"/>
    ${circle(0,-55,6,'#c58b38')}`
  const pan = `<path d="M-59-10h118l-15 43H-44Z" fill="#b35424" stroke="#56382c" stroke-width="3"/>
    <path d="M-44-26h88L60-9H-60Z" fill="#455532" stroke="#fff1cb" stroke-width="4"/>
    ${repeat(22,i=>`<path d="M${i*17%80-45} ${-25+i*11%16}q10-6 19 0" fill="none" stroke="${['#82432a','#e5a854','#809044','#ffc573'][i%4]}" stroke-width="4"/>`)}
    <path d="M-64-8H64M-52 3H52" stroke="#fff7df" stroke-width="5"/>`
  const bouquet = repeat(7,i=>place(0,0,leaf,2.5,i*50))+
    repeat(7,i=>place(23*Math.sin(i),23*Math.cos(i),circle(0,0,13,i%2?'#ffcf53':'#b64725')+circle(0,0,5,'#713b25')))+circle(0,0,15,'#e47732')
  function route(stops,bad=false){
    const shade=bad?'#8d3828':'#274d44'
    return drawing(stops.map(x=>x[0]+' '+x[1]).join(', '),`
      <rect width="480" height="264" fill="#fbdfaf"/>${circle(56,39,28,'#fff4bf')}
      <path d="M0 67Q142-12 236 68T480 39V164H0Z" fill="#d8a961"/>
      <path d="M0 105Q56 48 162 88T303 87 480 67V164H0Z" fill="#a96939"/>
      ${repeat(12,i=>place(4+i*44,133,'<path d="M-12-35L0-76 12-35H7L22 0H-22L-7-35Z" fill="#6a6540"/>',.5+(i*3%7)/10))}
      <rect y="136" width="480" height="128" fill="#fff5dd"/>
      <path d="M0 165H480" stroke="${shade}" stroke-width="3" stroke-dasharray="7 6"/>
      ${stops.map(([title,value,object],i)=>{
        const x=480*(i+.5)/stops.length
        return place(x,0,`<ellipse cx="0" cy="140" rx="61" ry="8" fill="#61351544"/>
        ${place(0,object===car?111:object===pan?105:object===bouquet?80:86,object,.94)}
        ${circle(0,165,10,shade)}${circle(0,165,4,'#fff6df')}${label(0,204,title,shade,20)}${label(0,239,value,shade,24)}`)
      }).join('')}`)
  }
  const stamp = m => clock(m)+(m>=1440?' next day':m<0?' day before':'')
  function invitationChoices(s,prefix){
    const variants=[['offer','“Your choice”'],['nothing','“Just come”'],['assigned','Specific dish']]
    const buttons=variants.map(([invitation,title],i)=>{
      const change={invitation}
      if(s.invitation!==invitation){
        if(s.invitation!=='nothing'){
          change[s.invitation+'Dish']=s.dish
          change[s.invitation+'Heat']=s.heat
          change[s.invitation+'Format']=s.format
        }
        if(invitation!=='nothing'){
          change.dish=s[invitation+'Dish']
          change.heat=s[invitation+'Heat']
          change.format=s[invitation+'Format']
        }
      }
      return `<button type="button" id="${prefix}-invitation-${i}" data-set="${esc(JSON.stringify(change))}" aria-pressed="${s.invitation===invitation}">${title}</button>`
    }).join('')
    return `<fieldset class="choose"><legend>What did your host say?</legend><div>${buttons}</div></fieldset>`
  }
  const requestedDish=(s,prefix)=>field(s,'dish','What did they ask you to bring?',50,false)
    .replace('id="f-dish"','id="'+prefix+'-dish" placeholder="Type the dish from your invitation"')
  function guestOpening(s){
    const invite=invitationChoices(s,'i')
    const head=`<div class="inv-first inv-guest"><h1>What to bring to Thanksgiving dinner as a guest</h1>${invite}`
    if(s.invitation==='nothing')return head+`<div class="inv-thanks">${dishArt(bouquet,.8)}<div><h2>Skip the extra dish.</h2><p>Let your host handle the menu. Bring a handwritten thank-you or offer to clear the table.</p>${more('See my RSVP','reply')}</div></div></div>`
    if(s.invitation==='assigned')return head+`<div class="inv-assigned">${requestedDish(s,'i')}${firstCount(s)}
      ${choices(s,'heat','What will it need at their house?',[['ready','Ready to serve'],['oven','Time in the oven'],['full','Oven already full']]).replaceAll('id="b-','id="i-')}
      ${s.dish.trim()?more(s.heat==='oven'?'Check the timing':s.heat==='full'?'Offer a swap':'Check amounts'):more('Ask the host','reply')}</div></div>`
    const ideas=[
      ['bakery rolls','Bakery rolls',cluster(bun),count(s.heads*s.per,'roll'),'Pass in a lined basket.'],
      ['apple pie','Apple pie',pie,count(Math.ceil(s.heads*s.per/s.piePack),'pie'),'Bring a knife and server.'],
      ['sparkling water','Sparkling water',menu[1].food,count(s.heads*s.per,'can'),'Bring chilled cans in a tote.'],
      ['apple cider','Apple cider',cider,count(Math.ceil(s.heads*s.fluid/s.container),'bottle'),'Bring cups for everyone.']
    ].map(([dish,title,food,n,why],i)=>pickButton('guest-'+i,{dish,heat:'ready',format:i===3?'drink':'food'},s.heat==='ready'&&s.dish.toLowerCase()===dish,
      dishArt(food)+`<span><b>${title}</b><strong>${n}</strong><span>${why}</span></span>`)).join('')
    return head+`<div class="inv-row"><p>Offer something that leaves the oven free.</p>${firstCount(s)}</div>
      <div class="inv-offers">${ideas}</div>
      <div class="inv-end"><span>${s.heat==='ready'?'Ask before buying <b>'+esc(s.dish)+'</b>.':s.heat==='oven'?'Confirm oven space first.':'Ask about a substitute.'}</span>${more('See my text','reply')}</div></div>`
  }
  const cider=`<path d="M-11 -39h22v14q16 5 16 20v39q0 8-8 8h-38q-8 0-8-8v-39q0-15 16-20Z" fill="#c07120" stroke="#733f1a" stroke-width="3"/>
    <rect x="-13" y="-44" width="26" height="9" rx="2" fill="#49633a"/><rect x="-27" y="-7" width="54" height="35" fill="#fff6cb"/>
    ${circle(-4,12,10,'#a1311a')}${circle(5,12,10,'#bc3c22')}${place(0,5,leaf,.45)}`
  register('guest',{
    title:'Thanksgiving guest',color:'#285047',paper:'#f6f7ee',
    defaults:{heads:12,invitation:'offer',dish:'',heat:'ready',point:'leave',
      offerDish:'bakery rolls',offerHeat:'ready',offerFormat:'food',assignedDish:'',assignedHeat:'ready',assignedFormat:'food',
      arrival:840,drive:25,unload:5,dinner:1080,duration:30,rest:0,temp:350,pan:'9 × 13 in',host:'',backup:'dinner rolls',per:1,waterPack:6,rollPack:8,piePack:8,hold:'fridge space',yieldPack:6,fluid:8,container:64,format:'food'},
    render(s){
      const assigned=s.invitation==='assigned', nothing=s.invitation==='nothing', usesOven=s.heat==='oven'
      const host=s.host.trim(), hello=host?'Hi '+host+'! ':''
      if(!nothing&&!assigned&&!s.dish.trim())s={...s,dish:'bakery rolls'}
      const intro=invitationChoices(s,'b')
      const name=field(s,'host','Host’s name (optional)',28,false)
      const base={opening:guestOpening(s),recipient:'Text the host'}
      if(nothing) return {...base,headline:'Take them at their word',sub:'They have the menu covered. Send your yes and offer a hand when you get there.',
        art:route([['Today','RSVP',bouquet],['At dinner','Say thanks',table]]),
        controls:intro+name,detail:note('At the door','Greet the host. If a hand would help, offer to clear plates. If they decline, sit down and enjoy dinner.'),
        message:hello+'Thank you for inviting me! Count me in for Thanksgiving. I’m looking forward to seeing you.'}
      const dish=s.dish.trim(), backup=s.backup.trim(), forWho=' for '+people(s.heads)
      if(assigned&&!dish)return {...base,headline:'Confirm the dish before shopping',
        sub:'Enter what the host asked for, or send a quick question if you’re unsure.',
        art:route([['Ask first','What dish?',table],['Check','How much?',pan]]),
        controls:intro+requestedDish(s,'f')+name,detail:'',
        message:hello+'Thanks for hosting! Could you remind me which dish you’d like me to bring and how many people to plan for?'}
      const ideas=group(assigned?'Quick picks':'Offers that can arrive ready to serve',
        '<div class="line">'+action({dish:'bakery rolls',heat:'ready'},'Bakery rolls')+
          action({dish:'apple pie',heat:'ready'},'Apple pie')+action({dish:'sparkling water',heat:'ready'},'Sparkling water')+action({dish:'apple cider',format:'drink',heat:'ready'},'Apple cider')+'</div>')
      const readyItem={'sparkling water':['can','cans','pack','waterPack','Bring the cans in a tote with a bag for empties.',can],'bakery rolls':['roll','rolls','bag','rollPack','Pack a basket, napkin and tongs.',cluster(bun)],'apple pie':['slice','slices','pie','piePack','Pack a knife, pie server and plates.',pie]}[dish.toLowerCase()]
      const controls=intro+ideas+(assigned?action({dish:'green bean casserole',heat:'oven'},'Try a casserole that needs the oven'):'')+(assigned?requestedDish(s,'f'):field(s,'dish','I could offer',50))+heads(s)+
        choices(s,'heat','At their house',[
          ['oven','Need oven'],['ready','Ready to serve'],['full','Oven full']])
      const alt=field(s,'backup','A no-oven swap I can offer',45)
      const next=[['store','Find a no-cook alternative',{heads:s.heads}],['friends','See what’s missing',{heads:s.heads}]]
      const offer=assigned?'I’ve got the '+dish+forWho+'.':'Could I bring '+dish+forWho+'?'
      if(!usesOven){
        const full=s.heat==='full'
        if(!full&&Array.isArray(readyItem)){
          const [unit,plural,pack,key,kit,icon]=readyItem
          const total=s.heads*s.per,n=Math.ceil(total/s[key]),portions=count(total,unit,plural),buy=count(n,pack)
          return {...base,headline:(assigned?'Bring ':'Offer ')+dish,sub:portions+' for '+people(s.heads)+'. '+buy+' × '+s[key]+' = '+n*s[key]+'. '+kit,
           art:route([['Pack',buy,place(0,0,icon,1.2)],['Share',portions,table]]),controls:controls+pair(num(s,'per',plural+' each',1,20),num(s,key,plural+' per '+pack,1,200))+name,
           detail:note('Before shopping','Check your package size, dietary requests and whether this is already covered.'),
           message:hello+'Thanks for hosting! '+offer+' I can cover '+portions+' and bring everything ready to serve. Any dietary requests?',next}
        }
        if(!full){
          const drink=s.format==='drink'||/\b(cider|juice|tea|lemonade|soda|punch|milk|water|coffee)\b/i.test(dish)&&s.format!=='servings'
          const total=s.heads*(drink?s.fluid:s.per),size=drink?s.container:s.yieldPack
          const buy=count(Math.ceil(total/size),drink?'bottle':'pack')
          const amount=drink?total+' fl oz':count(total,'serving')
          return {...base,headline:(assigned?'Bring ':'Offer ')+dish,sub:amount+' for '+people(s.heads)+' · '+buy+' at '+size+(drink?' fl oz':' servings')+' each.',
            controls:controls+choices({...s,format:drink?'drink':'servings'},'format','Measure by',[['servings','Servings'],['drink','Fluid ounces']])+
              (drink?pair(num(s,'fluid','Fluid ounces each',1,100),num(s,'container','Fluid ounces per bottle',1,1000)):pair(num(s,'per','Servings each',1,20),num(s,'yieldPack','Servings per pack',1,500)))+name,
            art:route([['Pack',buy,drink?can:pan],['For',people(s.heads),table]]),
            detail:note('Before you leave',drink?'Bring cups and check if they have ice.':'Use the yield on the package. Pack a serving dish and utensil.'),
            message:hello+'Thanks for hosting! '+offer+' I can bring '+amount+' ready to serve'+(drink?' and cups. Do you have ice?':'. Any dietary requests?'),next}
        }
        return {...base,headline:'Clear the swap before shopping',
          sub:'Ask about '+backup+' for '+people(s.heads)+' while keeping the oven free.',
          controls:controls+alt+name,
          art:route([['Pack for',people(s.heads),pan],['At dinner','No oven',table]]),
          detail:note('Check the menu','Ask about dietary requests before shopping. Keep the package or ingredient list with the dish.'),
          message:hello+'Thanks for having me! '+'Since the oven’s full, could I bring '+backup+forWho+' instead of '+dish+'? I won’t need any kitchen space.',next}
      }
      const unload=s.point==='ready'?0:s.unload
      const arrival=s.arrival+(s.point==='leave'?s.drive:0)
      const ready=arrival+unload, start=s.dinner-s.duration-s.rest, end=s.dinner-s.rest
      const slack=start-ready, late=slack<0, parking=start-unload, cross=start<0||ready>=1440
      const window=clock(start)+' to '+clock(end), slot=count(s.duration,'minute')+' at '+s.temp+'°F'
      const arrivalLine=(s.point==='leave'?'Leave at '+clock(s.arrival)+' · '+s.drive+' min drive. ':'')+
        (s.point==='ready'?'Pan ready at '+clock(ready):'Park at '+stamp(arrival)+' + '+unload+' min setup = pan ready at '+stamp(ready))+'.'
      const deadline=s.point==='leave'?'Leave by '+stamp(parking-s.drive):s.point==='park'?'Park by '+stamp(parking):'Pan ready by '+stamp(start)
      const schedule=group('Your trip',choices(s,'point','The time I know is when I',[
        ['leave','Leave home'],['park','Park'],['ready','Have pan ready']])+
        pair(time(s,'arrival',({leave:'Leaving',park:'Parking',ready:'Pan ready'})[s.point]),time(s,'dinner','Dinner'))+
        (s.point==='leave'?pair(num(s,'drive','Drive (min)',0,720),num(s,'unload','Unload & prep (min)',0,180)):
          s.point==='park'?num(s,'unload','Unload & prep (min)',0,180):'')+hint('Use times on the same day.'))
      const recipe=group('From the recipe',pair(num(s,'duration','Rack time (min)',1,300),num(s,'rest','Rest (min)',0,180))+
        pair(num(s,'temp','Oven (°F)',100,550),field(s,'pan','Pan size',24)))
      const timetable=clock(s.dinner)+' dinner − '+s.rest+' min rest − '+s.duration+' min on the rack = '+stamp(start)+' start.'
      const ask=hello+'Thanks for hosting! '+offer+' My '+s.pan.trim()+' pan needs '+slot+'.'
      const lateText=hello+'I checked the timing for '+dish+'. My pan won’t be ready until '+stamp(ready)+', and I still need '+slot+(s.rest?' plus '+count(s.rest,'minute')+' to rest':'')+'. That takes us to '+stamp(ready+s.duration+s.rest)+', past '+clock(s.dinner)+' dinner. Could I bring '+backup+forWho+' instead?'
      if(!cross&&s.heads<=100)next.unshift(['oven','Try it on example racks',{sampleHost:true,arrival,unload,dinner:s.dinner,duration:s.duration,dish,pan:s.pan.trim(),heads:s.heads,
        rest:s.rest,tempStatus:'known',guestTemp:s.temp}])
      return {...base,headline:cross?'Check the day and times':late?'Misses dinner by '+count(-slack,'minute'):'Ask for the rack at '+clock(start),
        sub:cross?'Keep the trip, bake and dinner on one day.':late?deadline+' or agree on a swap. Even an empty oven finishes too late.':(slack?count(slack,'minute')+' between pan ready and bake time.':'No time to spare after setup.')+' Confirm '+slot+' first.',
        art:route([[s.point==='ready'?'Pan ready':'Parking',clock(arrival),s.point==='ready'?pan:car],
          [late?'Too late':'Rack starts',cross?'Check day':clock(start),oven],['Dinner',clock(s.dinner),table]],late),
        caption:arrivalLine,controls:controls+schedule+recipe+(late?alt:slack?field(s,'hold','Space to ask for until baking',50):'')+name,
        issues:cross?['Use times on the same day. Check dinner, arrival and the recipe.']:[],
        detail:note(cross?'Timing conflict':deadline,timetable)+(late&&!cross&&s.arrival+slack>=0?
          action({arrival:s.arrival+slack},'Try '+clock(s.arrival+slack)+' instead'):'')+(late?'':note(slack?'Before you leave':'Keep a backup',slack?
          'Confirm where the dish can wait and follow your recipe’s storage instructions. The host still needs to check pan size, heat and rack space.':'A small delay would miss dinner. Ask about an oven-free backup before you set out.')),
        message:cross?hello+'Can we double-check dinner time before I plan the '+dish+'? I’d need '+slot+'.':late?lateText:
        ask+' Could you spare a rack from '+window+'? '+(s.rest?'That leaves '+count(s.rest,'minute')+' to rest before '+clock(s.dinner)+' dinner. ':'')+
        (s.point==='ready'?'I can have the pan ready by '+clock(ready)+'.':'I’ll park at '+clock(arrival)+' and have it ready by '+clock(ready)+'.')+
        (slack?' Is there a place to keep it from '+clock(ready)+' to '+clock(start)+'? I’d need '+s.hold.trim()+' for the pan.':' If that’s too tight, I can bring a no-oven side instead.'),next}
    }
  })

  const biscuit = `<path d="M0-22L7-8 22-6 11 5 14 21 0 13-14 21-11 5-22-6-7-8Z" fill="#8d4120" stroke="#63291e" stroke-width="2"/>
    <path d="M0-23L7-10 22-8 10 3 14 18 0 10-14 18-10 3-22-8-7-10Z" fill="#cb7639"/>
    <path d="M0-16L5-7 15-5 7 2 9 12 0 7-9 12-7 2-15-5-5-7Z" fill="none" stroke="#fff9e5" stroke-width="2.4" stroke-linejoin="round"/>
    ${circle(0,0,3.5,'#98281d')}${circle(0,-1,2.5,'#ef513f')}`
  const bark = `<path d="M-22-17L15-19 20-9 17 0 23 16-10 20-22 8Z" fill="#5c2d22"/>
    <path d="M-22-20L15-22 20-12 17-3 23 13-10 17-22 5Z" fill="#fff8de" stroke="#c3985c"/>
    ${repeat(12,i=>place(i*13%31-16,i*17%28-14,'<path d="M-4-2l7-1 1 6-6-1Z" fill="#bc3528"/>',.9,i*39))}`
  const sprig = `<path d="M0 0H100" stroke="#9a764d" stroke-width="3"/>
    ${repeat(17,i=>place(5*i,0,`<path d="M0 0l21-${9+i%4*3}M3 0l19 ${13+i%3*4}" stroke="${i%2?'#60825b':'#9baa62'}" stroke-width="3" stroke-linecap="round"/>`))}
    ${repeat(3,i=>circle(36+i*10,7-i%2*9,6,'#c0432c')+circle(35+i*10,5-i%2*9,2,'#ffad78'))}`
  const twists=repeat(4,i=>place(-21+i*14,0,`<rect x="-6" y="-34" width="12" height="68" rx="6" fill="#b76821"/>
    ${repeat(8,j=>place(0,j*8-28,'<path d="M-5 2Q0 3 5 -2" fill="none" stroke="#ffce6d" stroke-width="5"/>'))}`,1,12))
  const wreath=circle(0,0,39,'#416543')+circle(0,0,16,'#fff9e9')+repeat(9,i=>place(0,0,place(0,-30,bun,.57)+circle(7,-38,3,'#c43524')+place(7,-38,leaf,.29),1,40*i))
  const holidayMenu=[
    {id:'wreath',name:'Roll wreath',piece:'dinner roll',draw:place(0,0,bun,1.2),pack:12,capacity:10,tip:'Arrange rolls in a ring on a plate after you arrive. Tuck rosemary sprigs between rolls.',kit:'a platter, rosemary sprigs and tongs'},
    {id:'twists',name:'Parmesan twists',piece:'Parmesan twist',draw:place(0,0,twists,.55),pack:10,capacity:20,tip:'Stack with parchment between layers. Set them upright in jars to serve.',kit:'serving jars and napkins'},
    {id:'stars',name:'Ginger stars',piece:'ginger star',draw:biscuit,pack:12,capacity:16,tip:'Line each tin with parchment. Separate layers with another sheet and fill gaps with folded paper.',kit:'tongs and napkins'},
    {id:'bark',name:'Peppermint bark',piece:'piece of peppermint bark',plural:'pieces of peppermint bark',draw:bark,pack:16,capacity:20,tip:'Break the bark into pieces at home. Separate layers with parchment and keep the tins flat.',kit:'tongs and paper cups'},
    {id:'mix',name:'Savory snack mix',piece:'packet of savory snack mix',plural:'packets of savory snack mix',draw:'<path d="M-17 -20h34v40h-34Z" fill="#244e39" stroke="#faf1d9" stroke-width="2"/><path d="M-17 -15h34M-17 15h34" stroke="#eeb855"/>'+circle(0,0,10,'#ebcc86')+'<path d="M-6 6L6 -6M-6 0h6V-6M1 2h5" stroke="#224d36" stroke-width="2"/>',pack:10,capacity:20,tip:'Count the sealed snack packets that fit in your tin.',kit:'napkins and a bag for wrappers'},
    {id:'citrus',name:'Clementines',piece:'clementine',draw:place(0,0,orange,1.2),pack:10,capacity:8,tip:'Choose a deep tin. Leave enough headroom for the lid and keep other bags off the fruit.',kit:'a bowl for peels and napkins'}
  ]
  if(typeof document!=='undefined')document.addEventListener('click',async event=>{
    if(!event.target.closest('#inv-copy'))return
    const invalid=document.querySelector('main input:invalid')
    if(invalid){invalid.reportValidity();return}
    const list=document.getElementById('inv-list'),status=document.getElementById('inv-status')
    try{
      await navigator.clipboard.writeText(list.textContent)
      status.textContent='Packing list copied'
    }catch{
      if(!list.isConnected)return
      const range=document.createRange()
      range.selectNodeContents(list)
      const selection=window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      status.textContent='List selected. Use Copy on your device.'
    }
  })
  function holidayOpening(s,item,wanted,quantity,list){
    const tips={wreath:'Ring a platter with rolls and rosemary.',stars:'Iced gingerbread cookies for a swap.',bark:'Break into bites for the dessert tray.',twists:'A crisp starter to go with drinks.',mix:'Grab-and-go packets for a crowd.',citrus:'Something fresh after a big dinner.'}
    const body=['stars','twists','wreath','bark','mix','citrus'].map(id=>holidayMenu.find(x=>x.id===id)).map(x=>{
      const each=x===item?s.each:['mix','citrus','wreath'].includes(x.id)?1:2
      const icon=x.id==='wreath'?wreath:x.id==='twists'?twists:x.id==='citrus'?cluster(orange):repeat(3,j=>place([0,-20,21][j],[-17,15,15][j],x.draw,.97,18*j-12))
      const planned=s.heads*each,room=s.tins*s[x.id+'Capacity']
      const amount=s.packing!=='tins'?planned:s.plan==='less'&&room>=s.heads?Math.min(planned,Math.floor(room/s.heads)*s.heads):Math.min(planned,room)
      const pack=s[x.id+(s.mode==='make'?'Batch':'Pack')]
      const unit=s.mode==='make'?'batch':x.id==='citrus'?'bag':'pack'
      const shopping=s.mode==='make'&&x.id==='citrus'?count(amount,x.piece):count(Math.ceil(amount/pack),unit,unit==='batch'?'batches':undefined)+' of '+pack
      return pickButton('x-'+x.id,{food:x.id,each},s.food===x.id,dishArt(icon)+`<span><b>${x.name}</b><span>${tips[x.id]}</span><strong>${amount<planned?'Pack '+amount+' of '+planned:shopping}</strong></span>`)
    }).join('')
    return `<div class="inv-first inv-holiday"><h1>What to bring to a Christmas potluck</h1>
    <div class="inv-row">${firstCount(s)}${choices(s,'mode','Choose your source',[['buy','Store-bought'],['make','Homemade']]).replaceAll('id="b-','id="i-')}</div>
    <div class="inv-party">${body}</div>
    <div class="inv-end"><span>${quantity<wanted?'<b>'+esc(item.name)+'</b> · '+quantity+' in '+count(s.tins,'tin')+(s.plan==='less'&&quantity>=s.heads?' · '+quantity/s.heads+' each':' · '+(wanted-quantity)+' short'):s.heads+' × '+s.each+' each = <b>'+count(wanted,item.piece,item.plural)+'</b>'}</span>
      <button type="button" class="primary" id="inv-copy">Copy packing list</button></div>
    <div class="inv-pack"><div id="inv-status" role="status"></div><div id="inv-list">${esc(list)}</div>
    <div class="line"><button type="button" data-go="f-each">Adjust amounts ↓</button><button type="button" data-go="f-${item.id}Ingredients">Add label ↓</button><button type="button" data-go="reply">Edit group text ↓</button></div></div></div>`
  }
  function tin(item,capacity,last,numTins){
    const cols=Math.round(Math.sqrt(capacity*1.19)), rows=Math.ceil(capacity/cols)
    const step=Math.min(236/cols,188/rows), scale=Math.min(step/53,1.6)
    const grid=repeat(capacity,i=>place(152+(i%cols-(cols-1)/2)*step,130+(Math.floor(i/cols)-(rows-1)/2)*step,
      i<last?item.draw:'<circle r="19" fill="none" stroke="#ac906b" stroke-width="2" stroke-dasharray="5 4"/>',scale,i%2?9:-8))
    return drawing('Last tin of '+numTins+' · '+last+' of '+capacity+' spots filled with '+item.name.toLowerCase(),`
      <rect width="480" height="264" fill="#254b41"/><rect width="480" height="264" fill="url(#invLinen)"/>
      <path d="M349 0V264M0 122H480" stroke="#a73328" stroke-width="39"/>
      <path d="M334 0V264M364 0V264M0 107H480M0 137H480" fill="none" stroke="#e79f62" stroke-width="2"/>
      ${place(311,7,sprig,1.2,13)}${place(388,4,sprig,1.15,43)}
      ${place(365,265,sprig,1.26,-28)}${place(461,253,sprig,1.25,-161)}
      <g transform="rotate(-2 152 130)">
        <rect x="18" y="19" width="274" height="234" rx="27" fill="#162e24"/>
        <rect x="14" y="13" width="274" height="234" rx="27" fill="#ac312a" stroke="#daa567" stroke-width="3"/>
        <rect x="21" y="21" width="260" height="218" rx="20" fill="url(#invSteel)"/>
        <rect x="28" y="28" width="246" height="204" rx="17" fill="#e2c396"/>
        <path d="M32 48L63 30 135 35 247 29 272 58 268 201 252 229 152 225 51 231 31 211Z" fill="#f7e5bc"/>
        <path d="M35 47L61 66 57 35M271 189L252 200 251 227M31 211L47 197 51 228" fill="#e8cfa0"/>
        ${grid}</g>
      <g transform="translate(386 133) rotate(4)">
        <path d="M-73-65L-45-90H73V85H-73Z" fill="#102920" opacity=".4" transform="translate(4 6)"/>
        <path d="M-73-65L-45-90H73V85H-73Z" fill="#fff8e6"/>
        ${circle(-45,-62,8,'#c4a365')}${circle(-45,-62,5,'#27473c')}
        <path d="M-45-62Q-94-143-177-115" fill="none" stroke="#f6dc99" stroke-width="3"/>
        ${label(0,-28,numTins===1?'One tin':'Last tin','#87342b',23)}
        <path d="M-58-14H58" stroke="#b67b59"/>
        ${label(0,26,last+' of '+capacity,'#244539',24)}
        ${label(0,58,'spots used','#244539',20)}
      </g>`)
  }
  register('christmas',{
    title:'Christmas potluck',color:'#862f2a',paper:'#fff9ef',
    defaults:{heads:20,food:'stars',each:2,tins:3,mode:'buy',plan:'share',where:'group',packing:'tray',from:'',
      ...Object.fromEntries(holidayMenu.flatMap(x=>[[x.id+'Pack',x.pack],[x.id+'Batch',x.pack],[x.id+'Capacity',x.capacity],[x.id+'Ingredients','']]))},
    render(s){
      const item=holidayMenu.find(x=>x.id===s.food), buy=s.mode==='buy', office=s.where==='work'
      const capacity=s[s.food+'Capacity'], pack=s[s.food+(buy?'Pack':'Batch')], wanted=s.heads*s.each
      if(!Number.isInteger(capacity)||capacity<1||capacity>100)throw Error('Check how many pieces fit in a tin.')
      const ingredients=s[s.food+'Ingredients'].trim()
      const limited=s.packing==='tins'
      const needTins=Math.ceil(wanted/capacity), room=limited?capacity*s.tins:wanted, short=room<wanted, perHead=Math.floor(room/s.heads)
      const adjust=short&&s.plan==='less'&&perHead>0
      const quantity=adjust?perHead*s.heads:Math.min(room,wanted), each=adjust?perHead:s.each
      const packs=Math.ceil(quantity/pack), extra=packs*pack-quantity, tins=Math.ceil(quantity/capacity), last=quantity-(tins-1)*capacity
      const ask=short&&!adjust, deficit=wanted-quantity, where=office?'to work':s.where==='family'?'to the family dinner':'to the potluck'
      const description=n=>count(n,item.piece,item.plural)
      const packed=description(quantity)
      const source=buy?count(packs,s.food==='citrus'?'bag':'pack'):count(packs,'batch','batches')
      const shopping=(buy?'Buy ':'Make ')+source+' × '+pack+' = '+packs*pack
      const piecewise=s.food==='citrus'&&!buy
      const list=[
        item.name+' · Christmas potluck for '+people(s.heads),
        piecewise?'Pick out '+packed+'.':shopping+'.'+(extra?' Leave '+extra+' at home.':''),
        'Pack '+packed+(limited?' in '+count(tins,'tin')+' ('+capacity+' per tin).':' on a platter.'),
        limited?item.tip:'',
        'Bring '+item.kit+'.',
        ask?'Ask someone else for '+description(deficit)+' to reach '+s.each+' each.':'Allow '+each+' per person.',
        ingredients?'Ingredients · '+ingredients:'Bring the package or recipe for the ingredient label.',
        s.from.trim()?'Return dishes to '+s.from.trim()+'.':''
      ].filter(Boolean).join('\n')
      const detail=note(piecewise?'Pick out '+packed:shopping,!piecewise&&extra?'Pack '+quantity+' and leave '+extra+' at home.':'Pack all '+quantity+'.')+
        (limited?note(tins===1?'One tin with '+quantity:last===capacity?tins+' full tins × '+capacity:count(tins-1,'full tin')+' × '+capacity+' + '+last+' in the last',item.tip+' Bring '+item.kit+'. Serve from the open tin.'):note('On the table','Bring '+item.kit+'. Keep the label alongside the food.'))+
        '<div class="inv-label"><strong>'+esc(item.name)+'</strong><p>'+esc(ingredients||'Display the package or recipe here.')+'</p>'+
        (s.from.trim()?'<p>Return to '+esc(s.from.trim())+'</p>':'')+'</div>'
      const solo=s.food!=='mix'&&short&&s.tins*s.mixCapacity>=s.heads?action({food:'mix',each:1},'Fit one savory packet each · '+s.heads+' total'):''
      const controls=solo+choices(s,'food','What travels with me?',holidayMenu.map(x=>[x.id,x.name]))+
        pair(heads(s),num(s,'each','Pieces per person',1,20))+
        choices(s,'packing','Serving from',[['tray','Platter'],['tins','Tins with lids']])+
        (limited?group('What fits in my bag?',pair(num(s,s.food+'Capacity','Pieces per tin',1,100),num(s,'tins','Tins I can carry',1,500))+
        hint('Try a row in your own tin. Count all layers that fit with the lid closed.')+
        (short?(perHead?choices(s,'plan','I’m short on room',[['share','Split with someone'],['less','Bring '+perHead+' each']]):'')+
          hint('For '+s.each+' each, take '+count(needTins,'tin')+' or split the load.')+(needTins<=500?action({tins:needTins},'I can take '+count(needTins,'tin')):''):'') ):'')+
        pair(select(s,'mode','Source',[['buy',s.food==='citrus'?'Bag':'Store'],['make',s.food==='citrus'?'Loose':'Homemade']]),
          piecewise?'':num(s,s.food+(buy?'Pack':'Batch'),s.food==='citrus'?'Fruit per bag':buy?'Pieces per pack':'Pieces per batch',1,500))+
        (piecewise?'':hint('Use the yield from your package or recipe.'))+
        choices(s,'where','Who’s coming?',[['group','Group'],['work','Coworkers'],['family','Family']])+
        group('A label for the table',field(s,s.food+'Ingredients','Ingredients from the package or recipe (optional)',250,false)+field(s,'from','Return dishes to (optional)',42,false))
      return {opening:holidayOpening(s,item,wanted,quantity,list),headline:(limited?'Pack ':'Bring ')+packed,sub:ask?count(s.tins,'tin')+' can hold '+room+'. Ask someone to bring '+deficit+' more to reach '+s.each+' each.':
        people(s.heads)+' × '+each+' each'+(adjust?' to fit your bag':'')+'. '+(limited?'Take '+count(tins,'tin')+' '+where+'.':piecewise?'Choose loose fruit.':shopping+'.'),
        controls,detail,art:limited?tin(item,capacity,last,tins):drawing(item.name+' serving idea',`<rect width="480" height="264" fill="#1a473b"/>${place(11,1,sprig,1.6,43)}${place(469,263,sprig,1.6,-137)}<ellipse cx="240" cy="132" rx="197" ry="113" fill="#fff5d7" stroke="#d39c45" stroke-width="6"/>${s.food==='wreath'?place(240,132,wreath,2.4):repeat(Math.min(quantity,15),i=>place(240+(i%5-2)*55,132+(Math.floor(i/5)-1)*54,item.draw,1.08,i*31))}`),
        caption:!limited?'Serving idea · '+packed+' in total.':s.heads+' × '+s.each+' = '+wanted+' planned. '+s.tins+' × '+capacity+' = '+room+' spots in your bag.',
        recipient:office?'Post in the work chat':s.where==='family'?'Text the family':'Text the group',
        message:(office?'For the Christmas potluck, I can bring ':'I’ll bring ')+packed+(limited?' in '+count(tins,'tin'):'')+' with '+item.kit+'. '+
          (ask?'Can someone else bring '+description(deficit)+(s.food==='stars'?' or other cookies':'')+' so all '+s.heads+' of us get '+each+' each?':
            'That’s '+each+' each for '+people(s.heads)+'. Is anyone else bringing '+item.name.toLowerCase()+'?')+
          (ingredients?' Ingredients include '+ingredients.replace(/[.]$/,'')+'.':''),
        next:[['store','Check a no-cook shopping list',{heads:s.heads}],['friends','Compare the group’s offers',{heads:s.heads}]]}
    }
  })
})()
