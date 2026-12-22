// Tekent dorp, boom en ballen. Dorp en boom staan klaar op een apart canvas, alleen wat beweegt wordt opnieuw getekend.
window.Scene = (function () {
  'use strict';
  const W = 1440, H = 1080, CX = 720, R = 80, PITCH = 178, ROW = 232, BASE = 826, PEAK_Y = 196, TAU = Math.PI * 2;
  // Kleur zegt hoeveel een bal waard is
  const TONE = [['#4f8df7', '#1d4fb8'], ['#ff6f9f', '#c12a63'], ['#ffd23f', '#d18f00']], RING = ['', 'D', 'T'], KIND = ['Single', 'Dubbel', 'Triple'], TOP = Engine.ROWS.length - 1, NAVY = '#101b45', SNOW = '#eef4ff';
  let cv, g, base, k = 1, ox = 0, oy = 0, ratio = 1, time = 0, fx = [], bits = [], party = 0, shake = 0, sway = 0;
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const flakes = Array.from({ length: 90 }, () => ({ x: rnd(), y: rnd(), r: 2 + rnd() * 4, v: .025 + rnd() * .05, p: rnd() * 7 }));
  const spot = b => [CX + (b.col - (Engine.ROWS[b.row] - 1) / 2) * PITCH, BASE - b.row * ROW];
  const lamps = [];
  for (let row = 0; row <= TOP; row++) { const half = Engine.ROWS[row] * PITCH / 2 + 26, y = BASE - row * ROW + 99, n = Engine.ROWS[row] * 4; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; lamps.push([CX + u * half, y + 20 * (1 - u * u) - 6, (i + row) % 4]); } }

  function init(canvas) { cv = canvas; g = cv.getContext('2d'); size(); addEventListener('resize', size); }
  function size() {
    ratio = Math.min(2, devicePixelRatio || 1); const w = cv.clientWidth, h = cv.clientHeight; cv.width = w * ratio; cv.height = h * ratio;
    k = Math.min(w / W, h / H); ox = (w - W * k) / 2; oy = h - H * k;
    base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; paint(base.getContext('2d'));
  }
  function paint(b) {
    seed = 11; const sky = b.createLinearGradient(0, 0, 0, base.height); sky.addColorStop(0, '#15205a'); sky.addColorStop(.62, '#5a4a9c'); sky.addColorStop(.8, '#c777a5'); b.fillStyle = sky; b.fillRect(0, 0, base.width, base.height);
    b.setTransform(k * ratio, 0, 0, k * ratio, ox * ratio, oy * ratio);
    b.fillStyle = '#fff'; for (let i = 0; i < 110; i++) { b.globalAlpha = .35 + rnd() * .65; b.beginPath(); b.arc(-400 + rnd() * (W + 800), -200 + rnd() * 760, 1 + rnd() * 2.2, 0, TAU); b.fill(); } b.globalAlpha = 1;
    b.fillStyle = '#fff3cf'; b.beginPath(); b.arc(1225, 178, 64, 0, TAU); b.fill(); b.fillStyle = '#f3deab'; for (const [x, y, r] of [[1205, 160, 13], [1246, 196, 17], [1236, 146, 8]]) { b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); }
    const hill = (y, a, c, f) => { b.fillStyle = c; b.beginPath(); b.moveTo(-600, H + 10); for (let x = -600; x <= W + 600; x += 20) b.lineTo(x, y + Math.sin(x * f) * a + Math.sin(x * f * 2.3 + 1) * a * .4); b.lineTo(W + 600, H + 10); b.fill(); };
    hill(770, 46, '#8c84c9', .0045); hill(845, 26, '#b3b2e4', .006);
    // Dorp: huizen met verlichte ramen en sneeuw op het dak
    const house = (x, y, w, h, c) => {
      b.fillStyle = c; b.fillRect(x, y - h, w, h); b.fillStyle = '#ffd36b'; const n = Math.max(1, Math.round(w / 46)); for (let i = 0; i < n; i++) for (let j = 0; j < Math.max(1, Math.floor(h / 52)); j++) { const X = x + (i + .5) * w / n - 9, Y = y - h + 16 + j * 48; b.fillRect(X, Y, 18, 24); b.fillStyle = c; b.fillRect(X + 8, Y, 2.5, 24); b.fillRect(X, Y + 11, 18, 2.5); b.fillStyle = '#ffd36b'; }
      b.fillStyle = SNOW; b.beginPath(); b.moveTo(x - 13, y - h + 4); b.lineTo(x + w / 2, y - h - w * .5); b.lineTo(x + w + 13, y - h + 4); b.quadraticCurveTo(x + w * .82, y - h + 17, x + w * .66, y - h + 5); b.quadraticCurveTo(x + w * .5, y - h + 20, x + w * .33, y - h + 5); b.quadraticCurveTo(x + w * .16, y - h + 16, x - 13, y - h + 4); b.fill(); };
    house(-250, 900, 120, 90, '#7b4a78'); house(-105, 892, 90, 120, '#8d5570'); house(18, 900, 104, 84, '#6a4580'); house(135, 890, 80, 104, '#8d5570'); house(1215, 896, 92, 112, '#6a4580'); house(1318, 902, 112, 84, '#8d5570'); house(1446, 892, 96, 116, '#7b4a78'); house(1560, 900, 110, 90, '#6a4580');
    b.fillStyle = '#7b4a78'; b.fillRect(1140, 700, 58, 200); b.fillStyle = SNOW; b.beginPath(); b.moveTo(1130, 704); b.lineTo(1169, 566); b.lineTo(1208, 704); b.fill(); b.fillStyle = '#ffd36b'; b.beginPath(); b.arc(1169, 742, 17, 0, TAU); b.fill(); b.strokeStyle = NAVY; b.lineWidth = 3; b.beginPath(); b.moveTo(1169, 731); b.lineTo(1169, 742); b.lineTo(1177, 746); b.stroke();
    hill(938, 15, SNOW, .005); hill(1010, 11, '#cfdcf7', .007);
    // Stam en lagen van de boom
    b.fillStyle = '#5d3a35'; b.fillRect(CX - 42, 930, 84, 108); b.fillStyle = '#b23a4b'; b.beginPath(); b.moveTo(CX - 88, 986); b.lineTo(CX + 88, 986); b.lineTo(CX + 66, 1052); b.lineTo(CX - 66, 1052); b.fill(); b.fillStyle = '#d9576a'; b.fillRect(CX - 96, 974, 192, 22);
    b.fillStyle = 'rgba(60,70,140,.25)'; b.beginPath(); b.ellipse(CX, 1052, 230, 16, 0, 0, TAU); b.fill();
    for (let row = 0; row <= TOP; row++) tier(b, row);
    // Cadeaus
    const gift = (x, w, h, c, r) => { b.fillStyle = c; b.fillRect(x, 1052 - h, w, h); b.fillStyle = r; b.fillRect(x + w / 2 - 6, 1052 - h, 12, h); b.fillRect(x, 1052 - h * .62, w, 10); b.strokeStyle = r; b.lineWidth = 7; for (const d of [-1, 1]) { b.beginPath(); b.ellipse(x + w / 2 + d * 13, 1052 - h - 9, 12, 8, d * .5, 0, TAU); b.stroke(); } };
    gift(430, 96, 70, '#ff8a3d', SNOW); gift(536, 66, 92, '#25a3b9', '#ffd23f'); gift(846, 78, 66, '#ff6f9f', SNOW); gift(934, 104, 88, '#4f6fe0', '#ffd23f');
  }
  function tier(b, row) {
    const y = BASE - row * ROW, half = Engine.ROWS[row] * PITCH / 2 + 38, up = row === TOP ? 12 : (Engine.ROWS[row + 1] * PITCH / 2) * .72, top = row === TOP ? y - 172 : y - 158, bottom = y + 100, n = Engine.ROWS[row] * 3, dark = ['#0f5148', '#126054'][row % 2];
    const shape = drop => { b.beginPath(); b.moveTo(CX - up, top); b.quadraticCurveTo(CX - half * .82, y + 6, CX - half, bottom - 12 + drop); for (let i = 0; i < n; i++) { const x0 = CX - half + i * 2 * half / n, x1 = x0 + 2 * half / n; b.quadraticCurveTo((x0 + x1) / 2, bottom + 40 + drop, x1, bottom - 12 + drop); } b.quadraticCurveTo(CX + half * .82, y + 6, CX + up, top); b.closePath(); };
    b.fillStyle = 'rgba(5,25,40,.4)'; shape(14); b.fill(); b.fillStyle = dark; shape(0); b.fill();
    b.save(); shape(0); b.clip(); b.strokeStyle = 'rgba(80,190,150,.2)'; b.lineWidth = 5; b.lineCap = 'round'; for (let i = 0; i < 150; i++) { const x = CX + (rnd() * 2 - 1) * half, Y = top + rnd() * (bottom - top + 20), a = (x - CX) / half * .8; b.beginPath(); b.moveTo(x, Y); b.lineTo(x + Math.sin(a) * 26, Y + 24); b.stroke(); } b.restore();
    b.fillStyle = SNOW; for (const d of [-1, 1]) { b.beginPath(); b.ellipse(CX + d * (half - 17), bottom - 12, 27, 10, d * .35, 0, TAU); b.fill(); }
  }

  function bauble(x, y, b, free) {
    const [c, c2] = TONE[b.row], r = free ? R + Math.sin(time * 3 + b.col) * 1.6 : R - 9;
    if (free) { const q = g.createRadialGradient(x, y, r * .8, x, y, r * 1.45); q.addColorStop(0, c + 'aa'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 1.45, 0, TAU); g.fill(); }
    g.fillStyle = free ? '#ffe9a8' : '#5f7f8a'; g.fillRect(x - 10, y - r - 9, 20, 13); g.strokeStyle = free ? '#ffe9a8' : '#5f7f8a'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - r - 13, 7, 0, TAU); g.stroke();
    g.fillStyle = free ? c2 : '#1c3f4b'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = free ? c : '#2a5360'; g.beginPath(); g.arc(x - r * .07, y - r * .08, r * .88, 0, TAU); g.fill();
    g.fillStyle = free ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(x - r * .45, y - r * .55, r * .24, r * .13, -.7, 0, TAU); g.fill();
    g.font = `${b.row ? (free ? 66 : 50) : (free ? 88 : 62)}px Titan`; g.textAlign = 'center'; g.textBaseline = 'middle'; const str = RING[b.row] + b.number; g.fillStyle = free ? NAVY : '#8fb0b8'; if (free) { g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeText(str, x, y + 5); } g.fillText(str, x, y + 5);
  }
  function peak(x, y, open, tilt, scale = 1) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(scale, scale);
    const a = open ? '#ffd23f' : '#6d86a0', c = open ? '#fff0b0' : '#8aa2b8', d = open ? '#ff5d7d' : '#587089';
    g.fillStyle = a; g.beginPath(); g.moveTo(0, -168); g.quadraticCurveTo(7, -92, 17, -72); g.lineTo(-17, -72); g.quadraticCurveTo(-7, -92, 0, -168); g.fill();
    g.beginPath(); g.moveTo(-17, 0); g.lineTo(17, 0); g.lineTo(12, -22); g.lineTo(-12, -22); g.fill(); g.beginPath(); g.arc(0, -48, 33, 0, TAU); g.fill();
    g.fillStyle = d; g.beginPath(); g.arc(0, -48, 21, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, -48, 10, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-4, -112, 2.5, 20, .06, 0, TAU); g.fill(); g.restore();
  }
  function tag(str, x, y, px, bg, ink) { g.font = `${px}px Titan`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(str).width + px * .9; g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - px * .75, w, px * 1.5, px * .75); g.fill(); g.fillStyle = ink; g.fillText(str, x, y + px * .06); }
  function burst(x, y, colors, n, power) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = power * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * .4, s: 5 + Math.random() * 13, a: Math.random() * 7, w: (Math.random() - .5) * 14, c: colors[i % colors.length], t: 0, len: .9 + Math.random() * .7 }); } }

  function event(e) {
    if (e.kind === 'bal') { const [x, y] = spot(e.ball); burst(x, y, [...TONE[e.ball.row], '#fff'], 34, 420); fx.push({ kind: 'punten', x, y, text: '+' + e.points, px: 78 + e.ball.row * 14, c: TONE[e.ball.row][0], t: 0, len: 1.5 }); }
    if (e.kind === 'vrij') e.balls.forEach(b => { const [x, y] = spot(b); fx.push({ kind: 'ring', x, y, c: TONE[b.row][0], t: 0, len: .8 }); });
    if (e.ball && ['dof', 'leeg', 'ring'].includes(e.kind)) { const [x, y] = spot(e.ball); fx.push({ kind: 'ring', x, y, c: e.kind === 'ring' ? '#fff' : '#9fb4c4', t: 0, len: e.kind === 'ring' ? .9 : .4 }); }
    if (e.kind === 'open') fx.push({ kind: 'ring', x: CX, y: PEAK_Y - 50, c: '#ffd23f', t: 0, len: 1.3 });
    if (e.kind === 'wiebel') shake = 1.4;
    if (e.kind === 'piek' || e.kind === 'omgewaaid') { fx.push({ kind: 'val', points: e.points, t: 0, len: 1.7 }); party = e.kind === 'piek' ? 7 : 0; }
    if (e.kind === 'boom') { fx = []; party = 0; }
  }
  const clear = () => { fx = []; bits = []; party = 0; shake = 0; };

  function draw(s, dt) {
    if (!cv.width) return; time += dt; shake = Math.max(0, shake - dt); party = Math.max(0, party - dt); sway = Math.sin(time * .9) * 1.5;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(k * ratio, 0, 0, k * ratio, ox * ratio, oy * ratio);
    // Lampjes: rustig om en om, en allemaal tegelijk als de piek valt
    for (const [x, y, i] of lamps) { const lit = party ? Math.sin(time * 14 + i * 1.6) > -.2 : Math.sin(time * 1.6 + i * 1.57) > .1, c = ['#ffe27a', '#ff8fb1', '#8fe8ff', '#ffb15c'][i]; if (lit) { g.globalAlpha = .3; g.fillStyle = c; g.beginPath(); g.arc(x, y, party ? 20 : 13, 0, TAU); g.fill(); g.globalAlpha = 1; } g.fillStyle = lit ? c : '#35685f'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); }
    const open = !s || Engine.peakOpen(s), balls = s ? s.balls : demo;
    if (!s?.fallen) {
      if (open) { g.save(); g.translate(CX, PEAK_Y - 50); g.rotate(time * .25); g.fillStyle = 'rgba(255,222,110,.2)'; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(-9, -44); g.lineTo(-24, -165); g.lineTo(24, -165); g.lineTo(9, -44); g.fill(); } g.restore(); }
      peak(CX, PEAK_Y, open, Math.sin(time * 16) * shake * .22 + (s?.wobble ? .16 : 0) + sway * .008);
      if (s) tag(open ? 'Roos 200' : 'Piek zit vast', CX + (open ? 196 : 205), PEAK_Y - 52, open ? 42 : 27, open ? '#ffd23f' : '#33487a', open ? NAVY : '#b9c9e6');
    }
    for (const b of balls) { const [x, y] = spot(b); if (b.gone) { g.strokeStyle = 'rgba(200,230,220,.35)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y - R + 4, 7, 0, TAU); g.stroke(); continue; } bauble(x + sway * b.row * .5, y, b, !s || Engine.isFree(s, b)); }
    if (s) Engine.VALUE.forEach((v, row) => tag(`${KIND[row]} ${v}`, CX - Engine.ROWS[row] * PITCH / 2 - 132, BASE - row * ROW, 34, TONE[row][0], NAVY));
    for (const p of bits) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.w * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.globalAlpha = Math.max(0, 1 - p.t / p.len); g.fillStyle = p.c; g.beginPath(); g.moveTo(-p.s, p.s * .5); g.lineTo(p.s * .8, p.s * .3); g.lineTo(0, -p.s); g.fill(); g.restore(); }
    bits = bits.filter(p => p.t < p.len);
    for (const f of fx) {
      const before = f.t; f.t += dt; const q = Math.min(1, f.t / f.len);
      if (f.kind === 'ring') { g.globalAlpha = 1 - q; g.strokeStyle = f.c; g.lineWidth = 9; g.beginPath(); g.arc(f.x, f.y, R + q * 60, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      if (f.kind === 'punten') { g.globalAlpha = Math.min(1, 3 - q * 3); label(f.text, f.x, f.y - q * 70, f.px, f.c); g.globalAlpha = 1; }
      if (f.kind === 'val') { const z = Math.min(1, f.t / .95); if (z < 1) peak(CX + z * 250, PEAK_Y - 50 - Math.sin(z * 2) * 70 + z * z * 860, true, z * 9); if (before < .95 && f.t >= .95) burst(CX + 250, 1000, ['#ffd23f', '#fff0b0', '#ff5d7d'], 60, 640); if (f.points) label('+' + f.points, CX, PEAK_Y + 40, 120 + Math.sin(time * 9) * 5, '#ffd23f'); }
    }
    fx = fx.filter(f => f.t < f.len);
    g.fillStyle = '#fff'; g.globalAlpha = .85; for (const f of flakes) { f.y = (f.y + f.v * dt) % 1; g.beginPath(); g.arc(-300 + f.x * (W + 600) + Math.sin(time * .7 + f.p) * 22, f.y * (H + 40) - 20, f.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
  }
  function label(str, x, y, px, c) { g.font = `${px}px Titan`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = NAVY; g.lineWidth = px * .26; g.strokeText(str, x, y); g.fillStyle = c; g.fillText(str, x, y); }
  const demo = Engine.ROWS.flatMap((n, row) => Array.from({ length: n }, (_, col) => ({ row, col, number: 0 }))).map((b, i) => ({ ...b, number: Board.ORDER[i] }));
  // Waar klik je op: een bal, de piek of niets
  function target(cx, cy, s) { const r = cv.getBoundingClientRect(), x = (cx - r.left - ox) / k, y = (cy - r.top - oy) / k; if (Math.hypot(x - CX, y - (PEAK_Y - 60)) < 90) return { number: 25, multiplier: 2 }; const b = s.balls.find(b => { const [X, Y] = spot(b); return Math.hypot(X - x, Y - y) < R + 8; }); return b && { number: b.number, multiplier: b.row + 1 }; }
  return { init, draw, event, clear, target };
})();
