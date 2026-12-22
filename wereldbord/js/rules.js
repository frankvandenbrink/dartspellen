// Spelregels. Geen DOM, geen klok: een worp erin, een nieuwe stand eruit.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Rules = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const CONTINENTS = {
    noordamerika: { name: 'Noord-Amerika', bonus: 3, lands: ['alaska', 'canada', 'groenland', 'vs', 'middenamerika'] },
    zuidamerika: { name: 'Zuid-Amerika', bonus: 2, lands: ['andes', 'brazilie', 'argentinie'] },
    europa: { name: 'Europa', bonus: 2, lands: ['scandinavie', 'westeuropa', 'oosteuropa'] },
    afrika: { name: 'Afrika', bonus: 2, lands: ['noordafrika', 'centraalafrika', 'zuidafrika'] },
    azie: { name: 'Azië', bonus: 3, lands: ['siberie', 'middenoosten', 'india', 'china'] },
    oceanie: { name: 'Oceanië', bonus: 1, lands: ['zuidoostazie', 'australie'] },
  };
  const LANDS = Object.values(CONTINENTS).flatMap(c => c.lands);

  const LINKS = [
    ['alaska', 'canada'], ['alaska', 'siberie'], ['canada', 'groenland'], ['canada', 'vs'],
    ['groenland', 'scandinavie'], ['vs', 'middenamerika'], ['middenamerika', 'andes'],
    ['andes', 'brazilie'], ['andes', 'argentinie'], ['brazilie', 'argentinie'], ['brazilie', 'noordafrika'],
    ['scandinavie', 'westeuropa'], ['scandinavie', 'oosteuropa'], ['westeuropa', 'oosteuropa'],
    ['westeuropa', 'noordafrika'], ['oosteuropa', 'middenoosten'], ['oosteuropa', 'siberie'],
    ['noordafrika', 'middenoosten'], ['noordafrika', 'centraalafrika'], ['centraalafrika', 'middenoosten'],
    ['centraalafrika', 'zuidafrika'], ['middenoosten', 'siberie'], ['middenoosten', 'india'],
    ['middenoosten', 'china'], ['india', 'china'], ['india', 'zuidoostazie'], ['china', 'siberie'],
    ['china', 'zuidoostazie'], ['zuidoostazie', 'australie'],
  ];
  const NEIGHBOURS = Object.fromEntries(LANDS.map(l => [l, []]));
  for (const [a, b] of LINKS) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a); }

  // Per aantal spelers: rondes, en hoeveel landen je direct laten winnen.
  const LENGTH = { 2: { rounds: 12, goal: 15 }, 3: { rounds: 9, goal: 13 }, 4: { rounds: 7, goal: 12 } };
  const START_ARMIES = 2;
  const HEAD_START = { 2: [1, 0], 3: [2, 1, 0], 4: [3, 2, 1, 0] };

  function shuffle(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // players: [{ name, level: 'beginner' | 'normaal' | 'gevorderd' }]
  function newGame(players, rng = Math.random) {
    const n = players.length;
    if (!LENGTH[n]) throw new Error('Speel met 2, 3 of 4 spelers.');
    const numbers = shuffle(Array.from({ length: 20 }, (_, i) => i + 1), rng);
    const dealt = shuffle(LANDS, rng);
    const lands = {};
    dealt.forEach((id, i) => { lands[id] = { number: numbers[i], owner: i % n, armies: START_ARMIES }; });
    // Wie later gooit heeft het laatste woord. Eerdere werpers krijgen daarom extra legers (zie tools/simuleer.js).
    for (let p = 0; p < n; p++) {
      const mine = LANDS.filter(id => lands[id].owner === p);
      for (let i = 0; i < HEAD_START[n][p]; i++) lands[mine[i % mine.length]].armies++;
    }
    return {
      players: players.map(p => ({ name: p.name, level: p.level || 'normaal' })),
      lands, turn: 0, round: 1, darts: [], ...LENGTH[n], result: null, notice: null,
    };
  }

  const owned = (s, p) => LANDS.filter(id => s.lands[id].owner === p);
  const armies = (s, p) => owned(s, p).reduce((sum, id) => sum + s.lands[id].armies, 0);
  const landByNumber = (s, number) => LANDS.find(id => s.lands[id].number === number);

  // Wie geen land meer heeft, mag overal binnenvallen: niemand zit werkloos toe te kijken.
  function canAttack(s, id, p = s.turn) {
    if (s.lands[id].owner === p) return false;
    return owned(s, p).length === 0 || NEIGHBOURS[id].some(x => s.lands[x].owner === p);
  }

  const weakest = (s, ids) => ids.slice().sort((a, b) => s.lands[a].armies - s.lands[b].armies)[0];
  const threatened = (s, p) => {
    const mine = owned(s, p);
    const border = mine.filter(id => NEIGHBOURS[id].some(x => s.lands[x].owner !== p));
    return border.length ? border : mine;
  };

  // Stand op volgorde: meeste landen, dan meeste legers.
  function ranking(s) {
    return s.players.map((_, p) => ({ player: p, lands: owned(s, p).length, armies: armies(s, p) }))
      .sort((a, b) => b.lands - a.lands || b.armies - a.armies);
  }

  function finish(s, reason) {
    const r = ranking(s);
    const winners = r.filter(x => x.lands === r[0].lands && x.armies === r[0].armies).map(x => x.player);
    s.result = { reason, winners, ranking: r };
  }

  // dart: { number: 1-20 | 25 | 0, multiplier: 0-3 }. Roos = 25 × 2.
  function throwDart(state, dart) {
    if (state.result || state.darts.length >= 3) return state;
    const s = structuredClone(state);
    s.notice = null;
    const p = s.turn, level = s.players[p].level, extra = level === 'beginner' ? 1 : 0;
    // Beginner: elke treffer telt 1 extra. Gevorderd: elke treffer telt 1 minder, met minstens 1.
    const powerOf = m => Math.max(1, m + (level === 'beginner' ? 1 : level === 'gevorderd' ? -1 : 0));
    const e = { kind: 'mis', player: p, dart };

    if (dart.number === 25 && dart.multiplier === 2) {
      const target = ranking(s).find(x => x.player !== p).player;
      const ids = owned(s, target).sort((a, b) => s.lands[b].armies - s.lands[a].armies);
      const land = ids[0], hit = land ? Math.min(3 + extra, s.lands[land].armies - 1) : 0;
      if (hit > 0) { s.lands[land].armies -= hit; Object.assign(e, { kind: 'luchtaanval', land, amount: hit, victim: target }); }
      else Object.assign(e, { kind: 'niets', land });
    } else if (dart.number === 25) {
      const land = weakest(s, threatened(s, p));
      if (land) { s.lands[land].armies += 2 + extra; Object.assign(e, { kind: 'versterking', land, amount: 2 + extra }); }
      else e.kind = 'niets';
    } else if (dart.number > 0 && dart.multiplier > 0) {
      const land = landByNumber(s, dart.number), L = s.lands[land], power = powerOf(dart.multiplier);
      e.land = land;
      if (L.owner === p) { L.armies += power; Object.assign(e, { kind: 'versterking', amount: power }); }
      else if (!canAttack(s, land, p)) e.kind = 'buitenbereik';
      else {
        e.victim = L.owner;
        if (power >= L.armies) {
          // Wat je overhoudt trekt het land in, met minstens één leger.
          e.amount = Math.max(1, power - L.armies);
          L.owner = p; L.armies = e.amount; e.kind = 'verovering';
        } else { L.armies -= power; Object.assign(e, { kind: 'aanval', amount: power }); }
      }
    }
    s.darts.push(e);
    if (owned(s, p).length >= s.goal) finish(s, 'landen');
    return s;
  }

  function nextPlayer(state) {
    if (state.result) return state;
    const s = structuredClone(state);
    s.darts = []; s.notice = null;
    s.turn = (s.turn + 1) % s.players.length;
    if (s.turn === 0) {
      if (s.round === s.rounds) { s.turn = s.players.length - 1; finish(s, 'rondes'); return s; }
      s.round++;
    }
    const gained = [];
    for (const c of Object.values(CONTINENTS)) {
      if (c.lands.every(id => s.lands[id].owner === s.turn)) {
        const land = weakest(s, c.lands);
        s.lands[land].armies += c.bonus;
        gained.push({ continent: c.name, land, amount: c.bonus });
      }
    }
    if (gained.length) s.notice = gained;
    return s;
  }

  return { CONTINENTS, LANDS, LINKS, NEIGHBOURS, LENGTH, newGame, throwDart, nextPlayer, HEAD_START, canAttack, owned, armies, ranking, landByNumber };
});
