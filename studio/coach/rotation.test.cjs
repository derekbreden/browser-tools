const {test} = require('node:test')
const assert = require('node:assert/strict')
const {players, plan} = require('./rotation.js')

for (const id of ['keep','switch','pencil2','pencil6','splice']) {
  test(id + ' keeps the played shifts, fields seven, and accounts for all 280 minutes', () => {
    const {shifts, minutes, keeper} = plan(id)
    assert.equal(shifts.length, 8)
    assert.deepEqual(shifts.slice(0,3).map(s => s.bench), [[8,9],[6,7],[4,5]])
    assert.equal(minutes.reduce((sum,n) => sum+n), 280)
    let current = new Set()
    for (const [i,s] of shifts.entries()) {
      assert.deepEqual(s.absent, i < 3 ? [10] : [])
      assert.equal(s.minute, i*5)
      assert.equal(s.team.length, 7)
      assert.equal(s.goal, i < 4 ? 1 : keeper)
      assert.ok(s.team.includes(s.goal))
      assert.deepEqual([...s.team, ...s.bench, ...s.absent].sort((a,b)=>a-b),players)
      for (const n of s.off) assert.ok(current.delete(n))
      for (const n of s.on) {
        assert.ok(!current.has(n) && !s.off.includes(n))
        current.add(n)
      }
      assert.deepEqual(current, new Set(s.team))
    }
  })
}

test('the three comparisons reproduce the notebook pencil trials and preview', () => {
  assert.deepEqual(plan('pencil2').minutes, [30,35,30,25,30,30,25,25,25,25])
  assert.deepEqual(plan('pencil2').doubleRests, [4])
  assert.deepEqual(plan('pencil6').minutes, [30,25,30,30,30,30,25,25,30,25])
  assert.deepEqual(plan('splice').minutes, [30,35,35,30,30,30,25,25,25,15])
})

test('one shared call, two keeper decisions, one changed bench spot', () => {
  const a = plan('keep'), b = plan('switch')
  assert.equal(a.keeper, 2)
  assert.equal(b.keeper, 6)
  assert.deepEqual(a.minutes, [30,35,30,30,30,25,25,25,25,25])
  assert.deepEqual(b.minutes, [30,30,30,30,30,30,25,25,25,25])
  for (const p of [a,b]) {
    assert.deepEqual(p.doubleRests, [])
    assert.deepEqual(p.shifts[3].on, [4,5,10])
    assert.deepEqual(p.shifts[3].off, [2,3,6])
    assert.deepEqual(p.shifts[4].on, [2,3,6])
    assert.deepEqual(p.shifts[4].off, [1,7,8])
  }
  const changes = a.shifts.filter((s,i) => s.team.join() !== b.shifts[i].team.join())
  assert.deepEqual(changes.map(s => s.minute), [25])
  assert.deepEqual(a.shifts[5].bench, [5,6,9])
  assert.deepEqual(b.shifts[5].bench, [2,5,9])
  assert.deepEqual(a.shifts[6].on, [5,6,9])
  assert.deepEqual(b.shifts[6].on, [2,5,9])
})
