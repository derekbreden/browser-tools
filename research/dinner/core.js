(function(){
const jobs = Object.create(null)
function register(id,job){ jobs[id]=job }
function esc(str){return String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")}
const pad=n=>String(n).padStart(2,'0')
function clock(m){
 const t=((m%1440)+1440)%1440
 return (Math.floor(t/60)%12||12)+':'+pad(t%60)+(t<720?' am':' pm')
}
function input(s,k,label,type,options,value=s[k]){
 return `<label class="field"><span>${esc(label)}</span><input id="f-${k}" data-key="${k}" type="${type}" value="${esc(value)}" ${options}></label>`
}
function num(s,k,label,min=0,max=9999,step=1){
 return input(s,k,label,'number',`required min="${min}" max="${max}" step="${step}" inputmode="${step==1?'numeric':'decimal'}"`)
}
function field(s,k,label,max=40,required=true){
 return input(s,k,label,'text',`maxlength="${max}" ${required?'required pattern=".*\\S.*"':''}`)
}
function time(s,k,label){
 return input(s,k,label,'time','required',pad(Math.floor(s[k]/60))+':'+pad(s[k]%60))
}
function select(s,k,label,options){
 return `<label class="field"><span>${esc(label)}</span><select id="f-${k}" data-key="${k}">${options.map(([v,name])=>`<option value="${esc(v)}" ${s[k]===v?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`
}
function choices(s,k,label,options){
 return `<fieldset class="choose"><legend>${esc(label)}</legend><div>${options.map(([v,name],i)=>`<button id="b-${k}-${i}" data-pick="${k}" value="${esc(v)}" aria-pressed="${s[k]===v}">${esc(name)}</button>`).join('')}</div></fieldset>`
}
function check(s,k,label){
 return `<label class="check"><input id="f-${k}" type="checkbox" data-key="${k}" ${s[k]?'checked':''}><span>${esc(label)}</span></label>`
}
function group(label,html){return `<fieldset class="group"><legend>${esc(label)}</legend>${html}</fieldset>`}
function make(id,values={}){
 const base=jobs[id].defaults
 const result={...base}
 for(const [k,v] of Object.entries(values)){
  if(!Object.hasOwn(base,k)||typeof v!==typeof base[k]||typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>100000)||typeof v==='string'&&v.length>(/^shop(Note|Prior)[0-8]$/.test(k)?6000:300))throw Error('Bad field '+k)
  result[k]=v
 }
 return result
}
function encode(data){return encodeURIComponent(JSON.stringify(data))}
function snapshot(id,values={},extra={}){
 const delta=Object.fromEntries(Object.entries(values).filter(([k,v])=>jobs[id].defaults[k]!==v))
 return {values:delta,...extra}
}
function path(id,values={},extra={}){
 const info=snapshot(id,values,extra)
 return '#'+id+(Object.keys(info.values).length||Object.values(extra).some(v=>v!=null)?'?'+encode(info):'')
}
function decode(hash){
 const [id,params]=hash.slice(1).split('?')
 if(!jobs[id])throw Error('Unknown plan')
 const data=params?JSON.parse(decodeURIComponent(params)):{}
 for(const prop of ['draft','prior'])if(data[prop]!=null&&(typeof data[prop]!=='string'||data[prop].length>6000))throw Error('Bad draft')
 const related={}
 for(const [key,plan] of Object.entries(data.related||{})){
  if(!jobs[key]||key===id)throw Error('Bad related plan')
  make(key,plan.values)
  for(const prop of ['draft','prior'])if(plan[prop]!=null&&(typeof plan[prop]!=='string'||plan[prop].length>6000))throw Error('Bad related draft')
  related[key]=snapshot(key,plan.values,{draft:plan.draft,prior:plan.prior})
 }
 return {id,s:make(id,data.values),draft:data.draft,prior:data.prior,related}
}
function onward(current,to,changes={},keepSource=true){
 const {id,s,draft,prior,related}=current
 const saved=related[to]
 const rest={...related}
 if(keepSource)rest[id]=snapshot(id,s,{draft,prior})
 delete rest[to]
 const old=make(to,saved?.values)
 const input={...changes}
 if(to==='host'&&saved&&old.arrival<=(input.dinner??old.dinner))delete input.arrival
 const values=make(to,{...old,...input})
 const edited=saved?.draft!=null&&jobs[to].render(old).message!==jobs[to].render(values).message
 return path(to,values,{related:rest,draft:edited?undefined:saved?.draft,prior:edited?saved.draft:saved?.prior})
}
globalThis.Dinner={jobs,register,esc,num,field,select,choices,check,group,time,clock,make,path,decode,onward}
if(typeof module!=='undefined')module.exports=globalThis.Dinner
})();
