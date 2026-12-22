// Alle geluiden en het deuntje worden ter plekke gemaakt, er zijn geen geluidsbestanden nodig.
window.Sound = (function () {
  'use strict';
  let ctx = null, out = null, music = null, buf = null, on = true, step = 0, next = 0, siren = 0;
  try { on = localStorage.getItem('schurken.geluid') !== 'uit'; } catch { /* geen opslag */ }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function wake() {
    try {
      if (!ctx) {
        ctx = new AudioContext(); const press = ctx.createDynamicsCompressor(), vol = ctx.createGain(); vol.gain.value = .9; press.connect(vol).connect(ctx.destination); out = press;
        music = ctx.createGain(); music.gain.value = .55; music.connect(out);
        buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      ctx.resume();
    } catch { ctx = null; }
  }
  function env(vol, len, at, to) { const g = ctx.createGain(), t = ctx.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.015, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(to || out); return g; }
  function tone(type, f1, f2, len, vol, at = 0, to) { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(env(vol, len, at, to)); o.start(t); o.stop(t + len + .05); }
  function noise(len, f1, f2, vol, at = 0, type = 'lowpass', q = 1, to) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at; s.buffer = buf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(f).connect(env(vol, len, at, to)); s.start(t, rnd(0, 1.5)); s.stop(t + len + .05); }
  // Lachje: korte lettergrepen door een klinkerfilter
  function laugh(pitch, n, at) { for (let i = 0; i < n; i++) { const t = ctx.currentTime + at + i * .15, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), p = pitch * (1 - i * .05); o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 1.2, t); o.frequency.exponentialRampToValueAtTime(p * .85, t + .11); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = 2.5; o.connect(f).connect(env(.9, .13, at + i * .15)); o.start(t); o.stop(t + .18); noise(.05, 1800, 900, .15, at + i * .15 - .02 > 0 ? at + i * .15 - .02 : 0, 'bandpass'); } }
  const VOICE = { zeppelin: 120, helikopter: 260, duikboot: 90, zuiger: 190 };
  const come = {
    zeppelin() { tone('sawtooth', 70, 92, 1.3, .28); tone('triangle', 141, 184, 1.3, .3); },
    helikopter() { for (let i = 0; i < 14; i++) noise(.05, 900, 260, .5, i * .075); },
    duikboot() { tone('sine', 1150, 1110, .9, .35); tone('sine', 1150, 1110, .7, .14, .45); },
    zuiger() { noise(2.2, 300, 2600, .7, 0, 'bandpass', 2); tone('sawtooth', 55, 210, 2.2, .35); },
  };
  const fx = {
    worp() { noise(.14, 900, 3600, .2, 0, 'bandpass'); noise(.05, 2600, 700, .7, .09); tone('sine', 210, 80, .1, .7, .09); },
    raak() { tone('square', 640, 320, .09, .22, .1); noise(.14, 3000, 600, .8, .1); },
    neer() { noise(.35, 2600, 120, 1, .1); tone('sine', 140, 40, .35, .9, .1); tone('triangle', 1300, 190, .8, .24, .2); noise(.4, 700, 90, .8, .95); tone('triangle', 520, 780, .1, .2, 1.2); },
    netoptijd() { [587, 740, 988].forEach((f, i) => tone('triangle', f, f, .26, .38, .3 + i * .08)); },
    verschijnt(type) { (come[type] || come.zeppelin)(); },
    gestolen(type) { noise(.5, 300, 3800, .7, 0, 'bandpass', 3); tone('sine', 180, 900, .45, .6); tone('sine', 900, 140, .07, .8, .46); laugh(VOICE[type] || 130, 6, .7); },
    terug() { tone('sine', 1300, 420, .45, .22); noise(.12, 800, 150, .9, .6); [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, f, .22, .4, .62 + i * .09)); },
    afweer() { for (let i = 0; i < 6; i++) { noise(.3, 2200, 120, .8, i * .09); tone('sine', 120, 38, .3, .6, i * .09); } },
    leeg() { tone('triangle', 230, 150, .16, .3, .1); },
    golf() { [196, 233, 294, 392].forEach((f, i) => { tone('sawtooth', f, f, .2, .2, i * .13); tone('triangle', f * 2, f * 2, .2, .22, i * .13); }); },
    beurt() { tone('triangle', 392, 392, .12, .3); tone('triangle', 587, 587, .2, .3, .12); },
    alarm() { tone('triangle', 520, 780, .28, .3); tone('triangle', 780, 520, .28, .3, .28); },
    gewonnen() { [392, 494, 587, 784, 587, 784, 988].forEach((f, i) => { tone('sawtooth', f, f, .42, .16, i * .15); tone('triangle', f / 2, f / 2, .42, .4, i * .15); }); },
    verloren() { [294, 277, 262, 185].forEach((f, i) => tone('sawtooth', f, f * .96, .55, .24, i * .32)); ['zeppelin', 'helikopter', 'duikboot', 'zuiger'].forEach((v, i) => laugh(VOICE[v], 6, 1.3 + i * .45)); },
    bas(f) { tone('triangle', f, f * .985, .26, .75, 0, music); tone('sine', f / 2, f / 2, .22, .5, 0, music); },
    knip() { noise(.05, 2700, 1900, .5, 0, 'bandpass', 5, music); },
    sluip(f) { tone('sine', f, f * 1.01, .2, .16, 0, music); },
  };
  const play = (n, a) => { if (on && ctx) try { fx[n]?.(a); } catch { /* geluid mag het spel nooit stoppen */ } };
  // Sluipende bas in d-klein met vingerknip op twee en vier. Gaat sneller als er iets bijna binnen is.
  const semi = n => 73.42 * 2 ** (n / 12), BASS = [0, null, 3, 5, null, 6, 5, null, -2, null, 0, 3, null, 1, 0, null], TUNE = { 3: 24, 6: 27, 11: 25, 14: 19 };
  function ambient(dt, dists) {
    if (!ctx || !on || !dists) return;
    const near = Math.min(1, ...dists);
    if ((next -= dt) <= 0) {
      const i = step % 16, bar = step >> 4; if (BASS[i] !== null) play('bas', semi(BASS[i] + (bar % 4 === 2 ? 5 : 0))); if (i % 8 === 4) play('knip'); if (bar % 2 && TUNE[i]) play('sluip', semi(TUNE[i]));
      step++; next = near < .3 ? .15 : .2;
    }
    if (near < .16 && (siren -= dt) <= 0) { play('alarm'); siren = 1.5; }
  }
  return { wake, play, ambient, names: Object.keys(fx), toggle() { on = !on; try { localStorage.setItem('schurken.geluid', on ? 'aan' : 'uit'); } catch { /* geen opslag */ } return on; }, get on() { return on; } };
})();
