const test = require('node:test')
const assert = require('node:assert/strict')
const {jobs,make,path,decode,esc} = require('./core.js')
require('./shopping.js')

const store = data => jobs.store.render(make('store',data))
const board = data => jobs.board.render(make('board',data))
function action(html,label) {
  const button = [...html.matchAll(/data-set="([^"]+)">([^<]+)<\/button>/g)].find(([, ,text])=>text===label)
  assert.ok(button,'Missing button '+label)
  return JSON.parse(button[1].replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
}

test('one additional guest crosses only the chip bag boundary',()=>{
  assert.equal(store().headline,'Chips & salsa · $6.78')
  const plusOne=store({heads:13,budget:8})
  assert.equal(plusOne.headline,'Chips & salsa · $10.27')
  assert.match(plusOne.sub,/\$2.27 over/)
  assert.match(plusOne.message,/pick up 1 bag of tortilla chips \(12 oz\)/)
  assert.doesNotMatch(plusOne.message,/\$/)
  assert.match(plusOne.message,/enough salsa for all 13/)
  assert.ok(action(plusOne.art,'Helper confirmed').helper)
  assert.match(store({heads:17,budget:6.78}).message,/1 bag of tortilla chips \(12 oz\) and 1 jar of salsa \(16 oz\)/)
})

test('each basket covers whole packs, home supplies, changed prices and trip costs',()=>{
  const plan=store({heads:23, chipsHome:1, chipsPrice:3.19, chipsSize:11.5, salsaPortion:1.5,
    salsaHome:7, kit:'buy',chipsKit:2.89,fees:.12, send:'list'})
  assert.equal(plan.headline,'Chips & salsa · $6.20')
  assert.match(plan.message,/Buy\n□ Tortilla chips · 1 bag × 11.5 oz at \$3.19/)
  assert.match(plan.message,/Pack from home\n□ Tortilla chips · 1 bag × 11.5 oz\n□ Salsa · 3 jars × 16 oz/)
  assert.match(plan.detail,/34.5 oz.*13.5 oz extra/)
  const noTrip=store({item:'cookies',cookiesHome:2,budget:0,fees:2,send:'list'})
  assert.match(noTrip.headline,/\$0.00/)
  assert.match(noTrip.message,/Nothing to buy/)
  assert.match(noTrip.message,/2 boxes × 18 ct/)
  assert.match(store({item:'fruit',fruitSize:4,fruitPrice:.10}).headline,/\$0.30/)
  assert.match(store({item:'water',waterPortion:3}).headline,/\$16.47/)
})

test('over-budget fallback offers an affordable basket or a non-purchase, without a false promise',()=>{
  const plan=store({budget:6})
  assert.match(plan.sub,/Seltzer for \$5.49/)
  assert.deepEqual(action(plan.art,'Switch to seltzer · $5.49'),{item:'water'})
  assert.match(plan.message,/sparkling water/)
  const short=store({budget:5})
  assert.match(short.art,/draft offers setup or cleanup/)
  assert.match(short.recipient,/setup or cleanup/)
  const split=action(short.art,'Split clementines · cover 8 of 12')
  assert.match(store({...split,budget:5}).message,/pick up 1 bag of clementines/)
  assert.doesNotMatch(store({budget:5,send:'list'}).art,/cleanup/)
  assert.match(store({budget:1}).message,/help set up/)
  assert.match(store({send:'swap',dish:'corn pudding'}).message,/skip the corn pudding/)
  assert.doesNotMatch(store({send:'list'}).message,/corn pudding|Could I bring/)
})

test('the first pass on the drawing counts out actual pieces, with one partial refill',()=>{
  const spread=board({heads:9,batch:5,surface:'plates',food2:'skip',food3:'date',food4:'cookie'})
  assert.match(spread.art,/Top left, 15 pieces of round crackers/)
  assert.match(spread.caption,/1 refill/)
  assert.doesNotMatch(spread.message,/Maya|cheddar/)
  assert.match(spread.message,/two plates/)
  assert.match(spread.detail,/15 now.*Hold 12/)
  assert.equal((spread.art.match(/<circle r="15.5"/g)||[]).length,15)
  assert.match(board({heads:1}).caption,/1 person.*No refill/)
  const empty=board({food1:'skip',food2:'skip',food3:'skip',food4:'skip'})
  assert.doesNotMatch(empty.message,/cracker|cheddar|Maya|apricot|chocolate/)
  assert.match(empty.message,/serving|tray/)
})

test('a confirmation follows an unchanged ask, including through saved plans',()=>{
  const named={solo:false,send:'chat',who2:'Maya'}
  const agreed={...named,...action(board(named).controls,'Mark confirmed')}
  const saved=decode(path('board',make('board',agreed))).s
  assert.match(board(saved).message,/Thanks, Maya, for taking 2 packs of cheddar/)
  assert.match(board({...saved,heads:20}).message,/Thanks, Maya/)
  for(const changed of [{heads:21},{who2:'Alex'},{cheddarSize:19},{food2:'chip'}]){
    const updated=board({...saved,...changed})
    assert.doesNotMatch(updated.message,/Thanks, Maya/)
    assert.match(updated.controls,/This ask changed/)
    assert.match(updated.headline,/2 jobs open/)
  }
})

test('group asks consolidate by person, one shopper can take all remaining work, and names are escaped',()=>{
  const name='Lee & Jo <party>'
  const plan=board({solo:false,send:'chat',who2:name,who4:name})
  assert.equal(plan.message.split(name).length,2)
  assert.match(plan.message,/cheddar cubes .* and 1 pack of chocolate/)
  for(const html of [plan.art,plan.detail,plan.controls]){
    assert.ok(html.includes(esc(name)))
    assert.ok(!html.includes(name))
  }
  const solo=action(plan.detail,'I’ll cover all open spots')
  const packing=board({...solo,send:'list',batch:8})
  assert.match(packing.headline,/all covered/)
  assert.doesNotMatch(packing.message,/Maya|Check/)
  assert.match(packing.message,/Top left · Round crackers × 24 · hold 12 to refill/)
})

test('menu swaps have independent portions and pack sizes on the return visit',()=>{
  const data=make('board',{food1:'pretzel',pretzelEach:4,pretzelSize:16,crackerSize:18,heads:9})
  const saved=decode(path('board',data)).s
  assert.match(board(saved).message,/3 packs of mini pretzels \(16 per pack\)/)
  assert.match(board({...saved,food1:'cracker'}).message,/2 packs of round crackers \(18 per pack\)/)
  for(const job of [store(),board()]) assert.equal(job.next[0][2].heads,12)
})

test('a helper taking one bag leaves the personal shopping list and receipt in sync',()=>{
  const setup={heads:16,budget:12,kit:'buy',send:'list'}
  const initial=store(setup)
  assert.match(initial.headline,/\$14.27/)
  assert.match(initial.message,/Before shopping, confirm someone will bring 1 bag/)
  assert.match(initial.message,/□ Tortilla chips · 1 bag/)
  const agreed={...setup,...action(initial.art,'Helper confirmed')}
  const saved=decode(path('store',make('store',agreed))).s
  const final=store(saved)
  assert.match(final.headline,/\$10.78/)
  assert.match(final.sub,/\$1.22 left for 16 people/)
  assert.match(final.detail,/Helper brings 1 bag/)
  assert.match(final.detail,/Tortilla chips × 1/)
  assert.match(final.message,/Helper confirmed · 1 bag of tortilla chips/)
  assert.doesNotMatch(final.message,/2 bags|Before shopping|over\./)
  assert.match(final.message,/□ Tortilla chips · 1 bag/)
  assert.match(final.message,/□ Salsa · 1 jar/)
  assert.match(final.message,/Estimated \$10.78/)
  assert.match(store({...saved,send:'helper'}).message,/Thanks for taking 1 bag/)
  assert.deepEqual(action(final.art,'Undo split'),{helper:''})
  for(const change of [{heads:17},{chipsHome:1},{budget:15},{kit:'home'},{chipsPrice:3.51},{chipsSize:10},{item:'cookies'}]){
    const next=store({...saved,...change})
    assert.match(next.art,/previous split no longer applies/)
    assert.doesNotMatch(next.message,/Helper confirmed/)
  }
})

test('when a home supply exceeds a partial order, the helper only gets the missing food',()=>{
  const first=store({heads:24,salsaHome:2,budget:4})
  assert.match(first.message,/enough salsa for all 24/)
  assert.match(first.message,/pick up 1 bag of tortilla chips \(12 oz\)\?$/)
  const ready=store({heads:24,salsaHome:2,budget:4,send:'list',...action(first.art,'Helper confirmed')})
  assert.match(ready.message,/Salsa · 2 jars/)
  assert.match(ready.message,/Estimated \$3.49/)
})

test('host-to-guest drafts keep the original dish and correct roles through every budget branch',()=>{
  const ask=values=>store({send:'request',dish:'green beans',...values})
  for(const testCase of [{},{budget:8,heads:13},{budget:6},{budget:1}]){
    const r=ask(testCase)
    assert.match(r.message,/green beans to keep the oven free/)
    assert.doesNotMatch(r.message,/I’ll bring|Could I bring|\$/)
    assert.match(r.recipient,/guest/)
  }
  assert.match(ask({budget:6}).message,/sparkling water/)
  assert.match(ask({budget:1}).message,/help me set up/)
  const partial=ask({budget:8,heads:13})
  assert.match(partial.message,/I’ll ask someone else to bring 1 bag/)
  const confirmed=ask({budget:8,heads:13,...action(partial.art,'Helper confirmed')})
  assert.match(confirmed.message,/Someone else is bringing 1 bag/)
})

test('a solo board needs no example names and keeps real bag weights',()=>{
  const setup={heads:10,food2:'chip',chipWeight:'227 g'}
  const plan=board(setup)
  assert.doesNotMatch(plan.message,/Maya/)
  assert.match(plan.controls,/Bag weight, optional/)
  const solo=plan
  assert.match(solo.headline,/all covered/)
  assert.match(solo.message,/□ 2 bags of pita chips \(227 g each, about 24 chips per bag\)/)
  assert.doesNotMatch(solo.message,/Check|Maya/)
  assert.deepEqual(action(solo.art,'Split the shopping with friends'),{solo:false,send:'chat'})
  const named={...setup,solo:false,send:'chat',who2:'Jo'}
  const agreed=action(board(named).controls,'Mark confirmed')
  assert.match(board({...named,...agreed}).message,/Thanks, Jo/)
  assert.match(board({...named,...agreed,chipWeight:'100 g'}).message,/Jo, could you/)
})

test('a split distinguishes the host, the helper, and a guest asked by the host',()=>{
  const plan={heads:13,budget:8}
  const ask=store(plan)
  assert.equal(ask.recipient,'Ask a friend to help')
  assert.match(ask.message,/Could you pick up/)
  const agreed={...plan,...action(ask.art,'Helper confirmed')}
  const thank=store(agreed)
  assert.equal(thank.recipient,'Thank the helper')
  assert.match(thank.message,/Thanks for taking/)
  const pending=store({...plan,send:'host'}), confirmed=store({...agreed,send:'host'})
  assert.match(pending.message,/still need a volunteer/)
  assert.match(confirmed.message,/Another guest confirmed 1 bag/)
  assert.doesNotMatch(confirmed.message,/Thanks for taking|Could you/)
  const host=store({...agreed,send:'request'})
  assert.equal(host.recipient,'Ask a guest to swap dishes')
  for(const r of [ask,thank,pending,confirmed,host,store({...agreed,send:'swap'}),store({...agreed,send:'list'})]){
    assert.ok(r.controls.includes('aria-pressed="true">'+esc(r.recipient)+'</button>'))
  }
  assert.match(store({item:'cookies',budget:9,waterPrice:13,chipsPrice:9}).sub,/Clementines for \$9.00/)
})

test('the packing list comes first and split assignments survive the solo view',()=>{
  const first=board()
  assert.equal(first.recipient,'My packing list')
  assert.equal((first.message.match(/□/g)||[]).length,4)
  const friends={...action(first.art,'Split the shopping with friends'),who2:'Al'}
  const shared=board(friends)
  assert.match(shared.message,/Al, could you bring/)
  const back={...friends,...action(shared.art,'Just me')}
  assert.doesNotMatch(board(back).message,/Al,/)
  const again={...back,...action(board(back).art,'Split the shopping with friends')}
  assert.equal(board(again).message,shared.message)
})

test('package label arithmetic preserves independent counted and derived pack sizes',()=>{
  const plan={heads:16,food2:'chip',chipSize:19,chipByLabel:true,chipServings:3.5,chipPieces:9,chipWeight:'6 oz'}
  const derived=board(plan)
  assert.match(derived.controls,/3.5 × 9 gives about 31 whole pieces/)
  assert.match(derived.message,/2 bags of pita chips \(6 oz each, about 31 chips per bag\)/)
  const other=make('board',{...plan,food2:'cheddar',cheddarByLabel:true,cheddarServings:3,cheddarPieces:4})
  const saved=decode(path('board',other)).s
  assert.match(board(saved).message,/3 packs of cheddar cubes \(12 per pack\)/)
  assert.equal(board({...saved,food2:'chip'}).message,derived.message)
  assert.match(board({...saved,food2:'chip',chipByLabel:false}).message,/3 bags of pita chips \(6 oz each, about 19 chips per bag\)/)
})
