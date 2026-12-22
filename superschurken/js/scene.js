// Tekent de kaart. De ondergrond staat klaar op een apart canvas, alleen wat beweegt wordt elke keer opnieuw getekend.
window.Scene = (function () {
  'use strict';
  const { C, N, Y, T, R } = Art.color, SEA = '#ee6a4c', SEA2 = '#d9563b', LAND = '#232c5e', LINE = '#3a467f', M = MapData, W = M.width, H = M.height;
  const SIZE = 84, PLATE = 40; // hoogte van gebouw en nummerbord
  let cv, g, base, k = 1, ox = 0, oy = 0, ratio = 1, time = 0, fx = [];
  const land = new Path2D(M.land), borders = new Path2D(M.borders);
  function init(canvas) { cv = canvas; g = cv.getContext('2d'); size(); addEventListener('resize', size); }
  function size() {
    ratio = Math.min(2, devicePixelRatio || 1); const w = cv.clientWidth, h = cv.clientHeight; cv.width = w * ratio; cv.height = h * ratio;
    k = Math.min(w / W, h / H); ox = (w - W * k) / 2; oy = (h - H * k) / 2;
    base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; const b = base.getContext('2d');
    b.fillStyle = SEA; b.fillRect(0, 0, base.width, base.height); b.setTransform(k * ratio, 0, 0, k * ratio, ox * ratio, oy * ratio);
    b.strokeStyle = SEA2; b.lineWidth = 4; b.lineCap = 'round';
    for (let y = -60, n = 0; y < H + 80; y += 46, n++) for (let x = -500 + (n % 2) * 75; x < W + 500; x += 150) { b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(x + 9, y - 9, x + 18, y); b.quadraticCurveTo(x + 27, y + 9, x + 36, y); b.stroke(); }
    b.save(); b.translate(9, 11); b.fillStyle = '#a83a2a'; b.fill(land); b.restore();
    b.fillStyle = LAND; b.fill(land); b.save(); b.clip(land); b.strokeStyle = LINE; b.lineWidth = 2; b.stroke(borders); b.restore();
  }
  // Vaste route per voertuig: vanaf een punt op de rand, ver genoeg weg, met een lichte bocht
  function route(v) {
    if (v.path) return v.path;
    const p = M.sites[v.site], end = [p.x, p.y - 30], per = 2 * (W + H); let start;
    for (let n = 0; n < 30; n++) { let t = ((v.side + n * .137) % 1) * per; start = t < W ? [t, -60] : (t -= W) < H ? [W + 70, t] : (t -= H) < W ? [t, H + 60] : [-70, t - W]; if (Math.hypot(start[0] - end[0], start[1] - end[1]) > 560) break; }
    const mx = (start[0] + end[0]) / 2, my = (start[1] + end[1]) / 2, bend = (v.side - .5) * .5;
    return v.path = [start, [mx - (end[1] - start[1]) * bend, my + (end[0] - start[0]) * bend], end];
  }
  const along = ([a, b, c], t) => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]);
  const pos = v => along(route(v), 1 - Math.max(0, v.dist));
  const goesLeft = v => { const q = route(v), t = 1 - v.dist; return along(q, Math.min(1, t + .03))[0] < along(q, t)[0]; };

  function event(e) {
    if (e.kind === 'neer' || e.kind === 'geraakt') { const [x, y] = pos(e.vehicle); fx.push({ kind: e.kind, x, y, type: e.vehicle.type, flip: goesLeft(e.vehicle), text: e.points && '+' + e.points, close: e.close, t: 0, len: e.kind === 'neer' ? 1.5 : .45 }); }
    if (e.kind === 'gestolen') { const flip = goesLeft(e.vehicle); e.sites.forEach((p, i) => fx.push({ kind: 'weg', site: p, type: i ? null : e.vehicle.type, flip, t: 0, len: 1.9 })); }
    if (e.kind === 'terug') fx.push({ kind: 'terug', site: e.site, text: '+' + e.points, t: 0, len: 1.1 });
    if (e.kind === 'leeg') fx.push({ kind: 'leeg', x: e.site.x, y: e.site.y - 30, t: 0, len: .5 });
    if (e.kind === 'afweer') fx.push({ kind: 'afweer', roos: e.roos, t: 0, len: .8 });
  }
  const clear = () => { fx = []; };

  function plate(p, state) {
    const big = state !== 'rust', h = big ? PLATE * 1.22 : PLATE, w = h * 1.5, x = p.x, y = p.y + 24, blink = state === 'haast' && Math.sin(time * 9) > 0;
    const [bg, ink] = { rust: ['#4a578f', C], doel: [Y, N], haast: blink ? [C, '#c42d17'] : ['#c42d17', C], weg: [T, N] }[state];
    g.fillStyle = N; g.beginPath(); g.roundRect(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 10); g.fill();
    g.fillStyle = bg; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 7); g.fill();
    g.fillStyle = ink; g.font = `900 ${h * .86}px Archivo`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.number, x, y + h * .06);
  }
  function text(str, x, y, px, color) { g.font = `900 ${px}px Archivo`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = N; g.lineWidth = px * .3; g.strokeText(str, x, y); g.fillStyle = color; g.fillText(str, x, y); }
  function boom(x, y, q, size) { const n = 11; g.save(); g.translate(x, y); g.rotate(q); for (const [z, c] of [[1, R], [.62, Y], [.3, C]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, d = size * z * (i % 2 ? .6 : 1) * Math.sin(Math.min(1, q * 2.4) * Math.PI * .5); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.fill(); } g.restore(); }

  function draw(s, dt, moving) {
    if (!cv.width) return; if (moving || !s) time += dt;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(k * ratio, 0, 0, k * ratio, ox * ratio, oy * ratio);
    const sites = s ? s.sites : M.sites, first = {}; if (s) for (const v of s.vehicles) if (!(first[v.site]?.dist < v.dist)) first[v.site] = v;
    // Stippellijn naar het doel
    if (s) for (const v of s.vehicles) { const q = route(v); g.fillStyle = v.dist < .3 ? C : Y; for (let t = 1 - v.dist + .05; t < .97; t += .035) { const [x, y] = along(q, t); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }
    const flying = new Set(fx.filter(f => f.site).map(f => f.site.id));
    sites.forEach((p, i) => {
      const v = first[i];
      if (p.stolen) { g.save(); g.globalAlpha = .9; g.strokeStyle = T; g.lineWidth = 4; g.setLineDash([9, 8]); g.beginPath(); g.roundRect(p.x - 32, p.y - 70, 64, 66, 8); g.stroke(); g.restore(); text('?', p.x, p.y - 36, 44, T); }
      else if (!flying.has(p.id)) { g.fillStyle = 'rgba(10,14,40,.45)'; g.beginPath(); g.ellipse(p.x, p.y - 2, SIZE * .5, 8, 0, 0, 7); g.fill(); Art.site(g, p.id, p.x, p.y, v ? SIZE * 1.08 : SIZE, time); }
    });
    if (s) for (const v of s.vehicles.slice().sort((a, b) => b.dist - a.dist)) {
      const [x, y] = pos(v), bob = Math.sin(time * 2.4 + v.id) * 4; Art.vehicle(g, v.type, x, y + bob, v.type === 'zuiger' ? 1.15 : .92, time + v.id, goesLeft(v));
      if (v.max > 1) for (let i = 0; i < v.max; i++) { g.fillStyle = N; g.beginPath(); g.arc(x + (i - (v.max - 1) / 2) * 20, y - 66, 9, 0, 7); g.fill(); g.fillStyle = i < v.hp ? Y : '#55609a'; g.beginPath(); g.arc(x + (i - (v.max - 1) / 2) * 20, y - 66, 6, 0, 7); g.fill(); }
    }
    // Nummers altijd bovenop, zodat geen voertuig ze verstopt
    if (s) sites.forEach((p, i) => plate(p, first[i] ? (first[i].dist < .3 ? 'haast' : 'doel') : p.stolen ? 'weg' : 'rust'));
    for (const f of fx) {
      f.t += dt; const q = Math.min(1, f.t / f.len);
      if (f.kind === 'neer') { if (q < .75) Art.vehicle(g, f.type, f.x, f.y + 150 * q * q, .92 * (1 - q * .7), time, f.flip, q * 5); if (q < .45) boom(f.x, f.y, q / .45, f.close ? 110 : 78); text(f.text, f.x, f.y - 50 - q * 40, f.close ? 58 : 42, f.close ? Y : C); }
      if (f.kind === 'geraakt') boom(f.x, f.y, q, 52);
      if (f.kind === 'weg') { const up = q * q, x = f.site.x + (f.flip ? -1 : 1) * up * 260, y = f.site.y - up * 760; Art.site(g, f.site.id, x, y, SIZE * (1 - q * .25), time); if (f.type) Art.vehicle(g, f.type, x, y - 116, 1, time, f.flip); }
      if (f.kind === 'terug') { const z = Math.min(1, q * 1.3), y = f.site.y - (1 - z) * 330; g.strokeStyle = C; g.lineWidth = 3; if (z < 1) { for (const d of [-34, 0, 34]) { g.beginPath(); g.moveTo(f.site.x, y - 70); g.lineTo(f.site.x + d, y - 116); g.stroke(); } g.fillStyle = T; g.beginPath(); g.arc(f.site.x, y - 114, 44, Math.PI, 0); g.fill(); } Art.site(g, f.site.id, f.site.x, y, SIZE, time); text(f.text, f.site.x, f.site.y - 110, 42, T); }
      if (f.kind === 'leeg') { g.globalAlpha = 1 - q; g.strokeStyle = C; g.lineWidth = 6; g.beginPath(); g.arc(f.x, f.y, 20 + q * 45, 0, 7); g.stroke(); g.globalAlpha = 1; }
      if (f.kind === 'afweer') { g.globalAlpha = 1 - q; g.fillStyle = f.roos ? Y : C; g.fillRect(-600, -200, W + 1200, H + 400); g.globalAlpha = 1; }
    }
    fx = fx.filter(f => f.t < f.len);
  }
  // Welk gebouw ligt er onder de muis?
  function siteAt(cx, cy, sites) { const b = cv.getBoundingClientRect(), x = (cx - b.left - ox) / k, y = (cy - b.top - oy) / k; let best = null, d = 85; for (const p of sites) { const q = Math.hypot(p.x - x, p.y - 22 - y); if (q < d) { d = q; best = p; } } return best; }
  return { init, draw, event, clear, siteAt };
})();
