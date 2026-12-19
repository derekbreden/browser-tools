const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const {jobs,make,path,decode}=require('./core.js')
for(const file of ['gather','oven','invites','shopping'])require('./'+file+'.js')
const render=(id,s={})=>jobs[id].render(make(id,s))
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')

test('All 28 search terms have preview copy and distinct paths',()=>{
 const data={window:{}}
 for(const folder of ['dinner','curtains']){
  for(const file of ['ads','searches'])vm.runInNewContext(read('../'+folder+'/'+file+'.js'),data)
  const name=folder==='curtains'?'curtain':'dinner'
  const ads=data.window[name+'Ads'],queries=data.window[name+'Searches']
  assert.deepEqual(Object.keys(ads).sort(),Object.keys(queries).sort())
  const paths=new Set()
  for(const [id,[title,body,slug,check]] of Object.entries(ads)){
   assert.ok(queries[id].length&&check.length)
   assert.equal(title.split(' | ').length,2)
   assert.ok(title.split(' | ').every(x=>x.length<=30)&&body.length<=90)
   assert.ok(slug.split('/').every(x=>x.length<=15))
   assert.ok(!paths.has(slug));paths.add(slug)
  }
 }
 assert.equal(Object.keys(data.window.dinnerAds).length+Object.keys(data.window.curtainAds).length,28)
})

test('The comparison page can actually render every case using its listed scripts',()=>{
 const ctx={}
 for(const [,src] of read('review.html').matchAll(/<script src="(.+?)"><\/script>/g)){
  if(src==='review.js'||src==='searches.js')continue
  vm.runInNewContext(read(src),ctx,{filename:src})
 }
 for(const [id,[,,job,,change]] of Object.entries(ctx.dinnerCases)){
  for(const sample of [{},job,{...job,...change}]){
   const result=ctx.Dinner.jobs[id].render(ctx.Dinner.make(id,sample))
   assert.match(result.opening,/<h1>/)
   assert.doesNotMatch(result.opening,/undefined|Infinity|NaN/)
   const ids=[...[result.opening,result.controls,result.detail,result.art].join('').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
   assert.equal(ids.length,new Set(ids).size,id+' · unique fields')
  }
 }
})
test('Christmas starts at the menu, shows day-by-day times and only adds a trip when selected',()=>{
 const a=render('xmas')
 assert.match(a.opening,/Glazed ham[\s\S]*Christmas week[\s\S]*2:45 pm Glazed ham · 4:20 pm Potatoes/)
 assert.doesNotMatch(a.opening+a.message,/Away|minutes short|\bvisit\b/)
 const b=render('xmas',{trip:true})
 assert.match(b.headline,/15 min short/)
 assert.match(b.opening,/Away 11:30 am/)
})
test('A replacement dish and headcount reach the schedule and the shopping list after reopening',()=>{
 const s=make('xmas')
 Object.assign(s,Dinner.holiday.revise(s,{task2:'Roast beef',mins2:75,heads:13,request:'shopping',view:'list'}))
 const result=render('xmas',decode(path('xmas',s)).s)
 for(const text of [result.opening,result.message]){
  assert.doesNotMatch(text,/Ham, glaze/)
  assert.match(text,/Roast beef · 13 servings/)
  assert.match(text,/2 × 8-slice pie/)
 }
 assert.match(result.opening,/3:05 pm Roast beef · 4:20 pm Potatoes/)
})
test('The holiday illustration follows the meal, including custom dishes and an empty platter',()=>{
 const picture=(id,values)=>render(id,values).opening.match(/<svg class="dishes"[\s\S]*?<\/svg>/)[0]
 const christmas=values=>picture('xmas',values)
 const original=christmas()
 const beef=christmas({task2:'Roast beef'})
 const custom=christmas({task2:'Mushroom Wellington'})
 const removed=christmas({task2:''})
 assert.equal(new Set([original,beef,custom,removed,christmas({task2:'Turkey'})]).size,5)
 assert.equal(beef,christmas(decode(path('xmas',{task2:'roast beef',heads:13,view:'list'})).s))
 assert.equal(custom,christmas({task2:'Lasagna'}))
 assert.notEqual(original,christmas({task3:''}))
 assert.notEqual(original,christmas({task4:'Fruit salad'}))
 const thanksgiving=picture('thanksgiving')
 assert.notEqual(thanksgiving,picture('thanksgiving',{main:false}))
 assert.notEqual(thanksgiving,picture('thanksgiving',{extras:''}))
})
test('Adding or removing a dish clears it from the clock and the grocery list together',()=>{
 const start=render('xmas',{edit:'task5'})
 assert.match(start.opening,/id="top-task5"/)
 const s=make('xmas',{edit:'task5',task5:'Salad',buy5:'Lettuce',mins5:20})
 const changed=render('xmas',s)
 assert.match(changed.message,/Lettuce[\s\S]*Salad/)
 const data=changed.opening.match(/data-set="([^"]+)"[^>]*>Remove dish/)[1]
 const end=render('xmas',{...s,...JSON.parse(data.replaceAll('&quot;','"'))})
 assert.doesNotMatch(end.message+end.opening,/Lettuce|Salad/)
})
test('The host needs place settings. Borrowing waits for an inventory.',()=>{
 const start=render('host',{heads:12,request:'plan'})
 assert.match(start.message,/12 chairs, 12 plates/)
 assert.doesNotMatch(start.message,/Borrow/)
 assert.match(render('host',{heads:12,request:'plan',counted:true}).message,/Borrow — .*4 chairs/)
 const early=render('host',{dinner:840})
 assert.match(early.opening,/Set arrival at or before 2:00 pm/)
 assert.doesNotMatch(early.opening,/data-go="reply"/)
})
test('Place cards count guests without claiming the sample inventory is complete',()=>{
 const plan=render('host')
 assert.match(plan.art,/Table for 10 people. Inventory unchecked/)
 assert.doesNotMatch(plan.art,/complete settings|Plus signs/)
 assert.equal(plan.art,render('host',{chairs:0,plates:0}).art)
 assert.equal(plan.art.match(/<text /g).length,10)
 const larger=render('host',{heads:17})
 assert.match(larger.caption,/Last 14 places shown.*17 places to check/)
 assert.match(larger.art,/>17<\/text>/)
 const checked=render('host',{counted:true})
 assert.match(checked.art,/8 of 10 complete settings. Plus signs/)
 assert.doesNotMatch(checked.art,/<text |unchecked/)
 const ready=render('host',{counted:true,chairs:10,places:10})
 assert.match(ready.art,/10 of 10 complete settings/)
 assert.doesNotMatch(ready.art,/Plus signs/)
})
test('Thanksgiving portion shortfalls have a cook-at-home route before the text requesting help',()=>{
 const p=render('thanksgiving',{heads:12})
 assert.match(p.opening,/Turkey · 12 ÷ 10 ≈ 1.2× ingredients/)
 assert.match(render('thanksgiving',{heads:12,edit:'mainName'}).opening,/id="top-serves"/)
 assert.doesNotMatch(render('thanksgiving',{heads:12,serves:12}).opening,/Turkey · 12 ÷/)
})
