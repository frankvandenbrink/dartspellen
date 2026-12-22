const test = require('node:test'), assert = require('node:assert/strict'), E = require('../js/engine.js');
const d = (number, multiplier = 1) => ({ number, multiplier }), run = (s, t) => { const ev = []; for (let i = 0; i < t * 10; i++) ev.push(...E.tick(s, .1)); return ev; };
// veld([plek, afstand, soort], ...): leeg spel met alleen deze voertuigen; plek i heeft nummer num(s, i)
const field = (diff, ...list) => { const s = E.newGame(['A', 'B'], diff); s.queue = []; for (const [site, dist, type = 'zeppelin'] of list) { const v = E.spawn(s, type); v.site = site; v.dist = dist; } return s; };
const num = (s, i) => s.sites[i].number;
test('twintig gebouwen met elk een eigen nummer', () => { const s = E.newGame(['A']); assert.equal(new Set(s.sites.map(p => p.number)).size, 20); });
test('elke beurt drie erbij: één gemist is de beurt erna vier', () => {
  const s = E.newGame(['A', 'B']); run(s, 4); assert.equal(s.vehicles.length, 3);
  for (const v of s.vehicles.slice(0, 2)) E.throwDart(s, d(num(s, v.site))); E.throwDart(s, d(0, 0)); run(s, 9); E.nextPlayer(s); run(s, 3); assert.equal(s.vehicles.length, 4);
});
test('ze vliegen door tijdens het ophalen', () => { const s = field('normaal', [0, .9]); s.phase = 'ophalen'; run(s, 1); assert.ok(s.vehicles[0].dist < .9); });
test('te laat: gebouw weg, en met zijn nummer haal je het terug', () => {
  const s = field('normaal', [3, .001], [5, .9]); const ev = run(s, .5); assert.equal(ev[0].kind, 'gestolen'); assert.equal(E.lost(s), 1);
  assert.equal(E.throwDart(s, d(num(s, 3)))[0].kind, 'terug'); assert.equal(E.lost(s), 0); assert.equal(s.rescued, 1);
});
test('bij te veel gestolen gebouwen verloren', () => { const s = field('normaal', [9, .001]); for (let i = 0; i < E.limit(s) - 1; i++) s.sites[i].stolen = true; run(s, .5); assert.equal(s.result, 'verloren'); });
test('dubbel haalt er twee neer, triple drie, bruut voertuig vangt alles op', () => {
  let s = field('normaal', [1, .5], [2, .4], [3, .8]); E.throwDart(s, d(num(s, 1), 2)); assert.deepEqual(s.vehicles.map(v => v.site), [3]);
  s = field('normaal', [1, .5], [2, .4], [3, .8]); E.throwDart(s, d(num(s, 3), 3)); assert.equal(s.vehicles.length, 0);
  s = field('normaal', [1, .5, 'duikboot'], [2, .4]); E.throwDart(s, d(num(s, 1), 3)); assert.deepEqual(s.vehicles.map(v => v.site), [2]);
});
test('dubbel op een gestolen gebouw: terug en één voertuig neer', () => { const s = field('normaal', [2, .4]); s.sites[1].stolen = true; E.throwDart(s, d(num(s, 1), 2)); assert.equal(E.lost(s), 0); assert.equal(s.vehicles.length, 0); });
test('net op tijd telt dubbel', () => { const s = field('normaal', [1, .1]); E.throwDart(s, d(num(s, 1))); assert.equal(s.points, 20); assert.equal(s.saves, 1); });
test('25 raakt wat dichtbij is, roos raakt alles', () => {
  let s = field('normaal', [1, .3], [2, .9]); E.throwDart(s, d(25)); assert.deepEqual(s.vehicles.map(v => v.site), [2]);
  s = field('normaal', [1, .3], [2, .9, 'duikboot']); E.throwDart(s, d(25, 2)); assert.equal(s.vehicles.length, 0);
});
test('buurvak telt alleen op makkelijk', () => { for (const [diff, left] of [['makkelijk', 0], ['normaal', 1]]) { const s = field(diff, [1, .5]), O = require('../js/board.js').ORDER; E.throwDart(s, d(O[(O.indexOf(num(s, 1)) + 1) % 20])); assert.equal(s.vehicles.length, left); } });
test('geheim wapen neemt drie gebouwen mee', () => { const s = field('normaal', [4, .001, 'zuiger']); run(s, .5); assert.equal(E.lost(s), 3); });
test('lege lucht: volgende groep komt vanzelf, maar niet zolang er iets terug te halen valt', () => {
  let s = field('normaal'); run(s, .2); assert.equal(s.turns, 1); s = field('normaal'); s.sites[0].stolen = true; run(s, 3); assert.equal(s.turns, 0);
});
test('gewonnen als alles geweest is en de lucht leeg is', () => { const s = field('normaal', [1, .5]); s.turns = E.TURNS - 1; E.throwDart(s, d(num(s, 1))); assert.equal(s.result, 'gewonnen'); });
test('na drie beurten een nieuwe golf, nooit meer dan zes', () => { const s = E.newGame(['A']); for (let i = 0; i < 3; i++) E.nextPlayer(s); assert.equal(s.wave, 2); for (let i = 0; i < 40; i++) E.nextPlayer(s); assert.equal(s.wave, 6); });
