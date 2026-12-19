'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const {jobs,make,path,decode}=require('./core.js')
require('./invites.js')
require('./oven.js')
require('./shopping.js')
const render=(id,override={})=>jobs[id].render(make(id,override))
const assigned={invitation:'assigned',dish:'green bean casserole',heat:'oven'}
const onward=(r,id)=>r.next.find(n=>n[0]===id)[2]

test('Friendsgiving fills only the remaining places, then offers cleanup',()=>{
  assert.equal(render('friends').headline,'Offer 12 dinner rolls')
  const claimed={bread:12,pie:12,fizz:6,salad:12,mix:12}
  assert.match(render('friends',claimed).message,/12 clementines/)
  const s={...claimed,fruit:12}
  const split=render('friends',{...s,each:2,fizzPack:8})
  assert.match(split.message,/12 cans of seltzer to cover the remaining 6 people/)
  assert.match(split.detail,/2 packs × 8 = 16/)
  assert.equal(onward(split,'store').heads,6)
  assert.match(render('friends',{...s,pick:'pie'}).message,/drinks for 6 people/)
  const all=render('friends',{...s,fizz:17})
  assert.match(all.message,/cleanup/)
  assert.doesNotMatch(all.message,/I can bring/)
})

test('Custom dish quantities, special characters and kitchen request survive the next visit',()=>{
  const s={pick:'own',heads:13,own:'Corn & <peas>',ownPack:6}
  const hash=path('friends',s,{draft:'I can bring it with a serving spoon.'})
  const back=decode(hash)
  assert.equal(back.draft,'I can bring it with a serving spoon.')
  const r=render(back.id,back.s)
  assert.match(r.message,/13 servings of Corn & <peas>/)
  assert.match(r.detail,/3 batches × 6 = 18/)
  assert.doesNotMatch(r.detail+r.controls,/<peas>/)
  const guest=render('guest',onward(r,'guest'))
  assert.match(guest.message,/Could I bring Corn & <peas> for 13 people/)
})

test('The guest leaving at two knows what to ask the host for before dinner at six',()=>{
  const r=render('guest',{...assigned,host:'Sam'})
  assert.match(r.caption,/Leave at 2:00 pm.*Park at 2:25 pm.*ready at 2:30 pm/)
  assert.match(r.message,/Hi Sam!.*green bean casserole.*9 × 13 in.*30 minutes at 350°F.*5:30 pm to 6:00 pm.*place to keep it/)
  const next=onward(r,'oven')
  assert.equal(next.arrival,865)
  assert.equal(next.unload,5)
  assert.equal(next.pan,'9 × 13 in')
  assert.equal(next.heads,12)
})

test('Same time, different meaning, same result from host and guest',()=>{
  const s={...assigned,arrival:930,dinner:960,unload:5}
  const ready=render('guest',{...s,point:'ready'})
  const park=render('guest',{...s,point:'park'})
  assert.match(ready.message,/rack from 3:30 pm to 4:00 pm/)
  assert.doesNotMatch(ready.message,/park/)
  assert.match(park.message,/3:35 pm.*4:05 pm.*dinner rolls/)
  assert.match(park.sub,/Park by 3:25 pm/)
  assert.equal(jobs.oven.resolve(make('oven',onward(ready,'oven'))).reason,'yes')
  assert.equal(jobs.oven.resolve(make('oven',onward(park,'oven'))).reason,'late')
  const custom=render('guest',{...s,arrival:912,point:'park',pan:'8 in',rest:10,temp:375})
  assert.match(custom.message,/8 in pan.*375°F.*3:20 pm to 3:50 pm.*10 minutes to rest/)
  assert.equal(onward(custom,'oven').rest,10)
  assert.equal(onward(custom,'oven').guestTemp,375)
})

