// Rijgedrag, banen en raceregels. Geen DOM en geen klok: stand en knoppen erin, 1/60 seconde verder eruit.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Engine = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const WIDTH = 1600, HEIGHT = 820, HALF = 58, RADIUS = 21, STEP = 1 / 60, GAP = 12; // GAP: afstand tussen twee meetpunten op de baan
  const TOP = 345, TURN = 3.5, SPIN = 1.1, PUDDLE = 14, RESPAWN = 4, CHARGED = .5;

  const PLANS = [
    { name: 'De Toog', laps: 10, table: 'eik', pads: [.1, .47], boxes: [.24, .6, .86],
      points: [[300, 715], [800, 715], [1290, 715], [1500, 590], [1500, 260], [1330, 110], [1130, 190], [1040, 400], [860, 500], [680, 400], [590, 190], [400, 100], [165, 190], [105, 440], [140, 640]] },
    { name: 'De Biljarttafel', laps: 7, table: 'laken', pads: [.08, .7], boxes: [.2, .5, .82],
      points: [[330, 725], [900, 725], [1370, 720], [1510, 600], [1370, 500], [1050, 490], [760, 520], [610, 420], [750, 310], [1080, 300], [1370, 290], [1510, 185], [1370, 90], [900, 95], [420, 90], [170, 170], [250, 340], [230, 480], [110, 610]] },
    { name: 'Het Terras', laps: 10, table: 'zink', pads: [.44, .62], boxes: [.14, .36, .76],
      points: [[270, 725], [540, 715], [690, 570], [710, 390], [860, 270], [1010, 390], [1030, 570], [1180, 715], [1370, 710], [1505, 570], [1490, 300], [1350, 120], [1010, 90], [620, 90], [440, 220], [410, 400], [250, 480], [105, 600]] },
  ];

  /* Van hoekpunten naar een gladde baan met om de 12 beeldpunten een meetpunt */
  function build(plan) {
    const p = plan.points, n = p.length, fine = [];
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [p[(i + n - 1) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]];
      for (let k = 0; k < 40; k++) { const t = k / 40, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); fine.push([f(0), f(1)]); }
    }
    const dist = [0]; for (let i = 1; i <= fine.length; i++) { const q = fine[i % fine.length], r = fine[i - 1]; dist.push(dist[i - 1] + Math.hypot(q[0] - r[0], q[1] - r[1])); }
    const length = dist[fine.length], N = Math.round(length / GAP), path = [];
    for (let i = 0, j = 0; i < N; i++) { const at = i / N * length; while (dist[j + 1] < at) j++; const t = (at - dist[j]) / (dist[j + 1] - dist[j]), q = fine[j], r = fine[(j + 1) % fine.length]; path.push({ x: q[0] + (r[0] - q[0]) * t, y: q[1] + (r[1] - q[1]) * t }); }
    path.forEach((q, i) => { const r = path[(i + 2) % N], o = path[(i + N - 2) % N]; q.a = Math.atan2(r.y - o.y, r.x - o.x); });
    const at = (f, side = 0) => { const q = path[Math.round(f * N) % N]; return { x: q.x - Math.sin(q.a) * side, y: q.y + Math.cos(q.a) * side, a: q.a }; };
    return { ...plan, path, N, length, pads: plan.pads.map(f => at(f)), boxes: plan.boxes.flatMap(f => [-34, 0, 34].map(side => at(f, side))), solids: solids(path, plan.name) };
  }
  // Glazen en schaaltjes naast de baan. Vaste plek per baan, en nooit op de baan.
  function solids(path, seed) {
    let r = [...seed].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7); const rnd = () => (r = Math.imul(r ^ r >>> 15, 1 | r) + 0x6D2B79F5 >>> 0) / 2 ** 32, out = [];
    for (let k = 0; k < 900 && out.length < 11; k++) {
      const kind = ['bier', 'bier', 'schaal', 'viltje', 'pinda', 'dart'][k % 6], size = { bier: 36, schaal: 52, viltje: 34, pinda: 24, dart: 40 }[kind], x = 50 + rnd() * (WIDTH - 100), y = 50 + rnd() * (HEIGHT - 100);
      if (path.every(q => Math.hypot(q.x - x, q.y - y) > HALF + size + 14) && out.every(o => Math.hypot(o.x - x, o.y - y) > o.size + size + 12)) out.push({ kind, x, y, size, a: rnd() * 6.28, hard: kind === 'bier' || kind === 'schaal' });
    }
    return out;
  }
  const TRACKS = PLANS.map(build);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function random(s) { s.seed = s.seed + 0x6D2B79F5 | 0; let t = Math.imul(s.seed ^ s.seed >>> 15, 1 | s.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; }

  // bonus: wie de vorige dartronde verloor, begint met een turbo op zak
  function newRace({ track = 0, laps, seed = 1, bonus = [] } = {}) {
    const T = TRACKS[track], cars = [0, 1].map(i => { const back = 6, q = T.path[T.N - back], side = (i + seed) % 2 ? 26 : -26; return { x: q.x - Math.sin(q.a) * side, y: q.y + Math.cos(q.a) * side, a: q.a, vx: 0, vy: 0, idx: T.N - back, prog: -back, item: bonus[i] ? 'turbo' : null, turbo: 0, spin: 0, wheel: 0, charge: 0, drifting: false, off: 0, wrong: 0, onTrack: true, finish: null, lapAt: 0, best: null, held: false, safe: 0 }; });
    return { track, laps: laps || T.laps, seed, t: -3, cars, puddles: [], balls: [], taken: T.boxes.map(() => 0), close: null, result: null };
  }

  const lap = (s, i) => clamp(Math.floor(s.cars[i].prog / TRACKS[s.track].N) + 1, 1, s.laps);
  const leader = s => s.cars[0].prog === s.cars[1].prog ? 0 : s.cars[0].prog > s.cars[1].prog ? 0 : 1;
  const hit = (s, i, ev, why) => { const c = s.cars[i]; if (c.spin > 0 || c.safe > 0) return; c.spin = SPIN; c.safe = SPIN + 1.2; c.turbo = 0; c.charge = 0; ev.push({ type: 'tol', i, why }); };

  function step(s, inputs) {
    const ev = [], dt = STEP, T = TRACKS[s.track]; if (s.result) return ev;
    const before = s.t; s.t += dt;
    if (s.t < 0) { if (Math.ceil(-before) !== Math.ceil(-s.t)) ev.push({ type: 'tel', n: Math.ceil(-s.t) }); return ev; }
    if (before < 0) ev.push({ type: 'start' });
    s.taken = s.taken.map(v => Math.max(0, v - dt));

    s.cars.forEach((c, i) => {
      const k = c.finish != null ? { steer: 0, gas: 0, brake: .4 } : inputs[i] || {}, other = s.cars[1 - i];
      let steer = clamp(k.steer || 0, -1, 1), gas = clamp(k.gas || 0, 0, 1), brake = clamp(k.brake || 0, 0, 1);
      c.safe = Math.max(0, c.safe - dt); if (c.spin > 0) { c.spin = Math.max(0, c.spin - dt); steer = gas = brake = 0; }
      c.wheel += clamp(steer - c.wheel, -10 * dt, 10 * dt); steer = c.wheel; // het stuur draait vloeiend in, ook met toetsen
      const fx = Math.cos(c.a), fy = Math.sin(c.a); let vf = c.vx * fx + c.vy * fy, vl = -c.vx * fy + c.vy * fx;
      // Driften: kont uitgooien laadt een turbo op
      const drift = !!k.drift && c.spin === 0 && vf > 100;
      if (drift) { if (Math.abs(steer) > .3) { const was = c.charge; c.charge += dt; if (was < CHARGED && c.charge >= CHARGED) ev.push({ type: 'geladen', i }); } }
      else { if (c.charge >= CHARGED && c.spin === 0) { c.turbo = Math.max(c.turbo, Math.min(1.1, c.charge * .85)); ev.push({ type: 'turbo', i, drift: true }); } c.charge = 0; }
      c.drifting = drift;
      if (c.turbo > 0) c.turbo = Math.max(0, c.turbo - dt);
      // Wie ver achter ligt, zuigt een beetje mee
      const behind = clamp((other.prog - c.prog) * GAP / 900, 0, 1), top = TOP * (1 + .05 * behind) * (c.onTrack ? 1 : .5);
      if (c.turbo > 0) vf += (top * 1.42 - vf) * 5 * dt;
      else if (brake > gas) vf += (-120 * brake - vf) * (vf > 0 ? 3.2 : 1.6) * dt;
      else vf += (top * gas - vf) * (gas && vf < top * gas ? 1.7 : c.onTrack ? 1.1 : 3) * dt;
      const slid = vl; vl *= Math.exp(-(c.spin > 0 ? 1.2 : drift ? 3.4 : 9) * dt); if (drift && vf > 0) vf = Math.min(Math.max(vf, top), vf + Math.abs(slid - vl) * .9); // een drift houdt vaart
      const bite = clamp(vf / 130, -1, 1) * (1 - .22 * clamp(vf / (TOP * 1.4), 0, 1)); c.a = wrap(c.a + steer * TURN * (drift ? 1.15 : 1) * bite * dt);
      c.vx = fx * vf - fy * vl; c.vy = fy * vf + fx * vl; c.x += c.vx * dt; c.y += c.vy * dt; c.speed = vf;
      // Rand van de tafel, glazen en schaaltjes
      for (const [ax, v, max] of [['x', 'vx', WIDTH], ['y', 'vy', HEIGHT]]) if (c[ax] < RADIUS || c[ax] > max - RADIUS) { c[ax] = clamp(c[ax], RADIUS, max - RADIUS); if (Math.abs(c[v]) > 90) ev.push({ type: 'bots', i }); c[v] *= -.4; }
      for (const o of T.solids) if (o.hard) { const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy) || 1, need = o.size + RADIUS; if (d < need) { const nx = dx / d, ny = dy / d, into = c.vx * nx + c.vy * ny; c.x = o.x + nx * need; c.y = o.y + ny * need; if (into < 0) { c.vx -= 1.5 * into * nx; c.vy -= 1.5 * into * ny; if (into < -90) ev.push({ type: 'bots', i, glas: true }); } } }
      progress(s, c, i, T, ev);
      // Knop voor het voorwerp: één keer per druk
      if (k.use && !c.held && c.item && c.spin === 0 && c.finish == null) use(s, c, i, T, ev); c.held = !!k.use;
      T.pads.forEach(p => { if (Math.hypot(p.x - c.x, p.y - c.y) < 46 && c.turbo < .5) { c.turbo = .8; ev.push({ type: 'turbo', i }); } });
      T.boxes.forEach((b, n) => { if (!s.taken[n] && Math.hypot(b.x - c.x, b.y - c.y) < 34) { s.taken[n] = RESPAWN; if (!c.item && c.finish == null) { const r = random(s); c.item = c.prog < other.prog ? (r < .5 ? 'turbo' : 'bal') : (r < .6 ? 'plas' : r < .85 ? 'turbo' : 'bal'); ev.push({ type: 'pak', i, item: c.item }); } else ev.push({ type: 'dop', i }); } });
      s.puddles.forEach(p => { if (!p.gone && s.t > p.from && Math.hypot(p.x - c.x, p.y - c.y) < 36) { p.gone = true; hit(s, i, ev, 'plas'); } });
    });
    bump(s, ev); roll(s, T, ev);
    s.puddles = s.puddles.filter(p => !p.gone && s.t < p.until);
    finish(s, T, ev); return ev;
  }

  // Voortgang alleen langs de baan zelf: afsnijden levert niets op en zet je terug
  function progress(s, c, i, T, ev) {
    const N = T.N; let best = Infinity, by = 0; for (let k = -10; k <= 16; k++) { const q = T.path[(c.idx + k + N) % N], d = (q.x - c.x) ** 2 + (q.y - c.y) ** 2; if (d < best) { best = d; by = k; } }
    const d = Math.sqrt(best), full = Math.floor(c.prog / N); c.idx = (c.idx + by + N) % N; c.prog += by; c.onTrack = d < HALF + 6;
    const q = T.path[c.idx], facing = Math.cos(c.a - q.a); c.wrong = facing < -.3 && c.speed > 40 ? c.wrong + STEP : 0;
    c.off = d > 135 ? c.off + STEP : 0;
    if (c.off > .9) { Object.assign(c, { x: q.x, y: q.y, a: q.a, vx: 0, vy: 0, off: 0, spin: 0, charge: 0, safe: 1.5, onTrack: true }); ev.push({ type: 'terug', i }); }
    if (Math.floor(c.prog / N) > full && c.prog >= N && c.prog < (s.laps + 1) * N) {
      const done = Math.floor(c.prog / N); if (done > (c.done || 0)) { c.done = done; const time = s.t - c.lapAt; c.lapAt = s.t; if (c.best == null || time < c.best) c.best = time; if (done < s.laps) ev.push({ type: done === s.laps - 1 ? 'laatste' : 'ronde', i, time }); }
    }
  }
  function use(s, c, i, T, ev) {
    const item = c.item; c.item = null; ev.push({ type: 'gebruik', i, item });
    if (item === 'turbo') c.turbo = 1.5;
    if (item === 'plas') s.puddles.push({ x: c.x - Math.cos(c.a) * 52, y: c.y - Math.sin(c.a) * 52, from: s.t + .25, until: s.t + PUDDLE });
    if (item === 'bal') { const q = T.path[c.idx]; s.balls.push({ by: i, idx: c.idx, side: -(c.x - q.x) * Math.sin(q.a) + (c.y - q.y) * Math.cos(q.a), left: 3.6, carry: 3, x: c.x, y: c.y }); }
  }
  function roll(s, T, ev) { // een bitterbal volgt de baan en zoekt de ander op
    for (const b of s.balls) {
      b.left -= STEP; b.carry += 640 * STEP / GAP; const n = Math.floor(b.carry); b.carry -= n; b.idx = (b.idx + n) % T.N; const q = T.path[b.idx], c = s.cars[1 - b.by];
      const near = Math.hypot(c.x - q.x, c.y - q.y) < 190, side = near ? clamp(-(c.x - q.x) * Math.sin(q.a) + (c.y - q.y) * Math.cos(q.a), -90, 90) : 0; b.side += (side - b.side) * (near ? 9 : 2) * STEP;
      b.x = q.x - Math.sin(q.a) * b.side; b.y = q.y + Math.cos(q.a) * b.side; if (Math.hypot(c.x - b.x, c.y - b.y) < 38) { b.left = 0; hit(s, 1 - b.by, ev, 'bal'); }
    }
    s.balls = s.balls.filter(b => b.left > 0);
  }
  function bump(s, ev) {
    const [a, b] = s.cars, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, need = RADIUS * 2; if (d >= need) return;
    const nx = dx / d, ny = dy / d, push = (need - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rel < 0) { const j = rel * .85; a.vx += j * nx; a.vy += j * ny; b.vx -= j * nx; b.vy -= j * ny; if (rel < -70) ev.push({ type: 'bots', i: 0, samen: true }); }
  }
  function finish(s, T, ev) {
    const goal = s.laps * T.N;
    s.cars.forEach((c, i) => { if (c.finish == null && c.prog >= goal) { c.finish = s.t; ev.push({ type: 'finish', i, first: s.cars[1 - i].finish == null }); if (s.close == null) s.close = s.t + 12; } });
    if (s.close == null || (s.cars.some(c => c.finish == null) && s.t < s.close)) return;
    // Wie niet op tijd binnen is, krijgt de tijd die hij er ongeveer nog over had gedaan
    const times = s.cars.map(c => c.finish ?? Math.max(s.close, s.t + (goal - c.prog) * GAP / (TOP * .85))), w = times[0] <= times[1] ? 0 : 1;
    s.result = { winner: w, times, margin: Math.abs(times[0] - times[1]) }; ev.push({ type: 'uitslag', i: w });
  }
  // Met hoeveel punten ieder straks aan het darten begint. Nipt gewonnen is 200 tegen 220, ruim is 180 tegen 240.
  function startScores(result) { const f = clamp(result.margin / 10, 0, 1), five = v => Math.round(v / 5) * 5, out = [0, 0]; out[result.winner] = five(200 - 20 * f); out[1 - result.winner] = five(220 + 20 * f); return out; }

  /* Computertegenstander: kijkt een stuk vooruit en stuurt daarheen. skill .8 is rustig, 1 is snel */
  function bot(s, i, skill = .9) {
    const T = TRACKS[s.track], c = s.cars[i], look = 7 + Math.round(Math.max(0, c.speed || 0) / 48), q = T.path[(c.idx + look) % T.N], far = T.path[(c.idx + look * 2) % T.N], o = s.cars[1 - i];
    let side = Math.sin(s.t * .7 + i * 2.4) * 22 * (1.25 - skill); for (const p of s.puddles) if (Math.hypot(p.x - c.x, p.y - c.y) < 210) side += skill > .85 ? 34 : 0;
    const x = q.x - Math.sin(q.a) * side, y = q.y + Math.cos(q.a) * side, turn = wrap(Math.atan2(y - c.y, x - c.x) - c.a), bend = Math.abs(wrap(far.a - c.a));
    const slow = bend > 1.35 && c.speed > 270, ahead = o.prog - c.prog;
    return { steer: clamp(turn * 3.2, -1, 1), gas: slow ? .55 : .82 + .18 * clamp((skill - .8) / .2, 0, 1), brake: 0, drift: skill > .93 && bend > 1 && Math.abs(turn) > .22, use: !!c.item && Math.floor(s.t * 2) % 5 === i && (c.item === 'turbo' ? bend < .4 : c.item === 'bal' ? ahead > 0 && ahead < 60 : ahead < 0 && ahead > -40) };
  }
  return { WIDTH, HEIGHT, CHARGED, HALF, RADIUS, STEP, TRACKS, newRace, step, lap, leader, startScores, bot, wrap };
});
