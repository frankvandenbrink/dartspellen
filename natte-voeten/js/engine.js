// Spelregels van Natte Voeten. Geen DOM, geen klok: knoppen erin, gebeurtenissen eruit.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Engine = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const WIDTH = 1600, HEIGHT = 820, STEP = 1 / 60, LENGTH = 120, GROUND = 740, LOW = 806, HALF = 24, TALL = 46;
  const GRAVITY = 2200, JUMP = 830, RUN = 330, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // Het water: per vloed wanneer het begint te stijgen en tot welke hoogte. De sirene gaat WARN seconden eerder.
  const FLOODS = [{ at: 18, y: 668 }, { at: 46, y: 582 }, { at: 73, y: 582 }, { at: 99, y: 474 }], WARN = 3, RISE = 4, HOLD = 7, FALL = 4, GOLD = 20;
  const p = (x, y, w, kind = 'gras', more) => ({ x, y, w, kind, ...more });
  const FIELDS = [
    { name: 'De Dijk', low: LOW, parts: [p(0, GROUND, 1600, 'grond'), p(170, 630, 270, 'hek'), p(665, 630, 270, 'hek'), p(1160, 630, 270, 'hek'), p(30, 520, 220), p(440, 520, 220), p(940, 520, 220), p(1350, 520, 220), p(230, 410, 200, 'wilg'), p(640, 410, 320), p(1170, 410, 200, 'wilg'), p(440, 300, 180), p(980, 300, 180)] },
    { name: 'De Molen', low: LOW, hub: { x: 800, y: 372, r: 218 }, parts: [p(0, GROUND, 1600, 'grond'), p(110, 630, 250, 'hek'), p(1240, 630, 250, 'hek'), p(330, 520, 190), p(1080, 520, 190), p(70, 410, 230, 'wilg'), p(1300, 410, 230, 'wilg'), p(330, 300, 170), p(1100, 300, 170), ...[0, 1, 2, 3].map(i => p(0, 0, 150, 'wiek', { turn: i }))] },
    { name: 'De Haven', low: 778, parts: [p(0, GROUND, 350, 'kade'), p(630, GROUND, 340, 'kade'), p(1250, GROUND, 350, 'kade'), p(385, 0, 210, 'boot', { float: 1 }), p(1005, 0, 210, 'boot', { float: 1 }), p(60, 630, 200, 'krat'), p(700, 630, 200, 'krat'), p(1340, 630, 200, 'krat'), p(340, 520, 210), p(1050, 520, 210), p(50, 410, 210, 'krat'), p(1340, 410, 210, 'krat'), p(640, 410, 320), p(0, 300, 200, 'kraan', { swing: 1 })] },
  ];
  const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function waterAt(t, low = LOW) { const f = FLOODS.find(f => t >= f.at && t < f.at + RISE + HOLD + FALL); if (!f) return low; const k = t - f.at, share = k < RISE ? k / RISE : k < RISE + HOLD ? 1 : 1 - (k - RISE - HOLD) / FALL; return low + (f.y - low) * share * share * (3 - 2 * share); }
  // De vloed die nu loopt of waarvoor de sirene klinkt
  const flood = t => FLOODS.find(f => t >= f.at - WARN && t < f.at + RISE + HOLD + FALL) || null;

  // Bewegende delen: wieken draaien, boten drijven, de kraan zwaait
  function move(s) {
    const F = FIELDS[s.field], t = Math.max(0, s.t);
    for (const q of s.parts) {
      const x = q.x, y = q.y;
      if (q.turn != null) { const a = t * .5 + q.turn * Math.PI / 2; q.x = F.hub.x + Math.cos(a) * F.hub.r - q.w / 2; q.y = F.hub.y + Math.sin(a) * F.hub.r; }
      if (q.float) q.y = Math.min(GROUND + 8, s.water - 16) + Math.sin(t * 1.7 + q.x) * 3;
      if (q.swing) q.x = 700 - Math.cos(t * .55) * 420;
      q.dx = q.x - x; q.dy = q.y - y;
    }
  }
  function newGame({ field = 0, seed = 1, bonus = [0, 0] } = {}) {
    const s = { field, t: -3, water: FIELDS[field].low, parts: FIELDS[field].parts.map(q => ({ ...q, dx: 0, dy: 0 })), clovers: [], rnd: random(seed), grow: 0, gold: 0, result: null };
    move(s); for (const q of s.parts) q.dx = q.dy = 0;
    s.sheep = [0, 1].map(i => ({ x: i ? 1470 : 130, y: GROUND, vx: 0, vy: 0, face: i ? -1 : 1, on: s.parts[0], score: bonus[i] || 0, stun: 0, safe: 0, butt: 0, rest: 0, late: 0, early: 0, drop: 0, jumpWas: true, buttWas: true, wet: 0, mind: null }));
    s.sheep[1].on = s.parts.find(q => q.y === GROUND && q.x + q.w >= 1500); for (let k = 0; k < 9; k++) sprout(s); return s;
  }
  // Onderin groeit het meest: daar moet je weg als het water komt
  function sprout(s, gold = false) {
    const f = flood(s.t), dry = f ? f.y : s.water, spots = s.parts.filter(q => q.y < dry - 30 && q.turn == null && !q.swing && !q.float); if (!spots.length) return null;
    const weight = q => gold ? (q.y < 560 ? 1 : .2) : q.w * (q.y >= 700 ? 1.5 : q.y > 560 ? 1.4 : q.y > 460 ? 1 : .6); let r = s.rnd() * spots.reduce((n, q) => n + weight(q), 0);
    const q = spots.find(q => (r -= weight(q)) < 0) || spots[0];
    for (let k = 0; k < 6; k++) { const x = q.x + 26 + s.rnd() * (q.w - 52); if (s.clovers.some(c => Math.hypot(c.x - x, c.y - q.y) < 56)) continue; const c = { x, y: q.y, vx: 0, vy: 0, gold, on: q, wait: 0, left: 999, age: 0 }; s.clovers.push(c); return c; }
    return null;
  }
  function lose(s, a, n, ev) { const m = Math.min(a.score, n); a.score -= m; for (let k = 0; k < m; k++) s.clovers.push({ x: a.x, y: a.y - 40, vx: (k - (m - 1) / 2) * 190 + (s.rnd() - .5) * 90, vy: -480 - s.rnd() * 160, gold: false, on: null, wait: .45, left: 7, age: 1 }); return m; }

  function step(s, inputs) {
    const ev = [], dt = STEP; if (s.result) return ev;
    const before = s.t; s.t += dt; if (before < 0) { for (const n of [2, 1]) if (before < -n && s.t >= -n) ev.push({ type: 'tel', n }); if (s.t >= 0) ev.push({ type: 'start' }); if (s.t < 0) return ev; }
    const passed = t => before < t && s.t >= t; for (const f of FLOODS) { if (passed(f.at - WARN)) ev.push({ type: 'sirene', y: f.y }); if (passed(f.at)) ev.push({ type: 'vloed' }); if (passed(f.at + RISE + HOLD)) ev.push({ type: 'eb' }); }
    if (passed(LENGTH - GOLD)) ev.push({ type: 'laatste' });
    s.water = waterAt(s.t, FIELDS[s.field].low); move(s);
    s.sheep.forEach((a, i) => sheep(s, a, i, inputs[i] || {}, ev)); meet(s, ev); grow(s, ev);
    if (s.t >= LENGTH) { const [a, b] = s.sheep.map(c => c.score); s.result = { winner: a === b ? null : a > b ? 0 : 1, scores: [a, b], margin: Math.abs(a - b) }; ev.push({ type: 'uitslag' }); }
    return ev;
  }
  function sheep(s, a, i, k, ev) {
    const dt = STEP; for (const n of ['stun', 'safe', 'butt', 'rest', 'late', 'early', 'drop', 'wet']) a[n] = Math.max(0, a[n] - dt);
    const free = a.stun === 0, steer = free ? clamp(k.steer || 0, -1, 1) : 0, jump = free && !!k.jump, press = jump && !a.jumpWas; a.jumpWas = !!k.jump; if (press) a.early = .12;
    const butt = free && !!k.butt && !a.buttWas; a.buttWas = !!k.butt;
    if (a.on) { a.x += a.on.dx; a.y = a.on.y; a.late = .1; }
    if (steer && a.butt === 0) a.face = Math.sign(steer);
    if (butt && a.rest === 0) { a.butt = .2; a.rest = .85; a.vx = a.face * 700; a.vy = Math.min(a.vy, a.on ? 0 : -60); ev.push({ type: 'stoot', i }); }
    if (a.butt === 0) { const grip = a.on ? 14 : 7; a.vx += (steer * RUN - a.vx) * Math.min(1, (a.stun ? 2.5 : grip) * dt); }
    const swim = a.y > s.water + 14;
    if (a.early > 0 && (a.late > 0 || swim)) { a.vy = -JUMP; a.on = null; a.early = a.late = 0; ev.push({ type: 'sprong', i }); }
    if (!k.jump && a.vy < -330 && a.stun === 0 && a.wet === 0) a.vy += 3200 * dt; // kort tikken is een klein sprongetje
    if (k.down && a.on && a.on.y < 700 && free) { a.drop = .22; a.on = null; a.y += 3; }
    const feet = a.y; if (!a.on) { a.vy = Math.min(1000, a.vy + (a.butt ? .25 : 1) * GRAVITY * dt); a.y += a.vy * dt; } a.x += a.vx * dt;
    if (a.x < HALF || a.x > WIDTH - HALF) { a.x = clamp(a.x, HALF, WIDTH - HALF); a.vx = 0; }
    const over = q => a.x > q.x - 12 && a.x < q.x + q.w + 12;
    if (a.on && !over(a.on)) { a.on = null; a.vy = 0; }
    if (!a.on && a.vy >= 0) { const q = s.parts.filter(q => over(q) && feet <= q.y - q.dy + 4 && a.y >= q.y && (a.drop === 0 || q.y >= 700)).sort((m, n) => m.y - n.y)[0]; if (q) { if (a.vy > 300) ev.push({ type: 'land', i }); a.on = q; a.y = q.y; a.vy = 0; } }
    if (a.y > s.water + 14) {
      if (a.safe === 0) { const lost = lose(s, a, 3, ev); a.safe = 2; a.stun = .3; a.wet = 1.6; a.on = null; a.vy = -900; a.butt = 0; ev.push({ type: 'nat', i, lost }); }
      else { a.on = null; if (a.y > s.water + 26) a.vy = Math.min(a.vy, -150); } // drijven tot je eruit springt
    }
  }
  function meet(s, ev) {
    const [a, b] = s.sheep, dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > HALF * 2 || Math.abs(dy) > TALL) return;
    for (const [m, o, i] of [[a, b, 0], [b, a, 1]]) {
      if (m.vy > 120 && o.y - m.y > 14 && o.safe === 0 && m.stun === 0) { m.vy = -620; m.on = null; o.stun = .6; o.safe = 1.6; const lost = lose(s, o, 3, ev); ev.push({ type: 'plet', i, lost }); return; }
      if (m.butt > 0 && o.safe === 0 && Math.sign(o.x - m.x || m.face) === m.face) { o.vx = m.face * 720; o.vy = -420; o.on = null; o.stun = .45; o.safe = 1.3; m.butt = 0; m.vx = -m.face * 120; const lost = lose(s, o, 2, ev); ev.push({ type: 'raak', i, lost }); return; }
    }
    if (Math.abs(dy) < 30 && a.safe === 0 && b.safe === 0) { const push = (HALF * 2 - Math.abs(dx)) * .25 * (Math.sign(dx) || 1); a.x -= push; b.x += push; }
  }
  function grow(s, ev) {
    const dt = STEP;
    for (const c of s.clovers) {
      c.age += dt; c.wait = Math.max(0, c.wait - dt); c.left -= dt;
      if (c.on) { c.x += c.on.dx; c.y = c.on.y; } else { const y = c.y; c.vy = Math.min(800, c.vy + 1500 * dt); c.x = clamp(c.x + c.vx * dt, 14, WIDTH - 14); c.y += c.vy * dt; const q = c.vy > 0 && s.parts.find(q => c.x > q.x && c.x < q.x + q.w && y <= q.y - q.dy + 4 && c.y >= q.y); if (q) { c.on = q; c.y = q.y; c.vx = 0; } }
      if (c.y > s.water + 10) { c.gone = true; if (c.gold) s.gold = s.t + 1; }
      if (c.left <= 0) c.gone = true;
      if (!c.gone && c.wait === 0) s.sheep.forEach((a, i) => { if (!c.gone && a.stun === 0 && Math.abs(a.x - c.x) < 38 && c.y - a.y > -46 && c.y - a.y < 40) { c.gone = true; a.score += c.gold ? 5 : 1; if (c.gold) s.gold = s.t + 5; ev.push({ type: c.gold ? 'goud' : 'pak', i, x: c.x, y: c.y }); } });
    }
    s.clovers = s.clovers.filter(c => !c.gone);
    if ((s.grow -= dt) <= 0) { s.grow = .85 + s.rnd() * .5; if (s.clovers.filter(c => !c.gold).length < 9) sprout(s); }
    if (s.t > LENGTH - GOLD && s.t >= s.gold && !s.clovers.some(c => c.gold)) { const c = sprout(s, true); if (c) ev.push({ type: 'gouden', x: c.x, y: c.y }); }
  }
  // Startscores voor het darten: 200 om 220 bij een nipte zege, 180 om 240 bij 20 klavertjes verschil
  function startScores(r) { if (r.winner == null) return [210, 210]; const f = clamp((r.margin - 1) / 19, 0, 1), five = v => Math.round(v / 5) * 5, out = [0, 0]; out[r.winner] = five(200 - 20 * f); out[1 - r.winner] = five(220 + 20 * f); return out; }

  /* Computertegenstander: zoekt een route van platform naar platform. skill .5 is rustig, 1 is snel */
  const gap = (q, r) => Math.max(0, r.x - (q.x + q.w), q.x - r.x - r.w);
  const reach = (q, r) => { const up = q.y - r.y; return up > 128 ? false : gap(q, r) < (up > 40 ? 125 : up > -20 ? 175 : 200); };
  function route(s, from, to) { if (from === to) return to; const first = new Map([[from, null]]), queue = [from]; while (queue.length) { const q = queue.shift(); for (const r of s.parts) if (!first.has(r) && r.turn == null && !r.swing && reach(q, r) && r.y < s.water) { first.set(r, q === from ? r : first.get(q)); if (r === to) return first.get(r); queue.push(r); } } return null; }
  function bot(s, i, skill = .8) {
    const a = s.sheep[i], o = s.sheep[1 - i], out = { steer: 0, jump: false, butt: false, down: false }; if (s.t < 0) return out;
    const m = a.mind || (a.mind = { think: 0, goal: null, next: null, at: null }); if (a.on) m.at = a.on; m.think -= STEP;
    const f = flood(s.t), line = f && s.t < f.at + RISE + HOLD ? f.y : s.water, safe = q => q.turn == null && !q.swing && (q.y < line - 12 || q.float);
    const swim = a.y > s.water + 6, from = swim ? { x: a.x - 20, y: s.water, w: 40 } : m.at; // zwemmend telt het water als vertrekpunt
    if (m.think <= 0 && m.at) {
      m.think = .16 + (1 - skill) * .5; const risky = f && s.t < f.at + 1 && s.rnd() < skill * .3; let best = null, score = -1;
      for (const c of s.clovers) { if (!c.on || !(safe(c.on) || risky)) continue; const v = (c.gold ? 5 : 1) / (120 + Math.abs(c.x - a.x) + Math.abs(c.y - a.y) * 1.8) * (.8 + s.rnd() * .4); if (v > score && route(s, from, c.on)) { score = v; best = c; } }
      m.goal = best; m.to = best ? best.on : null;
      if (!m.to || swim || (!safe(m.at) && !route(s, from, m.to))) { const dry = s.parts.filter(q => safe(q) && route(s, from, q)).sort((q, r) => Math.abs(q.x + q.w / 2 - a.x) + Math.abs(q.y - a.y) - Math.abs(r.x + r.w / 2 - a.x) - Math.abs(r.y - a.y)); m.to = dry[0] || m.at; m.goal = null; }
      m.next = route(s, from, m.to) || m.at; m.lazy = s.rnd() > .72 + skill * .28;
    }
    if ((m.lazy && a.on && safe(a.on)) || !m.next) return out; const q = m.next, same = q === m.at, x = same && m.goal && m.to === m.at ? m.goal.x : clamp(a.x, q.x + 30, q.x + q.w - 30), d = x - a.x; out.steer = Math.abs(d) < 8 ? 0 : clamp(d / 40, -1, 1);
    if (!same) { const up = a.y - q.y; if (a.on) { if (up > 20 ? Math.abs(d) < 150 : gap(a.on, q) > 20 && Math.abs(d) < gap(a.on, q) + 60) out.jump = !a.jumpWas; else if (up < -20 && Math.abs(d) < 12) out.down = true; } else out.jump = a.vy < 0; }
    if (a.y > s.water + 14) out.jump = !a.jumpWas;
    if (Math.abs(o.y - a.y) < 26 && o.safe === 0 && (o.x - a.x) * a.face > 0 && Math.abs(o.x - a.x) < 130 && a.rest === 0 && s.rnd() < skill * .12) out.butt = true;
    return out;
  }
  return { WIDTH, HEIGHT, STEP, LENGTH, GOLD, GROUND, WARN, RISE, HOLD, FALL, FLOODS, FIELDS, newGame, step, waterAt, flood, startScores, bot, reach, sprout };
});