test('No surprise dish, no accidental oven request and no unsupported day change',()=>{
  const nothing=render('guest',{invitation:'nothing'})
  assert.doesNotMatch(nothing.message,/oven|bring|roll|casserole/)
  assert.doesNotMatch(nothing.controls,/f-dish/)
  const noOven=render('guest',{...assigned,heat:'full',backup:'cornbread'})
  assert.match(noOven.message,/cornbread.*instead of green bean casserole/)
  assert.equal(noOven.next[0][0],'store')
  const ready=render('guest',{heat:'ready',invitation:'offer',dish:'apple pie'})
  assert.match(ready.message,/Could I bring apple pie.*ready to serve/)
  for(const values of [{arrival:1439},{dinner:25}]){
    const r=render('guest',{...assigned,...values})
    assert.ok(r.issues.length)
    assert.ok(!r.next.some(n=>n[0]==='oven'))
  }
})

test('Christmas transport limits what is promised, or asks for an exact split',()=>{
  const full=render('christmas',{packing:'tins'})
  assert.match(full.detail,/Buy 4 packs × 12 = 48/)
  assert.match(full.art,/8 of 16 spots filled/)
  const short=render('christmas',{packing:'tins',tins:2})
  assert.match(short.message,/32 ginger stars.*8 ginger stars/)
  assert.match(short.detail,/Buy 3 packs × 12/)
  const fewer=render('christmas',{packing:'tins',tins:2,plan:'less'})
  assert.match(fewer.message,/20 ginger stars.*1 each/)
  assert.doesNotMatch(fewer.message,/Can someone else/)
  const unavoidable=render('christmas',{packing:'tins',tins:1,plan:'less'})
  assert.match(unavoidable.message,/16 ginger stars.*24 ginger stars/)
})

test('Switching dishes never recycles an ingredient label',()=>{
  const s={where:'family',mode:'make',starsIngredients:'Wheat & <sugar>',from:'Jen & Jo'}
  const sweets=render('christmas',s)
  assert.match(sweets.detail,/Wheat &amp; &lt;sugar&gt;/)
  assert.match(sweets.detail,/Jen &amp; Jo/)
  assert.match(sweets.message,/Wheat & <sugar>/)
  const fruit=render('christmas',{...s,food:'citrus'})
  assert.doesNotMatch(fruit.message+fruit.detail,/Wheat|batches|packs/)
  assert.match(fruit.message,/clementines/)
  assert.match(fruit.recipient,/family/)
})

test('Every invitation choice and quantity extreme yields complete, reopenable routes',()=>{
  for(const heads of [1,500]){
    const variants={
      friends:['auto','bread','fruit','fizz','pie','salad','mix','own'].map(pick=>({pick})),
      guest:['assigned','offer','nothing'].flatMap(invitation=>['oven','full','ready'].map(heat=>({invitation,heat}))),
      christmas:['stars','bark','citrus','mix','twists','wreath'].flatMap(food=>[1,100].flatMap(n=>['tray','tins'].map(packing=>({food,packing,[food+'Capacity']:n}))))
    }
    for(const [id,opts] of Object.entries(variants))for(const values of opts){
      const r=render(id,{...values,heads})
      assert.doesNotMatch(JSON.stringify(r),/NaN|undefined|Infinity/)
      assert.match(r.art,/^<svg/)
      for(const [to,,params] of r.next||[]){
        const data=decode(path(to,params))
        assert.deepEqual(data.s,make(to,params))
        assert.ok(render(to,params).headline)
      }
    }
  }
})

function click(id,params,key){
  const match=render(id,params).opening.match(new RegExp('id="idea-'+key+'" data-set="([^"]+)"'))
  assert.ok(match,'Missing '+key)
  return {...params,...JSON.parse(match[1].replaceAll('&quot;','"'))}
}
test('The Friendsgiving table begins with six choices and no assumed offers',()=>{
  const view=render('friends')
  assert.match(view.opening,/<h1>What to bring to Friendsgiving<\/h1>/)
  assert.doesNotMatch(view.opening,/Already taken/)
  let options=click('friends',{heads:15},'taken')
  options=click('friends',options,'bread')
  assert.match(render('friends',options).opening,/✓ Taken/)
  options=click('friends',options,'taken')
  for(const choice of ['salad','pie','fruit','mix','fizz']){
    const changed=click('friends',options,choice)
    const after=render('friends',decode(path('friends',changed)).s)
    assert.match(after.opening,/Already taken/)
    assert.match(after.message,/for 15 people/)
    assert.doesNotMatch(after.message,/dinner rolls/)
  }
  assert.match(render('friends',click('friends',options,'salad')).detail,/3 kits × 6.*cranberries/)
})

