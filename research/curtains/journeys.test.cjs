const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {simulate,spec,signature,transfer,restore}=require('./test-support.cjs')
require('./cases.js')
require('./readings.js')
require('./searches.js')
const {curtainCases:cases,curtainNotes:notes,curtainSearches:phrases}=window

test('Each of the twenty study phrases opens its intended working decision',()=>{
  const study=require('../rounds/2026-12-18-1948.json').study
  assert.deepEqual(study.stages.flatMap(stage=>stage[1]).sort(),Object.values(phrases).sort())
  assert.equal(Object.values(phrases).length,20)
  assert.deepEqual(new Set(Object.keys(phrases).map(key=>restore(key).id)), new Set(Object.keys(cases)))
})

const expected={
  width:[/1 pack · 1\.86×/,/1 pack · 1\.73×/,/60″ between/],
  size:[/6″ short/,/Shorten 1 of 4/,/1 panel from 96″ by 6″/],
  rod:[/76″ between/,/won’t work/,/1″ too long.*no room to install/],
  measure:[/^89″/,/^88\.5″/,/1.5″ above.*2.5″ above/],
  gap:[/2\.5″ to take/,/9\.5″ short/,/exchange.*93\.5″/],
  eye:[/83″ from the inside rim/,/84″ from the fabric top/,/match my target/],
  kitchen:[/5″ longer/,/5″ shorter/,/41″ from fabric top/],
  color:[/Ink stands out/,/Ink stands out/,/Ink and Clay.*sage wall/],
  living:[/Close the second layer/,/8″ of glass/,/cover 4″ of glass on each side/],
  hem:[/^\$217 /,/^\$247 /,/12 panels/],
  hang:[/^\$97\.50 /,/^\$125 /,/add \$55 to our \$70/],
  sew:[/^\$189 /,/^\$129 /,/6\.75 yd.*5\.75 yd/]
}
for(const [id,[label,base,edit]] of Object.entries(cases))test(label+' · save, reopen and change one thing',()=>{
  const [first,second,reply]=expected[id]
  assert.equal(notes[id].length,12)
  assert.equal(Object.keys(edit).length,1)
  const state={...spec(id).defaults,...base}
  const saved=restore(signature(id,state,Object.keys(base)))
  const changed={...saved.s,...edit}
  const a=simulate(id,state), b=simulate(id,changed)
  assert.deepEqual(simulate(id,saved.s),a)
  assert.deepEqual(simulate(id,restore(signature(id,changed)).s),b)
  assert.match(a.headline,first)
  assert.match(b.headline,second)
  assert.match(b.message,reply)
  assert.notEqual(a.message,b.message)
  for (const r of [simulate(id),a,b]){
    assert.ok(!r.issues?.length)
    assert.doesNotMatch(JSON.stringify(r),/NaN|Infinity|undefined/)
    const fields=[...(r.visual+r.controls+r.detail).matchAll(/data-field="([^"]+)"/g)].map(m=>m[1])
    assert.equal(fields.length,new Set(fields).size)
    for(const field of fields)assert.ok(Object.hasOwn(state,field),field)
  }
})

function route(id,values,...destinations){
  let s={...spec(id).defaults,...values}
  for(const to of destinations){
    const r=simulate(id,s)
    assert.ok(r.next.some(([dest])=>dest===to),id+' → '+to)
    const opened=restore(transfer(to,s,r.carry,Object.keys(values)))
    s=opened.s
    id=opened.id
  }
  return s
}
test('Width calculations keep floor gap, stops, one-sided stacks and pack size',()=>{
  const order=route('size',{drop:84,gap:.5},'width','size')
  assert.match(simulate('size',order).message,/83\.5″/)
  const eye=route('eye',{span:90,panel:42,split:false,fullness:1.25},'gap','size')
  assert.match(simulate('size',eye).message,/3 panels.*1\.25×.*90″ between rod stops/)
  assert.equal(eye.split,false)
  const width=route('width',{panel:48,pack:1,split:false},'rod','width')
  assert.match(simulate('width',width).message,/3 packs.*all to one side/)
})

