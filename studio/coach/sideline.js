const $ = id => document.getElementById(id)
const {players, plan} = rotation
const choices = {
  keep: {
    label: 'Keep #2',
    summary: 'Both possible keepers rest at 15′. The promise stands.',
    title: 'You can ask at halftime.',
    why: '#2 has played 15 minutes. Another 20 in goal makes 35. Rest #6 now too, and there’s still time to ask both players about a switch. If either says no, stick with #2.'
  },
  switch: {
    label: 'What if #6?',
    summary: 'With both players’ agreement, only one bench spot changes.',
    title: 'Same call at 15′. Different gloves at 20′.',
    why: 'If both agree, #6 can play 10 minutes plus 20 in goal. At 25′, #2 takes #6’s seat and comes back at 30′. Everyone gets 25–30 minutes. Until they agree, #2 keeps.'
  },
  splice: {
    label: 'Last five shifts',
    summary: 'Copy the planner’s last five shifts. #10 sits twice after arriving.',
    title: '#10 loses ten minutes.',
    why: 'The planner expected #10 from kickoff. Copying its remaining shifts leaves #10 with just 15 minutes and gives both #2 and #3 a total of 35.'
  },
  pencil2: {
    label: 'Pencil · #2',
    summary: 'Rest #9 instead of #6 at 15′. See how that changes the choice at halftime.',
    title: 'A decision hidden in a substitution.',
    why: 'Leave #6 on until halftime and they’ll have played 15 minutes too. Giving either #2 or #6 the full second half in goal would then take that player to 35.'
  },
  pencil6: {
    label: 'Pencil · try #6',
    summary: 'An earlier hand-drawn alternative, also subject to both players agreeing.',
    title: '#9 plays five shifts in a row.',
    why: 'Assuming both agree, this meets the minutes target. But #9 plays from minute 5 to 30 with only halftime to rest. The new rotation puts #9 on the bench at 25′.'
  }
}
let selected = 'keep'
let whistle = 3

function shirt(n) {
  return `<svg class="shirt" viewBox="0 0 92 80" aria-label="Number ${n}" role="img">
    <path d="M34 3Q46 13 58 3L76 10L91 30L76 41L70 33L71 76Q48 80 21 76L22 33L16 41L1 30L16 10Z" fill="currentColor"/>
    <g stroke="#0a4434" fill="none" stroke-width="2">
      <path d="M31 3Q46 24 61 3M5 25L19 36M87 25L73 36"/>
      <path d="M16 10Q28 22 22 33M76 10Q64 22 70 33M21 71Q46 74 71 71" opacity=".24"/>
    </g>
    <text x="46" y="58" font-family="Arial, sans-serif" font-size="37" font-weight="900" letter-spacing="-1.5" fill="#12362b" text-anchor="middle">${n}</text>
    </svg>`
}

function move(on, numbers) {
  const arrow = `<svg viewBox="0 0 18 23" aria-hidden="true">
    <path transform="rotate(${on ? 0 : 180} 9 11.5)" d="M9 21V3M2 10L9 3L16 10" fill="none" stroke="currentColor" stroke-width="3.5"/>
  </svg>`
  return `<div class="move ${on?'in':'out'}"><b>${arrow}${on?'On':'Off'}</b>${numbers.map(shirt).join('')}</div>`
}

function state(shift, n) {
  if (shift.absent.includes(n)) return 'away'
  if (shift.bench.includes(n)) return 'bench'
  if (shift.goal === n) return 'goal'
  return 'field'
}

function step(shift,i) {
  if (i < 3) return shift.minute+'′'
  return `<button data-step="${i}" aria-pressed="${i===whistle}" aria-label="Show changes at ${shift.minute} minutes">${shift.minute}′</button>`
}

function grid(p) {
  const symbols = {field:'', goal:'G', bench:'', away:'–'}
  const rows = players.map((n,index) => {
    const cells = p.shifts.map((shift,i) => {
      const role = state(shift,n)
      const label = `#${n} · ${shift.minute}–${shift.minute+5} min · ${role}`
      return `<td class="${role} ${i===whistle?'active':''} ${i<3?'past':''}" title="${label}" aria-label="${label}">${symbols[role]}</td>`
    })
    const total = p.minutes[index]
    return `<tr><th scope="row">${n}</th>${cells.join('')}<td class="${total<25||total>30?'late':''}">${total}</td></tr>`
  })
  return `<table aria-label="Playing time by jersey number in five-minute shifts">
    <thead>
      <tr><th></th><th colspan="3">Played</th><th colspan="5">Planned · 5 min each</th><th></th></tr>
      <tr><th>#</th>${p.shifts.map((s,i)=>'<th>'+step(s,i)+'</th>').join('')}<th>Min</th></tr>
    </thead><tbody>${rows.join('')}</tbody></table>`
}

