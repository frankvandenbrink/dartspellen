// Meet moeilijkheid en speelduur met nepspelers, op het tempo van een gemeten beurt:
// 4 s tot de eerste pijl, 2,5 s tussen de pijlen, 9 s pijlen halen.
const E = require('../js/engine.js'), B = require('../js/board.js');
function play(diff, spread) {
  const s = E.newGame(['A', 'B'], diff); let next = 4, crowd = 0, n = 0;
  const wait = t => { for (let i = 0; i < t * 5; i++) { E.tick(s, .2); crowd += s.vehicles.length; n++; } };
  while (!s.result && s.clock < 3000) {
    wait(next); if (s.result) break; next = 2.5;
    const v = s.vehicles.slice().sort((a, b) => a.dist - b.dist)[0], gone = s.sites.find(p => p.stolen);
    const number = v && (v.dist < .6 || !gone) ? s.sites[v.site].number : gone?.number;
    if (!number) { if (s.darts.length && !s.queue.length) { wait(6); E.nextPlayer(s); next = 4; } else next = .6; continue; }
    const p = B.scatter(B.pointFor({ number, multiplier: s.vehicles.length > 3 || v?.hp > 1 ? 3 : 1 }), spread); E.throwDart(s, B.segmentAt(p.x, p.y));
    if (s.phase === 'ophalen') { wait(9); E.nextPlayer(s); next = 4; }
  }
  s.crowd = crowd / n; return s;
}
for (const diff of Object.keys(E.DIFFICULTY)) for (const [n, sp] of [['los', 45], ['gemiddeld', 28], ['goed', 15]]) {
  const N = 100; let w = 0, t = 0, g = 0, r = 0, c = 0; for (let i = 0; i < N; i++) { const s = play(diff, sp); w += s.result === 'gewonnen'; t += s.clock; g += s.wave; r += s.rescued; c += s.crowd; }
  console.log(diff.padEnd(10), n.padEnd(10), 'gewonnen', (w / N * 100).toFixed(0) + '%', '| golf', (g / N).toFixed(1), '| min', (t / N / 60).toFixed(1), '| teruggehaald', (r / N).toFixed(1), '| tegelijk', (c / N).toFixed(1));
}
