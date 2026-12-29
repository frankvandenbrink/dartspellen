// Tekent de polder. Lucht, land en vaste platforms staan stil op een eigen laag en worden één keer getekend;
// alleen schapen, klavertjes, bewegende delen en water gaan per beeld opnieuw. Zo blijft het licht voor een oude computer.
window.Scene = (function () {
  'use strict';
  const { WIDTH: W, HEIGHT: H, FIELDS, GROUND } = Engine, TAU = Math.PI * 2, INK = '#1d2b2a';
  const COLORS = [{ main: '#ffc72e', dark: '#d9861b' }, { main: '#4aa8ff', dark: '#1f63bd' }];
  const SKY = [['#8fd0e6', '#d9f0ea', '#fff3cf'], ['#f59a6b', '#ffc98a', '#ffeec0'], ['#9bb9c9', '#c9dde0', '#f3ead6']];
  let back, front, b, g, scale = 1, bits = [], texts = [], shown = -1, shake = 0, clover, golden, clock = 0;
  const rnd = (a, z) => a + Math.random() * (z - a), disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }, box = (c, x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); };
  const poly = (c, f, ...pts) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[0], pts[1]); c.closePath(); c.fill(); };

  function init(backCanvas, frontCanvas) { back = backCanvas; front = frontCanvas; b = back.getContext('2d', { alpha: false }); g = front.getContext('2d'); clover = leaf(['#1f8a43', '#4cc065', '#d6f5c8']); golden = leaf(['#c97a08', '#ffcf33', '#fff6c9']); size(1); }
  function size(s) { scale = s; back.width = W; back.height = H; front.width = W * s; front.height = H * s; shown = -1; }

  function leaf([dark, main, light]) {
    const c = document.createElement('canvas'); c.width = 96; c.height = 104; const x = c.getContext('2d'); x.translate(48, 42); x.lineCap = 'round'; x.strokeStyle = INK; x.lineWidth = 13; x.beginPath(); x.moveTo(0, 6); x.quadraticCurveTo(3, 34, 12, 54); x.stroke(); x.strokeStyle = dark; x.lineWidth = 6; x.stroke();
    const heart = grow => { for (let k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.moveTo(0, 2); x.bezierCurveTo(-20 - grow, -10, -17 - grow, -33 - grow, 0, -23 - grow * .5); x.bezierCurveTo(17 + grow, -33 - grow, 20 + grow, -10, 0, 2); x.fill(); x.restore(); } };
    x.fillStyle = INK; heart(5); x.fillStyle = main; heart(0); x.strokeStyle = light; x.lineWidth = 3; for (let k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.moveTo(0, -5); x.lineTo(0, -16); x.stroke(); x.restore(); } return c;
  }

  /* Achtergrond */
  function cloud(x, y, k, f) { for (const [dx, dy, r] of [[0, 0, 40], [44, -20, 48], [98, -6, 44], [140, 8, 28], [-36, 12, 26]]) disc(b, x + dx * k, y + dy * k, r * k, f); box(b, x - 58 * k, y + 8 * k, 226 * k, 32 * k, f, 16 * k); }
  function mill(x, y, k, f) { poly(b, f, x - 15 * k, y, x - 9 * k, y - 48 * k, x + 9 * k, y - 48 * k, x + 15 * k, y); disc(b, x, y - 50 * k, 10 * k, f); b.save(); b.translate(x, y - 52 * k); b.rotate(.5); for (let i = 0; i < 4; i++) { b.rotate(Math.PI / 2); box(b, -1.5 * k, 0, 3 * k, 44 * k, f); box(b, 0, 9 * k, 8 * k, 34 * k, f); } b.restore(); }
  function paint(n) {
    shown = n; const F = FIELDS[n], sky = b.createLinearGradient(0, 0, 0, 600); SKY[n].forEach((c, i) => sky.addColorStop(i / 2, c)); b.fillStyle = sky; b.fillRect(0, 0, W, H);
    if (n === 1) disc(b, 1290, 430, 92, '#fff4c4'); const white = ['#ffffff', '#ffe1b0', '#e9f0ee'][n], shade = ['#dcefee', '#ffc48c', '#d3e0e1'][n]; for (const [x, y, k] of [[180, 130, 1.5], [760, 90, 1.15], [1240, 190, 1.7], [520, 330, .8], [980, 380, .7]]) { cloud(x + 10, y + 14, k, shade); cloud(x, y, k, white); }
    const far = ['#7fb3a2', '#c98a63', '#8ba6ab'][n]; b.fillStyle = far; b.fillRect(0, 560, W, 40);
    if (n === 2) { for (let x = 0, k = 0; x < W; x += 74, k++) { const h = 92 + k * 37 % 56, c = ['#8a5a4c', '#a8705a', '#6f7f86', '#b58a63'][k % 4]; b.globalAlpha = .55; box(b, x, 590 - h, 70, h, c); if (k % 3 === 0) poly(b, c, x, 591 - h, x + 35, 548 - h, x + 70, 591 - h); else if (k % 3 === 1) { box(b, x + 12, 572 - h, 46, 20, c); box(b, x + 24, 556 - h, 22, 20, c); } else poly(b, c, x, 591 - h, x + 12, 562 - h, x + 58, 562 - h, x + 70, 591 - h); b.fillStyle = '#ffeec0'; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) b.fillRect(x + 12 + q * 18, 604 - h + r * 26, 9, 14); b.globalAlpha = 1; } }
    else { for (const [x, k] of [[120, 1.1], [420, .8], [1080, .9], [1490, 1.2]]) if (n === 0 || x !== 1080) mill(x, 566, k, far); box(b, 700, 520, 14, 46, far); poly(b, far, 696, 522, 707, 486, 718, 522); box(b, 714, 540, 40, 26, far); }
    // Bollenvelden lopen naar het verdwijnpunt
    if (n < 2) { const rows = n ? ['#c9543e', '#e58a3c', '#8c4a5c', '#d9a03c'] : ['#e8443f', '#ffce3a', '#f27ba6', '#6fae4a', '#f58b34']; for (let k = -13; k < 13; k++) poly(b, rows[(k + 26) % rows.length], 800 + k * 34, 592, 800 + (k + 1) * 34, 592, 800 + (k + 1) * 190, H, 800 + k * 190, H); b.fillStyle = n ? 'rgb(120 50 30 / .2)' : 'rgb(30 90 60 / .12)'; b.fillRect(0, 592, W, H); }
    else { box(b, 0, 592, W, H, '#6f97a3'); b.fillStyle = 'rgb(255 255 255 / .22)'; for (let k = 0; k < 46; k++) b.fillRect(k * 211 % W, 604 + k * 47 % 200, 40 + k * 13 % 60, 3); }
    b.fillStyle = n === 1 ? 'rgb(255 214 150 / .3)' : 'rgb(255 255 255 / .3)'; b.fillRect(0, 0, W, H); // achtergrond iets terug, zodat platforms en schapen opvallen
    for (const q of F.parts) if (q.kind === 'wilg') trunk(q); if (F.hub) body(F.hub); for (const q of F.parts) if (q.turn == null && !q.float && !q.swing) part(b, q);
  }
  function trunk(q) { // knotwilg: de stam staat achter de platforms op de grond
    const m = q.x + q.w / 2, y = q.y + 14; b.lineCap = 'round'; for (const [grow, col] of [[5, INK], [0, '#7b5a3a']]) { b.fillStyle = b.strokeStyle = col; b.beginPath(); b.moveTo(m - 19 - grow, y); b.bezierCurveTo(m - 14 - grow, y + 120, m - 22 - grow, y + 230, m - 32 - grow, GROUND + 4); b.lineTo(m + 32 + grow, GROUND + 4); b.bezierCurveTo(m + 16 + grow, y + 230, m + 24 + grow, y + 120, m + 19 + grow, y); b.closePath(); b.fill(); }
    b.strokeStyle = '#5c4129'; b.lineWidth = 4; for (const [d, a, z] of [[-6, 40, 130], [7, 90, 190], [-10, 190, 270]]) { b.beginPath(); b.moveTo(m + d, y + a); b.quadraticCurveTo(m + d + 6, y + (a + z) / 2, m + d - 2, y + z); b.stroke(); }
  }
  function body(h) { // de molen zelf
    b.lineJoin = 'round'; b.strokeStyle = INK; b.lineWidth = 6; b.beginPath(); b.moveTo(676, GROUND); b.lineTo(728, 400); b.lineTo(872, 400); b.lineTo(924, GROUND); b.closePath(); b.fillStyle = '#8b5636'; b.fill(); b.stroke(); poly(b, 'rgb(40 18 10 / .2)', 830, 402, 870, 402, 921, GROUND - 3, 852, GROUND - 3);
    b.strokeStyle = 'rgb(40 18 10 / .28)'; b.lineWidth = 3; for (let y = 430; y < GROUND; y += 26) { const w = 74 + (y - 400) * .15; b.beginPath(); b.moveTo(800 - w, y); b.lineTo(800 + w, y); b.stroke(); }
    b.strokeStyle = INK; b.lineWidth = 6; b.beginPath(); b.moveTo(712, 404); b.quadraticCurveTo(728, 300, 800, 296); b.quadraticCurveTo(872, 300, 888, 404); b.closePath(); b.fillStyle = '#2f6b52'; b.fill(); b.stroke(); for (const [x, y] of [[772, 480], [772, 580]]) { box(b, x, y, 56, 44, INK, 6); box(b, x + 5, y + 5, 21, 34, '#ffe9a8'); box(b, x + 30, y + 5, 21, 34, '#ffe9a8'); } box(b, 764, 660, 72, 80, INK, 6); box(b, 770, 666, 60, 74, '#2f6b52');
  }
  function part(c, q) {
    const { x, y, w, kind } = q; let r = x * 7 + y | 0; const f = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647;
    if (kind === 'kade') { box(c, x - 4, y - 4, w + 8, H, INK); for (let yy = y + 20, n = 0; yy < H; yy += 22, n++) for (let xx = x - (n % 2) * 26; xx < x + w; xx += 52) { const a = Math.max(x, xx + 2), z = Math.min(x + w, xx + 50); if (z > a) box(c, a, yy + 2, z - a, 18, ['#a5523d', '#b4604a', '#97493a'][(xx + n) % 3 | 0] || '#a5523d'); } box(c, x, y, w, 18, '#d8d2c0'); return; }
    if (kind === 'krat') { box(c, x - 4, y - 4, w + 8, 48, INK, 5); const n = Math.round(w / 68), s = w / n; for (let k = 0; k < n; k++) { box(c, x + k * s + 1, y, s - 4, 40, k % 2 ? '#c98a45' : '#d99a52'); c.strokeStyle = '#8f5b28'; c.lineWidth = 5; c.strokeRect(x + k * s + 6, y + 5, s - 14, 30); c.beginPath(); c.moveTo(x + k * s + 8, y + 33); c.lineTo(x + k * s + s - 10, y + 7); c.stroke(); } box(c, x, y, w, 6, '#f1be78'); return; }
    if (kind === 'hek') for (let k = 0; k < 4; k++) { const px = x + 24 + k * (w - 60) / 3; box(c, px - 3, y + 10, 18, 74, INK, 4); box(c, px, y + 10, 12, 71, '#f6efe0', 3); }
    const deep = kind === 'grond' ? H - y : kind === 'hek' ? 20 : 30, soil = kind === 'hek' ? '#f6efe0' : '#7a4b2c'; box(c, x - 4, y - 5, w + 8, deep + 9, INK, kind === 'grond' ? 0 : 13); box(c, x, y, w, deep, soil, kind === 'grond' ? 0 : 10);
    if (kind === 'hek') { box(c, x + 4, y + 11, w - 8, 5, '#d8cdb4'); box(c, x, y - 1, w, 8, '#3fa34f', 4); return; }
    c.fillStyle = 'rgb(35 16 8 / .28)'; for (let k = 0; k < w / 34; k++) { c.beginPath(); c.ellipse(x + 14 + f() * (w - 28), y + 20 + f() * (deep - 24), 7, 3, 0, 0, TAU); c.fill(); }
    const top = kind === 'wilg' ? '#6cae4b' : '#46ab55'; c.fillStyle = top; c.beginPath(); c.moveTo(x, y); for (let xx = x; xx < x + w; xx += 18) c.quadraticCurveTo(Math.min(x + w, xx + 9), y + 20 + f() * 7, Math.min(x + w, xx + 18), y + 9); c.lineTo(x + w, y); c.closePath(); c.fill(); box(c, x + 2, y - 1, w - 4, 6, '#8fdc7a', 3);
    if (kind !== 'grond') for (let k = 0; k < 3; k++) { const px = x + 20 + f() * (w - 40); c.strokeStyle = top; c.lineWidth = 3; for (const d of [-5, 0, 5]) { c.beginPath(); c.moveTo(px, y); c.lineTo(px + d, y - 9 - f() * 5); c.stroke(); } }
  }
  function moving(q, s) {
    const { x, y, w } = q;
    if (q.kind === 'wiek') return; // zie wieken()
    if (q.kind === 'boot') { box(g, x + w / 2 - 5, y - 104, 10, 106, INK); poly(g, INK, x + w / 2 + 6, y - 104, x + w / 2 + 70, y - 28, x + w / 2 + 6, y - 28); poly(g, x < 800 ? '#e8593a' : '#f6efe0', x + w / 2 + 9, y - 92, x + w / 2 + 60, y - 32, x + w / 2 + 9, y - 32); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + w + 6, y); g.quadraticCurveTo(x + w - 6, y + 46, x + w - 40, y + 46); g.lineTo(x + 40, y + 46); g.quadraticCurveTo(x + 6, y + 46, x - 6, y); g.closePath(); g.fillStyle = '#2f6b52'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); box(g, x, y, w, 9, '#f1be78', 3); box(g, x + 20, y + 20, w - 40, 6, '#f6efe0'); return; }
    if (q.kind === 'kraan') { g.strokeStyle = INK; g.lineWidth = 5; for (const d of [16, w - 16]) { g.beginPath(); g.moveTo(x + w / 2, 60); g.lineTo(x + d, y); g.stroke(); } box(g, x + w / 2 - 22, 34, 44, 28, INK, 5); box(g, 0, 26, W, 12, INK); box(g, 0, 28, W, 6, '#f2b632'); box(g, x - 4, y - 4, w + 8, 28, INK, 4); box(g, x, y, w, 20, '#f2b632', 2); for (let k = 0; k < w / 40; k++) poly(g, INK, x + k * 40 + 8, y + 20, x + k * 40 + 22, y, x + k * 40 + 34, y, x + k * 40 + 20, y + 20); }
  }
  function sails(s) {
    const h = FIELDS[s.field].hub; if (!h) return; const l = s.parts.filter(q => q.turn != null); g.lineCap = 'round';
    for (const q of l) { const a = Math.atan2(q.y - h.y, q.x + q.w / 2 - h.x); g.save(); g.translate(h.x, h.y); g.rotate(a); box(g, 0, -7, h.r + 4, 14, INK); box(g, 0, -4, h.r, 8, '#d9b384'); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(54, 6, h.r - 84, 40); g.fillStyle = 'rgb(255 248 230 / .82)'; g.fillRect(54, 6, h.r - 84, 40); g.beginPath(); for (let x = 74; x < h.r - 30; x += 22) { g.moveTo(x, 6); g.lineTo(x, 46); } g.stroke(); g.restore(); }
    disc(g, h.x, h.y, 23, INK); disc(g, h.x, h.y, 16, '#e8593a'); for (const q of l) { box(g, q.x - 4, q.y - 4, q.w + 8, 24, INK, 8); box(g, q.x, q.y, q.w, 16, '#d9b384', 5); box(g, q.x, q.y, q.w, 5, '#f6dfb8', 3); }
  }

  /* Een schaap in een gebreide trui */
  function sheep(c, a, i, t) {
    const col = COLORS[i], run = a.on && Math.abs(a.vx) > 40 ? t * 17 : 0, wet = a.wet > 0, puffy = wet ? .84 : 1; c.save(); c.translate(a.x, a.y); c.scale(a.face, 1);
    const air = !a.on, stretch = air ? Math.min(.14, Math.abs(a.vy) / 6000) : 0; c.scale(1 - stretch, 1 + stretch); if (a.butt > 0) { c.translate(4, 0); c.rotate(.2); } if (a.stun > 0) c.rotate(Math.sin(t * 34) * .13);
    c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); for (const [x, ph] of [[-15, 0], [-6, 2.6], [7, 1.3], [15, 3.9]]) { const d = air ? (x < 0 ? -7 : 7) : run ? Math.sin(run + ph) * 9 : 0; c.moveTo(x, -16); c.lineTo(x + d, -4 - (run ? Math.max(0, Math.cos(run + ph)) * 6 : 0)); } c.stroke();
    const wool = [[-22, -30, 12], [-16, -42, 12], [-3, -47, 13], [11, -43, 12], [19, -31, 12], [12, -20, 12], [-2, -17, 12], [-16, -20, 12]], draw = (grow, f) => { c.fillStyle = f; for (const [x, y, r] of wool) { c.beginPath(); c.arc(x * puffy, -31 + (y + 31) * puffy, r + grow, 0, TAU); c.fill(); } c.beginPath(); c.arc(-1, -31, 21, 0, TAU); c.fill(); };
    draw(4, INK); draw(0, wet ? '#cfdcdc' : '#fffaf0');
    c.save(); c.beginPath(); c.rect(-17, -62, 28, 60); c.clip(); draw(0, col.main); c.fillStyle = col.dark; for (const y of [-52, -38, -24, -10]) c.fillRect(-18, y, 32, 5); c.fillStyle = '#fffaf0'; for (const y of [-45, -31, -17]) for (let x = -14; x < 12; x += 8) c.fillRect(x, y + 1, 4, 4); c.restore();
    disc(c, -28 * puffy, -33, 9, INK); disc(c, -28 * puffy, -33, 6, wet ? '#cfdcdc' : '#fffaf0');
    c.save(); c.translate(25, -43); c.rotate(a.butt > 0 ? .5 : .12); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 2, 13, 17, -.35, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-13, -5, 9, 5, -.5, 0, TAU); c.fill(); c.fillStyle = '#5a4a48'; c.beginPath(); c.ellipse(3, 8, 7.5, 8, -.3, 0, TAU); c.fill();
    for (const [x, y, r] of [[-7, -12, 7], [1, -15, 7.5], [8, -10, 6]]) disc(c, x, y, r, wet ? '#cfdcdc' : '#fffaf0'); if (a.stun > 0) { c.strokeStyle = '#fff'; c.lineWidth = 2.6; for (const x of [-1, 8]) { c.beginPath(); c.moveTo(x - 3, -5); c.lineTo(x + 3, 1); c.moveTo(x + 3, -5); c.lineTo(x - 3, 1); c.stroke(); } } else { disc(c, -1, -2, 5, '#fff'); disc(c, 8, -2, 4.6, '#fff'); disc(c, 1, -2, 2.4, INK); disc(c, 9.6, -2, 2.3, INK); } c.fillStyle = INK; c.fillRect(3, 9, 2.5, 3); c.fillRect(8, 8, 2.5, 3); c.restore();
    c.restore();
  }

  /* Effecten */
  function puff(x, y, n, col, speed = 160, r = 5, life = .5, up = 0) { for (let k = 0; k < n && bits.length < 140; k++) { const a = Math.random() * TAU, v = rnd(.3, 1) * speed; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, r: rnd(.5, 1) * r, col, age: 0, life: life * rnd(.6, 1.2) }); } }
  const say = (x, y, text, col) => { texts.push({ x, y, text, col, age: 0 }); if (texts.length > 8) texts.shift(); };
  function event(e, s) {
    const a = s.sheep[e.i], o = s.sheep[1 - e.i], light = ['#ffe07a', '#b5dcff'];
    if (e.type === 'pak') { puff(e.x, e.y - 20, 5, '#8fdc7a', 130, 4, .35); say(e.x, e.y - 50, '+1', light[e.i]); }
    if (e.type === 'goud') { puff(e.x, e.y - 20, 22, '#ffcf33', 320, 7, .8); say(e.x, e.y - 60, '+5', light[e.i]); }
    if (e.type === 'sprong') puff(a.x, a.y, 4, '#e7dcc0', 70, 4, .3); if (e.type === 'land') puff(a.x, a.y, 4, '#e7dcc0', 90, 4, .3);
    if (e.type === 'plet' || e.type === 'raak') { puff(o.x, o.y - 30, 14, '#fffaf0', 260, 8, .7); say(o.x, o.y - 76, e.type === 'plet' ? 'Plat!' : 'Bonk!', '#fff'); shake = .2; }
    if (e.type === 'nat') { puff(a.x, a.y - 10, 24, '#c5ecf2', 260, 7, .8, 260); say(a.x, a.y - 80, 'Nat!', '#c5ecf2'); shake = .15; }
    if (e.type === 'gouden') puff(e.x, e.y - 20, 14, '#ffcf33', 200, 6, .7);
  }

  function draw(s, dt) {
    if (shown !== s.field) paint(s.field); clock += dt; const t = clock; g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, W, H); shake = Math.max(0, shake - dt); if (shake) g.translate(rnd(-1, 1) * shake * 22, rnd(-1, 1) * shake * 22);
    for (const q of s.parts) if (q.kind === 'boot' || q.kind === 'kraan') moving(q, s); sails(s);
    for (const c of s.clovers) { if (c.left < 2 && Math.sin(t * 24) > .3) continue; const k = Math.min(1, c.age * 5) * (c.gold ? 1.25 + Math.sin(t * 6) * .1 : 1), hop = c.on ? Math.sin(t * 3 + c.x) * 2 : 0; if (c.gold) { g.save(); g.translate(c.x, c.y - 30); g.rotate(t * .8); g.fillStyle = 'rgb(255 236 140 / .55)'; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -58); g.lineTo(5, 0); g.fill(); } g.restore(); } g.drawImage(c.gold ? golden : clover, c.x - 22 * k, c.y - 46 * k + hop, 44 * k, 48 * k); }
    const lead = s.sheep[0].y > s.sheep[1].y ? [1, 0] : [0, 1]; for (const i of lead) { const a = s.sheep[i]; if (a.safe > 0 && a.stun === 0 && Math.sin(t * 30) > .35) g.globalAlpha = .55; sheep(g, a, i, t); g.globalAlpha = 1; if (a.stun > 0) for (let k = 0; k < 3; k++) disc(g, a.x + Math.cos(t * 7 + k * 2.1) * 26, a.y - 76 + Math.sin(t * 7 + k * 2.1) * 7, 4.5, '#ffe07a'); if (a.wet > 0 && Math.random() < .4) puff(a.x + rnd(-20, 20), a.y - 16, 1, '#c5ecf2', 20, 4, .4); }
    // Water
    const y = s.water; g.beginPath(); g.moveTo(-10, H + 10); g.lineTo(-10, y); for (let x = -10; x <= W + 40; x += 40) g.lineTo(x, y + Math.sin(x * .014 + t * 2.1) * 5 + Math.sin(x * .031 - t * 1.5) * 3); g.lineTo(W + 40, H + 10); g.closePath(); g.fillStyle = s.field === 1 ? 'rgb(47 95 122 / .8)' : 'rgb(38 122 150 / .78)'; g.fill();
    g.beginPath(); for (let x = -10; x <= W + 40; x += 40) { const yy = y + Math.sin(x * .014 + t * 2.1) * 5 + Math.sin(x * .031 - t * 1.5) * 3; x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.strokeStyle = '#f2fbfa'; g.lineWidth = 6; g.stroke();
    if (y < 780) { g.fillStyle = 'rgb(255 255 255 / .2)'; for (let k = 0; k < 12; k++) { const x = (k * 157 + t * 26) % (W + 100) - 60, yy = y + 30 + k * 61 % Math.max(20, H - y); g.fillRect(x, yy, 50 + k * 17 % 40, 4); } }
    // Tot waar het water komt
    const f = Engine.flood(s.t); if (f && s.t < f.at + Engine.RISE) { const on = Math.sin(t * 11) > -.4; g.setLineDash([34, 22]); g.lineDashOffset = -t * 60; g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(0, f.y); g.lineTo(W, f.y); g.stroke(); g.strokeStyle = on ? '#ff4b36' : '#fff'; g.lineWidth = 6; g.stroke(); g.setLineDash([]); label(552, f.y + 36, 'Water tot hier', on ? '#ff6a55' : '#fff', 28); }
    for (const p of bits) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; const k = 1 - p.age / p.life; if (k > 0) disc(g, p.x, p.y, p.r * k, p.col); } bits = bits.filter(p => p.age < p.life);
    for (const m of texts) { m.age += dt; label(m.x, m.y - m.age * 46, m.text, m.col, m.text[0] === '+' ? 32 : 40); } texts = texts.filter(m => m.age < .9);
  }
  function label(x, y, text, col, px) { g.font = `${px}px Bagel, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = px * .3; const m = Math.min(W - 60, Math.max(60, x)); g.strokeText(text, m, y); g.fillStyle = col; g.fillText(text, m, y); }

  function thumb(n) { const F = FIELDS[n]; return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${F.parts.filter(q => q.turn == null).map(q => `<rect x="${q.swing ? 700 : q.x}" y="${q.float ? 748 : q.y}" width="${q.w}" height="${q.y === GROUND ? 80 : 44}" rx="12"/>`).join('')}${F.hub ? `<g transform="translate(${F.hub.x} ${F.hub.y}) rotate(24)"><rect x="-230" y="-24" width="460" height="48" rx="12"/><rect x="-24" y="-230" width="48" height="460" rx="12"/></g>` : ''}</svg>`; }
  function sprite(i) { const c = document.createElement('canvas'); c.width = 150; c.height = 140; const x = c.getContext('2d'); x.scale(2, 2); sheep(x, { x: 35, y: 66, vx: 0, vy: 0, on: {}, face: 1, stun: 0, wet: 0, butt: 0 }, i, 0); return c.toDataURL(); }
  return { init, size, draw, event, thumb, sprite, COLORS, icon: () => clover.toDataURL(), clear() { bits = []; texts = []; shake = 0; }, repaint() { shown = -1; }, get scale() { return scale; } };
})();
