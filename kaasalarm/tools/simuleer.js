// Meet moeilijkheid en speelduur met nepspelers: 4 s tot de eerste pijl, 2,5 s tussen de pijlen, 9 s pijlen halen.
const E = require('../js/engine.js'), B = require('../js/board.js');
function play(diff, spread) {
  const s = E.newGame(['A', 'B'], diff), wait = t => { for (let i = 0; i < t * 5; i++) E.tick(s, .2); };
  while (!s.result && s.clock < 3600) {
    wait(4);
    for (let i = 0; i < 3 && !s.result; i++) {
      if (i) wait(2.5); if (s.result) break;
      const t = E.threats(s), c = t[0], urgent = c && c.h - s.floor < 1.3;
      const aim = urgent ? { number: c.number, multiplier: t.length > 2 || c.hp > 1 ? 3 : 1 } : s.floor === E.TOP ? { number: s.climb, multiplier: spread < 20 ? 3 : 1 } : { number: s.climb, multiplier: 1 };
      const p = B.scatter(B.pointFor(aim), spread); E.throwDart(s, B.segmentAt(p.x, p.y));
    }
    E.pickup(s); wait(9); E.nextPlayer(s);
  }
  return s;
}
for (const diff of Object.keys(E.DIFFICULTY)) for (const [n, sp] of [['los', 45], ['gemiddeld', 28], ['goed', 15]]) {
  const N = 150; let w = 0, t = 0, h = 0, p = 0, late = 0; for (let i = 0; i < N; i++) { const s = play(diff, sp); w += s.result === 'gewonnen'; late += !s.result; t += s.clock; h += s.house; p += s.points; }
  console.log(diff.padEnd(10), n.padEnd(10), 'gewonnen', (w / N * 100).toFixed(0) + '%', '| pand', (h / N).toFixed(1), '| min', (t / N / 60).toFixed(1), '| punten', (p / N).toFixed(0), late ? '| te lang ' + late : '');
}
