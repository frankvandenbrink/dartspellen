// Tekent het kerkhof op een canvas. Leest de spelstand, verandert die nooit.
window.Scene = (function () {
  'use strict';
  const S = 1080, C = S / 2, K = 425 / Board.R.doubleOut, TAU = Math.PI * 2, HOUSE = 74;
  const canvas = document.querySelector('#yard'), g = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ground = null, scale = 1, ox = 0, oy = 0, t = 0, shake = 0, flash = 0;
  const bits = [], texts = [], ghosts = [], hurtAt = new Map();
  const ang = lane => (lane * 18 - 90) * Math.PI / 180;
  const at = (lane, dist) => { const r = HOUSE + (425 - HOUSE) * dist, a = ang(lane); return { x: C + Math.cos(a) * r, y: C + Math.sin(a) * r }; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function blob(c, x, y, w, h, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill(); }
  function shape(c, fill, pts) { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); }
  function limb(c, color, w, pts) { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }

  function drawGround() {
    ground = document.createElement('canvas'); ground.width = ground.height = S * 1.5; const c = ground.getContext('2d'); c.scale(1.5, 1.5);
    let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const R = Board.R.doubleOut * K;
    c.save(); c.beginPath(); c.arc(C, C, 536, 0, TAU); c.clip(); c.fillStyle = '#1d363a'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? '#35594f' : '#294840'; c.beginPath(); c.moveTo(C, C); c.arc(C, C, R, ang(i) - Math.PI / 20, ang(i) + Math.PI / 20); c.fill(); }
    // gras en aarde
    for (let i = 0; i < 2600; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 530, x = C + Math.cos(a) * d, y = C + Math.sin(a) * d; c.globalAlpha = .1 + r() * .22; c.strokeStyle = r() > .5 ? '#7fa57a' : '#12262a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 6 - 3, y - 4 - r() * 8); c.stroke(); }
    c.globalAlpha = 1;
    // paadjes: midden van elk vak is platgelopen
    for (let i = 0; i < 20; i++) for (let d = 95; d < R - 8; d += 7) { const w = d * .055 + r() * 5, x = C + Math.cos(ang(i)) * d + r() * 6 - 3, y = C + Math.sin(ang(i)) * d + r() * 6 - 3; c.globalAlpha = .075; blob(c, x, y, w, w * .7, '#a88f67'); }
    c.globalAlpha = 1;
    // stenen ringen op de plek van triple en dubbel
    for (const [r1, r2] of [[Board.R.tripleIn, Board.R.tripleOut], [Board.R.doubleIn, Board.R.doubleOut]]) {
      const mid = (r1 + r2) / 2 * K, n = Math.round(mid * TAU / 21);
      for (let i = 0; i < n; i++) { const a = i / n * TAU; c.save(); c.translate(C + Math.cos(a) * mid, C + Math.sin(a) * mid); c.rotate(a + Math.PI / 2); const w = 15 + r() * 4, h = (r2 - r1) * K * (.62 + r() * .3);
        c.fillStyle = 'rgba(10,24,28,.55)'; c.beginPath(); c.roundRect(-w / 2, -h / 2 + 3, w, h, 5); c.fill(); c.fillStyle = ['#8d9c96', '#7b8b87', '#9aa79e'][Math.floor(r() * 3)]; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 5); c.fill(); c.restore(); }
    }
    c.restore();
  }

  // Kale bomen en de maan, in de ruimte naast het bord
  function branch(x, y, a, len, w, depth, r) {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; limb(g, '#0a161b', w, [[x, y], [x2, y2]]);
    if (depth) for (const k of [-1, 1]) branch(x2, y2, a + k * (.32 + r[depth] * .3) + (calm ? 0 : Math.sin(t * .6 + depth) * .012), len * (.68 + r[depth + 1] * .1), w * .62, depth - 1, r);
  }
  function surroundings() {
    const m = { x: 1165, y: 105 }, mg = g.createRadialGradient(m.x, m.y, 40, m.x, m.y, 260); mg.addColorStop(0, 'rgba(235,238,210,.28)'); mg.addColorStop(1, 'rgba(235,238,210,0)'); g.fillStyle = mg; g.fillRect(m.x - 260, m.y - 260, 520, 520);
    blob(g, m.x, m.y, 62, 62, '#e9ebcf'); blob(g, m.x - 18, m.y - 12, 13, 12, '#d3d6b8'); blob(g, m.x + 20, m.y + 18, 17, 15, '#d3d6b8'); blob(g, m.x + 14, m.y - 26, 7, 7, '#d3d6b8');
    branch(-95, 1100, -1.62, 190, 40, 6, [.2, .5, .8, .3, .6, .4, .9, .2]); branch(1205, 1100, -1.5, 165, 36, 6, [.6, .2, .5, .9, .3, .7, .4, .6]); branch(-190, 520, -1.5, 80, 17, 5, [.4, .7, .2, .6, .5, .3, .8]);
  }

  function stone(lane, state) {
    const a = ang(lane), x = C + Math.cos(a) * 487, y = C + Math.sin(a) * 487, hot = state === 2, lit = state === 1;
    const wob = hot && !calm ? Math.sin(t * 16) * 1.6 : 0;
    g.save(); g.translate(x + wob, y); blob(g, 2, 35, 40, 9, 'rgba(6,16,20,.55)');
    const body = hot ? '#e2452c' : lit ? '#f7b733' : '#75858a', side = hot ? '#8f2415' : lit ? '#a9720f' : '#435157';
    for (const [dx, col] of [[5, side], [0, body]]) { g.fillStyle = col; g.beginPath(); g.moveTo(-32 + dx, 35); g.lineTo(-32 + dx, -8); g.arc(dx, -8, 32, Math.PI, 0); g.lineTo(32 + dx, 35); g.fill(); }
    g.fillStyle = hot ? '#fff' : lit ? '#1a2024' : '#1f2b30'; g.font = '40px Bowlby, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(E(lane), 0, 6, 58); g.restore();
  }
  const E = lane => Engine.LANES[lane];

  function house(lives) {
    g.save(); g.translate(C, C + 34); blob(g, 0, 4, 78, 18, 'rgba(6,16,20,.6)');
    shape(g, '#6d4a3a', [[-52, 2], [-52, -48], [52, -48], [52, 2]]); shape(g, '#543629', [[20, 2], [20, -48], [52, -48], [52, 2]]);
    shape(g, '#2a3338', [[-64, -44], [-34, -92], [34, -92], [64, -44]]); shape(g, '#3b474d', [[-64, -44], [-34, -92], [10, -92], [22, -44]]);
    shape(g, '#543629', [[30, -86], [30, -108], [44, -108], [44, -80]]);
    [[-40, -36], [-14, -36], [28, -36], [-22, -76], [4, -76]].forEach(([x, y], i) => { const on = i < lives; g.fillStyle = on ? '#ffd873' : '#161f24'; if (on) { g.shadowColor = '#ffb52e'; g.shadowBlur = 22 * scale; } g.fillRect(x, y, 15, 18); g.shadowBlur = 0; g.fillStyle = '#2a211c'; g.fillRect(x + 6.5, y, 2, 18); g.fillRect(x, y + 8, 15, 2); });
    g.fillStyle = '#2a211c'; g.beginPath(); g.roundRect(-12, -14, 20, 16, [8, 8, 0, 0]); g.fill(); g.restore();
  }

  const LOOK = {
    slenteraar: { size: 1, skin: '#a9cf92', dark: '#7da56b', coat: '#5d7396', pants: '#37424f' },
    renner: { size: .92, skin: '#d5dc86', dark: '#a9ad55', coat: '#c9582f', pants: '#2f3d49' },
    bruut: { size: 1.38, skin: '#8dbba0', dark: '#5f8d74', coat: '#6b4668', pants: '#33303c' },
    baas: { size: 1.75, skin: '#bcd8c0', dark: '#86a68c', coat: '#23262d', pants: '#191b20' },
  };
  // Zombie rechtop getekend, voeten op (0,0)
  function zombie(z, x, y, fade = 1, fall = 0) {
    const L = LOOK[z.type], fast = z.type === 'renner', w = t * (fast ? 11 : 5) + z.id * 2, step = Math.sin(w), left = x > C ? -1 : 1;
    const hurt = Math.max(0, 1 - (t - (hurtAt.get(z.id) ?? -9)) * 5);
    g.save(); g.globalAlpha = fade; g.translate(x, y); blob(g, 0, 1, 27 * L.size, 8 * L.size, 'rgba(6,16,20,.55)');
    g.scale(left * L.size, L.size); g.rotate((fast ? .16 : .04) + step * .05 + fall * 1.4); if (hurt) g.translate(-hurt * 8, 0);
    const big = z.type === 'bruut' || z.type === 'baas', b = big ? 21 : 16, bob = Math.abs(step) * 2.5, o = '#14211f';
    // benen
    for (const [dx, s] of [[-7, step], [7, -step]]) { limb(g, o, 13, [[dx, -26], [dx + s * 8, -3 - Math.max(0, s) * 4]]); limb(g, L.pants, 9, [[dx, -26], [dx + s * 8, -3 - Math.max(0, s) * 4]]); }
    g.translate(0, -bob);
    // achterste arm, romp, voorste arm
    const arm = (dy, k) => { const p = [[4, -56 + dy], [21, -60 + dy + Math.sin(w + k) * 4], [37, -57 + dy + Math.sin(w + k) * 7]]; limb(g, o, 13, p); limb(g, L.coat, 9, p.slice(0, 2)); limb(g, L.skin, 9, p.slice(1)); };
    arm(-3, 2);
    g.fillStyle = o; g.beginPath(); g.roundRect(-b - 2, -67, b * 2 + 4, 46, 11); g.fill(); g.fillStyle = L.coat; g.beginPath(); g.roundRect(-b, -65, b * 2, 42, 9); g.fill();
    shape(g, L.dark, [[-5, -40], [5, -46], [9, -33], [0, -28]]); shape(g, o, [[-b, -24], [-b + 6, -31], [-b + 11, -22], [-3, -29], [4, -21], [10, -29], [b, -22], [b, -20], [-b, -20]]);
    arm(4, 0);
    // hoofd
    g.save(); g.translate(5, -80); g.rotate(Math.sin(w * .5) * .12); const h = big ? 19 : 21;
    blob(g, 0, 0, h + 2.5, 23.5, o); blob(g, 0, 0, h, 21, L.skin); g.save(); g.beginPath(); g.ellipse(0, 0, h, 21, 0, 0, TAU); g.clip(); blob(g, -14, 6, 12, 22, L.dark); g.restore();
    if (z.type === 'baas') { g.fillStyle = '#111418'; g.fillRect(-25, -20, 50, 6); g.fillRect(-16, -48, 32, 30); g.fillStyle = '#e2452c'; g.fillRect(-16, -26, 32, 6); }
    else { g.fillStyle = '#26322c'; g.beginPath(); g.moveTo(-h, -4); g.quadraticCurveTo(-14, -26, 4, -21); g.lineTo(0, -12); g.lineTo(-6, -17); g.lineTo(-10, -9); g.closePath(); g.fill(); }
    blob(g, -1, -2, 6.5, 7.5, '#fbf6da'); blob(g, 12, -3, 5.5, 6.5, '#fbf6da'); blob(g, .5, -1, 2.4, 2.8, '#c2321f'); blob(g, 13, -2, 2.2, 2.6, '#c2321f');
    g.fillStyle = o; g.beginPath(); g.roundRect(-3, 8, 17, 7 + Math.abs(step) * 3, 3); g.fill(); g.fillStyle = '#fbf6da'; g.fillRect(0, 8, 3, 4); g.fillRect(8, 8, 3, 3); g.restore();
    if (hurt) { g.globalCompositeOperation = 'source-atop'; } g.restore();
    if (hurt) { g.save(); g.globalAlpha = hurt * .7; g.globalCompositeOperation = 'lighter'; blob(g, x, y - 48 * L.size, 32 * L.size, 48 * L.size, '#ffd873'); g.restore(); }
    if (fade < 1) return;
    // levens, alleen bij zombies die meer kunnen hebben
    if (z.max > 1) { const n = z.max, pw = 13, x0 = x - n * pw / 2, py = y - (z.type === 'baas' ? 134 : 110) * L.size - 6; for (let i = 0; i < n; i++) { g.fillStyle = '#10191c'; g.fillRect(x0 + i * pw, py, pw, 11); g.fillStyle = i < z.hp ? '#e2452c' : '#4b5a5e'; g.fillRect(x0 + i * pw + 2, py + 2, pw - 4, 7); } }
  }

  function burst(x, y, colors, n, power) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.2, 1) * power; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .5, life: rnd(.4, .9), size: rnd(3, 9), color: colors[i % colors.length], floor: y + rnd(10, 50) }); } }
  function splat(x, y, size) { if (!ground) drawGround(); const c = ground.getContext('2d'); for (let i = 0; i < 12; i++) { const a = rnd(0, TAU), d = rnd(0, 26) * size; c.globalAlpha = .5; blob(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .6, rnd(3, 13) * size, rnd(2, 8) * size, '#7d9b4c'); } c.globalAlpha = 1; }
  function say(x, y, text, color = '#fff') { texts.push({ x, y, text, color, life: 1.1 }); }

  function event(e) {
    const p = e.zombie && at(e.zombie.lane, Math.max(0, e.zombie.dist)), L = e.zombie && LOOK[e.zombie.type];
    if (e.kind === 'verschijnt') burst(p.x, p.y, ['#5d4a35', '#3a3024'], 16, 150);
    if (e.kind === 'geraakt') { hurtAt.set(e.zombie.id, t); burst(p.x, p.y - 45, [L.skin, L.dark], 10, 180); }
    if (e.kind === 'dood') { ghosts.push({ z: e.zombie, ...p, life: 1 }); burst(p.x, p.y - 45, [L.skin, L.coat, '#7d9b4c'], 34, 300); splat(p.x, p.y, L.size); say(p.x, p.y - 95 * L.size, '+' + e.points, '#ffd873'); shake = Math.max(shake, 5); }
    if (e.kind === 'granaat') { flash = e.roos ? 1 : .7; shake = e.roos ? 26 : 15; burst(C, C, ['#ffd873', '#f7b733', '#e2452c', '#fff'], 90, e.roos ? 760 : 430); }
    if (e.kind === 'binnen') { shake = 18; burst(C, C, ['#6d4a3a', '#ffd873'], 30, 280); }
  }

  function resize() {
    const d = Math.min(2, devicePixelRatio || 1), b = canvas.getBoundingClientRect(); canvas.width = Math.max(1, b.width * d); canvas.height = Math.max(1, b.height * d);
    scale = Math.min(canvas.width, canvas.height) / S; ox = (canvas.width - S * scale) / 2; oy = (canvas.height - S * scale) / 2;
  }
  function draw(s, dt, time) {
    t = time; if (!ground) drawGround();
    shake *= Math.pow(.02, dt); flash = Math.max(0, flash - dt * 2.2);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#13252c'; g.fillRect(0, 0, canvas.width, canvas.height);
    const j = calm ? 0 : shake; g.setTransform(scale, 0, 0, scale, ox + rnd(-j, j) * scale, oy + rnd(-j, j) * scale);
    surroundings(); g.drawImage(ground, 0, 0, S, S);
    const zs = s ? s.zombies : [], danger = Array(20).fill(0);
    for (const z of zs) danger[z.lane] = Math.max(danger[z.lane], z.dist < .32 ? 2 : 1);
    danger.forEach((d, i) => { if (!d) return; const gr = g.createRadialGradient(C, C, 60, C, C, 425); const col = d === 2 ? '226,69,44' : '247,183,51'; gr.addColorStop(0, `rgba(${col},.06)`); gr.addColorStop(1, `rgba(${col},${d === 2 ? .5 : .34})`); g.fillStyle = gr; g.beginPath(); g.moveTo(C, C); g.arc(C, C, 425, ang(i) - Math.PI / 20, ang(i) + Math.PI / 20); g.fill(); });
    // lamplicht uit het huis
    const lives = s ? s.lives : 5, glow = (200 + lives * 26) * (1 + (calm ? 0 : Math.sin(t * 7) * .015)); g.save(); g.globalCompositeOperation = 'lighter'; const lg = g.createRadialGradient(C, C, 20, C, C, glow); lg.addColorStop(0, `rgba(255,181,60,${.08 + lives * .055})`); lg.addColorStop(1, 'rgba(255,181,60,0)'); g.fillStyle = lg; g.fillRect(0, 0, S, S); g.restore();
    // alles wat rechtop staat, van achter naar voren
    const items = [{ y: C + 34, f: () => house(lives) }];
    for (let i = 0; i < 20; i++) items.push({ y: C + Math.sin(ang(i)) * 487 + 35, f: () => stone(i, danger[i]) });
    for (const z of zs) { const p = at(z.lane, z.dist), rise = 0; items.push({ y: p.y + rise, f: () => zombie(z, p.x, p.y) }); }
    for (const q of ghosts) items.push({ y: q.y, f: () => zombie(q.z, q.x, q.y, Math.max(0, q.life) * .99, 1 - q.life) });
    items.sort((a, b) => a.y - b.y).forEach(i => i.f());
    // mist
    if (!calm) for (let i = 0; i < 6; i++) { const x = ((i * 233 + t * (9 + i * 2)) % 1500) - 200, y = 190 + i * 140 + Math.sin(t * .3 + i) * 30, f = g.createRadialGradient(x, y, 0, x, y, 230); f.addColorStop(0, 'rgba(190,215,215,.09)'); f.addColorStop(1, 'rgba(190,215,215,0)'); g.fillStyle = f; g.fillRect(x - 230, y - 230, 460, 460); }
    // deeltjes en teksten
    for (const b of bits) { b.life -= dt; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > b.floor) { b.y = b.floor; b.vy *= -.3; b.vx *= .6; } g.globalAlpha = Math.max(0, Math.min(1, b.life * 3)); g.fillStyle = b.color; g.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size); } g.globalAlpha = 1;
    for (const q of ghosts) q.life -= dt * 2.4;
    for (const x of texts) { x.life -= dt; x.y -= 55 * dt; g.globalAlpha = Math.max(0, Math.min(1, x.life * 2.5)); g.font = '38px Bowlby, sans-serif'; g.textAlign = 'center'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#13252c'; g.strokeText(x.text, x.x, x.y); g.fillStyle = x.color; g.fillText(x.text, x.x, x.y); } g.globalAlpha = 1;
    for (const l of [bits, ghosts, texts]) for (let i = l.length; i--;) if (l[i].life <= 0) l.splice(i, 1);
    // pijlen van deze beurt
    if (s) s.darts.forEach((d, i) => { const p = d.x === undefined ? Board.pointFor(d) : d, f = Math.min(1, 208 / (Math.hypot(p.x, p.y) || 1)), x = C + p.x * f * K, y = C + p.y * f * K; limb(g, '#10191c', 9, [[x, y], [x + 17, y - 25]]); limb(g, '#dfe7e6', 5, [[x, y], [x + 17, y - 25]]); shape(g, '#e2452c', [[x + 13, y - 22], [x + 34, y - 34], [x + 25, y - 49], [x + 19, y - 28]]); blob(g, x, y, 5, 5, '#fff'); });
    if (flash) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,216,115,${flash * .75})`; g.fillRect(0, 0, canvas.width, canvas.height); }
  }
  // van scherm naar millimeters op het bord
  function toBoard(cx, cy) { const b = canvas.getBoundingClientRect(), d = canvas.width / b.width; return { x: (((cx - b.left) * d - ox) / scale - C) / K, y: (((cy - b.top) * d - oy) / scale - C) / K }; }
  function clear() { ground = null; bits.length = texts.length = ghosts.length = 0; hurtAt.clear(); }
  new ResizeObserver(resize).observe(canvas); resize();
  return { draw, event, toBoard, clear };
})();
