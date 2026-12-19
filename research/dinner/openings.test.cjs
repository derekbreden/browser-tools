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
test('The opening sizes the meal beside the guest count, before checking equipment',()=>{
 const ten=render('host')
 assert.match(ten.opening,/data-go="host-table">Seats &amp; supplies ↓[\s\S]*id="top-heads"/)
 assert.match(ten.opening,/id="host-table"[\s\S]*Seats &amp; serving gear for 10[\s\S]*10 × chairs[\s\S]*Shopping &amp; cleanup/)
 assert.match(ten.opening,/id="top-heads"[\s\S]*Food &amp; drinks for 10[\s\S]*10 servings[\s\S]*Hosting checklist/)
 assert.match(ten.opening,/id="portion-5" data-pick="editDish" value="5"/)
 assert.match(ten.opening,/data-go="intro">Count what I have/)
 const dinner=render('host',{heads:17,editDish:5})
 assert.match(dinner.opening,/Slices per pie[\s\S]*id="top-yield5"[^>]*value="8"/)
 assert.match(dinner.opening,/17 × 1 = 17 slices. 3 pies × 8 = 24. 7 extra./)
 assert.match(dinner.message,/Host plan — Turkey · ≈ 17 lb whole for 17 for dinner/)
 assert.match(dinner.message,/Host plan — Cider · 17 glasses · 3 bottles × 8/)
 assert.match(dinner.message,/Ask for — Rolls · 17 rolls · 3 bags × 8/)
 assert.match(dinner.message,/Ask for — Pie · 17 slices · 3 pies × 8/)
 assert.match(dinner.message,/17 chairs/)
 assert.doesNotMatch(dinner.message,/Borrow|Guest confirmed/)
})
test('Edited recipe yields, portions and whole packs follow the host home',()=>{
 const plan={heads:12,recipe0:true,yield0:6,yield4:12,each4:2,yield5:6,each6:2,yield6:6,request:'plan'}
 const saved=decode(path('host',plan)).s
 const dozen=render('host',saved)
 assert.match(dozen.message,/Turkey · 12 servings · check recipe for weight/)
 assert.match(dozen.message,/Rolls · 24 rolls · 2 bags × 12/)
 assert.match(dozen.message,/Pie · 12 slices · 2 pies × 6/)
 assert.match(dozen.message,/Cider · 24 glasses · 4 bottles × 6/)
 const another=render('host',{...saved,heads:13,counted:true})
 assert.match(another.opening,/3 pies[\s\S]*13 slices · 6\/pie/)
 assert.match(another.message,/Pie · 13 slices · 3 pies × 6/)
 assert.match(another.message,/Rolls · 26 rolls · 3 bags × 12/)
 assert.match(another.message,/Cider · 26 glasses · 5 bottles × 6/)
 assert.match(another.message,/Borrow — .*5 chairs/)
})
test('Asking for a dish leaves it open. A guest’s yes still needs a quantity check.',()=>{
 const plan={heads:13,focus:'5',request:'help',helper:'Pat',each5:2}
 const ask=render('host',plan)
 assert.match(ask.message,/Could you bring Pie.*Could you cover 26 slices/)
 assert.doesNotMatch(ask.message,/Green beans|Rolls/)
 assert.match(render('host',{...plan,request:'plan'}).message,/Ask for — Pie/)
 const agreed={...plan,request:'plan',who5:'yes',name5:'Pat'}
 const more=render('host',{...agreed,heads:17})
 assert.match(more.message,/Guest confirmed — Pat · Pie.*Check amount.*34 slices/)
 assert.doesNotMatch(more.message,/Ask for — Pie|Host plan — Pie/)
})
test('A replacement dish starts without the old pack size, portions or promise',()=>{
 const old=make('host',{heads:13,editDish:5,who5:'yes',name5:'Pat',each5:2,yield5:6})
 const changed={...old,...jobs.host.revise(old,{dish5:'Pear & almond tart'})}
 const custom=render('host',changed)
 assert.match(custom.opening,/Pear &amp; almond tart[\s\S]*Add a yield/)
 assert.match(custom.message,/Ask for — Pear & almond tart · 13 servings · check recipe size/)
 assert.doesNotMatch(custom.message,/Pat|slices|pies/)
 const sized=render('host',{...changed,unit5:'pack',yield5:5})
 assert.match(sized.message,/13 servings · 3 packs × 5/)
 const data=sized.opening.match(/data-set="([^"]+)"[^>]*>Remove dish/)[1]
 const drop=JSON.parse(data.replaceAll('&quot;','"'))
 const removed=render('host',{...changed,...jobs.host.revise(changed,drop)})
 assert.doesNotMatch(removed.message+removed.opening,/almond tart/)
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

test('Scaling a recipe needs both figures from the host’s recipe and follows a new headcount',()=>{
 for(const one of [{},{pounds0:12},{yield0:10}]){
   const view=render('host',{heads:13,recipe0:true,editDish:0,...one})
   assert.match(view.opening,/Turkey in your recipe/)
   assert.match(view.message,/Turkey · 13 servings · check recipe for weight/)
   assert.doesNotMatch(view.message,/ lb/)
 }
 const saved=decode(path('host',{heads:13,recipe0:true,pounds0:12,yield0:10,editDish:0})).s
 assert.match(render('host',saved).message,/Turkey · 13 servings · ≈ 15.6 lb from 12 lb for 10/)
 assert.match(render('host',{...saved,heads:15}).opening,/≈ 18 lb/)
 const fresh=jobs.host.revise(saved,{dish0:'Pumpkin soup'})
 assert.equal(fresh.pounds0,0)
 assert.equal(fresh.yield0,0)
})
