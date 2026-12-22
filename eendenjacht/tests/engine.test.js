const test = require('node:test'), assert = require('node:assert/strict'), E = require('../js/engine.js');
const d = (number, multiplier = 1) => ({ number, multiplier });
function field(list, level = 'normaal') { const s = E.newGame([{ name: 'A', level }, { name: 'B' }], () => .5); s.ducks = list.map(([number, type = 'woerd'], i) => ({ id: i, type, slot: i, number, prev: 0, hopAt: -9, stay: 10, left: 10, state: 'riet', goneAt: -9 })); E.tick(s, E.INTRO); return s; }
const pts = s => s.players[0].score;
test('na de intro vliegen er drie eenden met nummers die ver genoeg uit elkaar liggen', () => {
  for (let i = 0; i < 200; i++) { const s = E.newGame([{ name: 'A' }]); assert.equal(s.ducks.length, 3); for (const a of s.ducks) for (const b of s.ducks) if (a !== b) assert.ok(E.gap(a.number, b.number) > 2); E.tick(s, E.INTRO); assert.equal(s.phase, 'gooien'); }
});
test('dubbel en triple tellen dubbel en driedubbel', () => { const s = field([[20], [3], [6, 'taling']]); E.throwDart(s, d(20, 3)); E.throwDart(s, d(6, 2)); assert.equal(pts(s), 700); });
test('buurvak is mis, op makkelijk een schampschot', () => {
  let s = field([[20], [3], [6]]); E.throwDart(s, d(1)); assert.equal(pts(s), 0); s = field([[20], [3], [6]], 'makkelijk'); E.throwDart(s, d(1)); assert.equal(pts(s), 50);
});
test('25 pakt de duurste, roos pakt alles met bonus en een gouden toegift', () => {
  let s = field([[20], [3, 'goud'], [6]]); E.throwDart(s, d(25)); assert.equal(pts(s), 500);
  s = field([[20], [3], [6]]); E.throwDart(s, d(25, 2)); assert.equal(pts(s), 600); assert.equal(s.ducks.at(-1).type, 'goud'); assert.equal(s.phase, 'gooien');
});
test('eenden vliegen weg, een pijl vlak daarna telt nog', () => {
  const s = field([[20], [3], [6]]); E.tick(s, 10.1); assert.equal(s.phase, 'ophalen'); E.tick(s, .5); E.throwDart(s, d(20)); assert.equal(pts(s), 100);
  const t = field([[20], [3], [6]]); E.tick(t, 10.1); E.tick(t, 2); E.throwDart(t, d(20)); assert.equal(pts(t), 0); assert.equal(t.darts.length, 1);
});
test('gouden eend verspringt, het vorige nummer telt nog heel even', () => {
  const s = field([[20, 'goud'], [3], [6]]); for (let i = 0; i < 36; i++) E.tick(s, .1); assert.equal(s.ducks[0].number, 1); E.throwDart(s, d(20)); assert.equal(pts(s), 500);
});
test('pijl tijdens de intro telt meteen', () => { const s = E.newGame([{ name: 'A' }]); const n = s.ducks[0].number; E.throwDart(s, d(n)); assert.equal(s.ducks[0].state, 'raak'); });
test('correctie draait punten terug en telt de nieuwe worp', () => {
  const s = field([[20], [3], [6]]); E.throwDart(s, d(20)); E.correct(s, 0, d(3, 3)); assert.equal(pts(s), 300); assert.equal(s.ducks[0].state, 'vliegt');
  const t = field([[20], [3], [6]]); for (const n of [20, 3, 6]) E.throwDart(t, d(n)); assert.equal(pts(t), 600); E.correct(t, 2, d(13)); assert.equal(pts(t), 200);
});
test('zonder pijlen in het bord gaat de beurt vanzelf door, met pijlen niet', () => {
  const s = field([[20], [3], [6]]); E.tick(s, 10.1); E.tick(s, 7); assert.equal(s.turn, 1);
  const t = field([[20], [3], [6]]); E.throwDart(t, d(0, 0)); E.tick(t, 10.1); E.tick(t, 60); assert.equal(t.turn, 0);
});
test('na de laatste ronde volgt de uitslag', () => { const s = E.newGame([{ name: 'A' }, { name: 'B' }]); for (let i = 0; i < 16; i++) E.nextPlayer(s); assert.equal(s.result.length, 2); });
