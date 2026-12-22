// Speelt duizenden potjes met nepspelers om speelduur en balans te meten. node tools/simuleer.js
const G = require('../js/rules.js'), B = require('../js/board.js');
const SPREAD = { beginner: 45, normaal: 28, gevorderd: 15 };
function play(levels, spreads) {
  let s = G.newGame(levels.map((level, i) => ({ name: '' + i, level }))), darts = 0, flips = 0;
  while (!s.result) {
    for (let i = 0; i < 3 && !s.result; i++) {
      const t = G.LANDS.filter(l => G.canAttack(s, l)).sort((a, b) => s.lands[a].armies - s.lands[b].armies)[0];
      const aim = B.pointFor({ number: s.lands[t].number, multiplier: s.lands[t].armies >= 3 ? 3 : 1 });
      const p = B.scatter(aim, spreads[s.turn]);
      s = G.throwDart(s, B.segmentAt(p.x, p.y)); darts++; if (s.darts.at(-1).kind === 'verovering') flips++;
    }
    if (!s.result) s = G.nextPlayer(s);
  }
  return { s, darts, flips };
}
function run(label, levels, spreads, N = 3000) {
  const w = levels.map(() => 0); let turns = 0, early = 0, flips = 0;
  for (let i = 0; i < N; i++) { const r = play(levels, spreads); r.s.result.winners.forEach(p => w[p] += 1 / r.s.result.winners.length); turns += r.darts / 3; flips += r.flips; if (r.s.result.reason === 'landen') early++; }
  console.log(label.padEnd(34), 'winst%', w.map(x => (x / N * 100).toFixed(0)).join('/'), '| beurten', (turns / N).toFixed(1), '| min bij 30s', (turns / N / 2).toFixed(1), '| voortijdig', (early / N * 100).toFixed(0) + '%', '| veroveringen', (flips / N).toFixed(0));
}
const same = n => [Array(n).fill('normaal'), Array(n).fill(SPREAD.normaal)];
for (const n of [2, 3, 4]) run(n + ' gelijke spelers', ...same(n));
run('zwak vs sterk, geen handicap', ['normaal', 'normaal'], [45, 15]);
run('zwak vs sterk, met handicap', ['beginner', 'gevorderd'], [45, 15]);
run('zwak vs gemiddeld, met handicap', ['beginner', 'normaal'], [45, 28]);
