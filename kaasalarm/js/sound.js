// Alle geluiden en het deuntje worden ter plekke gemaakt, er zijn geen geluidsbestanden nodig.
window.Sound = (function () {
  'use strict';
  let ctx = null, out = null, hum = null, roll = null, on = true, beat = 0, wait = 0;
  try { on = localStorage.getItem('kaasalarm.geluid') !== 'uit'; } catch { /* geen opslag */ }
  const rnd = (a, b) => a + Math.random() * (b - a), note = n => 440 * 2 ** ((n - 69) / 12);
  function wake() {
    try {
      if (!ctx) {
        ctx = new AudioContext(); out = ctx.createDynamicsCompressor(); const vol = ctx.createGain(); vol.gain.value = .9; out.connect(vol).connect(ctx.destination);
        hum = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), l = ctx.createOscillator(), lg = ctx.createGain(), am = ctx.createGain(); s.buffer = hum; s.loop = true; f.type = 'lowpass'; f.frequency.value = 170; l.frequency.value = 7; lg.gain.value = .4; am.gain.value = .6; l.connect(lg).connect(am.gain); l.start();
        roll = ctx.createGain(); roll.gain.value = 0; s.connect(f).connect(am).connect(roll).connect(out); s.start(); // rollende kazen op een houten vloer
      }
      ctx.resume();
    } catch { ctx = null; }
  }
  function env(vol, len, at) { const v = ctx.createGain(), t = ctx.currentTime + at; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.012, len * .2)); v.gain.exponentialRampToValueAtTime(.0001, t + len); v.connect(out); return v; }
  function tone(type, f1, f2, len, vol, at = 0) { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(env(vol, len, at)); o.start(t); o.stop(t + len + .05); }
  function noise(len, f1, f2, vol, at = 0, type = 'lowpass', q = 1) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at; s.buffer = hum; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(f).connect(env(vol, len, at)); s.start(t, rnd(0, 1.5)); s.stop(t + len + .05); }
  const bell = (n, at, vol = .3) => [1, 2.4, 3.9].forEach((m, i) => tone('sine', note(n) * m, note(n) * m, 1.3 / (i + 1), vol / (i * 1.7 + 1), at)); // klokkenspel
  const grin = (at = 0, p = 1) => { for (let i = 0; i < 5; i++) tone('sawtooth', (900 + i % 2 * 240) * p, (620 + i % 2 * 160) * p, .08, .13, at + i * .1); };
  const fx = {
    worp() { noise(.14, 900, 3600, .2, 0, 'bandpass'); noise(.06, 2500, 700, .8, .1); tone('sine', 200, 75, .12, .8, .1); },
    kapot() { noise(.2, 900, 160, 1, .1); noise(.07, 2600, 900, .4, .1, 'bandpass'); tone('sine', 260, 70, .16, .7, .1); for (let i = 0; i < 4; i++) noise(.05, rnd(500, 1000), 260, .35, .24 + i * .06); },
    deuk() { tone('triangle', 170, 90, .16, .8, .1); noise(.08, 900, 300, .5, .1); },
    netoptijd() { bell(79, .2); bell(83, .3); bell(86, .4); },
    rolt() { noise(.35, 260, 90, .8); if (Math.random() < .5) grin(.15); },
    klim() { for (let i = 0; i < 6; i++) { noise(.05, 1300, 400, .5, .12 + i * .1, 'bandpass'); tone('triangle', note(60 + i * 2), note(60 + i * 2), .1, .3, .12 + i * .1); } },
    bezet() { tone('square', 150, 140, .12, .2, .1); tone('square', 120, 112, .2, .2, .25); },
    geraakt() { noise(.25, 700, 90, 1.2); tone('sine', 180, 45, .4, 1); for (let i = 0; i < 6; i++) tone('triangle', note(72 - i * 3), note(70 - i * 3), .1, .35, .1 + i * .08); grin(.6, 1.1); },
    plons() { noise(.5, 1800, 300, .55, .75, 'bandpass'); tone('sine', 320, 90, .25, .4, .75); },
    kat() { for (const [a, v] of [[1, .3], [2, .14]]) { const o = ctx.createOscillator(), t = ctx.currentTime + .1; o.type = 'sawtooth'; o.frequency.setValueAtTime(420 * a, t); o.frequency.linearRampToValueAtTime(760 * a, t + .25); o.frequency.linearRampToValueAtTime(380 * a, t + .7); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.value = 1300; o.connect(f).connect(env(v * 2.4, .72, .1)); o.start(t); o.stop(t + .8); } },
    rat() { tone('sawtooth', 1500, 2300, .12, .3, .1); tone('sawtooth', 2100, 1100, .25, .3, .22); },
    pand() { tone('sawtooth', 2200, 300, .8, .3, .1); [67, 71, 74, 79, 78, 79, 83].forEach((n, i) => bell(n, .5 + i * .14)); },
    leeg() { noise(.12, 1100, 300, .35, .1); }, beurt() { bell(74, 0, .22); bell(79, .13, .22); },
    gewonnen() { [62, 66, 69, 74, 73, 74, 78, 81, 86].forEach((n, i) => bell(n, i * .17, .4)); [50, 57, 50].forEach((n, i) => tone('triangle', note(n), note(n), .6, .5, i * .5)); },
    verloren() { [69, 65, 62, 58, 57].forEach((n, i) => { bell(n, i * .34, .35); tone('triangle', note(n - 24), note(n - 25), .4, .5, i * .34); }); grin(1.9); grin(2.5, .85); },
  };
  const play = n => { if (on && ctx) try { fx[n]?.(); } catch { /* geluid mag het spel nooit stoppen */ } };
  // Eigen deuntje: een sluipende bas met af en toe een klokje. Sneller als er een kaas vlak bij is.
  const BASS = [50, 0, 57, 53, 0, 57, 52, 0, 48, 0, 55, 52, 0, 55, 49, 0], TOP = [0, 0, 77, 0, 74, 0, 0, 76, 0, 0, 72, 0, 0, 0, 73, 0];
  function ambient(dt, gaps) {
    if (!ctx) return; const live = on && gaps; roll.gain.setTargetAtTime(live ? Math.min(.9, gaps.length * .22) : 0, ctx.currentTime, .2);
    if (!live || (wait -= dt) > 0) return;
    const near = Math.min(3, ...gaps.filter(x => x > 0)); wait += near < 1 ? .17 : near < 2 ? .22 : .27; if (wait < 0) wait = .2;
    const i = beat++ % 16; if (BASS[i]) { tone('triangle', note(BASS[i]), note(BASS[i]), .22, .3); tone('sine', note(BASS[i] - 12), note(BASS[i] - 12), .2, .25); } if (TOP[i] && beat % 32 > 16) bell(TOP[i], 0, .07); if (i % 4 === 2) noise(.03, 5200, 3800, .06, 0, 'highpass');
  }
  return { wake, play, ambient, names: Object.keys(fx), toggle() { on = !on; try { localStorage.setItem('kaasalarm.geluid', on ? 'aan' : 'uit'); } catch { /* geen opslag */ } return on; }, get on() { return on; } };
})();
