// Spelregels van de zombie-aanval. Geen DOM en geen klok: tick(s, dt) schuift de tijd vooruit.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./board.js'));
  else root.Engine = factory(root.Board);
})(typeof self !== 'undefined' ? self : this, function (Board) {
  'use strict';
  const LANES = Board.ORDER;
  // pace = looptijd ten opzichte van een gewone zombie
  const TYPES = {
    slenteraar: { hp: 1, pace: 1, points: 10 },
    renner: { hp: 1, pace: .62, points: 20 },
    bruut: { hp: 3, pace: 1.5, points: 30 },
    baas: { hp: 6, pace: 1.9, points: 100 },
  };
  // cross = seconden van de rand tot het huis, repair = ramen terug na een golf. graze: telt een pijl in het buurvak als treffer?
  const DIFFICULTY = {
    makkelijk: { cross: 50, repair: 1, graze: true },
    normaal: { cross: 40, repair: 2, graze: false },
    moeilijk: { cross: 26, repair: 2, graze: false },
  };
  // Elke beurt komt er een groep van drie bij, wat er ook nog loopt. Een golf is drie beurten.
  const S = 'slenteraar', R = 'renner', B = 'bruut';
  const WAVES = [
    [[S, S, S], [S, S, S], [S, S, S]], [[S, S, S], [S, S, R], [S, S, R]], [[S, S, R], [S, S, B], [S, S, R]],
    [[S, R, R], [S, S, B], [S, S, R]], [[S, R, R], [S, R, B], [S, S, R]], [[S, R, R], [S, S, B], [S, R, 'baas']],
  ];
  const TURNS = WAVES.length * 3;
  const LIVES = 5, NEAR = .55, CLOSE = .22, FASTER = .05; // CLOSE: zo dicht bij het huis is het 'net op tijd'

  function newGame(players, difficulty = 'normaal', rng = Math.random) {
    const s = { players: players.map(name => ({ name })), points: 0, kills: 0, saves: 0, log: [], entered: [], difficulty, rng, turn: 0, darts: [], phase: 'gooien', wave: 1, turns: 0, lives: LIVES, zombies: [], queue: [], nextId: 1, clock: 0, result: null };
    group(s, 1.5); return s;
  }
  // De groep van deze beurt klimt kort na elkaar uit het graf
  function group(s, wait) { WAVES[s.wave - 1][s.turns % 3].forEach((type, i) => s.queue.push({ type, at: s.clock + wait + i * .6 })); }
  function spawn(s, type) {
    // Liefst een vak met lege buren, zodat elke zombie een duidelijk mikpunt is
    const taken = s.zombies.map(z => z.lane), far = d => LANES.map((_, i) => i).filter(i => taken.every(t => Math.min((i - t + 20) % 20, (t - i + 20) % 20) > d));
    const free = [2, 1, 0].map(far).find(l => l.length) || LANES.map((_, i) => i);
    const lane = free[Math.floor(s.rng() * free.length)], T = TYPES[type];
    const z = { id: s.nextId++, type, lane, dist: 1, hp: T.hp, max: T.hp };
    s.zombies.push(z); return z;
  }
  const speed = (s, z) => 1 / (DIFFICULTY[s.difficulty].cross * TYPES[z.type].pace * (1 - FASTER * (s.wave - 1)));

  function enter(s, z, clock) { const cost = Math.min(1, s.lives); s.lives -= cost; s.entered.push({ z, clock, cost }); }
  function tick(s, dt) {
    const ev = [];
    if (s.result) return ev; // ze lopen altijd door, ook als iemand zijn pijlen haalt
    s.clock += dt;
    while (s.queue.length && s.queue[0].at <= s.clock) ev.push({ kind: 'verschijnt', zombie: spawn(s, s.queue.shift().type) });
    for (const z of s.zombies) z.dist -= speed(s, z) * dt;
    for (const z of s.zombies.filter(z => z.dist <= 0)) {
      enter(s, z, s.clock); ev.push({ kind: 'binnen', zombie: z });
    }
    s.zombies = s.zombies.filter(z => z.dist > 0);
    if (!s.lives) { s.result = 'verloren'; ev.push({ kind: 'verloren' }); }
    else {
      checkWon(s, ev);
      // Leeg kerkhof en nog geen pijl gegooid: niets te raken en niets op te halen, dus de volgende groep komt meteen
      if (!s.result && !s.darts.length && !s.zombies.length && !s.queue.length) advance(s, ev, 1);
    }
    return ev;
  }
  // Gewonnen: alle groepen zijn geweest en er loopt niets meer
  function checkWon(s, ev) { if (!s.result && s.turns >= TURNS - 1 && !s.queue.length && !s.zombies.length) { s.result = 'gewonnen'; ev.push({ kind: 'gewonnen' }); } }
  function hurt(s, z, damage, ev, how) {
    const hit = { z, damage, points: 0, close: false, dead: false }; z.hp -= damage; s.log.at(-1).hits.push(hit);
    if (z.hp > 0) return ev.push({ kind: 'geraakt', zombie: z, damage, how });
    const close = z.dist <= CLOSE, points = TYPES[z.type].points * (close ? 2 : 1);
    Object.assign(hit, { points, close, dead: true });
    s.points += points; s.kills++; if (close) s.saves++;
    s.zombies = s.zombies.filter(x => x !== z); ev.push({ kind: 'dood', zombie: z, how, points, close });
  }
  const front = (s, lane) => s.zombies.filter(z => z.lane === (lane + 20) % 20).sort((a, b) => a.dist - b.dist)[0];

  function throwDart(s, dart) {
    if (s.result || s.phase !== 'gooien') return null;
    const ev = play(s, dart); checkWon(s, ev); return ev;
  }
  function play(s, dart) {
    const ev = [];
    s.darts.push(dart); s.log.push({ clock: s.clock, hits: [] }); // logboek, om een pijl te kunnen verbeteren
    if (dart.number === 25) {
      const roos = dart.multiplier === 2;
      ev.push({ kind: 'granaat', roos });
      for (const z of s.zombies.slice()) if (roos || z.dist <= NEAR) hurt(s, z, roos ? 3 : 1, ev, 'granaat');
    } else if (dart.number) {
      const lane = LANES.indexOf(dart.number), z = front(s, lane);
      if (z) {
        // Wat er overblijft van een dubbel of triple springt over naar de zombie die het dichtst bij het huis is
        let left = dart.multiplier, next = z, how = 'pijl';
        while (left > 0 && next) { const d = Math.min(left, next.hp); hurt(s, next, d, ev, how); left -= d; how = 'doorslag'; next = s.zombies.slice().sort((a, b) => a.dist - b.dist)[0]; }
      }
      else {
        const side = [front(s, lane - 1), front(s, lane + 1)].filter(Boolean).sort((a, b) => a.dist - b.dist)[0];
        if (side && DIFFICULTY[s.difficulty].graze) hurt(s, side, 1, ev, 'schampschot');
        else ev.push({ kind: 'leeg', lane });
      }
    } else ev.push({ kind: 'mis' });
    if (s.darts.length === 3) s.phase = 'ophalen';
    return ev;
  }
  // Vervangt de pijlen vanaf index. De zombies stonden toen verder weg, dus elke pijl telt op de plek van dat moment.
  // Wie onterecht was neergehaald, loopt verder waar hij nu had moeten zijn. Wie intussen binnen is, kan alsnog geraakt zijn.
  function correct(s, index, darts) {
    if (!s.darts[index]) return [];
    const ended = s.phase === 'ophalen', old = s.log.splice(index), revived = new Set(), move = (z, sec) => { z.dist -= speed(s, z) * sec; };
    s.result = null;
    for (const rec of old.slice().reverse()) for (const h of rec.hits.slice().reverse()) {
      h.z.hp += h.damage; if (!h.dead) continue;
      s.points -= h.points; s.kills--; if (h.close) s.saves--;
      move(h.z, s.clock - rec.clock); s.zombies.push(h.z); revived.add(h.z);
    }
    const inside = s.entered.filter(x => x.clock >= old[0].clock); s.entered = s.entered.filter(x => !inside.includes(x));
    for (const x of inside) { s.lives += x.cost; move(x.z, s.clock - x.clock); s.zombies.push(x.z); }
    s.darts.length = index; const ev = [];
    darts.slice(0, 3 - index).forEach((dart, i) => {
      const clock = old[i]?.clock ?? s.clock, ago = s.clock - clock;
      s.zombies.forEach(z => move(z, -ago)); const later = s.zombies.filter(z => z.dist > 1.0001 || z.dist <= 0); // nog niet op het kerkhof, of al binnen
      s.zombies = s.zombies.filter(z => !later.includes(z));
      const now = play(s, dart); s.log.at(-1).clock = clock; if (!i) ev.push(...now);
      s.zombies.push(...later); s.zombies.forEach(z => move(z, ago));
    });
    for (const x of inside) if (s.zombies.includes(x.z)) { s.zombies = s.zombies.filter(z => z !== x.z); enter(s, x.z, x.clock); } // ook nu niet geraakt
    for (const z of s.zombies) if (revived.has(z)) z.dist = Math.max(z.dist, .08); // nog net een kans
    s.phase = ended || s.darts.length === 3 ? 'ophalen' : 'gooien'; if (s.lives) checkWon(s, ev); else s.result = 'verloren'; return ev;
  }
  function nextPlayer(s) {
    const ev = [];
    if (s.result) return ev;
    s.turn = (s.turn + 1) % s.players.length; s.darts = []; s.log = []; s.entered = []; s.phase = 'gooien';
    return advance(s, ev, .3);
  }
  function advance(s, ev, wait) {
    if (++s.turns >= TURNS) return ev; // alles is geweest, alleen nog opruimen
    if (s.turns % 3 === 0) { const repaired = s.lives < LIVES; s.lives = Math.min(LIVES, s.lives + DIFFICULTY[s.difficulty].repair); s.wave++; ev.push({ kind: 'golf', wave: s.wave, repaired }); }
    group(s, wait); return ev;
  }
  return { LANES, TYPES, DIFFICULTY, WAVES, TURNS, LIVES, NEAR, CLOSE, newGame, tick, throwDart, correct, nextPlayer, spawn };
});
