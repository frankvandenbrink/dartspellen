// Laat de computer tegen zichzelf spelen en meet klavertjes, verschil en hoe vaak iemand nat wordt.
const E = require('../js/engine.js');
for (let f = 0; f < E.FIELDS.length; f++) for (const [a, b] of [[.6, .6], [.8, .8], [1, 1], [.6, 1]]) {
  const n = 40, sum = { score: 0, margin: 0, second: 0, tie: 0, nat: 0, plet: 0, raak: 0, goud: 0, top: 0 };
  for (let k = 0; k < n; k++) { const s = E.newGame({ field: f, seed: k * 91 + 3 }); while (!s.result) for (const e of E.step(s, [E.bot(s, 0, a), E.bot(s, 1, b)])) if (e.type in sum) sum[e.type]++; sum.score += s.result.scores[0] + s.result.scores[1]; sum.margin += s.result.margin; sum.second += s.result.winner === 1; sum.tie += s.result.winner == null; sum.top += Math.max(...E.startScores(s.result)) === 240; }
  const g = v => (v / n).toFixed(1); console.log(E.FIELDS[f].name.padEnd(9), a, 'tegen', b, '| klavertjes elk', (sum.score / n / 2).toFixed(0), '| verschil', g(sum.margin), '| tweede wint', (sum.second / n * 100).toFixed(0) + '%', '| gelijk', sum.tie, '| nat', g(sum.nat), '| plet', g(sum.plet), '| stoot raak', g(sum.raak), '| goud', g(sum.goud), '| maximaal verschil', (sum.top / n * 100).toFixed(0) + '%');
}
