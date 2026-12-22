// Tekent het grachtenpand in doorsnede. Vaste maat van 1080 hoog, het huis staat in het midden (x = 0).
window.Scene = (function () {
  'use strict';
  const H = 1080, BASE = 930, STEP = 140, HALF = 470, Y = k => BASE - k * STEP;
  let cv, g, k = 1, ox = 0, vw = 1436, back = null, backKey = '', bits = [], ghosts = [], hero = 0, facing = -1, ouch = 0, fling = 0, cat = null, time = 0, shownHouse = 1, spin = new Map(), wound = 0;
  const X = n => n === 6 ? -300 : n === 5 ? -40 : n % 2 ? -400 : 400;
  const lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  // Van hoogte naar plek: eerst over de vloer naar het trapgat, dan de trap af
  function pos(h) {
    h = Math.max(0, Math.min(6, h)); const n = Math.min(5, Math.floor(h)), t = 1 - (h - n);
    if (n === 5) return { x: lerp(X(6), X(5), t), y: Y(5), stairs: false };
    const side = n % 2 ? -1 : 1, tx = side * 270, d = Math.abs(tx - X(n + 1)), f = d / (d + 200);
    if (t < f) return { x: lerp(X(n + 1), tx, t / f), y: Y(n + 1), stairs: false };
    const q = (t - f) / (1 - f); return { x: lerp(tx, side * 400, q), y: lerp(Y(n + 1), Y(n), q), stairs: true, q };
  }
  const LOOK = [null,
    { brick: '#8e3b2c', trim: '#f3e6cb', gable: 'trap', wall: ['#e9dcc0', '#d9e4e2', '#a8433a', '#3f6a55', '#c9a25a', '#7a5534'] },
    { brick: '#33413f', trim: '#f6efdf', gable: 'klok', wall: ['#efe4cd', '#dfe8ea', '#2f6277', '#a5702f', '#8d4a55', '#6d5138'] },
    { brick: '#6b2f3c', trim: '#f4e4c4', gable: 'hals', wall: ['#e6d9bd', '#d6e3e3', '#b98a2e', '#5a3d5e', '#3d6d70', '#745033'] }];

  function box(c, x, y, w, h, fill, r = 0) { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  function outline(c, kind, d = 0) {
    const w = HALF - d, a = 120 + d * .4; c.beginPath(); c.moveTo(-w, BASE); c.lineTo(-w, a);
    if (kind === 'trap') { const st = [[380, 90], [290, 60], [200, 34], [95, 12]]; let y = a; for (const [x, ny] of st) { c.lineTo(-x + d * .3, y); y = ny + d; c.lineTo(-x + d * .3, y); } for (const [x, ny] of st.slice().reverse()) { c.lineTo(x - d * .3, ny + d); c.lineTo(x - d * .3, x === 380 ? a : st[st.findIndex(q => q[0] === x) - 1][1] + d); } c.lineTo(w, a); }
    else if (kind === 'klok') { c.bezierCurveTo(-w + 40, 60 + d, -300, 90 + d, -230, 44 + d); c.bezierCurveTo(-170, 6 + d, -90, 12 + d, 0, 10 + d); c.bezierCurveTo(90, 12 + d, 170, 6 + d, 230, 44 + d); c.bezierCurveTo(300, 90 + d, w - 40, 60 + d, w, a); }
    else { c.bezierCurveTo(-w + 20, 80 + d, -330, 104 + d, -300, 52 + d); c.lineTo(-240, 52 + d); c.lineTo(-240, 38 + d); c.lineTo(0, 8 + d); c.lineTo(240, 38 + d); c.lineTo(240, 52 + d); c.lineTo(300, 52 + d); c.bezierCurveTo(330, 104 + d, w - 20, 80 + d, w, a); }
    c.lineTo(w, BASE); c.closePath();
  }
  function windowAt(c, x, y, w, h, lit) {
    box(c, x - 5, y - 5, w + 10, h + 10, '#efe4cc'); box(c, x, y, w, h, lit ? '#ffcf6b' : '#22405a'); c.fillStyle = '#efe4cc';
    c.fillRect(x + w / 2 - 2, y, 4, h); for (let i = 1; i < 3; i++) c.fillRect(x, y + h * i / 3 - 1.5, w, 3); box(c, x - 9, y + h + 5, w + 18, 6, '#d8cbb0');
  }
  function neighbour(c, x, w, top, col, seed) {
    box(c, x, top, w, BASE - top, col); c.fillStyle = '#e9dcc1'; c.fillRect(x - 6, top - 8, w + 12, 12); // lijstgevel
    c.beginPath(); c.moveTo(x + w * .2, top - 8); c.lineTo(x + w / 2, top - 58); c.lineTo(x + w * .8, top - 8); c.fillStyle = col; c.fill(); box(c, x + w / 2 - 3, top - 44, 6, 26, '#1b1512');
    const n = Math.max(1, Math.round(w / 78)); for (let r = 0; r < 5; r++) for (let i = 0; i < n; i++) { const ww = 38, wx = x + w * (i + .5) / n - ww / 2, wy = top + 40 + r * (BASE - top - 170) / 5; windowAt(c, wx, wy, ww, 82 - r * 2, (i * 7 + r * 5 + seed) % 3 === 0); }
    box(c, x + w / 2 - 26, BASE - 104, 52, 104, '#17463b', 3); box(c, x + w / 2 - 20, BASE - 96, 40, 22, '#ffcf6b');
  }
  // Kamers: van voordeur tot kaaszolder
  const ROOMS = [
    (c, y) => { for (let i = -9; i < 9; i++) { c.fillStyle = i % 2 ? '#2a2f33' : '#f2ead8'; c.fillRect(i * 52, y - 6, 52, 6); } picture(c, -230, y - 108, 74, 58, 3); picture(c, 130, y - 104, 54, 54, 1); box(c, -120, y - 52, 150, 46, '#6d4427', 3); box(c, -126, y - 58, 162, 8, '#8a5a35', 2); vase(c, -46, y - 58, 1.1); },
    (c, y) => { for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) { const x = -340 + i * 26, ty = y - 110 + j * 26; box(c, x, ty, 24, 24, '#f4f6f2'); c.fillStyle = '#4d79a8'; if ((i + j) % 2) { c.beginPath(); c.arc(x + 12, ty + 12, 4.5, 0, 7); c.fill(); } else { c.fillRect(x + 10, ty + 5, 4, 14); c.fillRect(x + 5, ty + 10, 14, 4); } } box(c, -80, y - 74, 160, 74, '#33302e', 4); box(c, -60, y - 56, 60, 44, '#ff9a3d', 4); box(c, -50, y - 40, 40, 28, '#ffd36b', 12); for (let i = 0; i < 4; i++) { c.fillStyle = '#b5652f'; c.beginPath(); c.arc(120 + i * 34, y - 84, 12, 0, 7); c.fill(); c.fillRect(118 + i * 34, y - 110, 4, 16); } },
    (c, y) => { picture(c, -130, y - 116, 110, 72, 2); picture(c, 50, y - 110, 60, 60, 0); box(c, -250, y - 44, 170, 32, '#d9a441', 14); box(c, -260, y - 70, 24, 62, '#c08a2c', 10); box(c, -94, y - 70, 24, 62, '#c08a2c', 10); chandelier(c, 0, y - 126); vase(c, 190, y - 44, 1); box(c, 160, y - 44, 60, 5, '#4b2d1a'); box(c, 186, y - 40, 8, 40, '#4b2d1a'); },
    (c, y) => { for (const x of [-220, -70, 80]) { box(c, x, y - 118, 140, 118, '#5a3520', 3); for (let j = 0; j < 3; j++) { box(c, x + 7, y - 111 + j * 38, 126, 32, '#2d190e'); let bx = x + 9, n = 0; while (bx < x + 122) { const w = 8 + (n * 7 + j * 5 + x + 400) % 7, h = 21 + (n * 5 + j) % 9; box(c, bx, y - 79 + j * 38 - h, w, h, ['#a8433a', '#d9a441', '#3f6a55', '#e9dcc0', '#36566f'][(n + j * 2) % 5]); bx += w + 1.5; n++; } } } },
    (c, y) => { box(c, -170, y - 112, 240, 112, '#5b3822', 4); box(c, -156, y - 100, 212, 92, '#241610', 3); box(c, -156, y - 40, 212, 32, '#f0e6d2', 6); box(c, -156, y - 58, 56, 26, '#fff', 8); c.fillStyle = '#a8433a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-50 + s * 106, y - 100); c.quadraticCurveTo(-50 + s * 62, y - 60, -50 + s * 106, y - 8); c.fill(); } picture(c, 130, y - 104, 60, 48, 3); box(c, 130, y - 28, 70, 28, '#7a4c2c', 3); vase(c, 165, y - 28, .8); },
    (c, y) => { c.strokeStyle = '#4b3018'; c.lineWidth = 12; for (const x of [-190, 190]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x * .6, 40); c.stroke(); } for (const [x, n] of [[90, 5]]) for (let j = 0; j < 2; j++) { box(c, x - 6, y - 40 - j * 44, n * 42 + 10, 7, '#8a5a35'); for (let i = 0; i < n; i++) { c.fillStyle = (i + j) % 3 ? '#e0a21c' : '#b32d27'; c.beginPath(); c.ellipse(x + 20 + i * 42, y - 55 - j * 44, 18, 14, 0, 0, 7); c.fill(); } } }];
  function picture(c, x, y, w, h, n) { box(c, x - 6, y - 6, w + 12, h + 12, '#d9a441', 2); box(c, x, y, w, h, '#7f9fa6'); c.fillStyle = '#4f6b57'; c.fillRect(x, y + h * .66, w, h * .34); if (n % 2) { c.fillStyle = '#5b3822'; c.beginPath(); c.moveTo(x + w * .3, y + h * .8); c.lineTo(x + w * .72, y + h * .8); c.lineTo(x + w * .64, y + h * .92); c.lineTo(x + w * .36, y + h * .92); c.fill(); c.fillStyle = '#f0e6d2'; c.beginPath(); c.moveTo(x + w * .5, y + h * .2); c.lineTo(x + w * .74, y + h * .75); c.lineTo(x + w * .5, y + h * .75); c.fill(); } else { c.fillStyle = '#f0e6d2'; c.beginPath(); c.arc(x + w * .5, y + h * .45, h * .2, 0, 7); c.fill(); c.fillStyle = '#1b1512'; c.fillRect(x + w * .28, y + h * .6, w * .44, h * .4); } }
  function vase(c, x, y, s) { c.fillStyle = '#f4f6f2'; c.beginPath(); c.ellipse(x, y - 13 * s, 11 * s, 13 * s, 0, 0, 7); c.fill(); c.fillStyle = '#4d79a8'; c.fillRect(x - 9 * s, y - 15 * s, 18 * s, 4 * s); for (const [dx, col] of [[-12, '#d8432f'], [0, '#f3b61f'], [12, '#e56a8a']]) { c.strokeStyle = '#3f6a55'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y - 24 * s); c.lineTo(x + dx * s, y - 42 * s); c.stroke(); c.fillStyle = col; c.beginPath(); c.ellipse(x + dx * s, y - 46 * s, 5.5 * s, 8 * s, 0, 0, 7); c.fill(); } }
  function chandelier(c, x, y) { c.strokeStyle = '#d9a441'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 24); c.moveTo(x - 34, y + 16); c.quadraticCurveTo(x, y + 44, x + 34, y + 16); c.stroke(); for (const d of [-34, 0, 34]) box(c, x + d - 3, y + 4, 6, 12, '#fff3c4', 2); }

  function paint(house, w) {
    const L = LOOK[house], c0 = document.createElement('canvas'), dpr = k; c0.width = Math.ceil(w * dpr); c0.height = Math.ceil(H * dpr); const c = c0.getContext('2d'); c.scale(dpr, dpr); c.translate(w / 2, 0);
    let q = c.createLinearGradient(0, 0, 0, BASE); q.addColorStop(0, '#1c3a5e'); q.addColorStop(.6, '#6a6f94'); q.addColorStop(1, '#f0a26b'); c.fillStyle = q; c.fillRect(-w / 2, 0, w, H);
    // kerktoren in de verte en de buren
    c.fillStyle = '#33476a'; c.fillRect(-w / 2 + 34, 170, 50, 500); c.beginPath(); c.moveTo(-w / 2 + 26, 172); c.lineTo(-w / 2 + 59, 60); c.lineTo(-w / 2 + 92, 172); c.fill(); box(c, -w / 2 + 48, 200, 22, 22, '#ffcf6b', 11);
    for (let x = -HALF - 10, i = 0; x > -w / 2 - 200; i++) { const ww = [168, 150, 176][i % 3]; x -= ww; neighbour(c, x, ww - 6, 330 + (i % 2) * 70, ['#5e3a33', '#3f4c4b', '#73493a'][(i + house) % 3], i + house); }
    for (let x = HALF + 16, i = 0; x < w / 2 + 200; i++) { const ww = [172, 156, 160][i % 3]; neighbour(c, x, ww - 6, 380 - (i % 2) * 80, ['#46514e', '#6d4035', '#54363c'][(i + house) % 3], i * 2 + house); x += ww; }
    // de gevel, en daarbinnen de kamers
    outline(c, L.gable, -9); c.fillStyle = L.trim; c.fill(); outline(c, L.gable); c.fillStyle = L.brick; c.fill();
    c.save(); outline(c, L.gable, 20); c.clip();
    for (let n = 0; n < 6; n++) { const y = Y(n); box(c, -HALF, n === 5 ? 0 : y - STEP, HALF * 2, n === 5 ? y : STEP, L.wall[n]); ROOMS[n](c, y); q = c.createRadialGradient(0, y - 90, 30, 0, y - 60, 470); q.addColorStop(0, 'rgba(255,214,130,.30)'); q.addColorStop(1, 'rgba(24,18,30,.50)'); c.fillStyle = q; c.fillRect(-HALF, n === 5 ? 0 : y - STEP, HALF * 2, n === 5 ? y : STEP); }
    for (let n = 1; n < 6; n++) { const y = Y(n), side = (n - 1) % 2 ? -1 : 1, a = side > 0 ? -HALF : -262, b = side > 0 ? 262 : HALF; box(c, a, y, b - a, 14, '#5a3520'); box(c, a, y, b - a, 5, '#b67a45'); }
    c.restore();
    for (let n = 0; n < 5; n++) { // steile trappen met een leuning
      const s = n % 2 ? -1 : 1, y1 = Y(n + 1), y0 = Y(n);
      c.strokeStyle = '#3b2213'; c.lineWidth = 12; c.beginPath(); c.moveTo(s * 262, y1 + 8); c.lineTo(s * 392, y0); c.stroke();
      for (let i = 0; i < 8; i++) { const t = (i + .5) / 8; box(c, s * lerp(264, 394, t) - 13, lerp(y1, y0, t), 26, 7, '#d39a5f', 2); }
      c.strokeStyle = '#d9a441'; c.lineWidth = 4; c.beginPath(); c.moveTo(s * 262, y1 - 34); c.lineTo(s * 262, y1); c.stroke();
    }
    box(c, 455, BASE - 112, 24, 112, '#f0a26b'); box(c, 472, BASE - 116, 10, 116, '#17463b'); // open voordeur
    box(c, -5, 14, 10, 34, '#3b2213'); box(c, -9, 40, 18, 10, '#1b1512', 3); c.strokeStyle = '#e9dcc1'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 50); c.lineTo(0, 78); c.arc(-7, 80, 7, 0, 2.6); c.stroke(); // hijsbalk
    // kade en gracht
    box(c, -w / 2, BASE, w, 34, '#6f6a66'); for (let x = -w / 2, i = 0; x < w / 2; x += 44, i++) box(c, x + 1, BASE + 2, 42, 14, i % 2 ? '#86807a' : '#7a746f', 2); box(c, -w / 2, BASE + 30, w, 8, '#3d3a3c');
    q = c.createLinearGradient(0, BASE + 38, 0, H); q.addColorStop(0, '#2f5a5c'); q.addColorStop(1, '#143539'); c.fillStyle = q; c.fillRect(-w / 2, BASE + 38, w, H);
    for (const x of [-w / 2 + 40, w / 2 - 46]) { box(c, x - 3, BASE - 190, 6, 190, '#17231f'); box(c, x - 13, BASE - 222, 26, 34, '#ffe08a', 4); box(c, x - 16, BASE - 228, 32, 7, '#17231f', 2); q = c.createRadialGradient(x, BASE - 205, 5, x, BASE - 205, 130); q.addColorStop(0, 'rgba(255,220,130,.5)'); q.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = q; c.fillRect(x - 130, BASE - 335, 260, 260); }
    bike(c, 610, BASE - 2); return c0;
  }
  function bike(c, x, y) { c.strokeStyle = '#141414'; c.lineWidth = 4; for (const d of [-34, 34]) { c.beginPath(); c.arc(x + d, y - 24, 23, 0, 7); c.stroke(); } c.strokeStyle = '#d8432f'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 34, y - 24); c.lineTo(x - 14, y - 58); c.lineTo(x + 24, y - 58); c.lineTo(x, y - 24); c.lineTo(x - 34, y - 24); c.moveTo(x, y - 24); c.lineTo(x - 16, y - 66); c.moveTo(x + 34, y - 24); c.lineTo(x + 22, y - 74); c.lineTo(x + 36, y - 78); c.stroke(); box(c, x - 30, y - 72, 26, 7, '#141414', 3); }

  const RIND = { goudse: ['#f3b61f', '#c98511', '#ffe08a'], edammer: ['#c8302a', '#8d1b1a', '#f0776a'], oude: ['#3a2a22', '#1a110d', '#e0a21c'] }, SIZE = { goudse: 44, edammer: 41, oude: 48 };
  function digits(x, y, n, size, fill) { g.font = `900 ${size}px Archivo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(n, x, y + size * .06); }
  function cheese(c, x, y, a, gap) {
    const r = SIZE[c.type], [m, d, l] = RIND[c.type], cy = y - r; g.save(); g.translate(x, cy);
    if (gap > 0 && gap < 1) { g.fillStyle = `rgba(255,70,40,${.35 + .25 * Math.sin(time * 9)})`; g.beginPath(); g.arc(0, 0, r + 11, 0, 7); g.fill(); }
    g.save(); g.rotate(a); g.fillStyle = m; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = d; g.stroke(); g.strokeStyle = l; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r - 5, i * 2.09, i * 2.09 + .9); g.stroke(); } g.restore();
    const hot = gap > 0 && gap < 1; g.fillStyle = gap <= 0 ? 'rgba(240,230,210,.45)' : hot ? '#fff' : '#fff8e6'; g.beginPath(); g.arc(0, 0, r * .78, 0, 7); g.fill();
    if (c.hp > 1) for (const s of [-1, 1]) { g.fillStyle = l; g.beginPath(); g.arc(s * 8, -r - 9, 5, 0, 7); g.fill(); }
    digits(0, 0, c.number, r * 1.16, gap <= 0 ? '#75695a' : hot ? '#c8241a' : '#1c1a17'); g.restore();
  }
  function carrier(x, y, dir, moving, down) {
    const w = moving ? Math.sin(time * 18) : 0; g.save(); g.translate(x, y); g.scale(dir, 1); if (down) g.rotate(-.5 * Math.min(1, ouch * 1.6)); g.lineCap = 'round';
    g.strokeStyle = '#f7f3e8'; g.lineWidth = 12; g.beginPath(); g.moveTo(-6, -32); g.lineTo(-8 - w * 12, -6); g.moveTo(6, -32); g.lineTo(8 + w * 12, -6); g.stroke();
    g.fillStyle = '#d9a441'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * (8 + w * 12) + 5, -4, 12, 6, 0, 0, 7); g.fill(); } // klompen
    box(g, -15, -62, 30, 34, '#fffdf5', 8); g.strokeStyle = '#fffdf5'; g.lineWidth = 9; g.beginPath(); g.moveTo(-11, -55); g.lineTo(-20 + w * 8, -36); g.moveTo(11, -55); g.lineTo(22 + w * 8, down ? -66 : -40); g.stroke();
    g.fillStyle = '#c8302a'; g.beginPath(); g.moveTo(0, -60); g.lineTo(-9, -66); g.lineTo(-9, -54); g.moveTo(0, -60); g.lineTo(9, -66); g.lineTo(9, -54); g.fill();
    g.fillStyle = '#eab98f'; g.beginPath(); g.arc(0, -76, 13, 0, 7); g.fill(); g.fillStyle = '#1c1a17'; g.beginPath(); g.arc(6, -77, 2.2, 0, 7); g.fill(); g.strokeStyle = '#6d4427'; g.lineWidth = 4; g.beginPath(); g.moveTo(3, -70); g.lineTo(12, -70); g.stroke();
    box(g, -21, -90, 42, 6, '#f1cf6d', 3); box(g, -13, -103, 26, 14, '#f1cf6d', 3); box(g, -13, -95, 26, 6, '#17463b'); g.restore();
  }
  // De rat als deftige regent: molensteenkraag, zwarte mantel en hoge hoed
  function rat(x, y) {
    const t = fling > 0 ? Math.sin(fling * 8) * 10 : Math.sin(time * 2.4) * 2; g.save(); g.translate(x + (wound > 0 ? Math.sin(time * 60) * 5 : 0), y); g.lineCap = 'round';
    g.strokeStyle = '#d79a93'; g.lineWidth = 7; g.beginPath(); g.moveTo(-34, -10); g.bezierCurveTo(-84, -2, -66, -54, -98, -46); g.stroke();
    g.fillStyle = '#1d1b22'; g.beginPath(); g.moveTo(-42, 0); g.quadraticCurveTo(-46, -66, 0, -70); g.quadraticCurveTo(44, -64, 42, 0); g.fill(); for (let i = 0; i < 4; i++) box(g, 4, -52 + i * 13, 6, 6, '#d9a441', 3);
    g.strokeStyle = '#1d1b22'; g.lineWidth = 14; g.beginPath(); g.moveTo(26, -48); g.lineTo(54, -36 - t); g.stroke(); g.fillStyle = '#d79a93'; g.beginPath(); g.arc(58, -36 - t, 7, 0, 7); g.fill();
    g.fillStyle = '#fffdf5'; g.beginPath(); g.ellipse(2, -70, 40, 13, 0, 0, 7); g.fill(); g.strokeStyle = '#c9c3b4'; g.lineWidth = 2; for (let i = -5; i < 6; i++) { g.beginPath(); g.moveTo(2 + i * 4, -72); g.lineTo(2 + i * 7.2, -60 - Math.abs(i)); g.stroke(); }
    g.fillStyle = '#7b6f69'; g.beginPath(); g.ellipse(0, -90, 25, 21, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(8, -105); g.lineTo(52, -84); g.lineTo(10, -74); g.fill(); g.fillStyle = '#e58f8a'; g.beginPath(); g.arc(51, -85, 5, 0, 7); g.fill(); box(g, 34, -79, 8, 10, '#fff', 1);
    for (const ex of [-19, 4]) { g.fillStyle = '#7b6f69'; g.beginPath(); g.arc(ex, -108, 12, 0, 7); g.fill(); g.fillStyle = '#d79a93'; g.beginPath(); g.arc(ex, -108, 7, 0, 7); g.fill(); }
    g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(17, -95, 5.5, 0, 7); g.fill(); g.fillStyle = '#1c1a17'; g.beginPath(); g.arc(19, -95, 2.6, 0, 7); g.fill();
    box(g, -34, -117, 58, 7, '#141217', 3); box(g, -22, -141, 34, 26, '#141217', 3); box(g, -22, -123, 34, 6, '#d9a441'); g.restore();
  }
  function kitty(x, y, run) {
    g.save(); g.translate(x, y); g.lineCap = 'round'; g.strokeStyle = '#e07b2c'; g.fillStyle = '#e07b2c';
    if (run) { const w = Math.sin(time * 26) * 14; g.lineWidth = 9; g.beginPath(); g.moveTo(-26, -26); g.lineTo(-34 - w, -2); g.moveTo(24, -26); g.lineTo(34 + w, -2); g.stroke(); g.beginPath(); g.ellipse(0, -32, 38, 17, 0, 0, 7); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(-34, -36); g.quadraticCurveTo(-66, -40, -70, -66); g.stroke(); g.translate(40, -28); }
    else { g.lineWidth = 9; g.beginPath(); g.moveTo(-18, -6); g.quadraticCurveTo(-52, -6, -44, -34 + Math.sin(time * 2) * 6); g.stroke(); g.beginPath(); g.ellipse(0, -26, 23, 28, 0, 0, 7); g.fill(); g.fillStyle = '#fff3dd'; g.beginPath(); g.ellipse(3, -20, 11, 18, 0, 0, 7); g.fill(); g.translate(2, -42); }
    g.fillStyle = '#e07b2c'; g.beginPath(); g.arc(0, -16, 19, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 17, -22); g.lineTo(s * 14, -44); g.lineTo(s * 3, -32); g.fill(); } g.fillStyle = '#1c1a17'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 7, -17, 2.6, 4, 0, 0, 7); g.fill(); } g.fillStyle = '#e58f8a'; g.beginPath(); g.arc(0, -10, 2.8, 0, 7); g.fill(); g.restore();
  }
  // Emaillen bord aan de gevel: groen is klimmen, of de rat raken
  function sign(s) {
    const at = signAt(s), stop = s.floor < 5 && Engine.blocked(s), pulse = stop ? 0 : 3 + 3 * Math.sin(time * 5); g.save(); g.translate(at.x, at.y);
    box(g, -58 - pulse, -58 - pulse, 116 + pulse * 2, 116 + pulse * 2, '#fff8e6', 16); box(g, -50, -50, 100, 100, stop ? '#8b867c' : '#12694f', 11);
    g.fillStyle = '#fff'; if (s.floor < 5) { g.beginPath(); g.moveTo(0, -43); g.lineTo(15, -27); g.lineTo(-15, -27); g.fill(); } else { g.font = '800 17px Archivo'; g.textAlign = 'center'; g.fillText('De rat', 0, -32); }
    digits(0, 12, s.climb, 62, '#fff'); g.restore();
  }
  const signAt = s => ({ x: (s.floor === 5 || s.floor % 2 ? -1 : 1) * 536, y: Y(s.floor) - 62 });
  const catAt = () => ({ x: -Math.min(610, vw / 2 - 100), y: BASE });
  function burst(x, y, cols, n, v = 330) { for (let i = 0; i < n; i++) bits.push({ x, y, vx: rnd(-v, v), vy: rnd(-v * 1.3, v * .2), r: rnd(4, 12), col: cols[i % cols.length], life: rnd(.5, 1.1), a: rnd(0, 6) }); }
  const label = (x, y, text, col = '#ffd84a') => bits.push({ x, y, text, col, life: 1.4 });

  function event(e) {
    const c = e.cheese, p = c && pos(c.h), r = c && SIZE[c.type];
    if (e.kind === 'rolt') fling = .8;
    if (e.kind === 'kapot') { burst(p.x, p.y - r, RIND[c.type], 20); label(p.x, p.y - r - 40, '+' + e.points); }
    if (e.kind === 'deuk') burst(p.x, p.y - r, RIND[c.type], 7, 200);
    if (e.kind === 'geraakt') { burst(p.x, p.y - r, RIND[c.type], 24, 420); ouch = 1; }
    if (e.kind === 'plons') ghosts.push({ c, t: 0 });
    if (e.kind === 'klim') { const q = pos(e.to); label(q.x, q.y - 110, '+' + 25 * (e.to - e.from)); }
    if (e.kind === 'kat') cat = { t: 0, x0: -HALF + 40, roos: e.roos };
    if (e.kind === 'rat') { wound = .7; burst(X(6), Y(5) - 70, ['#1d1b22', '#fffdf5'], 10, 260); }
    if (e.kind === 'pand') { burst(X(6), Y(5) - 70, ['#1d1b22', '#fffdf5', '#ffd84a'], 46, 520); label(X(6) + 60, Y(5) - 60, '+200'); }
  }
  function draw(s, dt) {
    time += dt; const house = s ? s.house : 1, key = house + '|' + cv.width + '|' + cv.height; if (backKey !== key) { back = paint(house, vw); backKey = key; }
    if (s && shownHouse !== house) { shownHouse = house; hero = 0; spin.clear(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(k, 0, 0, k, ox, 0);
    // water, met het licht van de ramen erin
    for (let i = 0; i < 46; i++) { const x = ((i * 197 + Math.sin(time * .7 + i) * 16) % vw) - vw / 2, y = BASE + 48 + (i * 37) % 98; g.fillStyle = i % 3 ? 'rgba(180,220,214,.20)' : 'rgba(255,207,107,.50)'; g.fillRect(x, y, 26 + (i * 13) % 46, 3); }
    const live = s && !s.result, to = s ? s.floor : 0, was = hero; hero += Math.max(-dt * 2.4, Math.min(dt * 1.9, to - hero)); if (!s) hero = 0;
    rat(X(6), Y(5)); fling = Math.max(0, fling - dt); wound = Math.max(0, wound - dt); ouch = Math.max(0, ouch - dt);
    if (live) sign(s);
    const ca = catAt(); box(g, ca.x - 40, ca.y - 44, 80, 44, '#4d4845', 5); box(g, ca.x - 46, ca.y - 50, 92, 9, '#77706b', 3); if (!cat) kitty(ca.x, ca.y - 50, false);
    box(g, ca.x - 50, ca.y - 212, 100, 58, '#fff8e6', 10); box(g, ca.x - 45, ca.y - 207, 90, 48, '#c8302a', 7); digits(ca.x, ca.y - 183, '25', 44, '#fff');
    const p = pos(hero), dir = hero - was; let hop = 0;
    if (s) for (const c of s.cheeses) {
      const q = pos(c.h), had = spin.get(c.id) || { x: q.x, y: q.y, a: 0 }, dx = q.x - had.x; had.a += (dx + (q.stairs ? Math.sign(dx) * Math.abs(q.y - had.y) : 0)) / SIZE[c.type]; had.x = q.x; had.y = q.y; spin.set(c.id, had);
      const lift = q.stairs ? Math.abs(Math.sin(q.q * Math.PI * 4)) * 12 : 0; cheese(c, q.x, q.y - lift, had.a, c.h - s.floor);
      if (Math.abs(dir) > 1e-4 && Math.abs(q.y - p.y) < 60) hop = Math.max(hop, 84 * Math.max(0, 1 - ((q.x - p.x) / 95) ** 2));
    }
    if (Math.abs(dir) > 1e-4) { const n = pos(hero + dir * 2); if (Math.abs(n.x - p.x) > .01) facing = Math.sign(n.x - p.x); } else facing = p.x > 0 ? -1 : hero === 5 ? -1 : 1;
    carrier(p.x, p.y - hop, facing, Math.abs(dir) > 1e-4, ouch > 0);
    ghosts = ghosts.filter(o => (o.t += dt) < 1.5); for (const o of ghosts) { const x = 400 + Math.min(1, o.t / .7) * 130, f = Math.max(0, o.t - .7); if (o.t < 1.05) cheese(o.c, x + f * 90, BASE + f * f * 900, o.t * 5, 0); else if (!o.wet) { o.wet = true; burst(x + 40, BASE + 70, ['#bfe3df', '#7fb5b2', '#fff'], 18, 260); } }
    if (cat) { cat.t += dt; const q = cat.t / 1.1, from = p.x > 0 ? -HALF + 60 : HALF - 60; for (const f of cat.roos ? [0, 1, 2, 3, 4, 5] : [s ? s.floor : 0]) { g.save(); const x = lerp(-HALF + 60, HALF - 60, q); g.translate(f % 2 ? -x : x, Y(f)); if (f % 2) g.scale(-1, 1); kitty(0, -Math.abs(Math.sin(q * 9)) * 22, true); g.restore(); } if (q >= 1) cat = null; }
    bits = bits.filter(b => (b.life -= dt) > 0); for (const b of bits) { if (b.text) { b.y -= 46 * dt; g.globalAlpha = Math.min(1, b.life * 2); g.font = '900 42px Archivo'; g.textAlign = 'center'; g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#1c1a17'; g.strokeText(b.text, b.x, b.y); g.fillStyle = b.col; g.fillText(b.text, b.x, b.y); } else { b.vy += 1100 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = Math.min(1, b.life * 3); g.fillStyle = b.col; g.beginPath(); g.moveTo(b.x + Math.cos(b.a) * b.r, b.y + Math.sin(b.a) * b.r); g.lineTo(b.x + Math.cos(b.a + 2) * b.r, b.y + Math.sin(b.a + 2) * b.r); g.lineTo(b.x + Math.cos(b.a + 4) * b.r, b.y + Math.sin(b.a + 4) * b.r); g.fill(); } } g.globalAlpha = 1;
  }
  function size() {
    const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d));
    k = Math.min(cv.height / H, cv.width / 1240); vw = cv.width / k; ox = cv.width / 2; backKey = '';
  }
  // Voor nepdarts: waar klikte je op?
  function target(cx, cy, s) {
    const r = cv.getBoundingClientRect(), d = cv.width / r.width, x = ((cx - r.left) * d - ox) / k, y = (cy - r.top) * d / k, near = (px, py, m) => Math.hypot(x - px, y - py) < m;
    for (const c of s.cheeses.slice().sort((a, b) => a.h - b.h)) { const p = pos(c.h); if (near(p.x, p.y - SIZE[c.type], 52)) return { number: c.number, multiplier: 1 }; }
    const a = signAt(s), c = catAt(); if (near(a.x, a.y, 74)) return { number: s.climb, multiplier: 1 };
    return near(c.x, c.y - 110, 125) || near(X(6), Y(5) - 70, 80) ? { number: 25, multiplier: 2 } : null;
  }
  function clear() { bits = []; ghosts = []; cat = null; hero = 0; ouch = 0; spin.clear(); shownHouse = 1; }
  return { init(el) { cv = el; g = cv.getContext('2d'); size(); addEventListener('resize', size); }, size, draw, event, target, clear, pos };
})();
