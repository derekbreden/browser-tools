const rotation = (() => {
  const players = Array.from({length: 10}, (_, i) => i + 1)
  const played = [[8,9], [6,7], [4,5]]

  // Keeping both possible keepers off at 15′ buys until halftime to ask.
  // One bench place at 25′ then belongs to the outfield player of the two.
  const shared = keeper => [[2,3,6], [1,7,8], keeper === 2 ? [5,6,9] : [2,5,9], [1,3,4], [7,8,9]]
  const options = {
    keep:    [2, shared(2)],
    switch:  [6, shared(6)],
    pencil2: [2, [[2,3,9],  [1,7,8], [4,5,6], [1,3,4],  [7,8,9]]],
    pencil6: [6, [[2,3,6],  [1,7,8], [2,4,5], [1,3,9],  [2,7,8]]],
    splice:  [2, [[2,9,10], [1,7,8], [4,5,6], [1,3,10], [7,8,9]]]
  }

  function plan(id) {
    const [keeper, future] = options[id]
    let previous = []
    const shifts = [...played, ...future].map((sitting, i) => {
      const absent = i < played.length ? [10] : []
      const bench = [...sitting]
      const goal = i < 4 ? 1 : keeper
      const team = players.filter(n => !absent.includes(n) && !bench.includes(n))
      const on = team.filter(n => !previous.includes(n))
      const off = previous.filter(n => !team.includes(n))
      previous = team
      return {minute: i * 5, team, goal, bench, absent, on, off}
    })
    const minutes = players.map(n => 5 * shifts.filter(s => s.team.includes(n)).length)
    const doubleRests = shifts.flatMap((s, i) =>
      s.bench.filter(n => shifts[i-1]?.bench.includes(n))
    )
    return {shifts, minutes, keeper, doubleRests}
  }

  return {players, plan}
})()

if (typeof module !== 'undefined') module.exports = rotation
