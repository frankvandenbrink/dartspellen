const test = require('node:test'), assert = require('node:assert/strict');
const G = require('../js/rules.js'), B = require('../js/board.js');
const game = (n = 2, level = 'normaal') => {
  const s = G.newGame(Array.from({ length: n }, (_, i) => ({ name: 'P' + i, level })), () => 0.42);
  // vaste uitgangsstand: alles van speler 1, alleen Alaska van speler 0
  for (const id of G.LANDS) Object.assign(s.lands[id], { owner: 1, armies: 2 });
  s.lands.alaska.owner = 0; return s;
};
const hit = (s, id, multiplier = 1) => G.throwDart(s, { number: s.lands[id].number, multiplier });

test('delen: 20 unieke nummers, eerlijk verdeeld, verschil hooguit één land', () => {
  for (const n of [2, 3, 4]) {
    const s = G.newGame(Array.from({ length: n }, () => ({ name: 'x' })));
    assert.equal(new Set(G.LANDS.map(l => s.lands[l].number)).size, 20);
    const c = s.players.map((_, p) => G.owned(s, p).length);
    assert.ok(Math.max(...c) - Math.min(...c) <= 1);
  }
});
test('hele wereld is verbonden', () => {
  const seen = new Set(['alaska']); for (const l of seen) G.NEIGHBOURS[l].forEach(x => seen.add(x));
  assert.equal(seen.size, 20);
});
test('eigen land raken versterkt met de vermenigvuldiger', () => assert.equal(hit(game(), 'alaska', 3).lands.alaska.armies, 5));
test('aanval haalt legers weg, op nul neem je het land over', () => {
  let s = hit(game(), 'canada', 1); assert.equal(s.lands.canada.armies, 1); assert.equal(s.lands.canada.owner, 1);
  s = hit(s, 'canada', 3); assert.deepEqual([s.lands.canada.owner, s.lands.canada.armies], [0, 2]);
});
test('zonder grens gebeurt er niets, na een verovering schuift de grens op', () => {
  let s = hit(game(), 'vs', 3); assert.equal(s.darts[0].kind, 'buitenbereik'); assert.equal(s.lands.vs.armies, 2);
  s = hit(hit(s, 'canada', 2), 'vs', 2); assert.equal(s.lands.vs.owner, 0);
});
test('niveaus', () => {
  assert.equal(hit(game(2, 'beginner'), 'canada', 1).lands.canada.owner, 0);
  const g = game(2, 'gevorderd'); g.lands.canada.armies = 5;
  assert.deepEqual([1, 2, 3].map(m => hit(g, 'canada', m).lands.canada.armies), [4, 4, 3]);
});
test('buitenste bull versterkt, roos raakt sterkste land van de leider maar verovert niet', () => {
  const s = game(); s.lands.china.armies = 3;
  assert.equal(G.throwDart(s, { number: 25, multiplier: 1 }).lands.alaska.armies, 4);
  const t = G.throwDart(s, { number: 25, multiplier: 2 }); assert.deepEqual([t.lands.china.owner, t.lands.china.armies], [1, 1]);
});
test('wie geen land heeft mag overal binnenvallen', () => {
  const s = game(); s.lands.alaska.owner = 1; assert.equal(hit(s, 'india', 2).lands.india.owner, 0);
});
test('drie pijlen per beurt, daarna de volgende', () => {
  let s = game(); for (let i = 0; i < 4; i++) s = hit(s, 'alaska'); assert.equal(s.darts.length, 3);
  s = G.nextPlayer(s); assert.equal(s.turn, 1); assert.equal(s.darts.length, 0);
});
test('werelddeelbonus aan het begin van de beurt', () => {
  const s = G.nextPlayer(game()); assert.ok(s.notice.some(n => n.continent === 'Azië'));
  assert.ok(!s.notice.some(n => n.continent === 'Noord-Amerika'));
});
test('winst op landen en winst na de laatste ronde', () => {
  let s = game(); G.LANDS.slice(0, 14).forEach(l => s.lands[l].owner = 0);
  const t = G.LANDS.find(l => G.canAttack(s, l, 0)); s = hit(s, t, 3); assert.deepEqual(s.result.winners, [0]);
  let u = game(); for (let i = 0; i < 24; i++) u = G.nextPlayer(u); assert.equal(u.result.reason, 'rondes'); assert.deepEqual(u.result.winners, [1]);
});
test('oude stand blijft ongewijzigd (nodig voor terugdraaien)', () => { const s = game(), c = structuredClone(s); hit(s, 'canada', 3); assert.deepEqual(s, c); });
test('dartbord: vakken, invoer en heen en terug', () => {
  assert.deepEqual(B.segmentAt(0, -103), { number: 20, multiplier: 3 }); assert.deepEqual(B.segmentAt(134, 0), { number: 6, multiplier: 1 });
  assert.deepEqual(B.segmentAt(0, 0), { number: 25, multiplier: 2 }); assert.equal(B.segmentAt(0, 180).number, 0);
  for (const n of B.ORDER) for (const m of [1, 2, 3]) { const p = B.pointFor({ number: n, multiplier: m }); assert.deepEqual(B.segmentAt(p.x, p.y), { number: n, multiplier: m }); }
  assert.deepEqual(B.parse('T20'), { number: 20, multiplier: 3 }); assert.equal(B.parse('t21'), null);
});
