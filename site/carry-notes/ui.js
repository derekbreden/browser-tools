'use strict';
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const clean = value => value.trim().toLowerCase();
const inputs = {old:null, fresh:null};
const sources = ['old','fresh'];
const mapping = ['oldKey','newKey','note'];
let result, review = false, page = 0, generation = 0;
const pageSize = 50;
const sampleOld = [
  ['Order ID','Item','Notes'],
  ['0011','Posters','Confirm the paper weight'],
  ['0012','Postcards','Collect Tuesday'],
  ['0013','Frames','Ask Sam about the finish'],
  ['0014','Albums','Save the original proof'],
  ['0015','Signs','Use the side entrance']
];
const sampleNew = [
  ['Order ID','Item','Status','Notes'],
  ['0012','Postcards','Printed',''],
  ['0015','Signs','Packing',''],
  ['0016','Invitations','New order',''],
  ['0013','Frames','Approved','Black walnut confirmed'],
  ['0011','Posters','On hold','']
];

function reset() {
  generation++;
  for (const id of sources) {
    inputs[id] = null;
    const card = $(id);
    card.querySelector('textarea').value = '';
    card.querySelector('.problem').textContent = '';
    updateCard(id);
  }
  $('sample').hidden = true;
  update();
}

function updateCard(id) {
  const card = $(id), data = inputs[id], filled = Boolean(data);
  card.classList.toggle('loaded',filled);
  card.querySelector('.entry').hidden = filled;
  card.querySelector('.remove').hidden = card.querySelector('.ready').hidden = !filled;
  const ready = card.querySelector('.ready');
  ready.textContent = filled ? data.name+' · '+fmt(data.table.length-1)+' rows · '+fmt(data.table[0].length)+' columns' : '';
  ready.title = ready.textContent;
  const hasText = Boolean(card.querySelector('textarea').value.trim());
  card.querySelector('.use').hidden = !hasText;
  card.querySelector('.hintfile').hidden = hasText;
}

function selectOptions(id, headers, guess) {
  const menu = $(id);
  menu.replaceChildren(new Option('Choose column…',''));
  headers.forEach((name,i)=>menu.add(new Option(name,String(i))));
  menu.value = guess<0 ? '' : String(guess);
}

function update() {
  $('error').textContent = $('status').textContent = '';
  const ready = inputs.old && inputs.fresh;
  $('example').hidden = Boolean(inputs.old || inputs.fresh);
  $('clear').hidden = !$('example').hidden;
  $('mapping').hidden = !ready;
  $('suggestion').hidden = Boolean(ready);
  result = null;
  $('result').hidden = true;
  $('preview').replaceChildren();
  for (const id of mapping) $(id).replaceChildren();
  if (!ready) return;
  const left = inputs.old.table[0], right = inputs.fresh.table[0];
  function one(headers, fn) {
    const matches = headers.map(clean).map((s,i)=>fn(s)?i:-1).filter(i=>i>=0);
    return matches.length===1 ? matches[0] : -1;
  }
  const oldKey = one(left, s=>/(^|[ _-])(id|sku|ticket|key|isbn|email|reference|order number|invoice number)$/.test(s));
  const newKey = oldKey<0 ? -1 : one(right,s=>s===clean(left[oldKey]));
  const note = one(left,s=>/(^|[ _-])(notes?|comments?|remarks?)$/.test(s));
  selectOptions('oldKey',left,oldKey);
  selectOptions('newKey',right,newKey);
  selectOptions('note',left,note);
  calculate();
}

