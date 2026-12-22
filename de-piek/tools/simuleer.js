// Meet speelduur en winstkansen met nepspelers. Een beurt duurt zoals gemeten: 4 + 2 x 2,5 + 9 seconden.
const E = require('../js/engine.js'), B = require('../js/board.js');
const HAND = { los: 45, gemiddeld: 28, goed: 15 };
function play(list) {
  const s = E.newGame(list.map(([name, level]) => ({ name, level }))); let turns = 0;
  while (!s.result && turns < 3000) {
    while (s.phase === 'gooien') {
      const free = s.balls.filter(b => E.isFree(s, b)).sort((a, b) => b.row - a.row);
      const aim = E.peakOpen(s) ? { number: 25, multiplier: 2 } : { number: free[0].number, multiplier: list[s.turn][1] === 'makkelijk' ? 1 : free[0].row + 1 }, p = B.scatter(B.pointFor(aim), HAND[list[s.turn][0]]); E.throwDart(s, B.segmentAt(p.x, p.y));
    }
    E.nextPlayer(s); turns++;
  }
  return { s, min: turns * 18 / 60 };
}
for (const list of [[['los', 'normaal'], ['los', 'normaal']], [['gemiddeld', 'normaal'], ['gemiddeld', 'normaal']], [['goed', 'normaal'], ['goed', 'normaal']], [['gemiddeld', 'normaal'], ['gemiddeld', 'normaal'], ['gemiddeld', 'normaal'], ['gemiddeld', 'normaal']], [['los', 'makkelijk'], ['gemiddeld', 'normaal']], [['gemiddeld', 'makkelijk'], ['goed', 'normaal']]]) {
  const N = 1000, w = list.map(() => 0); let m = 0, b = 0, p = 0; for (let i = 0; i < N; i++) { const r = play(list); m += r.min; for (const x of E.winners(r.s)) w[x] += 1 / E.winners(r.s).length; b += r.s.players.reduce((n, x) => n + x.balls, 0) / 3; p += r.s.players.reduce((n, x) => n + x.peaks, 0) / 3; }
  console.log(list.map((x, i) => `${x[0]}/${x[1]} ${(w[i] / N * 100).toFixed(0)}%`).join(', '), '| min', (m / N).toFixed(1), '| ballen per boom', (b / N).toFixed(1), '| piek gepakt', (p / N * 100).toFixed(0) + '%');
}
