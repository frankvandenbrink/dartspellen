// Spelregels van Superschurken. Geen DOM en geen klok: tick(s, dt) schuift de tijd vooruit.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./board.js'), require('./map-data.js'));
  else root.Engine = factory(root.Board, root.MapData);
})(typeof self !== 'undefined' ? self : this, function (Board, MapData) {
  'use strict';
  const SITES = MapData.sites, ORDER = Board.ORDER;
  // pace = reistijd ten opzichte van een zeppelin
  const TYPES = {
    zeppelin: { hp: 1, pace: 1, points: 10 },
    helikopter: { hp: 1, pace: .62, points: 20 },
    duikboot: { hp: 3, pace: 1.5, points: 30 },
    zuiger: { hp: 6, pace: 1.9, points: 100 },
  };
  // cross = reistijd in seconden, limit = bij zoveel gestolen gebouwen is het voorbij. graze: telt een pijl in het buurvak?
  const DIFFICULTY = {
    makkelijk: { cross: 60, limit: 9, graze: true },
    normaal: { cross: 54, limit: 9, graze: false },
    moeilijk: { cross: 32, limit: 8, graze: false },
  };
  // Elke beurt drie voertuigen erbij, wat er ook nog vliegt. Een golf is drie beurten.
  const Z = 'zeppelin', H = 'helikopter', D = 'duikboot';
  const WAVES = [
    [[Z, Z, Z], [Z, Z, Z], [Z, Z, H]], [[Z, Z, Z], [Z, Z, H], [Z, Z, H]], [[Z, Z, H], [Z, Z, D], [Z, Z, H]],
    [[Z, H, H], [Z, Z, D], [Z, Z, H]], [[Z, H, H], [Z, H, D], [Z, Z, H]], [[Z, H, H], [Z, Z, D], [Z, H, 'zuiger']],
  ];
  const TURNS = WAVES.length * 3, NEAR = .5, CLOSE = .2, FASTER = .05, RESCUE = 15;

  function shuffle(list, rng) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function newGame(players, difficulty = 'normaal', rng = Math.random) {
    const numbers = shuffle(ORDER, rng);
    const s = { players: players.map(name => ({ name })), difficulty, rng, sites: SITES.map((c, i) => ({ ...c, number: numbers[i], stolen: false })), points: 0, downed: 0, rescued: 0, saves: 0, turn: 0, darts: [], phase: 'gooien', wave: 1, turns: 0, vehicles: [], queue: [], nextId: 1, clock: 0, result: null };
    group(s, 1.5); return s;
  }
  const limit = s => DIFFICULTY[s.difficulty].limit, lost = s => s.sites.filter(p => p.stolen).length;
  function group(s, wait) { WAVES[s.wave - 1][s.turns % 3].forEach((type, i) => s.queue.push({ type, at: s.clock + wait + i * .6 })); }
  function spawn(s, type) {
    const aimed = new Set(s.vehicles.map(v => v.site)), open = s.sites.map((_, i) => i).filter(i => !s.sites[i].stolen);
    // Liefst elk een eigen doel; een duikboot kiest een plek aan zee
    const tries = [open.filter(i => !aimed.has(i) && (type !== D || s.sites[i].coast)), open.filter(i => !aimed.has(i)), open];
    const pick = tries.find(l => l.length), v = { id: s.nextId++, type, site: pick[Math.floor(s.rng() * pick.length)], dist: 1, hp: TYPES[type].hp, max: TYPES[type].hp, side: s.rng() };
    s.vehicles.push(v); return v;
  }
  const speed = (s, v) => 1 / (DIFFICULTY[s.difficulty].cross * TYPES[v.type].pace * (1 - FASTER * (s.wave - 1)));

  function tick(s, dt) {
    const ev = [];
    if (s.result) return ev;
    s.clock += dt;
    while (s.queue.length && s.queue[0].at <= s.clock) ev.push({ kind: 'verschijnt', vehicle: spawn(s, s.queue.shift().type) });
    for (const v of s.vehicles) v.dist -= speed(s, v) * dt;
    for (const v of s.vehicles.filter(v => v.dist <= 0)) steal(s, v, ev);
    s.vehicles = s.vehicles.filter(v => v.dist > 0);
    if (lost(s) >= limit(s)) { s.result = 'verloren'; ev.push({ kind: 'verloren' }); return ev; }
    checkWon(s, ev);
    // Niets in de lucht, niets terug te halen en nog niet gegooid: de volgende groep komt meteen
    if (!s.result && !s.darts.length && !s.vehicles.length && !s.queue.length && !lost(s)) advance(s, ev, 1);
    return ev;
  }
  function steal(s, v, ev) {
    const goal = s.sites[v.site], taken = goal.stolen ? [] : [goal];
    if (v.type === 'zuiger') { // het geheime wapen neemt ook de twee dichtstbijzijnde vrije gebouwen mee
      const busy = new Set(s.vehicles.map(x => x.site));
      taken.push(...s.sites.filter((p, i) => p !== goal && !p.stolen && !busy.has(i)).sort((a, b) => Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y)).slice(0, 2));
    }
    taken.forEach(p => p.stolen = true); ev.push({ kind: 'gestolen', vehicle: v, sites: taken });
  }
  function checkWon(s, ev) { if (!s.result && s.turns >= TURNS - 1 && !s.queue.length && !s.vehicles.length) { s.result = 'gewonnen'; ev.push({ kind: 'gewonnen' }); } }
  function hurt(s, v, damage, ev, how) {
    v.hp -= damage;
    if (v.hp > 0) return ev.push({ kind: 'geraakt', vehicle: v, damage, how });
    const close = v.dist <= CLOSE, points = TYPES[v.type].points * (close ? 2 : 1);
    s.points += points; s.downed++; if (close) s.saves++;
    s.vehicles = s.vehicles.filter(x => x !== v); ev.push({ kind: 'neer', vehicle: v, how, points, close });
  }
  const nearest = list => list.slice().sort((a, b) => a.dist - b.dist)[0];
  const inbound = (s, i) => nearest(s.vehicles.filter(v => v.site === i));
  const siteOf = (s, number) => s.sites.findIndex(p => p.number === number);

  // Raakt de plek: voertuig eerst, anders een gestolen gebouw terug. Geeft terug hoeveel er van de worp overblijft.
  function strike(s, i, power, ev, how) {
    const v = inbound(s, i);
    if (v) { const d = Math.min(power, v.hp); hurt(s, v, d, ev, how); return power - d; }
    if (s.sites[i].stolen) { s.sites[i].stolen = false; s.rescued++; s.points += RESCUE; ev.push({ kind: 'terug', site: s.sites[i], points: RESCUE }); return power - 1; }
    return -1;
  }
  function throwDart(s, dart) {
    if (s.result || s.phase !== 'gooien') return null;
    const ev = []; s.darts.push(dart);
    if (dart.number === 25) {
      const roos = dart.multiplier === 2; ev.push({ kind: 'afweer', roos });
      for (const v of s.vehicles.slice()) if (roos || v.dist <= NEAR) hurt(s, v, roos ? 3 : 1, ev, 'afweer');
    } else if (dart.number) {
      const i = siteOf(s, dart.number); let left = strike(s, i, dart.multiplier, ev, 'pijl');
      if (left < 0) {
        const k = ORDER.indexOf(dart.number), side = nearest([k + 19, k + 1].map(n => inbound(s, siteOf(s, ORDER[n % 20]))).filter(Boolean));
        if (side && DIFFICULTY[s.difficulty].graze) hurt(s, side, 1, ev, 'schampschot'); else ev.push({ kind: 'leeg', site: s.sites[i] });
      }
      // Wat overblijft van een dubbel of triple springt over naar het voertuig dat het verst is
      while (left > 0 && s.vehicles.length) { const v = nearest(s.vehicles), d = Math.min(left, v.hp); hurt(s, v, d, ev, 'doorslag'); left -= d; }
    } else ev.push({ kind: 'mis' });
    if (s.darts.length === 3) s.phase = 'ophalen';
    checkWon(s, ev); return ev;
  }
  function nextPlayer(s) {
    const ev = []; if (s.result) return ev;
    s.turn = (s.turn + 1) % s.players.length; s.darts = []; s.phase = 'gooien';
    return advance(s, ev, .3);
  }
  function advance(s, ev, wait) {
    if (++s.turns >= TURNS) return ev;
    if (s.turns % 3 === 0) { s.wave++; ev.push({ kind: 'golf', wave: s.wave }); }
    group(s, wait); return ev;
  }
  return { SITES, TYPES, DIFFICULTY, WAVES, TURNS, NEAR, CLOSE, newGame, tick, throwDart, nextPlayer, spawn, lost, limit };
});
