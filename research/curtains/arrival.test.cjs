const {test}=require('node:test')
const assert=require('node:assert/strict')
const {spec,simulate,restore,signature}=require('./test-support.cjs')
for(const source of ['searches','ads','arrival'])require('./'+source+'.js')
const {curtainSearches:terms,curtainAds:ads,Curtains:{arrival}}=window

function arrive(hash){
  const {id,route,s,entered}=restore(hash)
  const result=simulate(id,s,entered)
  const view=arrival(route,s,result)
  return {id,route,s,result,view}
}

test('Every stored curtain phrase has its own destination and an ad tied to it',()=>{
  assert.equal(Object.keys(terms).length,20)
  assert.deepEqual(Object.keys(ads).sort(),Object.keys(terms).sort())
  assert.equal(new Set(Object.values(ads).map(a=>a[2])).size,20)
  for(const route of Object.keys(terms)){
    assert.equal(arrive(route).route,route)
    assert.equal(ads[route].length,4)
    for(const line of ads[route])assert.ok(line.length)
  }
  assert.equal(restore('width-wrong'),null)
})

const trials={
  width:['width',56,/144″ wide in total/,/128″ wide in total/],
  'width-a':['span',56,/144″ wide in total/,/112″ wide in total/],
  'width-b':['width',56,/72″ wide on each side/,/64″ wide on each side/],
  'width-c':['fullness',1.5,/144″ wide in total/,/108″ wide in total/],
  size:['drop',84,/72″ wide × 90″ long/,/72″ wide × 84″ long/],
  rod:['extra',3,/4″ past/,/3″ past/],
  'rod-a':['stack',5,/reaches 2″ inside/,/reaches 1″ inside/],
  'rod-b':['wallL',3,/4″ past/,/won’t work/],
  measure:['drop',94,/90″ drop/,/94″ drop/],
  'measure-a':['width',44,/72″ usable/,/52″ usable/],
  'measure-b':['leftDrop',89,/90″ finished/,/89″ finished/],
  'measure-c':['fromRod',true,/No rod yet/,/Rod already up/],
  eye:['lip',2,/90″ overall · 89″/,/91″ overall · 89″/],
  gap:['gap',0.5,/90″ to just touch/,/0.5″ off/],
  kitchen:['kBase','sill',/31″ over the tap/,/41″/],
  color:['style','bold',/Oat is closer/,/Moss stands out/],
  living:['goal','privacy',/Unlined curtains/,/backlit sample/],
  hem:['qty',2,/\$47 for 4 panels/,/\$27 for 2 panels/],
  hang:['service','rod',/\$110.50 for 3 windows/,/\$86.50 for 3 windows/],
  sew:['supplied',false,/\$178 for 4 panels/,/\$362 for 4 panels/]
}

for(const [route,query] of Object.entries(terms))test(query+' · first interaction and return',()=>{
  const {id,s,result,view}=arrive(route)
  const [key,input,first,second]=trials[route]
  const words=a=>[a.tip,a.headline,a.sub,a.breakdown].join(' ')
  assert.match(words(view),first)
  assert.ok(view.first.flat().includes(key)||view.first.includes('folds')&&key==='fullness'||view.first.includes('floor')&&key==='gap')
  assert.ok([view.folds,result.visual,result.controls,result.detail].join('').match(new RegExp('data-(set|field)="'+key+'"')))
  s[key]=input
  spec(id).change?.(s,key)
  const changed=arrival(route,s,simulate(id,s))
  assert.match(words(changed),second)
  const reopened=arrive(signature(id,s,[key],route))
  assert.equal(reopened.route,route)
  assert.deepEqual(reopened.view,changed)
  assert.notEqual(words(view),words(changed))
})

test('The size target and a stock alternative are separately usable shopping choices',()=>{
  const {s,view,result}=arrive('size')
  assert.match(view.headline,/72″ wide × 90″ long/)
  assert.match(result.message,/4 panels measuring 52″.*two panels at 72″ wide/)
  assert.match(result.visual,/Try one 72″ panel on each side/)
  s.panel=72
  spec('size').change(s,'panel')
  const exact=simulate('size',s)
  assert.match(exact.message,/2 panels measuring 72″.*1 pack.*give 2× folds/)
  assert.doesNotMatch(exact.message,/52″|alternative/)
})

test('A copied note leaves untouched drops open, even after saving and reopening the drapes plan',()=>{
  const {id,s}=restore('measure-b'), entered=new Set(['leftDrop'])
  s.leftDrop=89
  const render=()=>simulate(id,s,entered).message
  const partial=render()
  assert.match(partial,/left 89″, center still to measure, right still to measure/)
  assert.doesNotMatch(partial,/90″|72″|aiming for|touching the floor/)
  const saved=()=>arrive(signature(id,s,[...entered],'measure-b')).result.message
  assert.equal(saved(),partial)

  entered.add('drop')
  assert.match(saved(),/left 89″, center 90″, right still to measure/)
  entered.add('rightDrop')
  entered.add('span')
  assert.match(saved(),/72″ between the stops.*89″ \/ 90″ \/ 90″.*aiming for 89″.*touching the floor, 1″ above.*1″ above/)
})

test('Measuring notes keep the chosen width source and wait for a complete center measurement',()=>{
  for(const route of ['measure','measure-a','measure-c']){
    const {id,s}=restore(route)
    const note=(...fields)=>simulate(id,s,fields).message
    assert.doesNotMatch(note('width'),/90″|aiming for/)
    assert.match(note('drop'),/90″ at the center/)
    assert.doesNotMatch(note('drop'),/64″|72″/)
    s.fromRod=true
    assert.doesNotMatch(note('width','drop'),/64″|72″/)
    s.byParts=true
    assert.doesNotMatch(note('drop','sill','trimHeight'),/90″|aiming for/)
    assert.match(note('sill','trimHeight','rise'),/90″ at the center/)
  }
})

test('Picking a narrower pack keeps its actual width separate from the fold target',()=>{
  const {s}=arrive('width')
  s.trial=2
  spec('width').change(s,'trial')
  const view=arrival('width',s,simulate('width',s))
  assert.match(view.headline,/104″ selected · 144″ target/)
  assert.match(view.sub,/1.44× the rod width/)
})

test('Changing the supplied fabric changes both the breakdown and the customer draft',()=>{
  const {s}=arrive('sew')
  s.supplied=false
  spec('sew').change(s,'supplied')
  const result=simulate('sew',s)
  assert.equal(arrival('sew',s,result).breakdown,'$170 labor + $192 costs')
  assert.match(result.message,/\$362/)
})
