// Tekent de race. De tafel met de baan staat stil op een eigen laag en wordt maar één keer getekend;
// alleen klompen, voorwerpen en effecten gaan per beeld opnieuw. Zo blijft het licht voor een oude computer.
window.Scene = (function () {
  'use strict';
  const { WIDTH: W, HEIGHT: H, HALF, TRACKS } = Engine, TAU = Math.PI * 2;
  const COLORS = [{ main: '#ffc72e', dark: '#d1811a', light: '#ffe68f', cap: '#c8322b' }, { main: '#4aa8ff', dark: '#1d5fb8', light: '#b9deff', cap: '#ffffff' }];
  const TABLES = { eik: ['#b9783f', '#a96a34', '#8d5426'], laken: ['#1f7a55', '#1c714e', '#155a3d'], zink: ['#a9b4ba', '#9ca8af', '#7f8c94'] };
  let back, front, b, g, scale = 1, bits = [], marks = [], texts = [], sprites = [], shake = 0, shown = -1, old = [];
  const rnd = (a, z) => a + Math.random() * (z - a);

  function init(backCanvas, frontCanvas) { back = backCanvas; front = frontCanvas; b = back.getContext('2d', { alpha: false }); g = front.getContext('2d'); size(1); sprites = COLORS.map(clog); }
  function size(s) { scale = s; back.width = W; back.height = H; front.width = W * s; front.height = H * s; shown = -1; }
  const disc = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

  /* De klomp: neus naar rechts, met een rijdertje in de opening */
  function clog(col, i) {
    const c = document.createElement('canvas'); c.width = 184; c.height = 128; const x = c.getContext('2d'); x.translate(88, 64); x.scale(2, 2); x.lineJoin = 'round';
    x.fillStyle = '#15181b'; for (const [wx, wy] of [[-20, -18], [9, -20], [-20, 12], [9, 14]]) { x.beginPath(); x.roundRect(wx, wy, 13, 6, 2); x.fill(); }
    const body = () => { x.beginPath(); x.moveTo(-32, 0); x.bezierCurveTo(-33, -13, -23, -16, -12, -14); x.bezierCurveTo(-3, -13, 2, -18, 14, -18); x.bezierCurveTo(27, -18, 34, -11, 35, -5); x.quadraticCurveTo(40, -5, 40, 0); x.quadraticCurveTo(40, 5, 35, 5); x.bezierCurveTo(34, 11, 27, 18, 14, 18); x.bezierCurveTo(2, 18, -3, 13, -12, 14); x.bezierCurveTo(-23, 16, -33, 13, -32, 0); x.closePath(); };
    body(); x.fillStyle = col.main; x.fill(); x.save(); x.clip(); x.fillStyle = col.dark; x.globalAlpha = .55; x.fillRect(-34, 6, 80, 14); x.globalAlpha = .8; x.fillStyle = col.light; x.beginPath(); x.ellipse(18, -8, 13, 2.6, .12, 0, TAU); x.fill(); x.restore();
    x.strokeStyle = '#1c1f22'; x.lineWidth = 2.2; body(); x.stroke();
    x.strokeStyle = i ? '#fff' : '#c8322b'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(12, -15); x.quadraticCurveTo(17, 0, 12, 15); x.stroke(); x.fillStyle = x.strokeStyle; for (const [px, py] of [[25, -6], [25, 6], [29, 0], [21, 0]]) { x.beginPath(); x.arc(px, py, 2.5, 0, TAU); x.fill(); }
    x.fillStyle = '#4a2c17'; x.beginPath(); x.ellipse(-11, 0, 17, 10.5, 0, 0, TAU); x.fill();
    disc(x, -8, 0, 8.6, '#1c1f22'); disc(x, -8, 0, 7.4, '#f2c49b'); x.fillStyle = col.cap; x.beginPath(); x.arc(-9.5, 0, 7.4, 0, TAU); x.fill(); x.beginPath(); x.ellipse(-2.5, 0, 3.4, 6, 0, 0, TAU); x.fill();
    x.fillStyle = i ? '#1d5fb8' : '#fff'; x.font = '800 10px Archivo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(-9.5, 0); x.rotate(Math.PI / 2); x.fillText(i + 1, 0, .6); x.restore();
    return c;
  }

  /* Tafel en baan */
  function table(kind) {
    const [a, z, line] = TABLES[kind]; b.fillStyle = a; b.fillRect(0, 0, W, H); let r = 5; const f = () => (r = r * 16807 % 2147483647) / 2147483647;
    if (kind === 'eik') for (let y = 0, n = 0; y < H; y += 103, n++) {
      b.fillStyle = n % 2 ? a : z; b.fillRect(0, y, W, 103); b.strokeStyle = line; b.lineWidth = 1.4; b.globalAlpha = .35;
      for (let k = 0; k < 9; k++) { const yy = y + 8 + f() * 88; b.beginPath(); b.moveTo(0, yy); for (let x = 0; x <= W; x += 160) b.quadraticCurveTo(x + 80, yy + (f() - .5) * 16, x + 160, yy + (f() - .5) * 6); b.stroke(); }
      b.globalAlpha = .8; b.fillStyle = line; b.fillRect(0, y, W, 3); b.fillRect(300 + f() * 1000, y, 3, 103); b.globalAlpha = 1;
    }
    if (kind === 'laken') { b.globalAlpha = .4; for (let k = 0; k < 9000; k++) { b.fillStyle = k % 2 ? z : line; b.fillRect(f() * W, f() * H, 3, 1.5); } b.globalAlpha = 1; }
    if (kind === 'zink') { b.globalAlpha = .5; for (let k = 0; k < 420; k++) { b.strokeStyle = k % 3 ? z : '#c3ccd0'; b.lineWidth = 1; const x = f() * W, y = f() * H, l = 40 + f() * 180; b.beginPath(); b.moveTo(x, y); b.lineTo(x + l, y + (f() - .5) * 14); b.stroke(); } b.globalAlpha = .35; for (let k = 0; k < 7; k++) { b.strokeStyle = line; b.lineWidth = 4; b.beginPath(); b.arc(f() * W, f() * H, 34, 0, TAU); b.stroke(); } b.globalAlpha = 1; }
  }
  const line = T => { b.beginPath(); T.path.forEach((p, i) => i ? b.lineTo(p.x, p.y) : b.moveTo(p.x, p.y)); b.closePath(); };
  function paint(t) {
    const T = TRACKS[t]; shown = t; table(T.table); b.lineJoin = 'round';
    b.save(); b.translate(7, 10); line(T); b.strokeStyle = 'rgb(20 14 8 / .34)'; b.lineWidth = HALF * 2 + 26; b.stroke(); b.restore();
    line(T); b.strokeStyle = '#6d4526'; b.lineWidth = HALF * 2 + 24; b.stroke(); b.strokeStyle = '#f6f1e4'; b.lineWidth = HALF * 2 + 6; b.stroke(); b.strokeStyle = '#2c3539'; b.lineWidth = HALF * 2 - 5; b.stroke();
    // Krijtvegen en middenstreep
    b.save(); line(T); b.lineWidth = 60; b.strokeStyle = 'rgb(255 255 255 / .035)'; b.setLineDash([90, 60, 200, 110]); b.stroke(); b.lineWidth = 4; b.strokeStyle = 'rgb(246 241 228 / .5)'; b.setLineDash([26, 34]); b.stroke(); b.restore();
    const S = T.path[0]; b.save(); b.translate(S.x, S.y); b.rotate(S.a); for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) { b.fillStyle = (r + k) % 2 ? '#f6f1e4' : '#15191b'; b.fillRect(-15 + r * 10, -HALF + 3 + k * 11.2, 10, 11.2); } b.restore();
    for (const f of [.05, .3, .55, .8]) { const q = T.path[Math.round(f * T.N)]; b.save(); b.translate(q.x, q.y); b.rotate(q.a); b.strokeStyle = 'rgb(246 241 228 / .55)'; b.lineWidth = 7; b.lineCap = 'round'; b.beginPath(); b.moveTo(-12, -20); b.lineTo(10, 0); b.lineTo(-12, 20); b.stroke(); b.restore(); }
    for (const p of T.pads) { b.save(); b.translate(p.x, p.y); b.rotate(p.a); disc(b, 0, 0, 47, '#f6f1e4'); disc(b, 0, 0, 42, '#e2482d'); b.strokeStyle = '#ffd34d'; b.lineWidth = 10; b.lineCap = 'round'; b.lineJoin = 'round'; for (const x of [-17, 3, 23]) { b.beginPath(); b.moveTo(x - 9, -19); b.lineTo(x + 6, 0); b.lineTo(x - 9, 19); b.stroke(); } b.restore(); }
    T.solids.forEach(thing); const v = b.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, W * .62); v.addColorStop(0, 'rgb(20 10 4 / 0)'); v.addColorStop(1, 'rgb(20 10 4 / .38)'); b.fillStyle = v; b.fillRect(0, 0, W, H);
  }
  function thing(o) {
    const r = o.size; b.save(); b.translate(o.x, o.y); if (o.kind !== 'dart' && o.kind !== 'pinda') { b.save(); b.translate(8, 11); disc(b, 0, 0, r, 'rgb(20 12 6 / .32)'); b.restore(); }
    if (o.kind === 'bier') { b.save(); b.rotate(o.a); b.lineCap = 'round'; for (const [w, col] of [[13, '#8fa3aa'], [8, '#e9f1f2']]) { b.strokeStyle = col; b.lineWidth = w; b.beginPath(); b.moveTo(r - 6, -13); b.quadraticCurveTo(r + 24, -13, r + 22, 2); b.quadraticCurveTo(r + 22, 15, r - 6, 14); b.stroke(); } b.restore(); disc(b, 0, 0, r, '#8fa3aa'); disc(b, 0, 0, r - 2, '#e9f1f2'); disc(b, 0, 0, r - 6, '#e08c0a'); b.fillStyle = '#fffaf0'; for (let k = 0; k < 9; k++) { b.beginPath(); b.arc(Math.cos(k * .7) * 13 - 3, Math.sin(k * .7) * 12 - 3, 9 + k % 3, 0, TAU); b.fill(); } disc(b, -3, -3, 13, '#fffaf0'); for (const [x, y] of [[18, 14], [23, 5], [11, 22], [2, 25]]) disc(b, x, y, 1.8, '#ffd98a'); }
    if (o.kind === 'schaal') { disc(b, 0, 0, r, '#f4f1e8'); disc(b, 0, 0, r - 8, '#dcd7c8'); for (let k = 0; k < 6; k++) bitterbal(b, Math.cos(k * 1.05) * 24 * (k ? 1 : 0), Math.sin(k * 1.05) * 24 * (k ? 1 : 0), 13); disc(b, -20, 18, 9, '#dba514'); }
    if (o.kind === 'viltje') { b.rotate(o.a); disc(b, 0, 0, r, '#f6f1e4'); b.strokeStyle = '#b3392b'; b.lineWidth = 4; b.beginPath(); b.arc(0, 0, r - 6, 0, TAU); b.stroke(); b.fillStyle = '#b3392b'; b.font = '15px Shrikhand, serif'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText('Proost', 0, 1); }
    if (o.kind === 'pinda') for (let k = 0; k < 5; k++) { b.save(); b.translate(Math.cos(k * 1.7 + o.a) * 14, Math.sin(k * 2.3 + o.a) * 13); b.rotate(k * 1.3); b.fillStyle = '#d9a05a'; b.strokeStyle = '#8a5a26'; b.lineWidth = 1.5; b.beginPath(); b.ellipse(-4, 0, 6, 5, 0, 0, TAU); b.ellipse(5, 0, 7, 5.5, 0, 0, TAU); b.fill(); b.stroke(); b.restore(); }
    if (o.kind === 'dart') { b.rotate(o.a); for (const [dx, dy, col] of [[6, 7, 'rgb(20 12 6 / .35)'], [0, 0, null]]) { b.save(); b.translate(dx, dy); b.fillStyle = col || '#c7ced2'; b.fillRect(12, -1.3, 27, 2.6); b.fillStyle = col || '#8d989e'; b.fillRect(-8, -4, 22, 8); b.fillStyle = col || '#1c1f22'; b.fillRect(-26, -2, 18, 4); b.fillStyle = col || '#e2482d'; b.beginPath(); b.moveTo(-20, 0); b.lineTo(-28, -12); b.lineTo(-40, -12); b.lineTo(-35, 0); b.lineTo(-40, 12); b.lineTo(-28, 12); b.fill(); b.restore(); } }
    b.restore();
  }
  function bitterbal(c, x, y, r) { disc(c, x, y, r, '#6b3a16'); disc(c, x, y, r - 1.6, '#b9732c'); c.fillStyle = '#e2a558'; for (let k = 0; k < 6; k++) { const a = k * 1.05 + x; c.beginPath(); c.arc(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * .13, 0, TAU); c.fill(); } }
  function crownCap(x, y, turn) { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = '#ffd34d'; g.beginPath(); for (let k = 0; k <= 32; k++) { const a = k / 32 * TAU, r = k % 2 ? 19 : 16; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); disc(g, 0, 0, 12.5, '#c8322b'); g.rotate(-turn); g.fillStyle = '#fff'; g.font = '19px Shrikhand, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 1); g.restore(); }
  function puddle(p, t) { const f = Math.min(1, (p.until - t) * 2, (t - p.from + .3) * 4); g.save(); g.translate(p.x, p.y); g.scale(f, f); g.fillStyle = '#e0951c'; g.beginPath(); g.ellipse(0, 0, 33, 26, .3, 0, TAU); g.ellipse(24, 14, 13, 10, 0, 0, TAU); g.ellipse(-24, -13, 12, 9, 0, 0, TAU); g.fill(); g.fillStyle = '#fff3cf'; for (const [x, y, r] of [[-9, -8, 7], [8, 3, 5], [-14, 7, 4], [14, -9, 4]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.restore(); }

  /* Effecten */
  function puff(x, y, n, col, speed = 90, size = 6, life = .5) { for (let k = 0; k < n && bits.length < 130; k++) { const a = Math.random() * TAU, v = rnd(.3, 1) * speed; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(.5, 1) * size, life: life * rnd(.6, 1), age: 0, col }); } }
  function say(i, text, s) { const c = s.cars[i]; texts = texts.filter(t => t.i !== i); texts.push({ i, text, x: c.x, y: c.y - 44, age: 0 }); }
  function event(e, s) {
    const c = s.cars[e.i]; if (!c) return;
    if (e.type === 'turbo') puff(c.x, c.y, 8, '#ffb02e', 160, 7);
    if (e.type === 'geladen') puff(c.x, c.y, 6, '#ffe68f', 120, 4);
    if (e.type === 'bots') { puff(c.x, c.y, 7, '#fff', 130, 4, .35); shake = Math.max(shake, .15); }
    if (e.type === 'tol') { puff(c.x, c.y, 16, e.why === 'plas' ? '#fff3cf' : '#b9732c', 190, 8, .7); say(e.i, e.why === 'plas' ? 'Glad!' : 'Bitterbal!', s); shake = .3; }
    if (e.type === 'pak') puff(c.x, c.y, 8, '#ffd34d', 130, 5);
    if (e.type === 'terug') say(e.i, 'Terug op de baan', s);
    if (e.type === 'laatste') say(e.i, 'Laatste ronde', s);
    if (e.type === 'finish') { for (const col of ['#ffc72e', '#4aa8ff', '#fff', '#e2482d']) puff(c.x, c.y, 14, col, 330, 8, 1.4); }
  }
  function draw(s, dt) {
    if (shown !== s.track) paint(s.track); const T = TRACKS[s.track], t = s.t;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, front.width, front.height); shake = Math.max(0, shake - dt); const sh = shake * 14; g.setTransform(scale, 0, 0, scale, rnd(-sh, sh) * scale, rnd(-sh, sh) * scale);
    // Bandensporen van de laatste seconde
    s.cars.forEach((c, i) => { if ((c.drifting && Math.abs(c.speed) > 130) || c.spin > 0) marks.push({ i, x: c.x - Math.cos(c.a) * 18, y: c.y - Math.sin(c.a) * 18, x0: old[i]?.x, y0: old[i]?.y, age: 0 }); old[i] = { x: c.x - Math.cos(c.a) * 18, y: c.y - Math.sin(c.a) * 18 }; });
    marks = marks.filter(m => (m.age += dt) < 1.1); g.lineCap = 'round'; g.lineWidth = 20; g.strokeStyle = '#0d1113'; for (const m of marks) if (m.x0 != null && Math.hypot(m.x - m.x0, m.y - m.y0) < 60) { g.globalAlpha = .3 * (1 - m.age / 1.1); g.beginPath(); g.moveTo(m.x0, m.y0); g.lineTo(m.x, m.y); g.stroke(); } g.globalAlpha = 1;
    for (const p of s.puddles) puddle(p, t); T.boxes.forEach((q, n) => { if (!s.taken[n]) crownCap(q.x, q.y, t * .8 + n); });
    for (const q of s.balls) { bitterbal(g, q.x, q.y, 16); if (Math.random() < .5) puff(q.x, q.y, 1, '#e8e2d4', 20, 6, .5); }
    s.cars.forEach((c, i) => {
      const spin = c.spin > 0 ? c.spin / 1.1 * TAU * 2 : 0;
      g.save(); g.translate(c.x + 5, c.y + 8); g.fillStyle = 'rgb(5 8 10 / .38)'; g.beginPath(); g.ellipse(0, 0, 33, 19, c.a, 0, TAU); g.fill(); g.restore();
      g.save(); g.translate(c.x, c.y); g.rotate(c.a + spin);
      if (c.turbo > 0) { const l = rnd(26, 46); g.fillStyle = '#e2482d'; g.beginPath(); g.moveTo(-26, -9); g.lineTo(-30 - l, 0); g.lineTo(-26, 9); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(-26, -5); g.lineTo(-28 - l * .55, 0); g.lineTo(-26, 5); g.fill(); }
      if (c.safe > 0 && !c.spin && Math.floor(t * 12) % 2) g.globalAlpha = .45; g.drawImage(sprites[i], -50, -36, 104, 72); g.restore();
      if (c.charge >= Engine.CHARGED && Math.random() < .6) puff(c.x - Math.cos(c.a) * 24, c.y - Math.sin(c.a) * 24, 1, '#ffd34d', 90, 5, .3);
      if (!c.onTrack && Math.abs(c.speed) > 60 && Math.random() < .3) puff(c.x, c.y, 1, 'rgb(255 255 255 / .6)', 40, 6, .4);
      if (c.wrong > .6) { g.fillStyle = '#fff'; g.font = '30px Shrikhand, serif'; g.textAlign = 'center'; g.fillText('Omkeren!', c.x, c.y - 42); }
    });
    bits = bits.filter(p => (p.age += dt) < p.life); for (const p of bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .95; p.vy *= .95; g.globalAlpha = 1 - p.age / p.life; g.fillStyle = p.col; g.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); } g.globalAlpha = 1;
    texts = texts.filter(q => (q.age += dt) < 1.5); g.textAlign = 'center'; g.font = '32px Shrikhand, serif'; g.lineJoin = 'round'; for (const q of texts) { const y = Math.max(40, q.y - q.age * 26), x = Math.max(150, Math.min(W - 150, q.x)); g.lineWidth = 8; g.strokeStyle = '#15191b'; g.strokeText(q.text, x, y); g.fillStyle = COLORS[q.i].light; g.fillText(q.text, x, y); }
  }
  // Klein plaatje van een baan voor de keuze op het startscherm
  function thumb(t) { const T = TRACKS[t]; return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="M${T.path.filter((_, i) => i % 3 === 0).map(p => p.x.toFixed(0) + ' ' + p.y.toFixed(0)).join('L')}Z"/></svg>`; }
  function icon(item) { const c = document.createElement('canvas'); c.width = c.height = 96; const keep = g; g = c.getContext('2d'); g.translate(48, 48); g.scale(1.25, 1.25); if (item === 'bal') bitterbal(g, 0, 0, 27); if (item === 'plas') puddle({ x: -2, y: 0, from: 0, until: 99 }, 9); if (item === 'turbo') { g.scale(.8, .8); disc(g, 0, 0, 42, '#e2482d'); g.strokeStyle = '#ffd34d'; g.lineWidth = 10; g.lineCap = g.lineJoin = 'round'; for (const x of [-15, 5, 25]) { g.beginPath(); g.moveTo(x - 9, -19); g.lineTo(x + 6, 0); g.lineTo(x - 9, 19); g.stroke(); } } g = keep; return c.toDataURL(); }
  return { init, size, draw, event, thumb, icon, COLORS, clear() { bits = []; marks = []; texts = []; old = []; shake = 0; }, repaint() { shown = -1; sprites = COLORS.map(clog); }, sprite: i => sprites[i].toDataURL(), get scale() { return scale; } };
})();
