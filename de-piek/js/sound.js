// Alle geluiden en het deuntje worden ter plekke gemaakt, er zijn geen geluidsbestanden nodig.
window.Sound = (function () {
  'use strict';
  let ctx = null, out = null, music = null, hall = null, buf = null, on = true, step = 0, next = .5;
  try { on = localStorage.getItem('piek.geluid') !== 'uit'; } catch { /* geen opslag */ }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function wake() {
    try {
      if (!ctx) {
        ctx = new AudioContext(); const press = ctx.createDynamicsCompressor(), vol = ctx.createGain(); vol.gain.value = 1; press.connect(vol).connect(ctx.destination); out = press;
        buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const ir = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; }
        hall = ctx.createConvolver(); hall.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .3; hall.connect(wet).connect(out);
        music = ctx.createGain(); music.gain.value = .5; music.connect(out); music.connect(hall);
      }
      ctx.resume();
    } catch { ctx = null; }
  }
  function env(vol, len, at, to) { const g = ctx.createGain(), t = ctx.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.008, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(to || out); if (!to) g.connect(hall); return g; }
  function tone(type, f1, f2, len, vol, at = 0, to) { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(env(vol, len, at, to)); o.start(t); o.stop(t + len + .05); }
  function noise(len, f1, f2, vol, at = 0, type = 'lowpass', q = 1, to) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at; s.buffer = buf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(f).connect(env(vol, len, at, to)); s.start(t, rnd(0, 1.5)); s.stop(t + len + .05); }
  const bell = (f, len, vol, at = 0, to) => { tone('sine', f, f, len, vol, at, to); tone('sine', f * 2.76, f * 2.76, len * .45, vol * .35, at, to); tone('sine', f * 5.4, f * 5.4, len * .2, vol * .18, at, to); };
  const sleigh = (at, vol, to) => { for (let i = 0; i < 4; i++) noise(.05, 7200, 6500, vol, at + i * .012, 'bandpass', 6, to); };
  const glass = (n, at) => { for (let i = 0; i < n; i++) { const f = rnd(2100, 6400); tone('sine', f, f * .98, rnd(.08, .4), .16, at + i * .022 + rnd(0, .04)); } noise(.18, 8000, 3000, .6, at, 'highpass'); };
  const fx = {
    worp() { noise(.14, 900, 3600, .2, 0, 'bandpass'); noise(.05, 2600, 700, .7, .09); tone('sine', 210, 80, .1, .7, .09); },
    bal(row = 0) { glass(9 + row * 2, .1); [0, 4, 7].forEach((n, i) => bell(523 * 2 ** ((n + row * 2) / 12), .7, .32, .18 + i * .07)); },
    vrij() { bell(1568, .5, .2, .45); bell(2093, .6, .2, .55); },
    dof() { tone('triangle', 260, 180, .14, .4, .1); noise(.08, 700, 300, .4, .1); },
    ring() { bell(698, .3, .3, .1); bell(659, .45, .3, .22); },
    open() { [659, 784, 988, 1319].forEach((f, i) => bell(f, 1, .34, .3 + i * .1)); },
    vast() { tone('triangle', 330, 311, .16, .35, .1); tone('triangle', 247, 233, .24, .35, .26); },
    wiebel() { for (let i = 0; i < 7; i++) bell(i % 2 ? 880 : 932, .3, .3 * (1 - i * .1), .1 + i * .11); },
    piek() { tone('sine', 1500, 260, .85, .35, .1); glass(26, .95); tone('sine', 120, 45, .3, .9, .95); [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { bell(f, 1.2, .4, 1.25 + i * .14); tone('triangle', f / 2, f / 2, .3, .22, 1.25 + i * .14); }); for (let i = 0; i < 10; i++) sleigh(1.25 + i * .14, .3); },
    omgewaaid() { noise(1.3, 300, 1300, .7, 0, 'bandpass', 2); glass(16, 1); },
    beurt() { bell(784, .4, .34); bell(1047, .6, .34, .13); },
    boom() { for (let i = 0; i < 8; i++) sleigh(i * .16, .4); [392, 523, 659, 784].forEach((f, i) => bell(f, .8, .34, i * .16)); },
    klaar() { [523, 659, 784, 1047, 988, 1175, 1568].forEach((f, i) => { bell(f, 1.4, .38, i * .2); tone('triangle', f / 4, f / 4, .4, .35, i * .2); }); for (let i = 0; i < 12; i++) sleigh(i * .2, .35); },
    noot(f) { bell(f, 1.1, .34, 0, music); }, bas(f) { tone('triangle', f, f, .5, .4, 0, music); }, rinkel() { sleigh(0, .22, music); },
  };
  const play = (n, a) => { if (on && ctx) try { fx[n]?.(a); } catch { /* geluid mag het spel nooit stoppen */ } };
  // Eigen speeldoosmelodie in driekwartsmaat, in halve tonen boven c. Tussen twee keer spelen blijft het even stil.
  const TUNE = [4, null, 9, 7, null, null, 2, 4, 5, 12, null, null, 11, null, 7, 9, null, 5, 4, 2, null, 7, null, null, 4, null, 9, 12, null, null, 14, 12, 9, 7, null, null, 5, 9, null, 2, null, 11, 12, null, null, null, null, null], LOW = [0, 0, 5, 7, 9, 5, 2, 7, 0, 9, 5, 7, 5, 7, 0, 0];
  function ambient(dt, playing) {
    if (!ctx || !on || !playing || (next -= dt) > 0) return;
    const i = step % 72; if (i < 48) { if (TUNE[i] !== null) play('noot', 523.25 * 2 ** (TUNE[i] / 12)); if (i % 3 === 0) play('bas', 130.8 * 2 ** (LOW[i / 3] / 12)); else play('rinkel'); } step++; next = .27;
  }
  return { wake, play, ambient, names: Object.keys(fx), toggle() { on = !on; try { localStorage.setItem('piek.geluid', on ? 'aan' : 'uit'); } catch { /* geen opslag */ } return on; }, get on() { return on; } };
})();
