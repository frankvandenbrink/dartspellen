// Laat de computer tegen zichzelf rijden en meet hoe lang een race duurt en hoe groot het verschil is.
const E = require('../js/engine.js');
for (let t = 0; t < E.TRACKS.length; t++) for (const [a, b] of [[.8, .8], [.9, .9], [1, 1], [.8, 1]]) {
  let time = 0, margin = 0, wins = 0, stuck = 0, off = 0, back = 0; const n = 24;
  for (let k = 0; k < n; k++) { const s = E.newRace({ track: t, seed: k * 77 + 1 }); while (!s.result && s.t < 400) { const ev = E.step(s, [E.bot(s, 0, a), E.bot(s, 1, b)]); back += ev.filter(e => e.type === 'terug').length; off += s.cars.filter(c => !c.onTrack).length / 60; } if (!s.result) { stuck++; continue; } time += Math.min(...s.result.times); margin += s.result.margin; wins += s.result.winner; }
  console.log(E.TRACKS[t].name.padEnd(16), a, 'tegen', b, '| winnaar', (time / n).toFixed(0) + 's', '| verschil', (margin / n).toFixed(1) + 's', '| tweede wint', (wins / n * 100).toFixed(0) + '%', '| naast de baan', (off / n).toFixed(1) + 's', '| teruggezet', back, '| vast', stuck);
}
