const test = require('node:test'), assert = require('node:assert/strict'), L = require('../js/link.js'), B = require('../js/board.js');
const run = list => { let prev = [], all = []; for (const d of list) { const r = L.diff(prev, d); prev = r.now; all.push(...r.events); } return all; };
test('echte opname van een beurt: S20, T19, S19, ophalen, volgende', () => {
  const ev = run(require('./opname-beurt.json'));
  assert.deepEqual(ev.map(e => e.kind), ['pijl', 'pijl', 'pijl', 'ophalen', 'takeout']);
  assert.deepEqual(ev.slice(0, 3).map(e => B.label(e.dart)), ['20', 'T19', '19']);
  for (const e of ev.slice(0, 3)) assert.deepEqual(B.segmentAt(e.dart.x, e.dart.y), { number: e.dart.number, multiplier: e.dart.multiplier });
});
const t = (number, multiplier) => ({ segment: { number, multiplier }, coords: { x: 0, y: 0 } });
test('dezelfde melding twee keer telt één keer', () => assert.equal(run([{ throws: [t(20, 1)] }, { throws: [t(20, 1)] }]).length, 1));
test('buiten het bord is mis, ook als het vaknummer erbij staat', () => assert.equal(L.toDart(t(20, 0)).number, 0));
test('correctie in Autodarts wordt doorgegeven', () => {
  const ev = run([{ throws: [t(20, 1), t(5, 1)] }, { throws: [t(20, 3), t(5, 1)] }]); assert.equal(ev[2].kind, 'correctie'); assert.equal(ev[2].index, 0); assert.equal(ev[2].darts.length, 2);
});
test('adres', () => { assert.equal(L.clean('http://192.168.1.50/'), '192.168.1.50:3180'); assert.equal(L.clean('localhost:9'), 'localhost:9'); });
