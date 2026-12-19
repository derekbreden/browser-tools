'use strict'
const drawEditor=show
show=function(index,selected){
  drawEditor(index,selected)
  const s=shot(), m=target()
  $('quick').replaceChildren()
  for(const [i,entry] of Array.from($('key').children).entries()){
    const row=element('div','')
    entry.replaceWith(row)
    const ask=button('Preview '+pinText(i)+' question',()=>askRelative(i))
    ask.className='ask'
    row.append(entry,ask)
  }
  if(m&&route==='photos')$('quick').append(button('Preview '+s.place+' with labels',()=> $('record').click()))
  if(m&&route==='pictures')$('quick').append(button('Preview a question without names',()=>askRelative(selected)))
  $('mark').hidden=!s.marks.length
  if(!m)return
  $('question').textContent='Question for '+pinText(selected)+' · PNG'
  $('question').onclick=()=>askRelative(selected)
  $('scope').textContent='The PNG keeps sources and guesses. The question leaves them out. Keep the editable file to make corrections.'
  $('name').placeholder=m.notes.length?'Another name?':'Add a name'
  for(const [i,remove] of Array.from($('accounts').querySelectorAll('button[aria-label]')).entries()){
    const note=m.notes[i]
    if(!note)continue
    const edit=button('Edit',()=>{
      const form=$('correction')
      form.querySelector('h2').textContent='Edit '+code()
      form.elements.personName.value=note.name
      form.elements.from.value=note.source
      form.elements.guess.checked=note.maybe
      form.onsubmit=e=>{
        e.preventDefault()
        const name=form.elements.personName.value.trim()
        if(!name){form.elements.personName.focus();return}
        m.notes[i]={name,source:form.elements.from.value.trim(),maybe:form.elements.guess.checked}
        form.closest('dialog').close()
        show(index,selected)
      }
      form.closest('dialog').showModal()
      form.elements.personName.select()
    })
    edit.setAttribute('aria-label','Edit '+line(note))
    remove.before(edit)
  }
}
const modal=document.querySelector('dialog')
$('record').onclick=()=>{$('crop').hidden=true;exportCard(false)}
async function askRelative(i){
  const s=shot(),mark=s.marks[i],ref=code(i),number=pinText(i), image=$('image')
  try{await image.decode()}catch{status('The picture is unavailable. Try opening it again.');return}
  if(s!==shot()||s.marks[i]!==mark)return
  const canvas=document.createElement('canvas')
  canvas.width=1200
  canvas.height=920
  const c=canvas.getContext('2d')
  const w=image.naturalWidth,h=image.naturalHeight
  const question='Who is '+(s.id==='U'?'number ':'')+number+'?'
  const answer='Please reply with '+ref+' and a name or clue.'
  const context=s.id==='U'?'Photo '+s.ref:s.place
  const pad=40
  function centerText(t,x,y,font,max){
    c.font=font;c.textAlign='center';c.fillText(t,x,y,max)
  }
  function draw(){
    const detail=$('detail').checked
    $('offset').disabled=!detail
    c.fillStyle='#fdf6df';c.fillRect(0,0,1200,920)
    const sx=detail?635:pad,sw=1200-sx-pad
    const scale=Math.min(sw/w,(detail?465:655)/h)
    const left=sx+(sw-w*scale)/2,top=pad+((detail?465:655)-h*scale)/2
    c.drawImage(image,left,top,w*scale,h*scale)
    if(detail){
      const side=Math.min(w,h)*.61
      const x=Math.max(0,Math.min(w-side,mark.x*w-side/2))
      const y=Math.max(0,Math.min(h-side,(mark.y-.27+Number($('offset').value)/100)*h-side/2))
      c.drawImage(image,x,y,side,side,pad,76,565,565)
      c.fillStyle='#173c49'
      centerText(context,sx+sw/2,592,'italic 56px Georgia',sw)
      centerText(mark.clue||'No. '+number,sx+sw/2,647,'35px Georgia',sw)
    }
    const a=left+mark.x*w*scale,b=top+mark.y*h*scale
    const radius=Math.min(38,Math.max(17,Math.min(w,h)*scale*.075))
    c.beginPath();c.arc(a,b,radius,0,2*Math.PI);c.fillStyle='#9f331a';c.fill()
    c.strokeStyle='#fffbeb';c.lineWidth=4;c.stroke()
    c.fillStyle='#fffbeb'
    centerText(number,a,b+radius*.29,'bold '+radius*.8+'px system-ui',radius*1.6)
    c.fillStyle='#173c49'
    centerText(question,600,778,'bold 64px Georgia',1100)
    centerText(answer,600,851,'42px Georgia',1100)
    for(let i=0;i<1200;i+=44){
      c.fillStyle=i%88?'#a1412b':'#19495a'
      c.fillRect(i,902,26,18)
    }
  }
  $('crop').hidden=false
  $('offset').value='0'
  $('detail').checked=s.id!=='U'
  $('offset').oninput=$('detail').onchange=draw
  draw()
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',context+'. '+question+' '+answer)
  $('title').textContent='Question about '+ref
  $('preview').replaceChildren(canvas)
  $('included').textContent='Check the face, then download and share the picture. The whole scene stays visible. Added names and sources stay private.'
  $('download').onclick=()=>canvas.toBlob(blob=>blob?save('ask-'+ref+'.png',blob):status('Couldn’t save the image.'))
  $('close').onclick=()=>modal.close()
  if(!modal.open)modal.showModal()
}
show(current,person)
