const test=require('node:test')
const assert=require('node:assert/strict')
const {simulate,spec,transfer,restore,signature}=require('./test-support.cjs')

function edit(id,s,key,value) {
  s[key]=value
  spec(id).change?.(s,key)
  return simulate(id,s)
}

test('44 to 45 inches of trim changes the 2× minimum, while one pair still spans the rod',()=>{
  const s={...spec('width').defaults}
  assert.equal(edit('width',s,'width',44).carry.qty,2)
  const p=edit('width',s,'width',45)
  assert.equal(p.carry.qty,4)
  assert.match(p.visual,/1\.96×/)
  assert.match(p.visual,/3\.92×/)
  assert.match(p.visual,/2″ under target/)
  const alt=edit('width',s,'trial',2)
  assert.equal(alt.carry.qty,2)
  assert.match(alt.message,/1 pack.*2 panels.*104″/)
  const next=restore(transfer('size',s,alt.carry))
  assert.equal(simulate('size',next.s).carry.qty,2)
  assert.equal(edit('width',s,'trial',0).carry.qty,4)
})

test('same listing, same order across different expressions of pack width',()=>{
  for (const [totalLabel,combined,split,qty,packCount,panel] of [
    [false,52,true,4,2,52],[true,52,true,6,3,26],
    [true,104,true,4,2,52],[true,104,false,3,2,52]
  ]) {
    for(const id of ['width','size']){
      const p=simulate(id,{totalLabel,combined,split})
      assert.equal(p.carry.qty,qty)
      assert.equal(p.carry.panel,panel)
      assert.match(p.message,new RegExp(packCount+' packs'))
      if(!split) assert.match(p.visual+p.sub,/1 spare/)
    }
  }
})

test('ordering has to distinguish not enough width, too few folds and unequal sides',()=>{
  assert.match(simulate('width',{span:130,fromRod:true,qty:2,pick:'own'}).visual,/26″ uncovered/)
  assert.ok(simulate('width',{qty:3,pick:'own'}).issues.length)
  assert.equal(simulate('width',{qty:3,pick:'own',split:false}).issues.length,0)
  assert.match(simulate('size',{gap:-1}).headline,/91″/)
})

test('advertised lengths do not imply a measurement. Exchange takes precedence over alterations',()=>{
  const initial=simulate('size',{listing:true})
  assert.match(initial.message,/90″.*96″.*confirm/)
  assert.doesNotMatch(initial.message,/shortening/)
  const s={...spec('size').defaults}
  const pending=edit('size',s,'delivered',true)
  assert.equal(pending.message,'')
  assert.ok(pending.issues.length)
  const delivery=actual=>edit('size',s,'actual',actual)
  assert.match(delivery(90).sub,/No shortening/)
  assert.match(delivery(84).message,/exchange/)
  assert.match(delivery(96).message,/4 panels from 96″ by 6″ to 90″.*208″/)
  const mixed=lengths=>simulate('size',{delivered:true,varied:true,lengths})
  assert.match(mixed('90,96,96,84').message,/exchange 1 at 84″/)
  assert.match(mixed('90,96,96,90').message,/shortening 2 panels.*104″/)
  assert.ok(mixed('90,,96,96,90').issues.length)
  assert.ok(mixed('90,96').issues.length)
  assert.ok(mixed('90,96,84,bad').issues.length)
  assert.ok(mixed('90,96,84,-2').issues.length)
  assert.doesNotThrow(()=>simulate('size',{pick:'own',qty:1.5}))
})

test('each finial takes space on its own side. A shift can save the same rod',()=>{
  const s={...spec('rod').defaults,wallL:4,wallR:7}
  const hit=simulate('rod',s)
  assert.match(hit.sub,/Left end 1″ too long/)
  assert.match(hit.visual,/Try 1.5″ right/)
  assert.match(edit('rod',s,'shift',1.5).headline,/72″ between/)
  const existing=simulate('rod',{fromRod:true,tipMeasure:true,overall:78,tipL:2,tipR:4})
  assert.equal(existing.carry.span,72)
  assert.equal(simulate('rod',{fromRod:true,tipMeasure:true,overall:2}).issues.length,1)
  assert.match(simulate('rod',{wallL:2,wallR:2}).message,/66″ usable/)
})

test('measure at the shortest drop. A ceiling constraint must be resolved before shopping',()=>{
  const s={...spec('measure').defaults,byParts:true,ceiling:3}
  const tight=simulate('measure',s)
  assert.match(tight.sub,/Lower the mark by 5″/)
  assert.equal(tight.next.length,0)
  const p=edit('measure',s,'rise',1)
  assert.equal(p.carry.drop,85)
  const size=restore(transfer('size',s,p.carry))
  assert.match(simulate('size',size.s).headline,/85″/)
  const uneven={...s,checkEnds:true,leftDrop:84,rightDrop:86,gap:.5}
  assert.match(simulate('measure',uneven).sub,/83\.5″/)
  assert.equal(simulate('measure',uneven).carry.drop,84)
  assert.deepEqual(restore(signature('measure',uneven)).s,uneven)
})