function calculate() {
  $('result').hidden = true;
  result = null;
  $('error').textContent = $('status').textContent = '';
  if (mapping.some(id=>$(id).value==='')) {
    $('status').textContent = 'Choose the columns above to preview the updated report.';
    return;
  }
  const [a,b,n] = mapping.map(id=>Number($(id).value));
  try {
    result = Carry.merge(inputs.old.table,inputs.fresh.table,a,b,n);
    result.target = result.rows[0].findIndex(h=>clean(h)===clean(inputs.old.table[0][n]));
    const {carried,added,missing,blanks,conflicts,duplicates} = result.summary;
    const total = result.issues.length-1;
    $('headline').textContent = fmt(carried)+(carried===1?' note carried':' notes carried');
    const count = (n,label)=>fmt(n)+' '+label+(n===1?'':'s');
    $('summary').textContent = [count(added,'new ID'),count(missing,'missing ID'),
      conflicts && count(conflicts,'note conflict'), duplicates && fmt(duplicates)+' rows with repeated IDs',
      blanks && count(blanks,'blank ID')].filter(Boolean).join(' · ');
    $('updated').textContent = 'Updated · '+fmt(result.rows.length-1);
    $('review').hidden = !total;
    $('review').textContent = 'Review · '+fmt(total);
    $('how').textContent = total ?
      'The Excel file includes both sheets. Open Review for skipped rows and conflicting notes. The fresh report’s existing notes stay in place.' :
      'The Excel file keeps IDs and values as text. You can drop it here next week.';
    $('result').hidden = false;
    show(false);
  } catch (e) { $('error').textContent = e.message; }
}

function show(isReview,which=0) {
  page = which;
  review = isReview;
  const table = review ? result.issues : result.rows;
  const element = $('preview');
  $('updated').setAttribute('aria-pressed',String(!review));
  $('review').setAttribute('aria-pressed',String(review));
  $('csv').textContent = review ? 'Review CSV ↓' : 'CSV ↓';
  $('previewhint').textContent = review ? 'Row numbers include the header. Missing IDs and duplicates are listed separately.' :
    result.summary.carried ? 'Green cells came from your earlier report.' : 'No notes were added. Check your ID match and notes column.';
  const last = Math.min(page+pageSize,table.length-1);
  element.replaceChildren();
  function draw(i,section) {
    const tr = section.insertRow();
    table[i].forEach((value,j)=>{
      const cell = document.createElement(i ? 'td' : 'th');
      cell.textContent = value;
      if (i && review && j===0) cell.className = 'reason';
      if (i && !review && j===result.target && value && !inputs.fresh.table[i][j]) cell.className = 'newnote';
      tr.append(cell);
    });
  }
  draw(0,element.createTHead());
  const body = element.createTBody();
  for(let i=page+1; i<=last; i++) draw(i,body);
  element.parentNode.scrollTo(0,0);
  $('pages').hidden = table.length<=pageSize+1;
  $('prev').disabled = !page;
  $('next').disabled = last===table.length-1;
  $('range').textContent = fmt(page+1)+'–'+fmt(last)+' of '+fmt(table.length-1);
}
$('prev').onclick = ()=>show(review,page-pageSize);
$('next').onclick = ()=>show(review,page+pageSize);
$('review').onclick = ()=>show(true);
$('updated').onclick = ()=>show(false);
for(const id of mapping) $(id).onchange = calculate;
$('clear').onclick = reset;
$('example').onclick = ()=>{
  reset();
  $('sample').hidden = false;
  inputs.old = {table:sampleOld,name:'Last week'};
  inputs.fresh = {table:sampleNew,name:'This week'};
  sources.forEach(updateCard);
  update();
};