test('The guest’s first four ideas have quantities and reply in the voice of a guest',()=>{
  const p={heads:17,host:'Sam'}
  const view=render('guest',p)
  assert.match(view.opening,/“Just come”/)
  assert.match(view.opening,/17 rolls.*3 pies.*17 cans.*3 bottles/s)
  for(const [i,name] of ['bakery rolls','apple pie','sparkling water','apple cider'].entries()){
    const selected=render('guest',click('guest',p,'guest-'+i))
    assert.ok(selected.message.includes('Could I bring '+name+' for 17 people?'))
    assert.match(selected.opening,/data-go="reply"/)
  }
  assert.doesNotMatch(render('guest',{invitation:'nothing'}).opening.replace(/<[^>]+>/g,''),/rolls|seltzer|pie|cider/)
})

test('A Christmas guest can choose sweet, savory or bread before considering containers',()=>{
  const view=render('christmas')
  assert.match(view.opening,/Ginger stars.*Parmesan twists.*Roll wreath.*Peppermint bark/s)
  assert.doesNotMatch(view.opening+view.sub+view.message,/\btins?\b|office|coworkers/i)
  const chosen=click('christmas',{heads:13},'x-wreath')
  assert.match(render('christmas',chosen).headline,/13 dinner rolls/)
  const homemade=render('christmas',{...chosen,mode:'make',wreathBatch:5})
  assert.match(homemade.opening,/3 batches of 5/)
  assert.match(homemade.detail,/3 batches × 5 = 15/)
  assert.match(render('christmas',chosen).detail,/2 packs × 12 = 24/)
  const carrying=render('christmas',{packing:'tins',tins:2})
  assert.match(carrying.opening,/Pack 32 of 40/)
  assert.match(carrying.message,/8 ginger stars/)
})

test('Marking another item taken preserves the dish I chose',()=>{
  let s=click('friends',{},'pie')
  for(const key of ['taken','bread','taken'])s=click('friends',s,key)
  assert.equal(s.pick,'pie')
  assert.equal(s.bread,12)
  assert.match(render('friends',s).message,/12 slices of apple pie/)
  for(const key of ['taken','pie','taken'])s=click('friends',s,key)
  assert.doesNotMatch(render('friends',s).message,/slices of apple pie/)
})

test('A host request starts blank and is remembered separately from my own suggestion',()=>{
  function choose(p,i){
    const match=render('guest',p).opening.match(new RegExp('id="i-invitation-'+i+'" data-set="([^"]+)"'))
    return {...p,...JSON.parse(match[1].replaceAll('&quot;','"'))}
  }
  const asked=choose({},2)
  assert.equal(asked.dish,'')
  assert.match(render('guest',asked).opening,/id="i-dish"[^>]+value=""/)
  assert.doesNotMatch(render('guest',asked).message,/rolls|I’ve got|casserole/)
  const suggestion=choose({...asked,dish:'stuffing',heat:'oven'},0)
  assert.match(render('guest',suggestion).message,/Could I bring bakery rolls/)
  const back=choose(choose(suggestion,1),2)
  assert.match(render('guest',back).message,/stuffing.*rack/)
})

test('A changing Christmas packing list and editable chat stay separate',()=>{
  const view=render('christmas',{packing:'tins',tins:2,starsIngredients:'Wheat & sugar',from:'Jo'})
  const packing=r=>r.opening.match(/id="inv-list">([^<]+)/)[1]
  assert.match(view.opening,/Copy packing list/)
  assert.match(packing(view),/Buy 3 packs × 12 = 36.*Pack 32 ginger stars in 2 tins.*tongs and napkins.*8 ginger stars.*Wheat &amp; sugar.*Jo/s)
  assert.match(view.message,/I’ll bring/)
  assert.doesNotMatch(view.message,/Buy 3 packs/)
  const next=click('christmas',{heads:17},'x-wreath')
  assert.match(packing(render('christmas',next)),/Buy 2 packs × 12 = 24.*17 dinner rolls.*rosemary sprigs/s)
  assert.doesNotMatch(packing(render('christmas',next)),/ginger stars|sugar/)
})