test('Room width, folded size, view, backing and sample choice follow the swatch',()=>{
  const sizes={glass:80,width:84,span:100,stack:8}
  const colors=route('living',{...sizes,layer:'lined'},'color')
  colors.tone='Ink'
  colors.lining='dark'
  spec('color').change(colors,'lining')
  const room=route('color',colors,'living')
  for (const [key,value] of Object.entries(sizes))assert.equal(room[key],value)
  const r=simulate('living',room)
  assert.match(r.headline,/full view stays open/)
  assert.match(r.message,/room-darkening lining in Ink.*80″.*100″/)
  const again=route('living',{...sizes,goal:'privacy',evening:true,layer:'double'},'color','living')
  assert.equal(again.layer,'double')
  assert.equal(again.evening,true)
  assert.equal(again.goal,'privacy')
})

test('Private costing details stay in the originating quote',()=>{
  const details={deadline:'August 20',offer:333,rate:57,agreed:890}
  const s=route('hem',details,'gap')
  for(const key of Object.keys(details))assert.ok(!Object.hasOwn(s,key))
  assert.equal(restore('size?drop=Infinity'),null)
  assert.equal(restore('size?unknown=42'),null)
})
test('The offline planner contains the tested scripts and styles',()=>{
  const read=name=>readFileSync(__dirname+'/'+name,'utf8')
  const bundle=read('index.html')
  for(const [,name] of read('planner.html').matchAll(/(?:href|src)="([a-z]+\.(?:js|css))"/g))
    assert.ok(bundle.includes(read(name)),name)
})

test('A kitchen width check returns to the same tap and countertop',()=>{
  const data={kHeight:37,kRise:10,kGap:1,kPath:'cross'}
  const w=route('kitchen',data,'width')
  assert.deepEqual(simulate('width',w).next.map(([name])=>name),['kitchen'])
  const s=route('width',{...w,panel:40},'kitchen')
  assert.equal(s.kPanel,40)
  assert.match(simulate('kitchen',s).message,/26″ from fabric top/)
})

test('A delivery survives a count comparison and a new flat width supersedes an old label',()=>{
  const delivered=route('size',{stepView:'arrived',delivered:true,qty:4,pick:'own',checkedLength:true,actual:84},'width','size')
  assert.match(simulate('size',delivered).message,/exchange/)
  const input={stepView:'listing',listing:true,totalLabel:true,combined:104,pack:2}
  const eye=route('size',input,'measure','eye')
  const back=route('eye',{...eye,panel:26},'gap','size')
  assert.match(simulate('size',back).message,/6 panels measuring 26″/)
})

test('A maker can return to a private estimate after checking the floor gap',()=>{
  const details={qty:8,actual:100,hand:true,lined:true,rate:60,buyer:'client'}
  const estimate=restore(signature('hem',{...spec('hem').defaults,...details},Object.keys(details)))
  assert.match(simulate('hem',estimate.s).headline,/^\$356 /)
  const gap=route('hem',details,'gap')
  gap.gap=1
  const back=restore(transfer('hem',gap,simulate('gap',gap).carry,['gap'],estimate))
  assert.ok(back.entered.includes('rate'))
  assert.equal(back.s.buyer,'client')
  const r=simulate('hem',back.s)
  assert.match(r.message,/\$356[\s\S]*89″.*hand stitching/)
  assert.doesNotMatch(signature('gap',gap),/rate|hand|buyer/)
  Object.assign(estimate.s,{trialSet:true,useTrial:true})
  gap.panel=60
  const changed=restore(transfer('hem',gap,simulate('gap',gap).carry,[],estimate))
  assert.equal(changed.s.trialSet,false)
})

test('The nominal length from inside an eyelet adds the lip when checking the whole panel',()=>{
  const [,example]=cases.eye
  assert.equal(route('eye',example,'gap').actual,85)
  assert.equal(route('eye',{...example,start:'top'},'gap').actual,84)
})

test('A delivery request opens a customer estimate for the maker',()=>{
  const [,example,edit]=cases.size
  const hem=route('size',{...example,...edit},'hem')
  assert.equal(hem.buyer,'client')
  assert.equal(hem.qty,1)
  assert.equal(simulate('hem',hem).recipient,'Customer estimate')
})
