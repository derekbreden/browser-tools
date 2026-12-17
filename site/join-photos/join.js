'use strict';
const $ = id => document.getElementById(id);
const canvas = $('result');
let images = [], vertical = false, demo = false, busy = false, moving;
let png = null, pixels = 0;
const maxPixels = 48000000;
const maxSide = 16384;
const format = n => n.toLocaleString('en-US');
const free = image => image.bitmap.close?.();

function bitmapCanvas(width, height) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  return surface;
}

function paint() {
  $('error').textContent = $('status').textContent = '';
  png = null;
  const empty = images.length === 0;
  $('empty').hidden = !empty;
  $('editor').hidden = $('save').hidden = empty;
  $('badge').hidden = !demo;
  $('intro').textContent = empty ? 'Side by side or top to bottom. Keep every edge.' :
    demo ? 'Try stacking the two halves, or drop your own photos to replace them.' : 'Drop or paste more photos anywhere.';
  if (empty && vertical) $('intro').textContent = 'Stack more photos or switch back to side by side.';
  $('more').textContent = demo ? 'Choose my photos' : '+ Add photos';
  $('copy').disabled = $('download').disabled = true;
  canvas.width = canvas.height = 0;
  $('dims').textContent = $('scale').textContent = '';
  if (empty) return;
  const fit = $('size').value === 'fit';
  $('align').disabled = fit;
  const gap = Math.floor(Number($('gap').value));
  if (!$('gap').validity.valid || gap < 0 || gap > 500) {
    $('error').textContent = 'Choose a gap between 0 and 500 whole pixels.';
    return;
  }
  const sizes = images.map(({bitmap:b}) => vertical ? [b.height,b.width] : [b.width,b.height]);
  const cross = (fit ? Math.min : Math.max)(...sizes.map(s => s[1]));
  const lengths = sizes.map(([length, depth]) => fit ? Math.max(1,Math.round(length * cross / depth)) : length);
  const along = lengths.reduce((a,b) => a+b, gap*(images.length-1));
  const [w,h] = vertical ? [cross,along] : [along,cross];
  $('dims').textContent = format(w)+' × '+format(h)+' px';
  if (w*h > maxPixels || Math.max(w,h) > maxSide) {
    $('error').textContent = 'This layout is too large. Try matching sizes, switching direction or removing a photo. Limit 48 megapixels and 16,384 px per side.';
    return;
  }
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  if ($('fill').value) {
    ctx.fillStyle = $('fill').value;
    ctx.fillRect(0,0,w,h);
  }
  let start = 0;
  const anchor = {start:0,center:0.5,end:1}[$('align').value];
  images.forEach(({bitmap},i) => {
    const depth = fit ? cross : sizes[i][1];
    const offset = Math.round((cross-depth)*anchor);
    if (vertical) ctx.drawImage(bitmap,offset,start,depth,lengths[i]);
    else ctx.drawImage(bitmap,start,offset,lengths[i],depth);
    start += lengths[i]+gap;
  });
  $('scale').textContent = (fit ? 'Matched to the smallest photo' : 'Original pixels')+' · PNG';
  $('copy').disabled = $('download').disabled = false;
}

function layout(stack) {
  vertical = stack;
  $('across').setAttribute('aria-pressed',String(!stack));
  $('down').setAttribute('aria-pressed',String(stack));
  $('match').textContent = stack ? 'Match widths' : 'Match heights';
  $('align').options[0].text = stack ? 'Left' : 'Top';
  $('align').options[2].text = stack ? 'Right' : 'Bottom';
  paint();
}

function reorder(from,to) {
  if (busy || from === to || !images[from] || !images[to]) return;
  images.splice(to,0,images.splice(from,1)[0]);
  refresh();
  $('order').children[to]?.focus();
}

function refresh() {
  const list = $('order');
  list.replaceChildren();
  images.forEach(({bitmap,name}, i) => {
    const li = document.createElement('li');
    li.tabIndex = -1;
    li.draggable = true;
    li.ondragstart = e => { moving = i; e.dataTransfer.setData('text/plain',String(i)); };
    li.ondragover = e => {
      if (moving === undefined) return;
      e.preventDefault();
      li.classList.add('over');
    };
    li.ondragleave = () => li.classList.remove('over');
    li.ondrop = e => {
      li.classList.remove('over');
      if (moving === undefined) return;
      e.preventDefault();
      reorder(moving,i);
      moving = undefined;
    };
    li.ondragend = () => { moving = undefined; };
    const scale = Math.min(128/bitmap.width,124/bitmap.height,1);
    const thumb = bitmapCanvas(Math.max(1,Math.round(bitmap.width*scale)),Math.max(1,Math.round(bitmap.height*scale)));
    thumb.getContext('2d').drawImage(bitmap,0,0,thumb.width,thumb.height);
    const title = document.createElement('strong');
    title.textContent = (i+1)+'. '+name;
    title.title = name+' · '+bitmap.width+' × '+bitmap.height;
    const buttons = document.createElement('div');
    buttons.className = 'buttons';
    function add(symbol,label,disabled,handler) {
      const b = document.createElement('button');
      b.textContent = symbol;
      b.title = label+' '+name;
      b.setAttribute('aria-label',b.title);
      b.disabled = disabled;
      b.onclick = handler;
      buttons.append(b);
    }
    add('←','Move earlier',i===0,()=>reorder(i,i-1));
    add('→','Move later',i===images.length-1,()=>reorder(i,i+1));
    add('×','Remove',false,()=>{
      if (busy) return;
      const [item] = images.splice(i,1);
      pixels -= item.bitmap.width*item.bitmap.height;
      free(item);
      if (!images.length) demo = false;
      refresh();
    });
    li.append(thumb,title,buttons);
    list.append(li);
  });
  paint();
}

