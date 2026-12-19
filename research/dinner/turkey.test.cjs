const {test}=require('node:test')
const assert=require('node:assert/strict')
const {jobs,decode,path,make}=require('./core.js')
require('./gather.js')
const {bird}=globalThis.Dinner
const start=(id,values,more={})=>decode(path(id,values,more))
const visit=(state,action,i)=>decode(bird.trip(state,action,i))
const message=p=>jobs.host.render({...p.s,request:'plan'}).message

test('Arrive from either search and make the same meal',()=>{
 const dinner=start('host',{heads:13,request:'plan'})
 const shop=visit(dinner,'size')
 assert.equal(shop.s.eaters,13)
 assert.equal(bird.estimate(shop.s).target,13)
 const choice={eaters:10,left:true,weight:16}
 Object.assign(shop.s,choice)
 assert.equal(bird.estimate(shop.s).target,15)
 const arrived=visit(shop,'bird')
 const other=visit(start('turkey',{...choice,others:3}),'bird')
 assert.deepEqual(arrived,other)
 assert.match(message(arrived),/16 lb chosen.*15 lb whole for 10/)
 assert.match(message(arrived),/13 chairs/)
 assert.match(message(arrived),/Stuffing · 13 servings/)
 assert.equal(visit(arrived,'size').s.eaters,10)
 assert.equal(visit(shop,'goal').s.weight0,0)
})

test('Cancel restores all of dinner. Apply changes only one dish and keeps my previous words',()=>{
 const host=start('host',{heads:13,request:'plan',dinner:1035,who0:'yes',name0:'Robin',yield5:6,loan0:'chairs',loan0Qty:2,loan0From:'Sam'}, {draft:'Meet outside at four.'})
 const shop=visit(host,'size')
 Object.assign(shop.s,{eaters:10,left:true,weight:16})
 assert.deepEqual(visit(shop,'cancel'),host)
 const saved=decode(path('turkey',shop.s,{related:shop.related}))
 const result=visit(saved,'bird')
 assert.deepEqual(result.s,{...host.s,eaters0:10,left0:true,weight0:16})
 assert.equal(result.prior,host.draft)
 assert.equal(result.draft,undefined)
 assert.match(message(result),/Robin.*16 lb chosen/)
 assert.match(message(result),/3 pies/)
 assert.match(message(result),/Sam/)
 assert.deepEqual(visit(visit(result,'size'),'bird'),result)
})

test('A package cannot grow with the guest list',()=>{
 const meal=visit(start('turkey',{eaters:10,weight:16,left:true}),'bird')
 meal.s.heads=13
 assert.match(message(meal),/16 lb chosen.*Enough for dinner.*3.5 lb short.*19.5 lb/)
 meal.s.heads=18
 assert.match(message(meal),/16 lb chosen.*2 lb short of dinner/)
 assert.equal(visit(meal,'size').s.eaters,18)
 assert.equal(visit(meal,'size').s.weight,16)
 assert.equal(bird.estimate({eaters:9,left:true,weight:13.49}).balance,'Enough for dinner. 0.01 lb short of the leftovers goal')
})

test('A smaller table prompts a review. A different dish gets none of the previous settings.',()=>{
 const meal=visit(start('turkey',{eaters:10,others:3,weight:16,left:true}),'bird')
 meal.s.heads=8
 assert.match(message(meal),/Check 10 turkey eaters for 8 places/)
 const fix=visit(meal,'size')
 assert.throws(()=>visit(fix,'goal'))
 fix.s.eaters=7
 assert.equal(visit(fix,'bird').s.heads,8)
 const change=jobs.host.revise(meal.s,{dish0:'Soup'})
 assert.deepEqual({...change,...bird.fields(0)},change)
 const other=start('host',{dish0:'Squash',dish7:'Turkey',heads:8})
 const size=visit(other,'size',7)
 size.s.left=true
 assert.deepEqual(visit(size,'goal').s,{...other.s,left7:true})
})

test('A personal shopping note stays on its own dish through a save, cancel and change of plans',()=>{
 const draft='Pick up my 16 lb bird at the market on Tuesday. '+ 'x'.repeat(310)
 const shopper=start('turkey',{eaters:10,left:true,weight:16,others:3,planning:true},{draft})
 const meal=visit(shopper,'bird')
 const saved=decode(path('host',meal.s,{related:meal.related}))
 assert.equal(visit(saved,'size').draft,draft)
 assert.ok(!message(saved).includes('Tuesday'))
 assert.ok(!jobs.host.render({...saved.s,request:'invite'}).message.includes('Tuesday'))
 const trying=visit(saved,'size')
 trying.draft='Another store'
 assert.equal(visit(visit(trying,'cancel'),'size').draft,draft)
 saved.s.dish7='Turkey'
 assert.equal(visit(saved,'size',7).draft,undefined)
 const changed=visit(visit(shopper,'goal'),'size')
 assert.equal(changed.draft,undefined)
 assert.equal(changed.prior,draft)
 assert.equal(jobs.host.revise(saved.s,{dish0:'Ham'}).shopNote0,'')
})
