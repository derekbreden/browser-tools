const test=require('node:test')
const assert=require('node:assert/strict')
const {simulate,spec,transfer,signature,restore,inch}=require('./test-support.cjs')

const edit=(id,state,key,value)=>{
  state[key]=value
  spec(id).change?.(state,key)
  return simulate(id,state)
}

test('gap answers the choice of finish before quoting a length',()=>{
  const plan=simulate('gap')
  assert.match(plan.sub,/90″ panels just touch.*½″ clear.*2″ extra/)
  assert.match(plan.message,/90″ long/)
  assert.match(simulate('gap',{gap:.5}).message,/89.5″ long/)
  assert.match(simulate('gap',{gap:-2}).message,/92″ long/)
  assert.match(simulate('gap',{gap:-.5,uneven:true,fall:1}).message,/low spot.*0.5″ above/)
  assert.ok(simulate('gap',{drop:12,gap:12}).issues.length)
})

test('movable hardware solves the reverse equation and checks the available wall',()=>{
  const fitMode='height'
  for(const actual of [84,90,96,103.125]) for(const gap of [-2,0,.5,3]){
    const result=simulate('gap',{fitMode,gap,actual})
    assert.equal(result.carry.drop,actual+gap)
    assert.ok(simulate('gap',{drop:result.carry.drop,gap}).message.includes(inch(actual)+' long'))
  }
  const limited=simulate('gap',{fitMode,limitTop:true,actual:96,gap:0,highest:94})
  assert.match(limited.headline,/2″ too high/)
  assert.match(limited.visual,/2″ extra/)
  assert.match(limited.message,/94″.*96″/)
  assert.equal(limited.carry.drop,94)
  assert.match(simulate('gap',{fitMode,limitTop:true,actual:80,lowest:83}).headline,/3″ too low/)
  assert.ok(simulate('gap',{fitMode,limitTop:true,lowest:100,highest:90}).issues.length)
})

test('only panels measured too long lead to a hemming request',()=>{
  const s={...spec('gap').defaults,fitMode:'both',qty:6,panel:40,lined:true}
  const tooLong=simulate('gap',s)
  assert.match(tooLong.message,/6 panels, 40″ wide each.*96″ to 90″.*6″ per panel.*lining/)
  const hem=restore(transfer('hem',s,tooLong.carry)).s
  for(const k of ['qty','panel','drop','gap','actual','lined'])assert.equal(hem[k],s[k])
  const ok=edit('gap',s,'actual',90)
  assert.match(ok.message,/hang one/)
  assert.doesNotMatch(ok.message,/quote|exchange/)
  const short=edit('gap',s,'actual',84)
  assert.match(short.message,/6″ short.*exchange/)
  assert.doesNotMatch(short.message,/quote|cutting/)
})

test('changing the tape reference preserves a hanging height and a change in lip follows that reference',()=>{
  const s={...spec('eye').defaults}
  assert.equal(edit('eye',s,'pole',92).carry.drop,93)
  assert.equal(edit('eye',s,'lip',1.25).carry.drop,93.25)
  assert.equal(edit('eye',s,'tape','fabric').carry.drop,93.25)
  assert.equal(edit('eye',s,'lip',2).carry.drop,93.25)
  assert.equal(s.pole,91.25)
  assert.equal(edit('eye',s,'tape','pole').carry.drop,93.25)
  const linked=restore(transfer('eye',{drop:87.5,gap:.5,qty:6})).s
  assert.equal(linked.tape,'fabric')
  assert.equal(linked.pole,86.5)
  assert.match(simulate('eye',linked).headline,/87″.*86″/)
  assert.equal(simulate('eye',linked).carry.qty,6)
})

test('a 90 inch label can be exactly right or one inch long on the same pole',()=>{
  const s={compare:true,eyeLabel:90,rings:true}
  const unknown=simulate('eye',s)
  assert.match(unknown.note,/touching the floor from A.*1″ extra.*from B/)
  const whole=simulate('eye',{...s,start:'top'})
  assert.match(whole.note,/matches/)
  assert.match(whole.message,/label says 90″.*fabric top.*would match/)
  const rim=simulate('eye',{...s,start:'rim'})
  assert.match(rim.headline,/89″/)
  assert.match(rim.note,/1″ extra/)
  assert.match(rim.message,/label says 90″.*inside the eyelet.*1″ too long.*offer 89″/)
  assert.doesNotMatch(rim.message,/your 89″ size/)
  const short=simulate('eye',{...s,start:'top',eyeLabel:84})
  assert.match(short.message,/6″ too short/)
  assert.ok(simulate('eye',{tape:'fabric',drop:4,lip:4}).issues.length)
})

