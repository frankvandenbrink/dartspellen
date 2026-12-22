// Spelregels van De Piek. Geen DOM en geen klok: een worp erin, gebeurtenissen eruit.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./board.js'));
  else root.Engine = factory(root.Board);
})(typeof self !== 'undefined' ? self : this, function (Board) {
  'use strict';
  // Rijen van onder naar boven: samen precies twintig ballen
  const ROWS = [6, 5, 4, 3, 2], VALUE = [10, 20, 30, 40, 50], PEAK = 200, TREES = 3, WOBBLE = 2, BARE = 2;
  const ORDER = Board.ORDER;
  function shuffle(list, rng) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // players: [{ name, level }], level is makkelijk of normaal
  function newGame(players, rng = Math.random) {
    const s = { players: players.map(p => ({ name: p.name, level: p.level || 'normaal', points: 0, balls: 0, peaks: 0 })), tree: 0, turn: 0, darts: [], phase: 'gooien', result: null };
    plant(s, rng); return s;
  }
  function plant(s, rng) {
    const n = shuffle(ORDER, rng); let i = 0;
    s.tree++; s.fallen = false; s.wobble = 0; s.bareTurns = 0;
    s.balls = ROWS.flatMap((count, row) => Array.from({ length: count }, (_, col) => ({ row, col, number: n[i++], gone: false })));
  }
  const at = (s, row, col) => s.balls.find(b => b.row === row && b.col === col);
  // Een bal is vrij als een van de twee ballen vlak eronder weg is
  const isFree = (s, b) => !b.gone && !s.fallen && (b.row === 0 || at(s, b.row - 1, b.col).gone || at(s, b.row - 1, b.col + 1).gone);
  const peakOpen = s => !s.fallen && s.balls.some(b => b.row === ROWS.length - 1 && b.gone);
  const bare = s => s.balls.every(b => b.gone);

  function throwDart(s, dart) {
    if (s.result || s.phase !== 'gooien') return null;
    const ev = [], p = s.players[s.turn], easy = p.level === 'makkelijk'; s.darts.push(dart);
    if (dart.number === 25) {
      if (!peakOpen(s)) ev.push({ kind: 'vast' });
      else if ((s.wobble += dart.multiplier === 2 || easy || bare(s) ? WOBBLE : 1) >= WOBBLE) {
        s.fallen = true; p.points += PEAK; p.peaks++; ev.push({ kind: 'piek', points: PEAK, player: s.turn });
      } else ev.push({ kind: 'wiebel' });
    } else if (dart.number) {
      const b = s.balls.find(b => b.number === dart.number);
      if (isFree(s, b)) pick(s, p, b, VALUE[b.row] * dart.multiplier, ev, dart.multiplier);
      else {
        const k = ORDER.indexOf(dart.number), side = easy && [k + 19, k + 1].map(i => s.balls.find(x => x.number === ORDER[i % 20])).filter(x => isFree(s, x)).sort((x, y) => y.row - x.row)[0];
        if (side) pick(s, p, side, VALUE[side.row] / 2, ev, 1, true);
        else ev.push({ kind: b.gone ? 'leeg' : 'dof', ball: b });
      }
    } else ev.push({ kind: 'mis' });
    if (s.darts.length === 3 || s.fallen) s.phase = 'ophalen';
    return ev;
  }
  function pick(s, p, b, points, ev, multiplier, graze = false) {
    const before = s.balls.filter(x => isFree(s, x)), open = peakOpen(s);
    b.gone = true; p.points += points; p.balls++;
    ev.push({ kind: 'bal', ball: b, points, multiplier, graze });
    const freed = s.balls.filter(x => isFree(s, x) && !before.includes(x)); if (freed.length) ev.push({ kind: 'vrij', balls: freed });
    if (!open && peakOpen(s)) ev.push({ kind: 'open' });
  }
  function nextPlayer(s, rng = Math.random) {
    const ev = []; if (s.result) return ev;
    // Hangt er niets meer, dan valt de piek na twee rondes vanzelf, zonder punten
    if (!s.fallen && bare(s) && ++s.bareTurns >= BARE * s.players.length) { s.fallen = true; ev.push({ kind: 'omgewaaid' }); }
    s.darts = [];
    if (s.fallen && s.tree === TREES) { s.result = 'klaar'; s.phase = 'klaar'; ev.push({ kind: 'klaar', winners: winners(s) }); return ev; }
    s.turn = (s.turn + 1) % s.players.length; s.phase = 'gooien';
    if (s.fallen) { plant(s, rng); ev.push({ kind: 'boom', tree: s.tree }); }
    return ev;
  }
  const winners = s => { const top = Math.max(...s.players.map(p => p.points)); return s.players.map((_, i) => i).filter(i => s.players[i].points === top); };
  return { ROWS, VALUE, PEAK, TREES, newGame, throwDart, nextPlayer, isFree, peakOpen, bare, winners };
});
