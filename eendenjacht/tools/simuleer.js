// Meet punten en speelduur met nepspelers: eerste pijl 1,5 s na het opvliegen, daarna elke 3,5 s, 9 s pijlen halen.
const E = require('../js/engine.js'), B = require('../js/board.js');
function play(kind) {
  const s = E.newGame(kind.map(k => ({ name: k[0], level: k[2] })));
  while (!s.result) {
    let next = E.INTRO + 1.5; const turn = s.turn, round = s.round, spread = kind[turn][1];
    while (s.phase !== 'ophalen') { E.tick(s, .1); if ((next -= .1) <= 0 && s.phase === 'gooien') { next = 3.5; const t = s.ducks.filter(d => d.state === 'vliegt').sort((a, b) => a.left - b.left)[0]; if (!t) continue; const p = B.scatter(B.pointFor({ number: t.number, multiplier: 1 }), spread); E.throwDart(s, B.segmentAt(p.x, p.y)); } }
    s.clock += 9; if (!s.result && s.turn === turn && s.round === round) E.nextPlayer(s);
  }
  return s;
}
const N = 400;
for (const k of [[['goed', 15, 'normaal'], ['goed', 15, 'moeilijk']], [['gemiddeld', 28, 'normaal'], ['goed', 15, 'normaal']], [['gemiddeld', 28, 'makkelijk'], ['goed', 15, 'normaal']], [['los', 45, 'makkelijk'], ['gemiddeld', 28, 'normaal']], [['los', 45, 'makkelijk'], ['goed', 15, 'moeilijk']], Array(4).fill(['gemiddeld', 28, 'normaal'])]) {
  const w = k.map(() => 0), p = k.map(() => 0); let t = 0; for (let i = 0; i < N; i++) { const s = play(k); w[s.result[0].player]++; s.players.forEach((x, j) => p[j] += x.score); t += s.clock; }
  console.log(k.map((x, i) => `${x[0]}/${x[2]} ${(w[i] / N * 100).toFixed(0)}% (${(p[i] / N).toFixed(0)})`).join(' | '), '|', (t / N / 60).toFixed(1), 'min');
}
