const test = require('node:test'), assert = require('node:assert/strict'), E = require('../js/engine.js');
const field = (...z) => { const s = E.newGame(['A', 'B'], 'normaal', () => .3); s.queue = [{ type: 'slenteraar', at: 1e9 }];
  s.zombies = z.map(([number, dist, type = 'slenteraar'], i) => ({ id: i + 1, type, lane: E.LANES.indexOf(number), dist, hp: E.TYPES[type].hp, max: E.TYPES[type].hp })); return s; };
const d = (number, multiplier = 1) => ({ number, multiplier });
test('raak: voorste zombie in het vak gaat neer, punten voor het team', () => {
  const s = field([20, .8], [20, .3]); assert.equal(E.throwDart(s, d(20))[0].kind, 'dood');
  assert.deepEqual([s.zombies.length, s.zombies[0].dist, s.points], [1, .8, 10]);
});
test('bruut kost drie levens: triple is in één keer raak', () => {
  let s = field([19, .5, 'bruut']); E.throwDart(s, d(19, 2)); assert.equal(s.zombies[0].hp, 1);
  s = field([19, .5, 'bruut']); E.throwDart(s, d(19, 3)); assert.equal(s.zombies.length, 0);
});
test('buurvak doet niets, op makkelijk is het een treffer', () => {
  let s = field([20, .5]); E.throwDart(s, d(5)); assert.equal(s.zombies[0].dist, .5);
  s = field([20, .5]); s.difficulty = 'makkelijk'; E.throwDart(s, d(1)); assert.equal(s.zombies.length, 0);
});
test('25 raakt alles dichtbij, de roos raakt alles', () => {
  let s = field([20, .9], [3, .4]); E.throwDart(s, d(25, 1)); assert.deepEqual(s.zombies.map(z => z.dist), [.9]);
  s = field([20, .9], [3, .4, 'bruut']); E.throwDart(s, d(25, 2)); assert.equal(s.zombies.length, 0);
});
test('ze lopen altijd door, ook tijdens het ophalen en na een treffer', () => {
  const s = field([20, .5], [3, .5]); E.throwDart(s, d(3)); for (let i = 0; i < 2; i++) E.throwDart(s, d(0, 0));
  assert.equal(s.phase, 'ophalen'); E.tick(s, 1); assert.ok(s.zombies[0].dist < .5); assert.equal(E.throwDart(s, d(20)), null); E.nextPlayer(s); assert.equal(s.turn, 1);
});
test('net op tijd: vlak voor het huis telt dubbel', () => { const s = field([20, .1]); const e = E.throwDart(s, d(20))[0]; assert.ok(e.close); assert.deepEqual([s.points, s.saves], [20, 1]); });
test('zombie in huis kost een leven, op nul is het voorbij', () => {
  const s = field([20, .001], [3, .001]); s.lives = 2; E.tick(s, 1); assert.deepEqual([s.lives, s.result], [0, 'verloren']);
});
test('gewonnen als alle groepen geweest zijn en alles neer is', () => {
  const s = field([20, .5]); s.queue = []; E.throwDart(s, d(20)); assert.equal(s.result, null);
  const t = field([20, .5]); t.queue = []; t.turns = E.TURNS - 1; E.throwDart(t, d(20)); assert.equal(t.result, 'gewonnen');
});
test('elke beurt drie erbij, bovenop wat er nog loopt: één gemist is de beurt erna vier', () => {
  const s = E.newGame(['A', 'B'], 'normaal'); const run = t => { for (let i = 0; i < t * 10; i++) E.tick(s, .1); };
  run(4); assert.equal(s.zombies.length, 3);
  for (const z of s.zombies.slice(0, 2)) E.throwDart(s, d(E.LANES[z.lane])); E.throwDart(s, d(0, 0)); assert.equal(s.zombies.length, 1);
  run(9); E.nextPlayer(s); run(3); assert.equal(s.zombies.length, 4);
});
test('dubbel raakt er twee en triple drie, ook bij een bruut gaat niets verloren', () => {
  let s = field([20, .5], [3, .4], [6, .8]); E.throwDart(s, d(20, 2)); assert.deepEqual(s.zombies.map(z => z.dist), [.8]);
  s = field([20, .5], [3, .4], [6, .8]); E.throwDart(s, d(6, 3)); assert.equal(s.zombies.length, 0);
  s = field([20, .5, 'bruut'], [3, .4]); E.throwDart(s, d(20, 3)); assert.equal(s.zombies.length, 1);
});
test('na drie beurten een nieuwe golf met een hersteld raam, nooit meer dan vijf', () => {
  const s = E.newGame(['A']); s.lives = 2; E.nextPlayer(s); E.nextPlayer(s); assert.equal(s.wave, 1); const ev = E.nextPlayer(s); assert.equal(ev[0].kind, 'golf'); assert.deepEqual([s.wave, s.lives], [2, 2 + E.DIFFICULTY.normaal.repair]);
  s.lives = 5; for (let i = 0; i < 3; i++) E.nextPlayer(s); assert.equal(s.lives, 5); for (let i = 0; i < 40; i++) E.nextPlayer(s); assert.equal(s.wave, 6);
});
test('leeg kerkhof zonder gegooide pijl: de volgende groep komt vanzelf', () => {
  const s = E.newGame(['A', 'B']); s.queue = []; s.zombies = []; E.tick(s, .1); assert.equal(s.turns, 1); assert.equal(s.turn, 0); assert.equal(s.queue.length, 3);
});

