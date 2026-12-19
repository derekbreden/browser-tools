'use strict';
const {courses,initial,home,menu,groceries,timeline,clock,quantity}=dinner;
let state,view;
const el=id=>document.getElementById(id);
function openPlan(){
  state=initial(location.hash);
  view=state.visit==='yes'?'days':location.hash.includes('beef')?'list':'menu';
  render();
}
function field(key,label,value,max) {
  return '<input type="number" required aria-label="'+label+'" data-key="'+key+'" value="'+value+'" min="1" max="'+max+'">';
}
function task(key,words) {
  return '<label class="item"><input type="checkbox" data-task="'+key+'" '+(state.checked[key]?'checked':'')+'><span>'+words+'</span></label>';
}
function render(){
  el('guests').value=state.guests;
  el('table').value=String(Math.floor(state.table/60)).padStart(2,'0')+':'+String(state.table%60).padStart(2,'0');
  document.body.dataset.page=view;
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  el('courses').innerHTML=courses.map(([course,options],i)=>{
    const names=options.map(d=>d[0]);
    if(i) names.push('Leave off');
    const selected=state.choices[i];
    return `<label class="dish ${!options[selected]?'omitted':''}"><small>${course}</small>
      <span class="pick">${names[selected]}<select aria-label="${course}" data-course="${i}">
        ${names.map((name,j)=>`<option value="${j}" ${j===selected?'selected':''}>${name}</option>`).join('')}
      </select></span></label>`;
  }).join('');
  const list=groceries(state);
  el('list').innerHTML=`<h2>Shopping list</h2>
    <p>Estimates for ${state.guests}. Tap a quantity to adjust it.</p>
    ${['Produce','Meat & dairy','Bakery & pantry'].map((title,i)=>{
      const rows=list.filter(item=>item.group===i);
      return rows.length?`<h3>${title}</h3>`+rows.map(item=>
        `<div class="row">${task(item.check,item.name)}
        <div>${field(item.key,item.name+' quantity',item.amount,999)} ${quantity(item)}</div></div>`
      ).join(''):'';
    }).join('')}
    <button data-view="days" class="next">Plan the days →</button>`;
  const {dishes,earliest,late}=timeline(state);
  const away=state.visit!=='off';
  const possible=state.visit==='maybe';
  const conflict=away&&late;
  const returnTime=clock(home);
  const other=timeline({...state,sequence:!state.sequence});
  const alternative=other.earliest===earliest?'':`<br>${state.sequence?'Overlapping dishes':'One cook in order'} would mean starting at ${clock(other.dishes[0].start)}.`;
  el('days').innerHTML=`<h2>By day</h2>
    <label class="visit">Family visit
      <select id="visit">${[['off','None'],['maybe','Maybe · back at '+returnTime],['yes','Yes · back at '+returnTime]].map(([value,label])=>
        `<option value="${value}" ${value===state.visit?'selected':''}>${label}</option>`).join('')}</select>
    </label>
    ${away?`<div class="notice"><b>${possible?'Either way':'Before you go'}, set the table on Christmas Eve.</b>
      ${conflict?`<br>${dishes[0].name} starts ${late} min before you’d be back.${alternative}
      ${earliest<=1320?`<button id="later">Move dinner to ${clock(earliest)}</button>`:'Review your timing below.'}`:
      `<br>${late===0&&dishes[0].start===home?'Start as soon as you get home.':(dishes[0].start-home)+' min to spare after you get home.'}${alternative}`}
    </div>`:''}
    <h3>Dec 23 · Shopping</h3>
    <div class="row">${task(dinner.pantry(state),'Check the pantry and shop')}<button data-view="list">List →</button></div>
    <h3>Dec 24 · Christmas Eve</h3>
    ${task('set'+state.guests,'Set out '+state.guests+' plates, napkins and glasses.')}
    ${task('serve'+state.choices.join(''),'Match each dish to a serving plate or bowl.')}
    <h3>Dec 25 · Christmas Day</h3>
    <label class="visit">Your timing
      <select id="sequence">
        <option value="solo" ${state.sequence?'selected':''}>One cook · in order</option>
        <option value="parallel" ${!state.sequence?'selected':''}>Overlap dishes</option>
      </select>
    </label>
    <p>Edit the minutes to match your own plans.</p>
    ${dishes.map(d=>`<div class="row ${away&&d.start<home?'early':''}"><time>${clock(d.start)}</time><span>${d.name}</span>
      <div>${field(d.name,d.name+' minutes',d.duration,360)} min</div></div>`).join('')}
    <div class="row"><time>${clock(state.table-state.serve)}</time>Serve<div>${field('serve','Serving minutes',state.serve,120)} min</div></div>
    <div class="row serve"><time>${clock(state.table)}</time>Dinner for ${state.guests}</div>`;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b) return;
  if(b.dataset.view){view=b.dataset.view;render();window.scrollTo(0,0);}
  if(b.id==='later'){state.table=timeline(state).earliest;render();}
});
document.addEventListener('change',e=>{
  const t=e.target,d=t.dataset;
  if(!t.validity.valid){render();return;}
  if(d.task){state.checked[d.task]=t.checked;return;}
  if(t.id==='guests')state.guests=Number(t.value);
  if(t.id==='table')state.table=t.valueAsNumber/60000;
  if(t.id==='visit')state.visit=t.value;
  if(d.course)state.choices[d.course]=Number(t.value);
  if(t.id==='sequence')state.sequence=t.value==='solo';
  if(d.key==='serve')state.serve=Number(t.value);
  else if(d.key)(d.key.includes('|')?state.quantities:state.minutes)[d.key]=Number(t.value);
  const target=t.id?'#'+t.id:d.key?'[data-key="'+d.key+'"]':'[data-course="'+d.course+'"]';
  render();
  if(t.tagName==='SELECT')document.querySelector(target)?.focus({preventScroll:true});
});
window.addEventListener('hashchange',openPlan);
openPlan();
