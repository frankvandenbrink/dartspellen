// Tekent de polder op een klein pixelraster (480 breed) dat het scherm vult. Alle plaatjes worden hier zelf getekend.
(function () {
  'use strict';
  const W = 480; let H = 240, view, g, t = 0, back = null, backKey = '', flash = 0, shake = 0;
  const INK = '#22203a';
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);

  /* Vormen → pixelplaatje: harde randen, vaste kleuren en een donkere omlijning */
  function sprite(w, h, draw, line = INK) {
    const c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }), used = new Set();
    const P = {
      poly(col, ...p) { used.add(col); x.fillStyle = col; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.fill(); },
      oval(col, cx, cy, rx, ry, a = 0) { used.add(col); x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, 7); x.fill(); },
      rect(col, a, b, cw, ch) { used.add(col); x.fillStyle = col; x.fillRect(a, b, cw, ch); },
    };
    draw(P);
    const im = x.getImageData(0, 0, w, h), d = im.data, pal = [...used].map(rgb), solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const o = i * 4; if (d[o + 3] < 128) { d[o + 3] = 0; continue; }
      let best = pal[0], m = 1e9; for (const p of pal) { const q = (p[0] - d[o]) ** 2 + (p[1] - d[o + 1]) ** 2 + (p[2] - d[o + 2]) ** 2; if (q < m) { m = q; best = p; } }
      d[o] = best[0]; d[o + 1] = best[1]; d[o + 2] = best[2]; d[o + 3] = 255; solid[i] = 1;
    }
    if (line) { const L = rgb(line); for (let i = 0; i < w * h; i++) if (!solid[i]) { const X = i % w; if ((X && solid[i - 1]) || (X < w - 1 && solid[i + 1]) || solid[i - w] || solid[i + w]) d.set([...L, 255], i * 4); } }
    x.putImageData(im, 0, 0); return c;
  }

  /* Eenden */
  const COAT = {
    woerd: { head: '#1f8a5b', shine: '#5cc48a', ring: '#fff6df', chest: '#8a4a2f', body: '#b9b3a6', belly: '#e9e2d0', wing: '#8d8576', tip: '#5e584f', bar: '#3f6fd1', beak: '#ffc83d' },
    taling: { head: '#c2452d', shine: '#ef8354', ring: '#2e9c86', chest: '#e8c79a', body: '#7f97a8', belly: '#dfe6e4', wing: '#5c7488', tip: '#3d4f63', bar: '#46d08a', beak: '#4a4a5e' },
    goud: { head: '#ffb81f', shine: '#fff1a8', ring: '#fffbe6', chest: '#f29a1a', body: '#ffd04a', belly: '#fff0a6', wing: '#f7ae24', tip: '#c9780f', bar: '#fffbe6', beak: '#ff7a33' },
  };
  const WINGS = [[-20, -30, -9, -31], [-31, -13, -26, -20], [-19, 20, -8, 23]]; // punt van de vleugel: op, midden, neer
  function duckArt(c, f, dead) {
    return sprite(76, 64, P => {
      const X = 34, Y = 34, w = WINGS[f];
      P.poly(c.wing, X + 6, Y - 5, X - 6, Y - 6, X + w[0] + 8, Y + w[1] * .8, X + w[2] + 14, Y + w[3] * .8); // achterste vleugel
      P.poly(c.tip, X - 12, Y - 5, X - 27, Y - 8, X - 24, Y - 2, X - 28, Y + 2, X - 12, Y + 5);
      P.oval(c.body, X, Y, 18, 9.5); P.oval(c.belly, X + 1, Y + 5, 14, 4.5); P.oval(c.chest, X + 13, Y - 1, 7.5, 7.5);
      P.poly(c.head, X + 12, Y - 6, X + 19, Y - 18, X + 27, Y - 13, X + 20, Y + 1); P.poly(c.ring, X + 11, Y - 6, X + 14, Y - 9, X + 22, Y - 3, X + 20, Y + 1);
      P.oval(c.head, X + 24, Y - 17, 7.5, 7); P.oval(c.shine, X + 22, Y - 21, 3.2, 1.8);
      if (dead) { P.poly(c.beak, X + 29, Y - 20, X + 39, Y - 25, X + 38, Y - 20, X + 31, Y - 17); P.poly(c.beak, X + 29, Y - 16, X + 38, Y - 12, X + 36, Y - 9, X + 29, Y - 12); }
      else { P.poly(c.beak, X + 30, Y - 20, X + 40, Y - 16, X + 40, Y - 13, X + 30, Y - 12); }
      if (dead) { for (let i = 0; i < 5; i++) { P.rect(INK, X + 23 + i, Y - 20 + i, 1, 1); P.rect(INK, X + 27 - i, Y - 20 + i, 1, 1); } }
      else { P.rect('#fffbe6', X + 25, Y - 20, 4, 4); P.rect(INK, X + 27, Y - 19, 2, 3); }
      P.poly(c.wing, X + 9, Y - 5, X - 9, Y - 3, X + w[0], Y + w[1], X + w[2], Y + w[3]); // voorste vleugel
      P.poly(c.tip, X + w[0] * .62 - 3, Y + w[1] * .62, X + w[0], Y + w[1], X + w[2], Y + w[3], X + w[2] * .62 + 4, Y + w[3] * .62);
      P.poly(c.bar, X - 8, Y - 3 + w[1] * .12, X - 3, Y - 4 + w[1] * .12, X + w[2] * .55 + 1, Y + w[3] * .5, X + w[0] * .5, Y + w[1] * .5);
    });
  }

  /* De hond: een kooikerhondje, van oudsher de hond van de eendenkooi */
  const DOG = { w: '#fff6e3', s: '#e3d2b8', o: '#d2662c', d: '#a4461f', k: '#33283a', p: '#f08a8a' };
  function dogSide(f) {
    return sprite(80, 58, P => { const D = DOG, k = f ? 1 : -1;
      P.poly(D.s, 22, 36, 28, 36, 26 - 5 * k, 54, 21 - 5 * k, 54); P.poly(D.s, 48, 36, 54, 36, 52 + 5 * k, 54, 47 + 5 * k, 54);
      P.poly(D.w, 16, 32, 8, 22, 5, 10, 11, 5, 15, 13, 23, 24); P.oval(D.w, 36, 32, 21, 10.5); P.oval(D.o, 29, 27, 12, 6.5); P.oval(D.o, 48, 29, 6, 6);
      P.poly(D.w, 19, 36, 26, 36, 24 + 5 * k, 55, 18 + 5 * k, 55); P.poly(D.w, 47, 36, 54, 36, 53 - 5 * k, 55, 47 - 5 * k, 55);
      P.poly(D.w, 46, 25, 56, 14, 64, 24, 54, 40); P.oval(D.w, 63, 25, 9.5, 8); P.poly(D.w, 66, 22, 77, 27, 76, 32, 64, 33); P.oval(D.o, 60, 21, 7.5, 5.5);
      P.poly(D.o, 53, 17, 60, 18, 59, 33, 53, 35, 49, 28); P.poly(D.k, 54, 30, 59, 29, 58, 36, 53, 37);
      P.rect(D.k, 66, 22, 3, 4); P.oval(D.k, 76, 27, 2.6, 2.4); });
  }
  function dogFront(mode, f) { // mode: 'lach' of 'trots'
    return sprite(84, 76, P => { const D = DOG, X = 42, Y = 32 + (mode === 'lach' && f ? 2 : 0);
      P.oval(D.w, X, 74, 19, 22); P.oval(D.s, X, 78, 11, 16);
      P.oval(D.w, X, Y, 18, 16.5); P.poly(D.o, X - 5, Y - 16, X - 17, Y - 9, X - 19, Y + 5, X - 9, Y + 8, X - 4, Y - 3); P.poly(D.o, X + 5, Y - 16, X + 17, Y - 9, X + 19, Y + 5, X + 9, Y + 8, X + 4, Y - 3);
      for (const q of [-1, 1]) { P.poly(D.d, X + q * 13, Y - 13, X + q * 23, Y - 8, X + q * 27, Y + 12, X + q * 19, Y + 17, X + q * 15, Y + 2); P.poly(D.k, X + q * 25, Y + 6, X + q * 27, Y + 13, X + q * 19, Y + 21, X + q * 18, Y + 12); }
      P.oval(D.w, X, Y + 9, 11, 8.5); P.oval(D.k, X, Y + 4, 4, 2.8);
      if (mode === 'lach') {
        for (const q of [-1, 1]) { P.poly(D.k, X + q * 5, Y - 1, X + q * 8, Y - 5, X + q * 12, Y - 1, X + q * 11, Y, X + q * 8, Y - 3, X + q * 6, Y); }
        P.oval(D.k, X, Y + 12, 7, f ? 5.5 : 3.5); P.oval(D.p, X, Y + 14, 4.5, f ? 3 : 1.6);
        P.oval(D.w, X + 15, Y + 22 - f * 2, 7, 6); P.rect(D.s, X + 13, Y + 21 - f * 2, 1, 5); P.rect(D.s, X + 17, Y + 21 - f * 2, 1, 5);
      } else {
        for (const q of [-1, 1]) { P.rect(D.k, X + q * 8 - 2, Y - 5, 4, 5); P.rect(D.w, X + q * 8 - 1, Y - 5, 2, 2); P.poly(D.w, X + q * 14, 72, X + q * 24, 56, X + q * 31, 58, X + q * 21, 76); P.oval(D.w, X + q * 28, 56, 6, 6); }
        P.poly(D.k, X - 6, Y + 10, X, Y + 12, X + 6, Y + 10, X + 4, Y + 14, X - 4, Y + 14); P.oval(D.p, X, Y + 15, 3, 3.5);
      } });
  }

  /* Cijfers van 5 bij 7 */
  const FONT = { 0: '01110100011000110001100011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100110010001000011111', 3: '11110000010000101110000010000111110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110', 6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110', 9: '01110100011000101111000010001001100', '+': '00000001000010011111001000010000000' };
  function digits(text, x, y, k, col, edge, bold = 0) {
    text = String(text); const put = (ox, oy, c) => { g.fillStyle = c; [...text].forEach((ch, n) => { const f = FONT[ch]; for (let i = 0; i < 35; i++) if (f[i] === '1') g.fillRect(x + ox + (n * 6 + i % 5) * k, y + oy + Math.floor(i / 5) * k, k + bold, k + bold); }); };
    if (edge) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) put(a, b, edge);
    put(0, 0, col);
  }
  const textW = (text, k) => (String(text).length * 6 - 1) * k;

  /* Lucht en land: van zonsopkomst via de dag naar de avond, met het raster van een oude spelcomputer */
  const DAY = [
    { sky: ['#5a6fb0', '#a78fc0', '#f2a98f', '#ffd9a0'], sun: '#fff3c9', far: '#7d7fa6', land: '#5c7a5a', water: '#8a93bd', glint: '#ffe0b0' },
    { sky: ['#3f8fd6', '#6fb4e8', '#a5d8f0', '#dff3ee'], sun: '#fffbe0', far: '#7fa8a8', land: '#6a9a4c', water: '#5a9fc9', glint: '#e6f7f5' },
    { sky: ['#38356b', '#7a4a86', '#dc6b5f', '#ffb05c'], sun: '#ffe39a', far: '#5f4a75', land: '#46604a', water: '#6b5a92', glint: '#ffbf7a' },
  ];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const horizon = () => H - 82;
  const MILL = { x: 92, y: () => horizon() - 47 };
  let time = DAY[0], reedsFront, reedsBack;

  function buildBack(p) {
    const f = p * (DAY.length - 1), i = Math.min(DAY.length - 2, Math.floor(f)), k = f - i, q = (a, b) => mix(rgb(a), rgb(b), k).map(Math.round), css = c => `rgb(${c})`;
    const A = DAY[i], B = DAY[i + 1], T = time = { sky: A.sky.map((c, n) => q(c, B.sky[n])), sun: css(q(A.sun, B.sun)), far: css(q(A.far, B.far)), land: css(q(A.land, B.land)), water: q(A.water, B.water), glint: css(q(A.glint, B.glint)) };
    const c = canvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), hz = horizon(), rnd = seeded(77);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const d = (BAYER[(Y & 3) * 4 + (X & 3)] + .5) / 16; let col;
      if (Y < hz) { const steps = 9, v = Math.min(steps, Math.floor(Y / hz * steps + d)) / steps * 3, n = Math.min(2, Math.floor(v)); col = mix(T.sky[n], T.sky[n + 1], v - n); }
      else { const v = Math.floor((Y - hz) / 60 * 4 + d) / 4; col = mix(mix(T.water, T.sky[3], .35), mix(T.water, [34, 32, 58], .3), Math.min(1, v)); }
      const o = (Y * W + X) * 4; im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    // zon die gedurende het potje langs de hemel trekt
    const sx = Math.round(330 + p * 70), sy = Math.round(hz - 26 - Math.sin(p * Math.PI) * 80);
    x.fillStyle = T.sun; for (let Y = -17; Y <= 17; Y++) { const r = Math.floor(Math.sqrt(300 - Y * Y)); x.fillRect(sx - r, sy + Y, r * 2, 1); }
    // verre bomenrij, kerk en dijk
    x.fillStyle = T.far; for (let X = 0; X < W; X++) { const h = 7 + Math.round(3 * Math.sin(X * .07) + 2 * Math.sin(X * .23) + rnd() * 2); x.fillRect(X, hz - h, 1, h); }
    x.fillRect(236, hz - 26, 10, 22); x.beginPath(); x.moveTo(234, hz - 25); x.lineTo(241, hz - 46); x.lineTo(248, hz - 25); x.fill(); x.fillRect(246, hz - 16, 22, 12);
    x.fillStyle = T.land; x.fillRect(0, hz - 4, W, 5);
    // knotwilgen op de dijk
    for (const [X, s] of [[34, 1], [168, .8], [300, .9], [404, 1.1], [452, .9]]) { const P = sprite(40, 40, P => { P.poly('#5b4636', 17, 40, 18, 20, 23, 20, 24, 40); P.oval('#4f7a45', 20, 15, 12 * s, 8 * s); P.oval('#6fa055', 17, 12, 8 * s, 5 * s); for (let a = -4; a <= 4; a++) P.poly('#4f7a45', 19 + a, 16, 20 + a * 3.6 * s, 2 + Math.abs(a) * 1.6, 21 + a, 16); }); x.drawImage(P, X - 20, hz - 42); }
    // molen
    const m = sprite(50, 64, P => { P.poly('#7a4a3a', 16, 62, 19, 24, 31, 24, 34, 62); P.poly('#9c6249', 16, 62, 19, 24, 25, 24, 24, 62); P.rect('#e9dfc4', 11, 44, 28, 3); P.poly('#4a3a44', 17, 25, 20, 14, 30, 14, 33, 25); P.rect('#ffd98a', 23, 32, 4, 5); P.rect('#fff6e3', 22, 53, 6, 9); });
    x.drawImage(m, MILL.x - 25, hz - 64);
    // spiegeling van de zon
    x.fillStyle = T.glint; for (let n = 0; n < 26; n++) { const l = 3 + Math.floor(rnd() * 16); x.fillRect(sx - l / 2 + (rnd() - .5) * 14 | 0, hz + 3 + n * 1.6 | 0, l, 1); }
    back = c;
  }
  function reeds(h, seed, cols, dense) {
    return sprite(W + 20, h, P => { const r = seeded(seed);
      for (const [n, col] of cols.entries()) for (let i = 0; i < dense; i++) { const X = r() * (W + 20), top = h * (.18 + n * .16 + r() * .3), lean = (r() - .5) * 16; P.poly(col, X - 1.6, h, X + lean, top, X + 2, h); if (r() < .13) P.oval('#6b3f2a', X + lean * .8, top + 5, 1.9, 6); }
      P.rect(cols.at(-1), 0, h - 7, W + 20, 7); });
  }

  /* Alles wat beweegt */
  let art = null, seen = new Map(), falling = [], feathers = [], pops = [], rings = [], dog = null, clouds = [];
  function init(el) {
    view = el; g = view.getContext('2d'); g.imageSmoothingEnabled = false;
    art = { duck: {}, dead: {}, side: [dogSide(0), dogSide(1)], lach: [dogFront('lach', 0), dogFront('lach', 1)], trots: dogFront('trots', 0) };
    for (const k in COAT) { art.duck[k] = [0, 1, 2, 1].map(f => duckArt(COAT[k], f)); art.dead[k] = duckArt(COAT[k], 0, true); }
    reedsBack = reeds(56, 5, ['#4c7350', '#5f8a54'], 120); reedsFront = reeds(46, 11, ['#33553f', '#3f6a45', '#2c4738'], 110);
    clouds = [[40, 26, 1], [210, 46, .7], [360, 18, 1.2]].map(([x, y, s]) => ({ x, y, s, art: sprite(90, 30, P => { P.oval('#ffffff', 45, 20, 38 * s * .8, 6); P.oval('#ffffff', 34, 14, 14 * s, 8 * s); P.oval('#ffffff', 54, 12, 17 * s, 9 * s); P.rect('#e3e6f0', 45 - 26 * s, 23, 52 * s, 2); }, null) }));
    addEventListener('resize', size); size();
  }
  function size() { const r = view.getBoundingClientRect(); H = Math.max(150, Math.round(W * r.height / r.width)); view.width = W; view.height = H; g.imageSmoothingEnabled = false; backKey = ''; }

  // Plek van een eend: eigen strook van het scherm, stijgt naarmate zijn tijd opraakt
  function place(d, clock) {
    const p = 1 - Math.max(0, d.left) / d.stay, w = d.id * 1.7, fast = d.type === 'taling' ? 1.5 : 1, a = clock * .95 * fast + w;
    const x = W / 6 + d.slot * W / 3 + Math.sin(a) * 38, y = H - 96 - Math.min(1, p * 2.2 + .12) * (H - 140) * (.62 + .38 * p) + Math.sin(a * 2.1) * 9;
    return { x, y: Math.max(33, y), face: Math.cos(a) >= 0 ? 1 : -1 };
  }
  function blit(im, x, y, face = 1, rot = 0) { g.save(); g.translate(Math.round(x), Math.round(y)); if (rot) g.rotate(rot); g.scale(face, 1); g.drawImage(im, -im.width >> 1, -im.height >> 1); g.restore(); }

  const PLATE = { woerd: ['#fff6e3', INK], taling: ['#d8432f', '#ffffff'], goud: ['#ffc83d', INK] };
  function plate(d, x, y, waiting) {
    const n = String(d.number), k = 4, w = 57, h = 40, X = Math.round(x - w / 2), Y = Math.round(y), [bg, fg] = PLATE[d.type], late = !waiting && d.left < 3 && Math.floor(t * 6) % 2;
    g.fillStyle = INK; g.fillRect(X - 1, Y - 1, w + 2, h + 2); g.fillStyle = late ? INK : bg; g.fillRect(X, Y, w, h);
    digits(n, Math.round(x - textW(n, k) / 2), Y + 4, k, late ? bg : fg, null, 1);
    if (!waiting) { g.fillStyle = late ? '#ffffff' : fg; g.fillRect(X + 2, Y + h - 5, Math.max(0, Math.round((w - 4) * d.left / d.stay)), 3); }
  }

  function draw(s, dt, moving) {
    t += dt; const p = s ? Engine.progress(s) : .12, key = p + '/' + H; if (key !== backKey) { buildBack(p); backKey = key; }
    const hz = horizon(); g.save(); if (shake > 0) { shake -= dt; g.translate(Math.round(Math.sin(t * 90) * 2), 0); }
    g.drawImage(back, 0, 0);
    g.globalAlpha = .8; for (const c of clouds) { c.x = (c.x + dt * 3 * c.s) % (W + 90); g.drawImage(c.art, Math.round(c.x - 90), c.y); } g.globalAlpha = 1;
    // wieken
    g.save(); g.translate(MILL.x, MILL.y()); for (let i = 0; i < 4; i++) { const a = t * .7 + i * Math.PI / 2, c = Math.cos(a), q = Math.sin(a); for (let r = 3; r < 36; r++) { const X = Math.round(c * r), Y = Math.round(q * r); g.fillStyle = INK; g.fillRect(X, Y, 2, 2); if (r > 8 && r % 2) { g.fillStyle = '#fff6e3'; for (let b = 2; b < 7; b++) g.fillRect(Math.round(c * r - q * b), Math.round(q * r + c * b), 1, 1); } } } g.restore();
    g.fillStyle = time.glint; for (let i = 0; i < 26; i++) { const X = (i * 97 + Math.sin(t * .6 + i) * 6) % W, Y = hz + 5 + (i * 13) % 34; if (Math.sin(t * 2 + i * 2.3) > .1) g.fillRect(Math.round(X), Y, 4 + i % 5, 1); }
    const sway = Math.round(Math.sin(t * .9) * 3); g.drawImage(reedsBack, -10 + sway, H - 72);

    if (s) for (const d of s.ducks) {
      if (d.state === 'riet') { const w = Math.min(1, Math.max(0, (Engine.INTRO - s.wait - .6 - d.slot * .4) * 2.5)); if (w) plate(d, W / 6 + d.slot * W / 3, H - 50 - 44 * w + Math.sin(t * 3 + d.slot) * 1.5, true); continue; }
      if (d.state !== 'vliegt') continue;
      const to = place(d, s.clock); let o = seen.get(d.id); if (!o) seen.set(d.id, o = { x: W / 6 + d.slot * W / 3, y: H - 40 });
      const k = Math.min(1, dt * 5); o.x += (to.x - o.x) * k; o.y += (to.y - o.y) * k; o.face = to.face; o.type = d.type;
      const f = Math.floor((moving ? t : 0) * (d.type === 'taling' ? 15 : 10) + d.id) % 4;
      if (d.type === 'goud' && Math.random() < dt * 14) feathers.push({ x: o.x + (Math.random() - .5) * 50, y: o.y + (Math.random() - .5) * 30, vx: 0, vy: 8, life: .5, col: '#fffbe6', spark: true });
      blit(art.duck[d.type][f], o.x, o.y, o.face); plate(d, o.x, o.y + 14);
    }
    for (const f of falling) {
      f.age += dt;
      if (f.gone) { f.x += f.face * 150 * dt; f.y -= 130 * dt; blit(art.duck[f.type][Math.floor(t * 16) % 4], f.x, f.y, f.face); if (f.y < -40) f.done = true; }
      else if (f.age < .45) blit(art.dead[f.type], f.x + Math.round(Math.sin(t * 60)), f.y, f.face);
      else { f.vy += 330 * dt; f.y += f.vy * dt; blit(art.dead[f.type], f.x, f.y, Math.floor(t * 9) % 2 ? 1 : -1, Math.PI / 2); if (f.y > H - 34) { f.done = true; rings.push({ x: f.x, y: H - 40, age: 0 }); burst(f.x, H - 38, '#e6f7f5', 14, 90); Scene.onsplash?.(); } }
    }
    falling = falling.filter(f => !f.done);
    drawDog(s, dt);
    g.drawImage(reedsFront, -10 - sway, H - 40);
    for (const q of rings) { q.age += dt; g.fillStyle = '#e6f7f5'; const r = q.age * 60; for (let a = 0; a < 6.3; a += .16) g.fillRect(Math.round(q.x + Math.cos(a) * r), Math.round(q.y + Math.sin(a) * r * .3), 2, 1); } rings = rings.filter(q => q.age < .6);
    for (const f of feathers) { f.life -= dt; f.vy += (f.spark ? 0 : 60) * dt; f.vx *= 1 - 2 * dt; f.x += f.vx * dt; f.y += f.vy * dt; g.fillStyle = f.col; const q = f.spark ? 2 : f.life > .5 ? 3 : 2; g.fillRect(Math.round(f.x), Math.round(f.y), q, f.spark ? 2 : q - 1); } feathers = feathers.filter(f => f.life > 0);
    for (const q of pops) { q.age += dt; digits(q.text, Math.round(q.x - textW(q.text, q.k) / 2), Math.round(q.y - Math.min(1, q.age * 3) * 14), q.k, q.col, INK); } pops = pops.filter(q => q.age < 1.6);
    g.restore();
    if (flash > 0) { g.globalAlpha = Math.min(.55, flash * 6); g.fillStyle = '#fffbe6'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; flash -= dt; }
  }
  function burst(x, y, col, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, q = v * (.3 + Math.random()); feathers.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * .5, life: .5 + Math.random() * .7, col }); } }

  function drawDog(s, dt) {
    if (s?.phase === 'intro' && !dog) { // snuffelt langs het riet en springt er dan in
      const e = Engine.INTRO - s.wait, run = 4.6, x = -40 + Math.min(1, e / run) * (W * .5 + 40), y = H - 43;
      if (e < run) blit(art.side[Math.floor(e * 7) % 2], x, y + Math.abs(Math.sin(e * 11)) * -2);
      else if (e < run + 1) { const j = e - run; blit(art.side[0], x + j * 50, y - Math.sin(j * Math.PI) * 42 + j * 40, 1, -.35 + j * .9); }
      return;
    }
    if (!dog) return;
    dog.age += dt; const up = Math.min(1, dog.age * 3.5) * (dog.age > dog.stay ? Math.max(0, 1 - (dog.age - dog.stay) * 4) : 1), y = H + 34 - up * 94;
    if (dog.hits.length) {
      const place = [[-30, 0], [30, 0], [0, -46]]; dog.hits.slice(0, 3).forEach((type, i) => { if (i < 2) blit(art.dead[type], W / 2 + place[i][0] * 1.25, y + 32, i ? 1 : -1, i ? Math.PI / 2 : -Math.PI / 2); });
      blit(art.trots, W / 2, y); if (dog.hits[2]) blit(art.dead[dog.hits[2]], W / 2, y - 45, 1);
    } else blit(art.lach[Math.floor(dog.age * 8) % 2], W / 2, y);
    if (dog.age > dog.stay + .3) dog = null;
  }

  function event(e) {
    const o = e.duck && seen.get(e.duck.id);
    if (e.kind === 'schot') { flash = .1; shake = .12; }
    if (e.kind === 'raak') { const q = o || { x: W / 2, y: H / 2, face: 1 }; falling.push({ ...q, type: e.duck.type, vy: 0, age: 0 }); seen.delete(e.duck.id); burst(q.x, q.y, COAT[e.duck.type].belly, 12, 70); burst(q.x, q.y, COAT[e.duck.type].wing, 10, 90); pops.push({ text: '+' + e.points, x: Math.max(50, Math.min(W - 50, q.x)), y: q.y - 24, k: e.points >= 400 ? 4 : 3, col: e.points >= 400 ? '#ffc83d' : '#ffffff', age: 0 }); }
    if (e.kind === 'ontsnapt' && o) { falling.push({ ...o, type: e.duck.type, gone: true, age: 0 }); seen.delete(e.duck.id); }
    if (e.kind === 'perfect') pops.push({ text: '+' + e.points, x: W / 2, y: H * .42, k: 6, col: '#ffc83d', age: -.6 });
    if (e.kind === 'terug') pops = [];
    if (e.kind === 'beurt') { dog = null; seen.clear(); }
  }
  const showDog = (hits, stay = 3.2) => { dog = { hits, stay, age: 0 }; };
  function clear() { seen.clear(); falling = []; feathers = []; pops = []; rings = []; dog = null; }
  // Welke eend ligt onder deze plek op het scherm?
  function duckAt(cx, cy) { const r = view.getBoundingClientRect(), x = (cx - r.left) / r.width * W, y = (cy - r.top) / r.height * H; let best = null, m = 46; for (const [id, o] of seen) { const q = Math.hypot(o.x - x, o.y + 8 - y); if (q < m) { m = q; best = id; } } return best; }
  window.Scene = { init, size, draw, event, showDog, clear, duckAt };
})();
