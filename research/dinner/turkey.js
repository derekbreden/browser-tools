(function(){
const {register,make,onward,num,esc}=Dinner
const defaults={eaters:13,table:0,others:0,left:false,weight:0,slot:0}
const lb=n=>Number(n.toFixed(2))+' lb'
const serving=left=>left?'1½ lb':'1 lb'

function estimate({eaters,left,weight}){
 const target=eaters*(left?1.5:1)
 const short=weight>0&&weight<target,small=weight>0&&weight<eaters
 const balance=!weight?'':small?lb(eaters-weight)+' short of dinner for '+eaters:
   short?'Enough for dinner. '+lb(target-weight)+' short of the leftovers goal':
   weight===target?'Right on target':lb(weight-target)+' above target'
 const plan=lb(target)+' whole for '+eaters+(left?' with plenty left over':' for dinner')
 return {target,small,short,balance,plan}
}
function fields(i){
 return {['eaters'+i]:0,['left'+i]:false,['weight'+i]:0,['recipe'+i]:false}
}
function fromHost(s,i){
 return {...defaults,slot:i,eaters:s['eaters'+i]||s.heads,table:s.heads,left:s['left'+i],weight:s['weight'+i]}
}
function portion(s,i){
 const bird=fromHost(s,i),{target,balance,short,plan}=estimate(bird)
 const {weight,eaters,left}=bird
 const count=s['eaters'+i]?eaters+' eating':'All '+eaters
 if(eaters>s.heads)return {total:weight?lb(weight)+' chosen':'Check count',basis:eaters+' eating?',note:`Check ${eaters} turkey eaters for ${s.heads} places${weight?' · '+lb(weight)+' chosen':''}`,check:true}
 return {
  total:weight?lb(weight)+' chosen':'≈ '+lb(target),
  basis:short?'Aim for '+lb(target):count+(left?' + leftovers':' · whole'),
  note:weight?lb(weight)+' chosen · '+balance+' · target '+plan:'≈ '+plan,
  target:weight?lb(weight)+' of whole turkey (target '+lb(target)+')':'about '+lb(target)+' of whole turkey for '+eaters,
  check:short
 }
}
function trip(current,action,slot=0){
 const {s,related}=current
 if(action==='size')return onward(current,'turkey',fromHost(s,slot))
 const i=s.slot
 const host=related.host?make('host',related.host.values):null
 if(action==='cancel')return onward(current,'host',{},false)
 const heads=host?host.heads:s.eaters+s.others
 if(s.eaters>heads||heads>100||host&&host['dish'+i]?.trim().toLowerCase()!=='turkey')throw Error('Check dinner')
 const values={
   ...(!host?{heads,request:'plan'}:{}),
   ['eaters'+i]:s.eaters===heads?0:s.eaters,
   ['left'+i]:s.left,['weight'+i]:action==='bird'?s.weight:0,
   ['recipe'+i]:false,editDish:-1
 }
 return onward(current,'host',values,false)
}

function render(s){
 const {eaters,table,others,left,weight}=s
 const {target,small,short,balance,plan}=estimate(s)
 const seats=table||eaters+others
 const message=`Whole turkey · ${weight?lb(weight)+' on the label. '+balance+'. ':''}Aim for about ${plan}. ${serving(left)} per person, uncooked weight.`
 const count=num(s,'eaters','People eating turkey',1,table||100)
 const label=num({...s,weight:weight||''},'weight','Weight on label (lb)',0.01,500,0.01).replace('required ','placeholder="Optional" ')
 const submit=(action,txt)=>`<button class="${action==='goal'&&weight?'':'primary'}" data-trip="${action}">${txt} →</button>`
 const apply=table?' in my plan':''
 const commitment=weight?submit('bird',table?'Use the '+lb(weight)+' bird'+apply:'Plan for '+seats+' with the '+lb(weight)+' bird'):''
 const goal=submit('goal',table?'Use the '+lb(target)+' target'+apply:weight?'Plan with the '+lb(target)+' target':'Plan sides & seats for '+seats)
 const option=(yes,txt)=>`<button id="choose-${yes}" data-pick="left" value="${yes}" aria-pressed="${left===yes}">${txt}<span>${serving(yes)} each</span></button>`
 const step=(sign,name)=>`<button type="button" id="step-${name}" aria-label="${name}" data-pick="eaters" value="${eaters+sign}" ${eaters+sign<1||eaters+sign>(table||100)?'disabled':''}>${sign===1?'+':'−'}</button>`
 const opening=`<div class="roast">
 <section class="bird-answer">
   <h1>How much turkey <br>per person?</h1>
   <div class="bird-art" aria-hidden="true"><img alt="" src="platter.svg"></div>
   <div aria-live="polite" class="bird-size">
    <p>Whole turkey · raw weight</p>
    <strong>${lb(target)}</strong>
    <span>${eaters} × ${serving(left)} per person</span>
   </div>
   <p class="source">Estimate from <a href="https://extension.illinois.edu/turkey/choosing-your-turkey" target="_blank" rel="noreferrer">Illinois Extension ↗</a></p>
 </section>
 <div class="bird-options">
   <div class="counter">${count}${step(-1,'Fewer')}${step(1,'More')}</div>
   ${table?`<p class="table-count">${table} at your table · ${table>=eaters?(table-eaters)+' skipping turkey':'check how many are eating'}</p>`:''}
   <div class="bird-choice">${option(false,'Dinner only')}${option(true,'Plenty left over')}</div>
   <div class="bird-store"><h2>Will this bird work?</h2>${label}
   <p role="status" class="${short?'short':''}">${balance?balance+'.'+(small?' Aim for '+lb(target)+' total.':''):'Compare the package weight with your target.'}</p></div>
   <div class="bird-out">
   ${table?'':`<h2>Hosting Thanksgiving?</h2>${num(s,'others','Extra guests skipping turkey',0,100-eaters)}`}
   ${commitment}${goal}
   ${table?'<button class="cancel" data-trip="cancel">Back without changing dinner</button>':''}
   </div>
 </div></div>`
 return {opening,headline:lb(target)+' whole turkey',sub:'',caption:'',controls:'',detail:'',art:'',recipient:'Shopping list',message,
 issues:eaters>seats||seats>100?['Check the guest count before using this size.']:[]}
}
Dinner.bird={fields,estimate,portion,trip,fromHost}
register('turkey',{title:'How much turkey per person?',color:'#174e40',paper:'#fbf6e9',defaults,render})
})();
