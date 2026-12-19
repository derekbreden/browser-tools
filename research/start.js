(function(){
const $=id=>document.getElementById(id)
const families={
 dinner:{terms:dinnerSearches,ads:dinnerAds,name:'Dinner',brand:'At the Table',study:'2026-12-18-2157'},
 curtains:{terms:curtainSearches,ads:curtainAds,name:'Curtains',brand:'At the Window',study:'2026-12-18-1948'},
 album:{terms:albumSearches,ads:albumAds,name:'Family photos',brand:'At the Album',study:'2026-12-19-0158'}
}
const glass='<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'
const close='<form method="dialog"><button>Close</button></form>'
function show(){
 const [key,id,stage,size]=location.hash.slice(1).split('/')
 const type=Object.hasOwn(families,key)?key:'dinner'
 const {terms,ads,name,brand,study}=families[type]
 const ids=Object.keys(ads)
 const page=$('route'),bar=$('toolbar')
 const i=ids.indexOf(id)
 const landing=stage==='page',phone=size==='phone'
 const path='#'+type+'/'+id
 const next=ids[(i+1)%ids.length]
 const frameSrc=(type==='album'?'album/folio.html#':type+'/index.html#')+id
 const crumb=`<a href="#${type}" class="home">← ${name} searches</a>`
 const end=`<a class="next" href="#${type}/${next}">Next search →</a>`
 document.body.className=i<0?'directory':landing?'landing':'preview'
 $('audit').close()
 document.title=(i<0?name+' searches':terms[id])+' · Field notes'
 if(i<0){
   bar.innerHTML=`<a href="index.html#discoveries/${study}" class="home">← Field notes</a><span>Search study</span><button id="info">About this test</button>`
   page.innerHTML=`<h1>Start with a search</h1><p>Pick the words you’d type. Read the proposed ad and click its headline to try the page.</p>
    <nav>${Object.entries(families).map(([k,v])=>`<a href="#${k}" aria-current="${k===type}">${v.name} <small>${Object.keys(v.terms).length}</small></a>`).join('')}</nav>
    <div class="queries">${ids.map(k=>`<a class="query" href="#${type}/${k}">${glass}<span>${terms[k]}</span><span>↗</span></a>`).join('')}</div>
    <footer><a href="${type}/review.html#comparisons">Compare ${type==='dinner'?'dinner plans':type==='album'?'four photo designs':'curtain tools'} →</a>
    ${type==='dinner'?'<a href="dinner/review.html#oven">Guest request · Can I use your oven? →</a>':type==='album'?'<a href="index.html#job/album-replies">Try the two-album case →</a>':'<a href="atelier/index.html">Try three measuring designs →</a>'}</footer>`
   $('info').onclick=()=>{
    $('audit').innerHTML=`${close}<h2 id="audit-title">How to try it</h2><p>These phrases come from the search archive. The sponsored results are our proposed copy, shown locally on placeholder domains. No ads are running.</p><p>Read the promise. Before scrolling, see if you can point to what you came for. Try one change. Open “Review” afterward to see what we checked.</p><a href="index.html#discoveries/${study}">See the underlying study →</a>`
    $('audit').showModal()
   }
 }else if(!landing){
   const [headline,description,url]=ads[id]
   const host=brand.replaceAll(' ','').toLowerCase()+'.example'
   bar.innerHTML=`${crumb}<span>Ad preview · ${i+1} of ${ids.length}</span>${end}`
   page.innerHTML=`<div class="search">${glass}<h1>${terms[id]}</h1></div>
   <article class="ad"><strong>Sponsored</strong>
    <div class="advertiser"><div class="icon" aria-hidden="true">${brand.split(' ').at(-1)[0]}</div><div>${brand}<small>${host} › ${url.replaceAll('/',' › ')}</small></div></div>
    <a class="headline" href="${path}/page">${headline}</a><p>${description}</p>
   </article>
   <div class="devices"><span>Open the ad in</span><button data-view="full" aria-pressed="true">This window</button><button data-view="phone" aria-pressed="false">Phone</button></div>
   <div class="fine">Design preview · No live ad or paid click</div>`
   const buttons=page.querySelectorAll('[data-view]')
   buttons.forEach(b=>b.onclick=()=>{
    buttons.forEach(other=>other.setAttribute('aria-pressed',String(other===b)))
    page.querySelector('.headline').href=path+'/page'+(b.dataset.view==='phone'?'/phone':'')
   })
 }else{
   bar.innerHTML=`<a class="home" href="${path}">← Ad</a><a class="label" href="#${type}">${terms[id]}</a><button id="check">Review</button><button id="device" aria-pressed="${phone}">${phone?'Full width':'Phone'}</button><a class="pop" href="${frameSrc}" target="_blank" rel="noopener" aria-label="Open landing page in new tab" title="Open landing page in new tab">↗</a>${end}`
   page.className=phone?'phone':''
   page.innerHTML=`<iframe title="${terms[id]}" src="${frameSrc}"></iframe>`
   $('device').onclick=()=>{
    const on=page.classList.toggle('phone')
    history.replaceState(null,'',path+'/page'+(on?'/phone':''))
    $('device').textContent=on?'Full width':'Phone'
    $('device').setAttribute('aria-pressed',String(on))
   }
   $('check').onclick=()=>{
    $('audit').innerHTML=`${close}<div class="eyebrow">Search ${i+1} of ${ids.length} · ${name}</div><h2 id="audit-title">${terms[id]}</h2>
    <div class="promise"><strong>${ads[id][0]}</strong><p>${ads[id][1]}</p></div><p>${ads[id][3]}</p>
    <a href="${type}/review.html#${id.split('-')[0]}">Changed job, drafts and return visit →</a>
    <a href="#${type}">All ${ids.length} searches →</a>`
    $('audit').showModal()
   }
 }
 if(!landing||i<0)page.className=''
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',show)
show()
})();
