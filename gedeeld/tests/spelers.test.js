const test = require('node:test'), assert = require('node:assert/strict'), make = require('../spelers.js');
const fresh = () => { const m = new Map(); return make({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }); };
const play = (S, game, entry) => { S.begin(game); S.board(game); return S.finish(game, entry); };
test('namen worden één keer bewaard, zonder Speler 1', () => { const S = fresh(); S.remember(['Bo', 'Speler 1', ' an ', 'bo', '']); assert.deepEqual(S.known(), ['an', 'Bo']); S.forget('BO'); assert.deepEqual(S.known(), ['an']); });
test('wie meedoet geldt voor elk spel, en er komt nooit vanzelf iemand bij', () => { const S = fresh(); assert.deepEqual(S.load(['Speler 1', 'Speler 2'], 4), ['Speler 1', 'Speler 2']); S.save(['A', 'B', 'C', 'D', 'E']); assert.deepEqual(S.load([], 4), ['A', 'B', 'C', 'D']); S.save(['A', '']); assert.deepEqual(S.load(['Speler 1'], 4), ['A']); S.save([]); assert.deepEqual(S.load(['Speler 1'], 4), []); });
test('klik op een naam: erbij, nog een klik eraf, ook de laatste', () => {
  const S = fresh(); let n = S.toggle(['Speler 1', 'Speler 2'], 'An', 3); assert.deepEqual(n, ['An']); n = S.toggle(S.toggle(n, 'Bo', 3), 'Cor', 3); assert.deepEqual(n, ['An', 'Bo', 'Cor']);
  assert.deepEqual(S.toggle(n, 'Dirk', 3), n); n = S.toggle(n, 'an', 3); assert.deepEqual(n, ['Bo', 'Cor']); n = S.toggle(S.toggle(n, 'Bo', 3), 'Cor', 3); assert.deepEqual(n, []);
});
test('lege vakken en dubbele namen doen niet mee', () => { const S = fresh(); assert.deepEqual(S.ready([' An ', '', 'an', 'Bo', '  ']), ['An', 'Bo']); });
test('alleen potjes met echte pijlen tellen', () => { const S = fresh(), e = { players: [{ name: 'An', points: 90, level: 'normaal' }, { name: 'Bo', points: 50, level: 'normaal' }] }; S.begin('de-piek'); assert.equal(S.finish('de-piek', e), null); assert.equal(S.top('de-piek').length, 0); play(S, 'de-piek', e); assert.deepEqual(S.top('de-piek').map(r => [r.name, r.value]), [['An', 90], ['Bo', 50]]); });
test('eindscherm opnieuw tekenen telt niet dubbel, en doorspelen haalt de uitslag weg', () => {
  const S = fresh(), e = { players: [{ name: 'An', won: true }, { name: 'Bo', won: false }] }; play(S, 'wereldbord', e); S.finish('wereldbord', e); assert.equal(S.top('wereldbord')[0].value, 1);
  S.playing('wereldbord'); assert.equal(S.top('wereldbord').length, 0); S.finish('wereldbord', e); assert.equal(S.top('wereldbord')[0].value, 1); play(S, 'wereldbord', e); assert.equal(S.top('wereldbord')[0].value, 2); assert.equal(S.top('wereldbord')[0].note, 'van 2 potjes');
});
test('eenden: totaal aantal punten, beste potje per speler', () => { const S = fresh(), p = (name, points) => ({ name, points, level: 'normaal' }); play(S, 'eendenjacht', { players: [p('An', 1600), p('Bo', 800)] }); play(S, 'eendenjacht', { players: [p('an', 1000), p('Bo', 100)] }); assert.deepEqual(S.top('eendenjacht').map(r => r.value), [1600, 800]); });
test('zombies: teams per niveau', () => { const S = fresh(), t = (points, level) => ({ level, points, wave: 4, won: false, players: [{ name: 'An' }, { name: 'Bo' }] }); play(S, 'zombies', t(100, 'normaal')); play(S, 'zombies', t(300, 'makkelijk')); play(S, 'zombies', t(200, 'normaal')); assert.deepEqual(S.top('zombies', 'normaal').map(r => r.value), [200, 100]); assert.equal(S.top('zombies', 'normaal')[0].name, 'An, Bo'); });
test('de piek alleen telt niet voor de lijst', () => { const S = fresh(); play(S, 'de-piek', { players: [{ name: 'An', points: 900, level: 'normaal' }] }); assert.equal(S.top('de-piek').length, 0); });
test('kapotte of volle opslag stopt het spel niet', () => { const S = make({ getItem: () => '{kapot', setItem() { throw Error('vol'); } }); S.begin('zombies'); S.board('zombies'); S.remember(['An']); assert.deepEqual(S.top('zombies'), []); assert.match(S.result('zombies', { level: 'normaal', points: 1, wave: 1, players: [{ name: 'An' }] }), /niet bewaren/); });
test('zonder opslag werkt alles, maar blijft er niets bewaard', () => { const S = make(null); S.begin('zombies'); S.board('zombies'); S.playing('zombies'); assert.deepEqual(S.load(['Speler 1'], 6), ['Speler 1']); assert.deepEqual(S.known(), []); });
test('twee vensters met hetzelfde spel zitten elkaar niet in de weg', () => {
  const m = new Map(), store = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, A = make(store), B = make(store), e = name => ({ players: [{ name, won: true }] });
  A.begin('wereldbord'); A.board('wereldbord'); B.begin('wereldbord'); B.board('wereldbord'); B.finish('wereldbord', e('Bo')); A.finish('wereldbord', e('An')); assert.deepEqual(A.top('wereldbord').map(r => r.name).sort(), ['An', 'Bo']);
  A.playing('wereldbord'); assert.deepEqual(B.top('wereldbord').map(r => r.name), ['Bo']);
  const again = make(store); again.finish('wereldbord', e('An')); assert.equal(again.top('wereldbord').length, 2); // herladen: zelfde potje
});
test('arcadescherm: altijd tien plekken, beste bovenaan, namen veilig getoond', () => {
  const S = fresh(), n = h => h.match(/<li/g).length; assert.equal(n(S.arcadeHtml('de-piek')), 10); assert.match(S.arcadeHtml('de-piek'), /eerste plek is nog vrij/);
  play(S, 'de-piek', { players: [{ name: '<An>', points: 90, level: 'normaal' }, { name: 'Bo', points: 50, level: 'normaal' }] }); const h = S.arcadeHtml('de-piek'); assert.equal(n(h), 10); assert.equal(h.match(/Nog vrij/g).length, 8); assert.match(h, /Wie verslaat &#60;An&#62;\?/); assert.ok(!h.includes('<An>'));
});
test('kaasalarm: teamscore per niveau, met het pand erbij', () => {
  const S = fresh(); play(S, 'kaasalarm', { level: 'normaal', points: 420, wave: 2, won: false, players: [{ name: 'An' }, { name: 'Bo' }] }); const t = S.top('kaasalarm', 'normaal'); assert.equal(t[0].name, 'An, Bo'); assert.equal(t[0].note, 'pand 2'); assert.equal(S.top('kaasalarm', 'makkelijk').length, 0);
});
