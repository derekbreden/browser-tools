const test = require('node:test')
const assert = require('node:assert/strict')
const {spec, simulate, restore, transfer, signature} = require('./test-support.cjs')

function show(id, opts={}) {
  const result=simulate(id,opts)
  const html = result.visual+result.controls+result.detail
  const fields = [...html.matchAll(/data-field="([^"]*)"/g)].map(m=>m[1])
  assert.equal(new Set(fields).size,fields.length)
  assert.doesNotMatch(JSON.stringify(result),/NaN|Infinity|undefined/)
  return result
}

test('Four matching, too short or long panels get three different replies',()=>{
  const fit=show('hem',{actual:90}), short=show('hem',{actual:84}), long=show('hem',{actual:96})
  assert.match(fit.headline,/No hemming/)
  assert.match(short.headline,/6″ too short/)
  assert.doesNotMatch(short.message+fit.message,/\$/)
  assert.match(long.visual,/208″/)
  assert.equal(long.headline,'$47 for 4 panels')
  assert.match(long.message,/96″ to 90″/)
  assert.match(show('hem',{actual:96,gap:-2}).message,/96″ to 92″/)
})
test('Six pairs for a relative with a separate lining and one batch setup',()=>{
  const job={qty:12,lined:true,buyer:'family'}
  assert.equal(show('hem',job).headline,'$181 for 12 panels')
  assert.equal(show('hem',{...job,mode:'gift'}).headline,'$0 for 12 panels')
  assert.equal(show('hem',{...job,mode:'cost'}).headline,'$2 for 12 panels')
  assert.equal(show('hem',{...job,panel:104}).headline,'$295 for 12 panels')
  assert.equal(show('hem',{...job,hand:true}).headline,'$265 for 12 panels')
  assert.match(show('hem',{...job,stage:'bid',offer:36}).message,/2 panels for \$36/)
})
test('Installation separates trip, hardware, mounting and panels',()=>{
  assert.equal(show('hang').headline,'$110.50 for 3 windows')
  const options={provided:false,access:'difficult',wall:'masonry'}
  assert.equal(show('hang',options).headline,'$271 for 3 windows')
  const existing=show('hang',{...options,service:'cloth'})
  assert.equal(existing.headline,'$82 for 3 windows')
  assert.doesNotMatch(existing.message,/masonry|kit/)
  assert.equal(show('hang',{service:'rod'}).headline,'$86.50 for 3 windows')
  assert.equal(show('hang',{service:'cloth',minimum:125}).headline,'$125 for 3 windows')
  assert.equal(show('hang',{service:'rod',stage:'done',doneHours:11,otherCost:92}).headline,'$430 for 3 windows')
})
test('More windows after agreeing a price do not add another trip',()=>{
  const change=show('hang',{stage:'more',previous:2,agreed:70})
  assert.equal(change.headline,'$97.50 for 3 windows')
  assert.match(change.message,/one more window.*\$27.50.*\$70/)
  assert.ok(show('hang',{stage:'more',previous:3}).issues.length)
})
test('Sewing bills for whole drops, quarter yards and a separate lining',()=>{
  const basic=show('sew')
  assert.equal(basic.headline,'$178 for 4 panels')
  assert.match(basic.visual,/11.5 yd/)
  const lined=show('sew',{panel:72,lined:true,supplied:false,repeat:24})
  assert.match(lined.message,/26.75 yd of face fabric and 22.75 yd of lining/)
  // Four panels. One seam, two cuts, two lining strips per panel.
  assert.equal(lined.headline,'$978 for 4 panels')
  assert.equal(show('sew',{style:'tape'}).headline,'$208 for 4 panels')
  assert.ok(show('sew',{roll:2,join:2}).issues.length)
  assert.ok(show('sew',{drop:40,gap:42}).issues.length)
})
test('Quote gross-up, actual payment, savings and repeat hours stay distinct',()=>{
  const charged=show('hem',{fee:10,flat:0.25,reserve:20,repeatJobs:true,weekly:2,weeks:50})
  assert.equal(charged.headline,'$52.50 for 4 panels')
  assert.match(charged.detail,/\$36 · \$24\/h/)
  assert.match(charged.detail,/\$3,600/)
  const loss=show('hem',{stage:'bid',offer:1,accept:true})
  assert.equal(loss.headline,'$1 for 4 panels')
  assert.match(loss.detail,/I cover the loss/)
})
test('No customer sees costs in estimates, or a commitment past available time',()=>{
  for (const id of ['hem','hang','sew']) {
    for(const stage of ['new','bid','more','done']){
      for(const buyer of ['client','friend','family']) {
        const result=show(id,{stage,buyer,schedule:true,deadline:'Friday',available:0})
        assert.doesNotMatch(result.message,/reserve|hourly|minimum|USD example|before tax/)
        if(stage==='done') assert.doesNotMatch(result.message,/Friday/)
        else assert.match(result.message,/Friday.*later date/)
      }
    }
  }
})

