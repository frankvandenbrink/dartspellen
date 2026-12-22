const test = require('node:test'), assert = require('node:assert/strict'), E = require('../js/engine.js'), B = require('../js/board.js');
const d = (number, multiplier = 1) => ({ number, multiplier }), game = (...levels) => E.newGame((levels.length ? levels : ['normaal', 'normaal']).map((level, i) => ({ name: 'S' + i, level })));
const ball = (s, row, col) => s.balls.find(b => b.row === row && b.col === col), clear = s => s.balls.forEach(b => b.gone = true);
test('twintig ballen met elk een eigen nummer, alleen de onderste rij is vrij', () => { const s = game(); assert.equal(new Set(s.balls.map(b => b.number)).size, 20); assert.deepEqual(s.balls.filter(b => E.isFree(s, b)).map(b => b.row), [0, 0, 0, 0, 0, 0]); });
test('een bal weg maakt de ballen er vlak boven vrij', () => { const s = game(), ev = E.throwDart(s, d(ball(s, 0, 2).number)); assert.equal(ev[0].points, 10); assert.deepEqual(ev[1].balls.map(b => [b.row, b.col]), [[1, 1], [1, 2]]); });
test('hoger is meer waard en dubbel en triple tellen door', () => { const s = game(); ball(s, 3, 0).gone = true; E.throwDart(s, d(ball(s, 4, 0).number, 3)); assert.equal(s.players[0].points, 150); });
test('een doffe bal doet niets', () => { const s = game(); assert.equal(E.throwDart(s, d(ball(s, 2, 1).number))[0].kind, 'dof'); assert.equal(s.players[0].points, 0); });
test('buurvak telt voor de helft, alleen op makkelijk', () => { for (const [level, points] of [['makkelijk', 5], ['normaal', 0]]) {
  const s = game(level), aim = ball(s, 0, 0), k = B.ORDER.indexOf(aim.number), near = B.ORDER[(k + 1) % 20], other = B.ORDER[(k + 2) % 20];
  // zorg dat het buurvak zelf dof is en het vak daarnaast ook
  for (const [n, spot] of [[near, ball(s, 4, 0)], [other, ball(s, 4, 1)]]) { const b = s.balls.find(x => x.number === n); [b.number, spot.number] = [spot.number, b.number]; }
  E.throwDart(s, d(near)); assert.equal(s.players[0].points, points); } });
test('piek zit vast tot er een bal uit de bovenste rij weg is', () => { const s = game(); assert.equal(E.throwDart(s, d(25, 2))[0].kind, 'vast'); ball(s, 4, 1).gone = true; assert.equal(E.throwDart(s, d(25, 2))[0].kind, 'piek'); assert.equal(s.players[0].points, 200); assert.equal(s.phase, 'ophalen'); });
test('25 laat wiebelen, de tweede keer valt hij, ook bij een ander', () => { const s = game(); ball(s, 4, 0).gone = true; assert.equal(E.throwDart(s, d(25))[0].kind, 'wiebel'); s.phase = 'ophalen'; E.nextPlayer(s); assert.equal(E.throwDart(s, d(25))[0].kind, 'piek'); assert.equal(s.players[1].points, 200); });
test('op makkelijk en bij een kale boom is één keer 25 genoeg', () => { let s = game('makkelijk'); ball(s, 4, 0).gone = true; assert.equal(E.throwDart(s, d(25))[0].kind, 'piek'); s = game(); clear(s); assert.equal(E.throwDart(s, d(25))[0].kind, 'piek'); });
test('na de piek een nieuwe boom, na drie bomen klaar', () => { const s = game(); let ev; for (let i = 1; i <= 3; i++) { assert.equal(s.tree, i); ball(s, 4, 0).gone = true; E.throwDart(s, d(25, 2)); ev = E.nextPlayer(s); } assert.equal(s.result, 'klaar'); assert.deepEqual(ev[0].winners, [0]); });
test('kale boom: na twee rondes waait de piek eraf zonder punten', () => { const s = game(); clear(s); for (let i = 0; i < 3; i++) assert.equal(E.nextPlayer(s).length, 0); const ev = E.nextPlayer(s); assert.deepEqual(ev.map(e => e.kind), ['omgewaaid', 'boom']); assert.equal(s.tree, 2); });
test('geen vierde pijl', () => { const s = game(); for (let i = 0; i < 3; i++) E.throwDart(s, d(0, 0)); assert.equal(E.throwDart(s, d(20)), null); });
test('stand is op te slaan en terug te zetten', () => { const s = game(), copy = JSON.parse(JSON.stringify(s)); E.throwDart(s, d(ball(s, 0, 0).number)); E.throwDart(copy, d(ball(copy, 0, 0).number)); assert.deepEqual(copy, s); });
