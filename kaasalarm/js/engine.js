// Spelregels van Kaasalarm. Geen DOM en geen klok: tick(s, dt) schuift de tijd vooruit.
// Hoogte h: 0 is de voordeur, 5 de zolder en 6 de plek van de rat. Een kaas rolt van 6 naar beneden.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./board.js'));
  else root.Engine = factory(root.Board);
})(typeof self !== 'undefined' ? self : this, function (Board) {
  'use strict';
  const ORDER = Board.ORDER, TOP = 5, RAT = 6, HOUSES = 3, LIVES = 5, CLOSE = .4, BLOCK = .35;
  // pace = roltijd ten opzichte van een Goudse
  const TYPES = { goudse: { hp: 1, pace: 1, points: 10 }, edammer: { hp: 1, pace: .68, points: 20 }, oude: { hp: 2, pace: 1.4, points: 30 } };
  // floor = seconden per verdieping, group = gemiddeld aantal kazen per beurt in elk pand, rat = levens van de rat (zijn nummer 1 tot 3, 25 is 2, de roos 4)
  const DIFFICULTY = {
    makkelijk: { floor: 11, group: [1.3, 1.6, 1.9], rat: 2, graze: true },
    normaal: { floor: 9.5, group: [1.2, 1.4, 1.6], rat: 4, graze: false },
    moeilijk: { floor: 6.5, group: [1.3, 1.6, 1.9], rat: 4, graze: false },
  };
  const FASTER = .08, SLOW = .7; // elk pand sneller, en rustiger terwijl iemand zijn pijlen haalt

  function newGame(players, difficulty = 'normaal', seed = Math.floor(Math.random() * 2 ** 31)) {
    const s = { players: players.map(name => ({ name })), difficulty, seed, turn: 0, turns: 0, darts: [], log: [], hits: [], phase: 'gooien', pickAt: null, clock: 0, points: 0, smashed: 0, saves: 0, house: 1, floor: 0, best: 0, lives: LIVES, rat: DIFFICULTY[difficulty].rat, cheeses: [], queue: [], nextId: 1, climb: 0, result: null };
    s.climb = number(s); opening(s); return s;
  }
  // Het toeval zit in de stand zelf, zodat een beurt precies over te doen is
  function random(s) { let t = s.seed = (s.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  // Een vrij nummer, liefst met lege buren op het bord
  function number(s) {
    const taken = [...s.cheeses.map(c => c.number), s.climb].filter(Boolean).map(n => ORDER.indexOf(n));
    const free = [2, 1, 0].map(d => ORDER.filter((_, i) => taken.every(t => Math.min((i - t + 20) % 20, (t - i + 20) % 20) > d))).find(l => l.length) || ORDER;
    return free[Math.floor(random(s) * free.length)];
  }
  // In elk pand zijn er bij binnenkomst al vier kazen onderweg
  function opening(s) { for (const h of [2.8, 3.8, 4.7, 5.6]) s.cheeses.push({ id: s.nextId++, type: 'goudse', h, hp: 1, number: number(s) }); }
  function group(s, wait) {
    const g = DIFFICULTY[s.difficulty].group[s.house - 1], n = Math.floor(g) + (random(s) < g % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) { const r = random(s), type = s.turns > 0 && r < .1 + .05 * s.house ? 'oude' : s.turns > 0 && r > .9 - .1 * s.house ? 'edammer' : 'goudse'; s.queue.push({ type, at: s.clock + wait + i * 1.8 }); }
  }
  const speed = (s, c) => (s.phase === 'ophalen' ? SLOW : 1) / (DIFFICULTY[s.difficulty].floor * TYPES[c.type].pace * (1 - FASTER * (s.house - 1)));
  // Alleen wat nog boven de kaasdrager is, is gevaarlijk
  const threats = s => s.cheeses.filter(c => c.h > s.floor).sort((a, b) => a.h - b.h);
  // Over een kaas die verder weg is, springt hij heen. Vlak voor zijn neus kan dat niet meer.
  const blocked = s => threats(s).some(c => c.h <= s.floor + BLOCK);

  function tick(s, dt, replay) {
    const ev = [];
    if (s.result) return ev;
    s.clock += dt;
    while (s.queue.length && s.queue[0].at <= s.clock + 1e-9) {
      const { type } = s.queue.shift(), c = { id: s.nextId++, type, h: RAT, hp: TYPES[type].hp, number: number(s) }; s.cheeses.push(c); ev.push({ kind: 'rolt', cheese: c });
    }
    for (const c of s.cheeses.slice()) {
      if (!s.cheeses.includes(c)) continue; // net opgeruimd door een botsing
      const from = c.h; c.h -= speed(s, c) * dt;
      if (from > s.floor && c.h <= s.floor) {
        if (replay && !replay.has(c.id)) { c.h = s.floor + .08; continue; } // na een verbetering altijd nog een kans
        s.hits.push(c.id); s.lives--; ev.push({ kind: 'geraakt', cheese: c, floor: s.floor });
        s.floor = Math.max(0, s.floor - 1); s.climb = number(s);
        s.cheeses = s.cheeses.filter(x => x !== c && x.h > from); // wat al onder hem rolde, is weg
        if (s.lives <= 0) { s.result = 'verloren'; ev.push({ kind: 'verloren' }); return ev; }
      }
    }
    for (const c of s.cheeses.filter(c => c.h <= 0)) ev.push({ kind: 'plons', cheese: c });
    s.cheeses = s.cheeses.filter(c => c.h > 0); return ev;
  }
  function smash(s, c, damage, ev, how) {
    c.hp -= damage; if (c.hp > 0) return ev.push({ kind: 'deuk', cheese: c, how });
    const gap = c.h - s.floor, close = gap > 0 && gap <= CLOSE, points = TYPES[c.type].points * (close ? 2 : 1);
    s.cheeses = s.cheeses.filter(x => x !== c); s.points += points; s.smashed++; if (close) s.saves++; ev.push({ kind: 'kapot', cheese: c, points, close, how });
  }
  function climb(s, steps, ev) {
    const from = s.floor;
    while (steps-- > 0 && s.floor < TOP && !blocked(s)) { s.floor++; s.points += 25; }
    if (s.floor === from) return ev.push({ kind: 'bezet' });
    s.best = Math.max(s.best, s.floor); s.climb = number(s); ev.push({ kind: 'klim', from, to: s.floor });
    for (const c of threats(s)) if (c.h <= s.floor + BLOCK) smash(s, c, c.hp, ev, 'sprong'); // hij landt bovenop een kaas die er net aankomt
  }
  function hitRat(s, damage, ev) {
    s.rat -= damage; if (s.rat > 0) return ev.push({ kind: 'rat' });
    s.points += 200; ev.push({ kind: 'pand', house: s.house });
    if (s.house === HOUSES) { s.points += s.lives * 100; s.result = 'gewonnen'; s.cheeses = []; s.queue = []; return ev.push({ kind: 'gewonnen' }); }
    s.house++; s.floor = 0; s.lives = LIVES; s.rat = DIFFICULTY[s.difficulty].rat; s.cheeses = []; s.queue = []; s.climb = number(s); opening(s);
  }
  const copy = s => { const { log, ...rest } = s; return JSON.stringify(rest); };
  function throwDart(s, dart) {
    if (s.result || s.phase !== 'gooien') return null;
    s.log.push({ clock: s.clock, before: copy(s) }); s.darts.push(dart);
    const ev = [], m = dart.multiplier;
    if (dart.number === 25) {
      ev.push({ kind: 'kat', roos: m === 2 });
      for (const c of threats(s)) if (m === 2 || c.h <= s.floor + 1) smash(s, c, 3, ev, 'kat');
      if (s.floor === TOP) hitRat(s, m * 2, ev);
    } else if (dart.number) {
      const near = d => ORDER[(ORDER.indexOf(dart.number) + d + 20) % 20], at = n => s.cheeses.filter(c => c.number === n).sort((a, b) => a.h - b.h)[0];
      // Op zolder is het nummer dat van de rat zelf
      const go = m => s.floor === TOP ? hitRat(s, m, ev) : climb(s, m, ev), stairs = n => n === s.climb, graze = DIFFICULTY[s.difficulty].graze;
      let c = at(dart.number), left = m, how = 'pijl';
      if (!c && stairs(dart.number)) go(m);
      else {
        if (!c && graze) { c = [at(near(-1)), at(near(1))].filter(Boolean).sort((a, b) => a.h - b.h)[0]; left = 1; }
        if (!c && graze && (stairs(near(-1)) || stairs(near(1)))) go(1);
        else if (!c) ev.push({ kind: 'leeg' });
        // Wat overblijft van een dubbel of triple slaat door naar de kaas die het dichtst bij is
        while (c && left > 0) { const d = Math.min(left, c.hp); smash(s, c, d, ev, how); left -= d; how = 'doorslag'; c = threats(s)[0]; }
      }
    } else ev.push({ kind: 'mis' });
    if (s.darts.length === 3) pickup(s);
    return ev;
  }
  function pickup(s) { if (s.phase === 'gooien') { s.phase = 'ophalen'; s.pickAt = s.clock; } }
  // Vervangt de pijlen vanaf index: terug naar de stand van toen, en dan de beurt opnieuw afspelen tot nu
  function correct(s, index, darts) {
    if (!s.darts[index]) return [];
    const old = s.log.slice(), now = s.clock, pick = s.pickAt, hit = new Set(s.hits), log = s.log.slice(0, index);
    const all = darts.slice(0, 3 - index), clocks = all.map((_, i) => old[index + i]?.clock ?? now), late = all.map((_, i) => !old[index + i]);
    Object.assign(s, JSON.parse(old[index].before)); s.log = log;
    const run = to => { while (s.clock < to - 1e-9 && !s.result) tick(s, Math.min(.05, to - s.clock), hit); if (s.result) s.clock = to; };
    const ev = [], ended = pick !== null && s.darts.length + all.length < 3;
    all.forEach((d, i) => { run(clocks[i]); if (late[i]) s.phase = 'gooien'; const e = throwDart(s, d); if (!i && e) ev.push(...e); });
    if (ended) { run(pick); pickup(s); }
    run(now); return ev;
  }
  function nextPlayer(s) {
    if (s.result) return [];
    s.turn = (s.turn + 1) % s.players.length; s.turns++; s.darts = []; s.log = []; s.hits = []; s.phase = 'gooien'; s.pickAt = null; group(s, .4); return [];
  }
  return { TOP, RAT, HOUSES, LIVES, CLOSE, BLOCK, TYPES, DIFFICULTY, newGame, tick, throwDart, correct, pickup, nextPlayer, threats, blocked };
});