test('for a range of pack sizes, the computed group is sufficient and minimal',()=>{
  for (const split of [true,false]) for(const pack of [1,2,3,4]) for (const width of [13.5,44,45,64,160,400]){
    const s={width,pack,split,totalLabel:true,combined:52}
    const {qty,panel,span}=simulate('width',s).carry
    assert.ok(qty*panel>=2*span-.001)
    assert.ok((qty-(split?2:1))*panel<2*span)
    if(split) assert.equal(qty%2,0)
  }
})

test('quote only the overlong group, leaving every correctly sized piece alone',()=>{
  for(const [lengths,qty,actual,price] of [['90,96,90,90',1,96,17],['90,90,94,94',2,94,27]]) {
    const s={...spec('size').defaults,delivered:true,varied:true,lengths}
    const p=simulate('size',s)
    assert.deepEqual(p.next.map(([id])=>id),['hem'])
    const hem=restore(transfer('hem',s,p.carry)).s
    assert.equal(hem.qty,qty)
    assert.equal(hem.actual,actual)
    const quote=simulate('hem',hem)
    assert.ok(quote.headline.startsWith('$'+price+' for '+qty+' panel'))
    assert.ok(quote.message.includes('from '+actual+'″ to 90″'))
  }
  const mixed=simulate('size',{delivered:true,varied:true,lengths:'90,90,94,96'})
  assert.deepEqual(mixed.next,[])
  assert.match(mixed.message,/1 panel from 94″ by 4″ and 1 panel from 96″ by 6″/)
})

test('changing the number of hanging panels requires measuring the new set',()=>{
  const s={...spec('size').defaults}
  edit('size',s,'stepView','arrived')
  edit('size',s,'qty',2)
  assert.match(edit('size',s,'actual',94).message,/2 panels/)
  const missing=edit('size',s,'pick','target')
  assert.equal(missing.carry.qty,4)
  assert.equal(missing.message,'')
  assert.ok(missing.issues.length)
  edit('size',s,'checkedLength',true)
  assert.equal(edit('size',s,'panel',31).message,'')
})

test('fractional panel widths do not change the order at delivery',()=>{
  const s={...spec('size').defaults,fromRod:true,span:100,totalLabel:true,combined:100,pack:3}
  assert.match(edit('size',s,'stepView','listing').message,/2 packs to hang 6 panels/)
  edit('size',s,'stepView','arrived')
  assert.match(edit('size',s,'actual',96).message,/6 panels.*200″ of bottom edge/)
})

test('freedom to shift and room to install the ends are distinct',()=>{
  const exactTrim=simulate('rod',{extra:0})
  assert.match(exactTrim.message,/5″ clear. Right end 9″ clear/)
  assert.doesNotMatch(exactTrim.message,/no room to install/)
  const exactWall=simulate('rod',{fromRod:true,tipMeasure:true,overall:78,wallL:4,shift:2})
  assert.match(exactWall.message,/3″ right.*no room to install both ends/)
  const touch=simulate('rod',{wallL:5})
  assert.match(touch.message,/no room to install the left end.*2[.]5″ right/)
})

test('one gathered bundle can move from one side to the other',()=>{
  const w={...spec('width').defaults,split:false,panel:48,pack:1}
  const s=restore(transfer('rod',w,simulate('width',w).carry)).s
  const left=simulate('rod',s)
  assert.match(left.visual,/Curtains gathered on the left/)
  assert.match(left.message,/bundle on the left reaches 2″/)
  assert.doesNotMatch(left.message,/bundle on the right/)
  const right=edit('rod',s,'stackRight',true)
  assert.match(right.visual,/Curtains gathered on the right/)
  assert.match(right.message,/bundle on the right reaches 2″/)
  assert.doesNotMatch(right.message,/bundle on the left/)
})

test('lowering the mark projects all three readings and calls for a new measurement',()=>{
  const s={...spec('measure').defaults,byParts:true,ceiling:3,checkEnds:true,leftDrop:89,rightDrop:91}
  const trial=edit('measure',s,'projected',true)
  assert.match(trial.sub,/Remeasure/)
  assert.match(trial.message,/84″ \/ 85″ \/ 86″.*remeasure/)
  assert.equal(trial.carry.drop,84)
  assert.equal(restore(transfer('size',s,trial.carry)).s.drop,84)
  const reopened=restore(signature('measure',s)).s
  assert.match(simulate('measure',reopened).message,/remeasure/)
  assert.doesNotMatch(edit('measure',reopened,'projected',false).message,/remeasure/)
})