const maxBytes = 16000000;
function accept(id,table,name) {
  if (table.length<2) throw Error('Add a header and at least one data row.');
  if (id==='old' && table[0].length<2) throw Error('Include an ID column and a separate notes column.');
  if (table[0].length>512) throw Error('Use up to 512 columns. Try copying the few columns you need.');
  if (table.length>200001 || table.length*table[0].length>1000000) throw Error('Use a smaller report, up to 200,000 rows and one million cells.');
  if (!$('sample').hidden) reset();
  inputs[id] = {table,name};
  const card = $(id);
  card.querySelector('textarea').value = '';
  card.querySelector('.problem').textContent = '';
  updateCard(id);
  update();
}
function parseText(text) {
  if (text.length>maxBytes) throw Error('Use up to 16 MB of text per report.');
  return Carry.parse(text);
}
for(const id of sources) {
  const card = $(id), text = card.querySelector('textarea'), picker = card.querySelector('input');
  const problem = card.querySelector('.problem');
  let serial = 0;
  async function load(files) {
    if (!$('sample').hidden) reset();
    if (inputs[id]) {
      inputs[id] = null;
      updateCard(id);
      update();
    }
    if (files.length!==1) { problem.textContent = 'Give each side one file.'; return; }
    const file = files[0], token = ++serial, epoch = generation;
    problem.textContent = 'Reading…';
    try {
      let table;
      if (/\.xlsx$/i.test(file.name)) table = await readUpdated(file);
      else {
        if (/\.(xls|xlsm|numbers|ods)$/i.test(file.name)) throw Error('Paste the cells from your spreadsheet, or export it as CSV.');
        if (file.size>maxBytes) throw Error('Choose a CSV or TSV up to 16 MB.');
        const bytes = await file.arrayBuffer();
        let decoded;
        try { decoded = new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
        catch { throw Error('Save your CSV as UTF-8 to keep special characters, or paste the cells.'); }
        table = parseText(decoded);
      }
      if (serial===token && epoch===generation) accept(id,table,file.name);
    } catch (e) { if (serial===token && epoch===generation) problem.textContent = e.message; }
  }
  card.querySelector('.choose').onclick = ()=>picker.click();
  picker.onchange = ()=>{ if (picker.files.length) load(Array.from(picker.files)); picker.value=''; };
  card.querySelector('.remove').onclick = ()=>{
    if (!$('sample').hidden) { reset(); return; }
    serial++;
    inputs[id] = null;
    problem.textContent = '';
    updateCard(id);
    update();
    text.focus();
  };
  function apply() {
    serial++;
    try { accept(id,parseText(text.value),'Pasted cells'); }
    catch (e) { problem.textContent = e.message; }
  }
  text.oninput = e=>{
    problem.textContent = '';
    updateCard(id);
    if (e.inputType==='insertFromPaste' && /[\r\n]/.test(text.value)) apply();
  };
  card.querySelector('.use').onclick = apply;
  card.ondragover = e=>{ if (e.dataTransfer.types.includes('Files')) {e.preventDefault();card.classList.add('over');} };
  card.ondragleave = e=>{ if (!card.contains(e.relatedTarget)) card.classList.remove('over'); };
  card.ondrop = e=>{
    card.classList.remove('over');
    if (e.dataTransfer.files.length) { e.preventDefault(); load(Array.from(e.dataTransfer.files)); }
  };
}
window.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
window.addEventListener('drop',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});

function download(blob,name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('workbook').onclick = ()=>{
  $('error').textContent = '';
  try { download(notesWorkbook(result.rows,result.issues),'updated.xlsx'); }
  catch (e) { $('error').textContent = e.message; }
};
function getTable() {
  const table = review ? result.issues : result.rows;
  if (Carry.hasFormula(table) && !window.confirm('Some cells could run as formulas in a spreadsheet. Download Excel keeps them as plain text. Continue with the original values only if you trust this data.')) return null;
  return table;
}
$('csv').onclick = ()=>{
  const table = getTable();
  if (table) download(new Blob(['\uFEFF',Carry.encode(table)],{type:'text/csv;charset=utf-8'}),review?'review.csv':'updated.csv');
};
$('copy').onclick = async ()=>{
  const table = getTable();
  if (!table) return;
  try {
    await navigator.clipboard.writeText(Carry.encode(table,'\t'));
    $('status').textContent = 'Copied '+fmt(table.length-1)+' rows with their headers.';
  } catch { $('status').textContent = 'Clipboard access was blocked. Download the table instead.'; }
};
reset();