test('support and width limits change what the seller is asked',()=>{
  for(const hole of [1,1.5]){
    const blocked=simulate('eye',{rings:true,hole,poleWidth:1.5})
    assert.match(blocked.headline,/larger/)
    assert.match(blocked.message,/larger compatible/)
  }
  const clear=simulate('eye',{rings:true,hole:1.55,poleWidth:1.5,span:75,panel:50,split:false})
  assert.match(clear.message,/glide/)
  assert.equal(clear.carry.qty,3)
  const pair=simulate('eye',{pick:'own',qty:2})
  assert.match(pair.message,/considering 2 panels.*1.44× folds.*4 panels/)
  assert.ok(simulate('eye',{pick:'own',qty:3}).issues.length)
})

test('sink path is unresolved until checked. Sill-only measurements exclude the tap',()=>{
  const test=simulate('kitchen')
  assert.match(test.headline,/31″.*41″/)
  assert.match(test.message,/paper strip.*move the faucet.*41″.*31″/)
  const clear=simulate('kitchen',{kPath:'clear',kRise:100})
  assert.match(clear.message,/41″ from fabric top/)
  assert.doesNotMatch(clear.controls,/Highest point in the way/)
  const sill=simulate('kitchen',{kBase:'sill',kRise:100,kPath:'cross'})
  assert.match(sill.message,/sill.*41″/)
  assert.doesNotMatch(sill.controls+sill.message,/faucet|tap or handle/)
  const blocked=simulate('kitchen',{kPath:'cross',kTier:true,kTop:11})
  assert.ok(blocked.issues.length)
})

test('try an existing tier, raise its top and recover the planned clearance',()=>{
  const s={...spec('kitchen').defaults,kPath:'cross',kTry:true}
  const stock=simulate('kitchen',s)
  assert.match(stock.headline,/5″ longer/)
  assert.match(stock.message,/extends 4″ below/)
  assert.match(stock.controls,/47″ above/)
  assert.match(edit('kitchen',s,'kHeight',47).message,/matches the target/)
  edit('kitchen',s,'kTier',true)
  assert.equal(s.kTop,23.5)
  edit('kitchen',s,'kTop',25)
  edit('kitchen',s,'kTier',false)
  edit('kitchen',s,'kHeight',50)
  edit('kitchen',s,'kTier',true)
  assert.equal(s.kTop,25)
  assert.match(simulate('kitchen',s).message,/café tiers measuring 14″/)
  assert.ok(simulate('kitchen',{...s,kTop:50}).issues.length)
})

test('kitchen has its own measurements, passes only widths, and catches insufficient fabric',()=>{
  const s=restore(transfer('kitchen',{drop:96,qty:6,actual:88,gap:3,panel:52,span:66})).s
  assert.deepEqual(s,spec('kitchen').defaults)
  Object.assign(s,{kSpan:43,kPanel:20,kQty:2,kCount:true,kPath:'clear',kOpen:false})
  const p=simulate('kitchen',s)
  assert.match(p.note,/3″ uncovered.*6 panels/)
  assert.match(p.message,/need 6 panels/)
  assert.notEqual(p.visual,simulate('kitchen',{...s,kCount:false}).visual)
  const width=restore(transfer('width',s,p.carry)).s
  assert.equal(width.qty,2)
  assert.equal(width.panel,20)
  assert.equal(width.span,43)
  assert.equal(width.fromRod,true)
  assert.ok(!('drop' in p.carry))
})

test('reopen retains the same drawing and draft, with all active fields editable',()=>{
  for(const [id,flags] of [['gap',{fitMode:'both',actual:95,gap:-1.5,uneven:true,fall:.5}],
    ['eye',{rings:true,start:'rim',compare:true,gap:.25,eyeLabel:84}],
    ['kitchen',{kTry:true,kPath:'cross',kTop:25,kTier:true,kCount:true}]]){
    const s={...spec(id).defaults,...flags}
    const {s:saved}=restore(signature(id,s,Object.keys(flags)))
    const original=simulate(id,s),reopened=simulate(id,saved)
    assert.deepEqual(original,reopened)
    const html=original.visual+original.controls+original.detail
    assert.doesNotMatch(html,/NaN|Infinity|undefined/)
    const keys=[...html.matchAll(/data-field="([^"]+)"/g)].map(m=>m[1])
    assert.equal(new Set(keys).size,keys.length)
    for(const key of keys)assert.ok(Object.hasOwn(s,key))
  }
})
