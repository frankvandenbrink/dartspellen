// Spelregels van Eendenjacht. Geen DOM en geen klok: tick(s, dt) schuift de tijd vooruit.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./board.js'));
  else root.Engine = factory(root.Board);
})(typeof self !== 'undefined' ? self : this, function (Board) {
  'use strict';
  const RING = Board.ORDER;
  // stay = hoe lang hij blijft ten opzichte van een gewone eend
  const TYPES = { woerd: { points: 100, stay: 1 }, taling: { points: 200, stay: .72 }, goud: { points: 500, stay: 1 } };
  const LEVELS = { makkelijk: { stay: 1.4, graze: true }, normaal: { stay: 1, graze: false }, moeilijk: { stay: .72, graze: false } };
  const ROUNDS = 6; // voor elk aantal spelers gelijk, zodat scores te vergelijken zijn
  const INTRO = 7, FIRST = 16, LAST = 11, HOP = 3.5, GRACE = 1, PERFECT = 300, IDLE = 6;

  function newGame(players, rng = Math.random) {
    const s = { players: players.map(p => ({ name: p.name, level: p.level || 'normaal', score: 0, hits: 0 })), rounds: ROUNDS, round: 1, turn: 0, clock: 0, nextId: 1, rng, result: null };
    startTurn(s); return s;
  }
  const progress = s => s.rounds > 1 ? (s.round - 1) / (s.rounds - 1) : 0;
  const gap = (a, b) => { const d = Math.abs(RING.indexOf(a) - RING.indexOf(b)); return Math.min(d, 20 - d); };

  function duck(s, type, slot, taken) {
    const free = RING.filter(n => taken.every(t => gap(n, t) > 2));
    const stay = (FIRST + (LAST - FIRST) * progress(s)) * TYPES[type].stay * LEVELS[s.players[s.turn].level].stay;
    return { id: s.nextId++, type, slot, number: free[Math.floor(s.rng() * free.length)], prev: 0, hopAt: -9, stay, left: stay, state: 'riet', goneAt: -9 };
  }
  function startTurn(s) {
    s.phase = 'intro'; s.wait = INTRO; s.darts = []; s.perfect = false; s.ducks = [];
    const p = progress(s);
    for (let i = 0; i < 3; i++) {
      const r = s.rng(), type = r < .06 + .12 * p ? 'goud' : r < .25 + .4 * p ? 'taling' : 'woerd';
      s.ducks.push(duck(s, type, i, s.ducks.map(d => d.number)));
    }
  }
  function launch(s, ev) { s.phase = 'gooien'; for (const d of s.ducks) if (d.state === 'riet') { d.state = 'vliegt'; ev.push({ kind: 'opvliegen', duck: d }); } }
  const flying = s => s.ducks.filter(d => d.state === 'vliegt');

  function endTurn(s, ev) {
    s.phase = 'ophalen'; s.wait = IDLE;
    for (const d of flying(s)) { d.state = 'weg'; d.goneAt = s.clock; ev.push({ kind: 'ontsnapt', duck: d }); }
    ev.push({ kind: 'beurtklaar', hits: s.ducks.filter(d => d.state === 'raak').length });
  }
  function tick(s, dt) {
    const ev = [];
    if (s.result) return ev;
    s.clock += dt;
    if (s.phase === 'intro') { if ((s.wait -= dt) <= 0) launch(s, ev); }
    else if (s.phase === 'gooien') {
      for (const d of flying(s)) {
        d.left -= dt;
        if (d.type === 'goud' && d.left > 0 && s.clock - Math.max(d.hopAt, s.clock - (d.stay - d.left)) >= HOP) {
          d.prev = d.number; d.number = RING[(RING.indexOf(d.number) + 1) % 20]; d.hopAt = s.clock; ev.push({ kind: 'verspringt', duck: d });
        }
        if (d.left <= 0) { d.state = 'weg'; d.goneAt = s.clock; ev.push({ kind: 'ontsnapt', duck: d }); }
      }
      if (!flying(s).length) endTurn(s, ev);
    } else if (!s.darts.length && (s.wait -= dt) <= 0) { nextPlayer(s, ev); } // niets in het bord, dus er valt ook niets op te halen
    return ev;
  }

  // Welke eenden raakt deze pijl? targets: [{ duck, numbers }] zoals het was op het moment van gooien.
  function shots(targets, dart, level) {
    const rank = (a, b) => TYPES[b.duck.type].points - TYPES[a.duck.type].points, open = targets.filter(t => t.duck.state !== 'raak').sort(rank);
    if (!dart.number) return [];
    if (dart.number === 25) return (dart.multiplier === 2 ? open : open.slice(0, 1)).map(t => ({ duck: t.duck, points: TYPES[t.duck.type].points, how: dart.multiplier === 2 ? 'roos' : 'bull' }));
    const hit = open.find(t => t.numbers.includes(dart.number));
    if (hit) return [{ duck: hit.duck, points: TYPES[hit.duck.type].points * dart.multiplier, how: 'raak' }];
    const near = LEVELS[level].graze && open.find(t => gap(t.duck.number, dart.number) === 1);
    return near ? [{ duck: near.duck, points: TYPES[near.duck.type].points / 2, how: 'schampschot' }] : [];
  }
  function score(s, rec, ev) {
    const p = s.players[s.turn];
    rec.hits = shots(rec.targets, rec.dart, p.level);
    for (const h of rec.hits) { h.duck.state = 'raak'; p.score += h.points; p.hits++; ev.push({ kind: 'raak', ...h }); }
    if (!rec.hits.length) ev.push({ kind: 'mis', dart: rec.dart });
    if (!s.perfect && s.ducks.every(d => d.state === 'raak')) {
      s.perfect = true; p.score += PERFECT; ev.push({ kind: 'perfect', points: PERFECT });
      if (s.phase === 'gooien' && s.darts.length < 3) { // pijlen over: een gouden toegift
        const extra = duck(s, 'goud', 1, []); extra.state = 'vliegt'; extra.bonus = true; s.ducks.push(extra); ev.push({ kind: 'opvliegen', duck: extra });
      }
    }
  }
  function throwDart(s, dart) {
    if (s.result || s.darts.length >= 3) return null;
    const ev = [];
    if (s.phase === 'intro') launch(s, ev);
    // Het bord meldt een pijl iets later dan hij landt: net verdwenen eenden en net versprongen nummers tellen nog
    const targets = s.ducks.filter(d => d.state === 'vliegt' || (d.state === 'weg' && s.clock - d.goneAt < GRACE))
      .map(d => ({ duck: d, numbers: s.clock - d.hopAt < GRACE ? [d.number, d.prev] : [d.number] }));
    const rec = { dart, targets, hits: [] };
    s.darts.push(rec); ev.push({ kind: 'schot', dart }); score(s, rec, ev);
    if (s.phase === 'gooien' && (s.darts.length === 3 || !flying(s).length)) endTurn(s, ev);
    return ev;
  }
  // Autodarts heeft een pijl verbeterd: draai de oude terug en tel de nieuwe
  function correct(s, index, dart) {
    const rec = s.darts[index], p = s.players[s.turn], ev = [];
    if (!rec || s.result) return ev;
    for (const h of rec.hits) { p.score -= h.points; p.hits--; h.duck.state = s.phase === 'gooien' && h.duck.left > 0 ? 'vliegt' : 'weg'; ev.push({ kind: 'terug', duck: h.duck }); }
    if (s.perfect && s.ducks.some(d => !d.bonus && d.state !== 'raak')) { s.perfect = false; p.score -= PERFECT; }
    rec.dart = dart; score(s, rec, ev); return ev;
  }
  function nextPlayer(s, ev = []) {
    if (s.result) return ev;
    if (++s.turn >= s.players.length) { s.turn = 0; s.round++; }
    if (s.round > s.rounds) {
      s.round = s.rounds; s.phase = 'klaar';
      s.result = s.players.map((p, i) => ({ player: i, score: p.score, hits: p.hits })).sort((a, b) => b.score - a.score || b.hits - a.hits);
      ev.push({ kind: 'uitslag' });
    } else { startTurn(s); ev.push({ kind: 'beurt' }); }
    return ev;
  }
  // Pijlen eruit terwijl de beurt nog liep (bijvoorbeeld na een afketser)
  function stopTurn(s) { const ev = []; if (s.phase === 'gooien') endTurn(s, ev); return ev; }
  return { TYPES, LEVELS, ROUNDS, INTRO, PERFECT, newGame, tick, throwDart, correct, nextPlayer, stopTurn, progress, gap };
});