async function load(files) {
  if (!files.length || busy) return;
  const next = [];
  busy = true;
  $('status').textContent = 'Reading photos…';
  let count = demo ? 0 : pixels;
  try {
    if ((demo ? 0 : images.length) + files.length > 100) throw Error('Use up to 100 photos at a time.');
    for (const f of files) {
      if (!/^image\/(jpeg|png|webp|avif|bmp|gif)$/i.test(f.type)) throw Error('Choose a PNG, JPEG, WebP, AVIF, BMP or GIF. Could not open “'+f.name+'”.');
      let bitmap;
      try { bitmap = await createImageBitmap(f); }
      catch { throw Error('Could not open “'+f.name+'”. Try saving it as a PNG or JPEG.'); }
      next.push({bitmap,name:f.name || 'Pasted image'});
      count += bitmap.width*bitmap.height;
      if (count > maxPixels) throw Error('Those originals exceed 48 megapixels together. Try fewer or smaller photos.');
    }
    images = demo ? next : images.concat(next);
    demo = false;
    pixels = count;
    refresh();
  } catch (e) {
    if (!images.includes(next[0])) next.forEach(free);
    $('error').textContent = e.message+' No photos were added.';
  } finally { busy = false; $('status').textContent = ''; }
}

$('example').onclick = async () => {
  if (busy) return;
  busy = true;
  try {
    const sample = new Image();
    sample.src = coast;
    await sample.decode();
    images = [0,600].map((x,i)=>{
      const bitmap = bitmapCanvas(i ? 300 : 600,420);
      bitmap.getContext('2d').drawImage(sample,-x,0);
      return {bitmap,name:i?'Lighthouse.png':'Sailboat.png'};
    });
    demo = true;
    pixels = 900*420;
    refresh();
  } catch { $('error').textContent = 'The sample could not load. You can still choose your photos.'; }
  finally { busy = false; }
};
$('choose').onclick = $('more').onclick = () => $('files').click();
$('files').onchange = e => { load(Array.from(e.target.files)); e.target.value = ''; };
$('reset').onclick = () => {
  if (busy) return;
  images.forEach(free);
  images = [];
  $('gap').value = '0';
  for (const id of ['align','size','fill']) $(id).selectedIndex = 0;
  layout(false);
  pixels = 0;
  demo = false;
  refresh();
};
$('down').onclick = ()=>layout(true);
$('across').onclick = ()=>layout(false);
for (const id of ['size','align','gap','fill']) $(id).oninput = paint;
document.addEventListener('paste',e=>{
  const files = Array.from(e.clipboardData.files);
  if (files.length) { e.preventDefault(); load(files); }
});
window.addEventListener('dragover',e=>{
  e.preventDefault();
  if (e.dataTransfer.types.includes('Files')) document.body.classList.add('dragging');
});
window.addEventListener('dragleave',e=>{ if (!e.relatedTarget) document.body.classList.remove('dragging'); });
window.addEventListener('drop',e=>{
  e.preventDefault();
  document.body.classList.remove('dragging');
  if (e.dataTransfer.files.length) load(Array.from(e.dataTransfer.files));
});

function encode() {
  if (!png) png = new Promise((resolve,reject)=>canvas.toBlob(b=>b ? resolve(b) : reject(new Error('This browser cannot encode that size.')),'image/png'));
  return png;
}
$('download').onclick = async () => {
  if (busy) return;
  try {
    const a = document.createElement('a');
    a.download = 'joined.png';
    a.href = URL.createObjectURL(await encode());
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    $('status').textContent = 'PNG ready. You can keep editing or start over.';
  } catch { png=null; $('error').textContent='The browser could not save this size. Try a smaller layout.'; }
};
$('copy').onclick = async () => {
  if (busy) return;
  try {
    await navigator.clipboard.write([new ClipboardItem({'image/png':encode()})]);
    $('status').textContent='Copied the full-size PNG.';
  } catch { $('error').textContent='The browser blocked copying. Use Download PNG to keep the full-size result.'; }
};
