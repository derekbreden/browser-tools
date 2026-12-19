const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {jobs,make,path,decode,onward}=require('./core.js')
for(const file of ['oven','gather','invites','shopping','cases','readings'])require('./'+file+'.js')
const render=(id,data)=>jobs[id].render(make(id,data))
const oven=changes=>jobs.oven.resolve(make('oven',changes))
const follow=(cur,to)=>decode(onward(cur,to,render(cur.id,cur.s).next.find(([key])=>key===to)[2]))
test('each question from the original dinner study opens one tool',()=>{
 const window={}
 require('node:vm').runInNewContext(fs.readFileSync(__dirname+'/searches.js','utf8'),{window})
 const study=require('../rounds/2026-12-18-2157.json').study
 assert.deepEqual(Object.values(window.dinnerSearches),study.stages.flatMap(stage=>stage[1]))
 assert.deepEqual(Object.keys(jobs).sort(),[...Object.keys(window.dinnerSearches),'oven','turkey'].sort())
})
for(const [id,[,context,base,changed,returning]] of Object.entries(dinnerCases)){
 test(id+' · '+changed,()=>{
  assert.ok(context && dinnerReadings[id].length===6)
  const a=render(id,base)
  const copy=decode(path(id,make(id,base),{draft:a.message+' · See you!'}))
  assert.equal(copy.draft,a.message+' · See you!')
  assert.deepEqual(copy.s,make(id,base))
  const b=render(copy.id,{...copy.s,...returning})
  assert.notEqual(a.message,b.message)
  for(const p of [render(id,{}),a,b]){
   assert.ok(p.headline&&p.message&&p.controls&&p.art.includes('<svg'))
   assert.equal(p.issues?.length||0,0)
   assert.doesNotMatch([p.message,p.headline,p.art,p.detail,p.controls].join(''),/undefined|NaN|Infinity/)
   for(const [dest,,params] of p.next||[]){
    const linked=decode(path(dest,params))
    assert.deepEqual(linked.s,make(dest,params))
    assert.ok(render(dest,linked.s).message)
   }
  }
 })
}
test('guest travel request carries the right clock and does not accept on behalf of the host',()=>{
 const guest=decode(path('guest',{...dinnerCases.guest[2],temp:375,rest:10,pan:'round'}))
 const o=follow(guest,'oven')
 assert.equal(o.s.arrival,865)
 assert.equal(o.s.guestTemp,375)
 assert.equal(o.s.rest,10)
 assert.equal(o.s.pan,'round')
 assert.match(render('oven',o.s).message,/Can we check/)
 assert.equal(follow(o,'store').s.send,'swap')
 assert.equal(follow(decode('#oven'),'store').s.send,'request')
})
test('host → schedule → oven → host retains the lender, pickup, checklist, date and draft',()=>{
 const host=decode(path('host',{...dinnerCases.host[2],...dinnerCases.host[4],request:'plan'},{draft:'Pat needs these back on Friday.'}))
 const kitchen=follow(host,'thanksgiving')
 assert.equal(kitchen.s.mainName,'Turkey')
 assert.equal(kitchen.s.last,'Mashed potatoes')
 const o=follow(kitchen,'oven')
 const back=follow(o,'host')
 assert.deepEqual(back.s,host.s)
 assert.equal(back.draft,host.draft)
 assert.match(render('host',back.s).message,/Jill.*Tuesday after work/)
 o.s.heads=15
 const changed=follow(o,'host')
 assert.equal(changed.prior,host.draft)
 assert.equal(changed.draft,undefined)
 assert.equal(changed.s.heads,15)
 assert.equal(changed.s.loan0Qty,5)
})
test('guest can switch from rolls to drinks without inheriting utensils',()=>{
 const r=render('guest',{heads:17,dish:'sparkling water'})
 assert.match(r.sub,/3 packs/)
 assert.doesNotMatch(r.sub,/utensil/)
 const cider=render('guest',{dish:'apple cider',heads:17})
 assert.match(cider.sub,/136 fl oz.*3 bottles/)
 assert.doesNotMatch(render('guest',{invitation:'nothing'}).message,/bring/)
})
test('kit and one-tin alternatives include equipment and realistic excess',()=>{
 const f=render('friends',{heads:11,extra:2,own:'green salad',ownPack:4,pick:'own'})
 assert.match(f.detail,/4 kits × 4 = 16.*13 servings.*3 extra/)
 assert.match(f.message,/dressing on the side/)
 const c=render('christmas',{heads:19,food:'mix',each:1,tins:1})
 assert.match(c.detail,/2 packs × 10 = 20/)
 assert.doesNotMatch(c.message,/rosemary/)
})
test('one more person raises a portion request separately from rack time',()=>{
 const p=render('thanksgiving',{heads:11})
 assert.match(p.headline,/Check portions/)
 assert.match(p.message,/1 more serving\b/)
 assert.match(render('thanksgiving',{mainTemp:385}).message,/385°F.*350°F/)
})
test('deadline boundary, pan hold, heat mismatch, one-rack conflict and midnight',()=>{
 assert.equal(oven({arrival:925}).reason,'yes')
 assert.equal(oven({arrival:926}).reason,'late')
 assert.equal(oven({arrival:925,rest:5}).reason,'late')
 assert.equal(oven({tempStatus:'unknown'}).reason,'temp')
 assert.equal(oven({guestTemp:375}).reason,'temp')
 assert.equal(oven({racks:1}).reason,'rack')
 assert.equal(oven({dinner:20}).reason,'date')
 assert.equal(oven({dinner:130,main:true}).reason,'date')
 assert.equal(oven({arrival:1438}).reason,'day')
 assert.equal(oven({flex:0}).reason,'rack')
 assert.match(oven({arrival:930,unload:0}).message,/pan be ready/)
 assert.doesNotMatch(oven({arrival:930,unload:0}).message,/park/)
})
test('compare assignments to a separate minute-by-minute occupancy check',()=>{
 let checked=0
 for(const racks of [1,2])for(const space of [35,45,60])for(const flex of [0,5,15,23])
 for(const early of [0,7,15])for(const rest of [0,5,15])for(const duration of [15,22,30,35])
 for(const arrival of [900,925,930,935]){
  const s=make('oven',{racks,space,flex,early,rest,duration,arrival}), p=oven(s)
  let possible=false
  const start=space-rest-duration
  if(start>=0&&arrival+s.unload<=s.dinner-rest-duration){
   outer:for(let x=0;x<=flex&&x+s.one<=space;x++)for(let y=0;y<=early&&y+s.two<=space;y++){
    for(let m=0;m<space;m++){
     const load=Number(m>=space-x-s.one&&m<space-x)+Number(m>=space-y-s.two&&m<space-y)+Number(m>=start&&m<start+duration)
     if(load>racks)break
     if(m===space-1){possible=true;break outer}
    }
   }
  }
  assert.equal(p.reason==='yes',possible,JSON.stringify(s))
  for(const t of p.slots){
   assert.ok(t.a>=p.begin&&t.b<=s.dinner&&t.rack<racks)
   assert.ok(!p.slots.some(q=>q!==t&&q.rack===t.rack&&q.a<t.b&&q.b>t.a))
  }
  if(p.reason==='late')assert.equal(oven({...s,arrival:p.park}).reason,'yes')
  checked++
 }
 assert.equal(checked,3456)
})
test('keep connected snapshots flat and reject unknown fields without prototype injection',()=>{
 let plan=decode('#oven')
 for(let i=0;i<40;i++)plan=follow(plan,i%2?'oven':'thanksgiving')
 assert.deepEqual(Object.keys(plan.related),['thanksgiving'])
 assert.throws(()=>decode('#oven?'+encodeURIComponent('{"values":{"dish":42}}')))
 assert.throws(()=>make('guest',JSON.parse('{"__proto__":4}')))
})