test('A quoted set carries the measured length, lining and panel count through the planner',()=>{
  const batch={...spec('hem').defaults,panel:61,lined:true,actual:89,drop:86.75,qty:6,rate:42,offer:90,stage:'bid'}
  const fromQuote=show('hem',batch)
  const again=restore(signature('hem',batch))
  assert.equal(show('hem',again.s).message,fromQuote.message)
  const gap=restore(transfer('gap',batch,fromQuote.carry)).s
  assert.equal(gap.fitMode,'both')
  assert.equal(gap.actual,batch.actual)
  assert.equal(gap.lined,true)
  const sew=restore(transfer('sew',batch,fromQuote.carry)).s
  const install=restore(transfer('hang',sew,show('sew',sew).carry)).s
  assert.equal(install.windows*install.each,batch.qty)
})

test('A sample time applies only to the same stitch, width and lining',()=>{
  const timed={...spec('hem').defaults,qty:12,useTrial:true,trialMinutes:20,trialSet:true}
  assert.equal(show('hem',timed).headline,'$127 for 12 panels')
  for (const [key,value] of Object.entries({hand:true,lined:true,panel:60})){
    const state={...timed,[key]:value}
    spec('hem').change(state,key)
    const pending=show('hem',restore(signature('hem',state)).s)
    assert.match(pending.headline,/Check the time/)
    assert.match(pending.controls,/Yes, use 20 minutes/)
    assert.equal(pending.message,'')
    assert.ok(pending.issues.length)
    assert.equal(show('hem',{...state,trialSet:true}).headline,'$127 for 12 panels')
    if(key==='hand')assert.equal(show('hem',{...state,useTrial:false}).headline,'$211 for 12 panels')
    state.trialMinutes=24
    spec('hem').change(state,'trialMinutes')
    assert.equal(show('hem',state).headline,'$151 for 12 panels')
  }
  assert.equal(show('hem',{...timed,ownerPress:true,press:20}).message,'')
  assert.equal(show('hem',{...timed,ownerPress:true,press:4}).headline,'$103 for 12 panels')
})

test('A fractional finished length does not buy an extra repeat unless the cut crosses it',()=>{
  const order={drop:84.375,repeat:32.125,supplied:false}
  const exact=show('sew',order)
  assert.equal(exact.headline,'$350 for 4 panels')
  assert.match(exact.message,/84\.375″ long.*10\.75 yd/)
  assert.match(exact.visual,/96\.375″ each/)
  assert.match(exact.detail,/4 × 96\.375″ face/)
  const over=show('sew',{...order,drop:84.4375,lined:true})
  assert.match(over.detail,/4 × 128\.5″ face/)
  assert.match(over.detail,/4 × 96\.4375″ lining/)
  assert.match(over.message,/14\.5 yd of face fabric and 10\.75 yd of lining/)
  const seam=show('sew',{panel:53,roll:54.375})
  assert.match(seam.controls,/data-value="52\.375">Try 52\.375″/)
  assert.match(show('sew',{panel:52.375,roll:54.375}).visual,/1 width per panel/)
})

test('A single measured panel receives a one-panel estimate and retains fractional hems',()=>{
  const only=show('hem',{qty:1,drop:90,actual:96})
  assert.equal(only.headline,'$17 for 1 panel')
  assert.match(only.message,/1 panel, 52″ wide, shortened from 96″ to 90″/)
  const hem=show('hem',{qty:1,drop:90.375,gap:0.0625,actual:96})
  assert.match(hem.visual,/Lift 5\.6875″/)
  assert.match(hem.message,/96″ to 90\.3125″/)
})