// Kerkhof met vaste zombies: [vak, afstand, levens]
const yard = (...list) => { const s = E.newGame(['A', 'B']), type = Object.keys(E.TYPES)[0]; s.queue = []; s.zombies = list.map(([lane, dist, hp = 1], i) => ({ id: 90 + i, type, lane, dist, hp, max: hp })); return s; };
const D = (lane, multiplier = 1) => ({ number: E.LANES[lane], multiplier }), MIS = { number: 0, multiplier: 0 };
test('verbeterde pijl: de verkeerde zombie loopt door, de goede valt', () => {
  const s = yard([0, .9], [10, .8]), [a, b] = s.zombies; E.throwDart(s, D(0)); const points = s.points; E.tick(s, 2); const there = b.dist;
  E.correct(s, 0, [D(10)]); assert.deepEqual(s.zombies, [a]); assert.equal(s.kills, 1); assert.equal(s.points, points); assert.ok(Math.abs(a.dist - (there + .1)) < 1e-9);
});
test('verbeterde pijl: latere pijlen blijven tellen en de beurt blijft staan', () => {
  const s = yard([0, .9], [5, .8, 3], [10, .7]); E.throwDart(s, D(0)); E.tick(s, 1); E.throwDart(s, D(5)); E.tick(s, 1); E.throwDart(s, MIS);
  E.correct(s, 0, [D(10), ...s.darts.slice(1)]); assert.equal(s.phase, 'ophalen'); assert.equal(s.darts.length, 3); assert.deepEqual(s.zombies.map(z => [z.lane, z.hp]).sort((x, y) => x[0] - y[0]), [[0, 1], [5, 2]]);
});
test('verbeterde pijl: net op tijd wordt ook teruggedraaid', () => { const s = yard([0, .1], [10, .9]); E.throwDart(s, D(0)); assert.equal(s.saves, 1); E.correct(s, 0, [MIS]); assert.deepEqual([s.saves, s.kills, s.points, s.zombies.length], [0, 0, 0, 2]); assert.ok(s.zombies.every(z => z.dist > 0)); });
test('verbeterde pijl: onterechte winst gaat terug naar het spel', () => { const s = yard([0, .5]); s.turns = E.TURNS - 1; E.throwDart(s, D(0)); assert.equal(s.result, 'gewonnen'); E.correct(s, 0, [D(3)]); assert.equal(s.result, null); assert.equal(s.zombies.length, 1); });
test('verbeterde pijl: wie intussen binnenliep, was toch geraakt', () => {
  const s = yard([0, .01], [10, .9]); E.throwDart(s, MIS); E.tick(s, 2); assert.equal(s.lives, 4);
  E.correct(s, 0, [D(0)]); assert.deepEqual([s.lives, s.kills, s.saves, s.zombies.length], [5, 1, 1, 1]);
  E.correct(s, 0, [MIS]); assert.equal(s.kills, 0); assert.equal(s.zombies.length, 2);
});
test('verbeterde pijl: was hij al binnen voor de worp, of nog steeds niet geraakt, dan blijft het leven kwijt', () => {
  const s = yard([0, .01], [5, .01], [10, .9]); s.zombies[1].dist = .06; E.throwDart(s, MIS); E.tick(s, 1); E.throwDart(s, MIS); E.tick(s, 4); assert.equal(s.lives, 3);
  E.correct(s, 1, [D(0)]); assert.deepEqual([s.lives, s.kills], [3, 0]); E.correct(s, 0, [D(3), MIS]); assert.deepEqual([s.lives, s.kills, s.zombies.length], [3, 0, 1]);
  E.correct(s, 1, [D(5)]); assert.deepEqual([s.lives, s.kills], [4, 1]);
});
test('verbeterde pijl: een onterecht verloren potje gaat verder', () => { const s = yard([0, .01], [10, .9]); s.lives = 1; E.throwDart(s, MIS); E.tick(s, 1); assert.equal(s.result, 'verloren'); E.correct(s, 0, [D(3)]); assert.equal(s.result, 'verloren'); E.correct(s, 0, [D(0)]); assert.deepEqual([s.result, s.lives], [null, 1]); });