function show() {
  const p = plan(selected)
  const s = p.shifts[whistle]
  const entry = choices[selected]
  const preview = p.keeper===6
  $('call').classList.toggle('preview', preview)
  $('minute').textContent = s.minute+'′'
  $('period').textContent = whistle===3?'First half':whistle===4?'Halftime':'Second half'
  $('status').textContent = preview ? 'What if #6? Ask both first' :
    selected==='keep' ? (whistle===3?'#2 keeps after halftime':'#2 in goal') : entry.label+' · #2 in goal at 20′'
  $('prev').disabled = whistle===3
  $('next').disabled = whistle===7
  $('change').innerHTML = move(true,s.on)+move(false,s.off)+`
    <div class="lineup">In goal <b>${s.goal}</b> Field <b>${s.team.filter(n => n!==s.goal).join(' ')}</b></div>`
  $('whistles').innerHTML = p.shifts.map(step).slice(3).join('')
  $('grid').innerHTML = grid(p)
  $('version').textContent = preview ? entry.label+' · preview' : entry.label
  $('decision').textContent = entry.title
  $('why').textContent = entry.why
  $('rest').textContent = selected==='splice' ? '#10 sits at 15′ and 30′. #3 plays the first six shifts.' :
    '#10 needs every remaining shift to reach 25 minutes. '+(p.doubleRests.length ?
      '#4 sits from 25′ to 35′.' : 'Nobody sits two shifts in a row.')
  for (const button of document.querySelectorAll('[data-plan]')) {
    button.setAttribute('aria-pressed', button.dataset.plan===selected)
  }
}

$('trials').innerHTML = Object.entries(choices).map(([id,entry])=>{
  const {minutes} = plan(id)
  return `<button data-plan="${id}"><b>${entry.label}</b><b>${Math.min(...minutes)}–${Math.max(...minutes)} min</b>
    <span>${entry.summary}</span><strong aria-hidden="true">↗</strong></button>`
}).join('')

for (const button of document.querySelectorAll('[data-plan]')) {
  button.onclick = () => {
    selected = button.dataset.plan
    show()
    if ($('trials').contains(button)) {
      $('call').focus({preventScroll:true})
      $('call').scrollIntoView({block:'start'})
    }
  }
}
for (const id of ['grid','whistles']) {
  $(id).onclick = e => {
    const button = e.target.closest('[data-step]')
    if (!button) return
    whistle = Number(button.dataset.step)
    show()
    $(id).querySelector('[aria-pressed=true]').focus({preventScroll:true})
    if (id==='grid' && $('call').getBoundingClientRect().bottom < 120) $('call').scrollIntoView()
  }
}
$('prev').onclick = () => {if (whistle>3) {whistle--; show()}}
$('next').onclick = () => {if (whistle<7) {whistle++; show()}}

// The printed instructions always use the original agreement, including Cmd+P in a preview.
function printLayout(sheet) {
  const p = plan('keep')
  const key = {field:'•', goal:'G', bench:'B', away:'–'}
  const rows = players.map((n,index) => {
    const marks = p.shifts.map((s,i) => '<td>'+(sheet && i>=3 ? '' : key[state(s,n)])+'</td>')
    return `<tr><th>${n}</th>${marks.join('')}<td>${sheet?'':p.minutes[index]}</td></tr>`
  })
  const calls = p.shifts.slice(3).map(s => `
    <tr><th>${s.minute}′</th><td>${sheet?'':s.on.join(' · ')}</td><td>${sheet?'':s.off.join(' · ')}</td>
    <td>${sheet?'':s.goal}</td><td>${sheet?'':s.bench.join(' · ')}</td></tr>`)
  return `<h1>7-a-side &nbsp; / &nbsp; ${sheet?'Pencil sheet':'#2 takes goal at halftime'}</h1>
    <p>Two 20-minute halves. #10 arrives at 15′. #1 keeps until halftime. You promised #2 the whole second half in goal.</p>
    <h2>${sheet?'Plan the next five shifts':'At each whistle'}</h2>
    <table class="subs"><thead><tr><th>Minute</th><th>On</th><th>Off</th><th>In goal</th><th>Bench</th></tr></thead><tbody>${calls.join('')}</tbody></table>
    <h2>Minutes by jersey number</h2>
    <p>• Field &nbsp; G Goal &nbsp; B Bench &nbsp; – Away &nbsp; / &nbsp; Five minutes per shift</p>
    <table><thead><tr><th>#</th>${p.shifts.map(s=>'<th>'+s.minute+'′</th>').join('')}<th>Min</th></tr></thead><tbody>${rows.join('')}</tbody></table>
    <p>${sheet?'Aim for 25–30 minutes each. Who can’t hit that target? Who plays without a bench break?':'#2 plays 15 minutes plus 20 in goal. #10 plays all 25 minutes left, with only halftime to rest. Check positions and breaks with the team.'}</p>`
}
$('paper').innerHTML = printLayout(false)
for (const button of document.querySelectorAll('[data-print]')) {
  button.onclick = () => {
    $('paper').innerHTML = printLayout(button.dataset.print==='sheet')
    window.print()
  }
}
window.addEventListener('afterprint', () => {$('paper').innerHTML=printLayout(false)})
show()
