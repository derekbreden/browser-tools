const coast = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 420" width="900" height="420">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#f8ae73"/><stop offset="1" stop-color="#ffebae"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#56aca1"/><stop offset="1" stop-color="#10535e"/></linearGradient>
<path id="pine" d="M0 -130 -14 -89 -9 -89 -23 -69 -14 -69 -32 -38 -19 -38 -42 -9 -6 -16 -6 18 5 18 5 -16 38 -12 22 -38 30 -38 12 -71 21 -71 8 -93 14 -93Z"/>
</defs>
<path fill="url(#sky)" d="M0 0H900V240H0Z"/>
<circle cx="291" cy="132" r="77" fill="#fff5c4"/>
<g fill="#fff2c2" opacity=".77"><path d="M0 107h199l-56-5-35-9-48 7-49-1zM364 137h155l-27-6-33 1-29-6zM619 69h215l-68-9-19 3-45-8zM150 74h96l-22-5-23 2-19-5z"/></g>
<path d="M0 146l68-14 50 12 36 26 66 8 41 19 81-10 27-12 37 1 92-45 34 7 47-20 41 25 87 21 50-7 72-47 71-11v141H0z" fill="#cc7757"/>
<path d="M0 126l96 46 73 9 38 20 98 11 106-16 69-28 38 7 45-16 44 23 83-11 88-17 122-26v114H0Z" fill="#75696b"/>
<path fill="url(#sea)" d="M0 223H900V420H0Z"/>
<g fill="#ffe0a4"><path d="M148 223h293l-130 8 84 5-163 2 42 4-61 3 106 1-49 8 83 5-100 4 17-5-72-4 37-4-119-5 67-9-111-4zM218 271l112-5-26 8 44 4-92 2 50 8-136-11zM220 304l96-10 1 6-53 4 79 4zM232 320l69-2-25 6z"/></g>
<g fill="#163f49"><path d="M0 139l66 44 25-1 53 34 34 12-178 5zM900 88l-38 34-64 25-22 36-89 12-108 35 321 8Z"/></g>
<g fill="#12404a"><use href="#pine" transform="translate(849 170)scale(.72)"/><use href="#pine" transform="translate(817 173)scale(.51)"/><use href="#pine" transform="translate(793 177)scale(.31)"/><use href="#pine" transform="translate(876 146)scale(.92)"/></g>
<path fill="#f7ebc3" d="M695 106h28l11 111h-52z"/><path fill="#dd502d" d="M691 141h35l3 24h-41zM689 84h39v23h-39z"/><path fill="#123a40" d="M685 81l23-17 24 17zM682 104h52v6h-52zM703 184h9v32h-9z"/><path fill="#ffe77b" d="M694 88h12v12h-12zm17 0h12v12h-12z"/>
<path d="M730 182h48v35h-48" fill="#ffe3ab"/><path d="M724 186l12-15h35l13 15" fill="#da532d"/>
<path d="M900 180l-98 34-62-4-38 7-26-3-81 27-63 6-36 9h404Z" fill="#11383c"/>
<path d="M423 281h70l-16 14h-40zM455 213v67" fill="#0f3f47" stroke="#0f3f47" stroke-width="3"/><path d="M450 217l-24 54h24zM461 232v39h24z" fill="#fff1c2"/>
<path d="M322 346l103-7 101 3-87 5zm-4 33 231-15 47 6zm141-61 112-9 42 7zM62 262l101-4-40 6zm498 12 223-7-147 10z" fill="#97cec0"/>
<path d="M0 244l58 26 48 7 38 45 46 4 50 41 60 18 73 35H0ZM900 279l-49 33-85 29-26 37-67-5-114 47h341Z" fill="#165052"/>
<g fill="#0a3439"><path d="M0 260l99 68 103 44 60 48H0zM900 287l-89 69-42 64h131z"/>
<use href="#pine" transform="translate(35 318)scale(1.84)"/><use href="#pine" transform="translate(95 350)scale(1.36)"/><use href="#pine" transform="translate(142 363)scale(.82)"/><use href="#pine" transform="translate(192 392)scale(.58)"/><use href="#pine" transform="translate(875 387)scale(1.72)"/><use href="#pine" transform="translate(797 412)scale(.95)"/></g>
<path d="M437 68q13-6 23 6 3-14 20-16m30 27q10-4 18 5 5-11 15-12m-144 20q9-6 17 2 2-7 11-8" fill="none" stroke="#1a4645" stroke-width="4" stroke-linecap="round"/></svg>
`);
for (const picture of document.querySelectorAll('[data-coast]')) {
  if (picture.tagName === 'IMG') picture.src = coast;
  else picture.style.backgroundImage = 'url("' + coast + '")';
}
