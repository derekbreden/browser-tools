(() => {
  const jobs = new Map()
  const add = (id, spec) => jobs.set(id, spec)
  const escape = text => String(text ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const inch = n => +(Math.round((n+1e-10)*1000)/1000)+'″'
  const dollars = n => '$'+n.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})
  const field = (key,label,value,unit='in',min=0,max=500,step='any') =>
    `<label class="number"><span>${escape(label)}</span><span class="amount"><input type="number" aria-label="${escape(label)}${unit?' ('+escape(unit)+')':''}" min="${min}" max="${max}" step="${step}" inputmode="${step===1?'numeric':'decimal'}" data-field="${key}" value="${escape(value)}" required><small>${escape(unit)}</small></span></label>`
  const choose = (key,label,value,choices) =>
    `<fieldset class="choices"><legend>${escape(label)}</legend><div>${choices.map(([v,t])=>
      `<button type="button" data-set="${key}" data-value="${escape(v)}" aria-pressed="${v===value}">${escape(t)}</button>`).join('')}</div></fieldset>`
  const room = props => window.Curtains.scene(props)
  const parse = (sample,raw) => {
    if(typeof sample==='boolean')return raw==='true' || raw===true
    if(typeof sample==='number')return Number(raw)
    return String(raw)
  }
  // Keep physical inputs through intermediate tools, even when they aren't visible there.
  const measurements = {
    width:0, span:0, fromRod:false, extra:0, drop:0, gap:0, panel:0, qty:0,
    split:true, pack:0, totalLabel:false, combined:0, pick:'', fullness:0,
    glass:0, stack:0, stackRight:false, layer:'', goal:'', evening:false, lined:false,
    paint:'', dye:'', sofa:'', tone:'', other:'', otherDye:'', closed:true,
    wallL:0, wallR:0, tipL:0, tipR:0, shift:0
  }
  function transit(id){
    if(id==='kitchen')return jobs.get(id).defaults
    if(id!=='width')return measurements
    return {...measurements,...jobs.get('kitchen').defaults,stepView:'',titleLength:0,secondLength:0,twoLengths:true,
      listing:false,delivered:false,actual:0,varied:false,lengths:'',checkedLength:false}
  }
  const signature = (id,s,entered=[],route=id) => {
    const q = new URLSearchParams(), shared=transit(id)
    if(entered.length)q.set('_',entered.join(','))
    for(const key of Object.keys(s)){
      if(!Object.hasOwn(jobs.get(id).defaults,key) && !Object.hasOwn(shared,key))continue
      if(s[key]!==jobs.get(id).defaults[key] || entered.includes(key))q.set(key,s[key])
    }
    return route+(q.size?'?'+q:'')
  }
  const starts={
    'width-a':{fromRod:true},
    'rod-a':{showStack:true},
    'measure-b':{fromRod:true,checkEnds:true}
  }
  function restore(hash){
    const [path,params] = hash.replace(/^#/,'').split('?')
    const id=path.split('-')[0]
    if(!jobs.has(id)||path!==id&&!Object.hasOwn(window.curtainSearches||{},path))return null
    const spec=jobs.get(id), s={...spec.defaults}, q=new URLSearchParams(params), shared=transit(id)
    if(!params && Object.hasOwn(starts,path))Object.assign(s,starts[path])
    for(const [k,v] of q){
      if(k==='_') continue
      if((!Object.hasOwn(s,k)&&!Object.hasOwn(shared,k)) || v.length>7000)return null
      const value=parse(s[k]??shared[k],v)
      if(typeof value==='number' && (!v.trim() || !Number.isFinite(value) || Math.abs(value)>1000000))return null
      if(typeof value==='boolean' && !['true','false'].includes(v))return null
      if(typeof value==='string' && !['lengths','deadline'].includes(k) && /[^ a-zA-Z0-9#_+./-]/.test(v))return null
      s[k]=value
    }
    const entered=(q.get('_')||'').split(',').filter(k=>k && Object.hasOwn(s,k))
    return {id,s,entered,route:path}
  }
  function transfer(to,s,carry={},edited=[],estimate=null){
    const spec=jobs.get(to), resume=to==='hem'&&estimate?.id==='hem'?estimate:null
    const next={...spec.defaults,...resume?.s}, received={}
    const shared=transit(to), allowed={...shared,...spec.defaults}
    for(const key of Object.keys(allowed)){
      const v=Object.hasOwn(carry,key)?carry[key]:Object.hasOwn(shared,key)?s[key]:undefined
      if(typeof v===typeof allowed[key])next[key]=received[key]=v
    }
    if(to==='hem' && !resume)next.buyer='client'
    if(resume && (next.panel!==resume.s.panel || next.lined!==resume.s.lined))next.trialSet=false
    if(next.totalLabel && Math.abs(next.panel-next.combined/next.pack)>1e-6)next.totalLabel=false
    spec.enter?.(next,received)
    const touched=edited.filter(key=>Object.hasOwn(received,key))
    return signature(to,next,[...new Set([...(resume?.entered||[]),...touched])])
  }
  window.Curtains={add,jobs,inch,dollars,room,field,choose,escape,parse,signature,restore,transfer}
})()
