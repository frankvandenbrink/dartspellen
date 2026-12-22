// Alle geluiden worden ter plekke gemaakt, er zijn geen geluidsbestanden nodig.
window.Sound = (function () {
  'use strict';
  let ctx = null, out = null, hall = null, wind = null, hum = null, beat = 0, step = 0, owl = 6, on = true;
  try { on = localStorage.getItem('zombies.geluid') !== 'uit'; } catch { /* geen opslag */ }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function wake() {
    try {
      if (!ctx) {
        ctx = new AudioContext(); const press = ctx.createDynamicsCompressor(), vol = ctx.createGain(); vol.gain.value = .9; press.connect(vol).connect(ctx.destination); out = press;
        hum = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // galm van een leeg kerkhof
        const ir = ctx.createBuffer(2, ctx.sampleRate * 1.6, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; }
        hall = ctx.createConvolver(); hall.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .35; hall.connect(wet).connect(out);
        // wind op de achtergrond
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), l = ctx.createOscillator(), lg = ctx.createGain(); s.buffer = hum; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 2.5; l.frequency.value = .11; lg.gain.value = 190; l.connect(lg).connect(f.frequency); l.start();
        wind = ctx.createGain(); wind.gain.value = 0; s.connect(f).connect(wind).connect(out); s.start();
      }
      ctx.resume();
    } catch { ctx = null; }
  }
  function env(vol, len, at, echo) { const g = ctx.createGain(), t = ctx.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); if (echo) g.connect(hall); return g; }
  function tone(type, f1, f2, len, vol, at = 0, echo = false) { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(env(vol, len, at, echo)); o.start(t); o.stop(t + len + .05); }
  function noise(len, f1, f2, vol, at = 0, type = 'lowpass', echo = false, q = 1) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at; s.buffer = hum; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(f).connect(env(vol, len, at, echo)); s.start(t, rnd(0, 1.5)); s.stop(t + len + .05); }
  // Keelstem: een schorre zaagtand door twee klinkerfilters, "oe" naar "aa"
  function groan(pitch, len, vol, at = 0) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), w = ctx.createOscillator(), wg = ctx.createGain(), g = env(vol, len, at, true);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * .85, t); o.frequency.linearRampToValueAtTime(pitch * 1.15, t + len * .35); o.frequency.linearRampToValueAtTime(pitch * .65, t + len);
    w.type = 'square'; w.frequency.value = rnd(19, 27); wg.gain.value = pitch * .16; w.connect(wg).connect(o.frequency); w.start(t); w.stop(t + len);
    for (const [a, b, v] of [[330, 720, 1.6], [850, 1150, .9]]) { const f = ctx.createBiquadFilter(), k = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + len * .4); f.frequency.linearRampToValueAtTime(a, t + len); k.gain.value = v; o.connect(f).connect(k).connect(g); }
    o.start(t); o.stop(t + len + .05); noise(len, 700, 350, vol * .25, at, 'bandpass', true, 2);
  }
  const bell = at => [1, 2.02, 2.76, 4.1, 5.43].forEach((m, i) => tone('sine', 131 * m, 131 * m * .998, 2.6 / (1 + i * .5), .34 / (1 + i * .8), at, true));
  const PITCH = { slenteraar: 88, renner: 135, bruut: 62, baas: 44 };
  const fx = {
    worp() { noise(.16, 900, 3800, .22, 0, 'bandpass'); noise(.06, 2600, 700, .8, .1); tone('sine', 210, 75, .12, .8, .1); },
    raak() { noise(.13, 1700, 380, .9, .1); tone('square', 130, 60, .1, .25, .1); },
    dood(type) { noise(.09, 3400, 900, .7, .1, 'bandpass'); noise(.38, 1300, 160, .9, .13); groan((PITCH[type] || 90) * 1.25, .6, .5, .12); for (let i = 0; i < 4; i++) noise(.05, 700, 250, .4, .45 + i * .07); },
    netoptijd() { [523, 784, 1047].forEach((f, i) => tone('triangle', f, f, .3, .35, .3 + i * .08, true)); },
    grom(type) { groan((PITCH[type] || 88) * rnd(.9, 1.12), type === 'renner' ? .7 : rnd(1.1, 1.7), type === 'baas' ? .75 : .42); },
    uitgraf() { for (let i = 0; i < 6; i++) noise(.1, rnd(500, 1100), 200, .4, i * .08 + rnd(0, .04)); },
    baas() { groan(42, 2.4, 1, .1); groan(63, 2.2, .7, .2); noise(1.8, 160, 50, .9, .1); tone('sine', 52, 30, 1.8, .7, .1); },
    boem() { noise(.05, 6000, 2000, .9); noise(1.5, 1900, 60, 1.2, 0, 'lowpass', true); tone('sine', 115, 26, 1, 1.1); for (let i = 0; i < 7; i++) noise(.06, rnd(900, 2400), 400, .22, .5 + i * rnd(.06, .11)); },
    binnen() { for (let i = 0; i < 13; i++) { const f = rnd(2300, 6800); tone('triangle', f, f * .97, rnd(.08, .35), .13, i * .025 + rnd(0, .05), true); } noise(.3, 7000, 2500, .7, 0, 'highpass'); tone('sine', 95, 40, .4, .9); groan(120, .8, .6, .25); tone('sawtooth', 311, 150, .7, .16, .3, true); },
    leeg() { noise(.12, 1100, 300, .35, .1); },
    golf() { bell(0); bell(1.1); },
    beurt() { tone('triangle', 330, 330, .14, .28); tone('triangle', 494, 494, .22, .28, .13); },
    gewonnen() { [262, 330, 392, 523, 392, 523, 659].forEach((f, i) => { tone('triangle', f, f, .55, .4, i * .16, true); tone('sine', f / 2, f / 2, .55, .3, i * .16); }); noise(1.4, 700, 2400, .12, .5, 'bandpass'); },
    verloren() { [220, 208, 196, 147].forEach((f, i) => tone('sawtooth', f, f * .97, .9, .2, i * .38, true)); bell(1.6); groan(80, 1.8, .6, .5); groan(58, 2, .6, 1.1); groan(120, 1.3, .5, 1.6); },
    hart() { tone('sine', 62, 38, .14, 1); tone('sine', 54, 34, .16, .8, .17); },
    stap(vol) { noise(rnd(.09, .16), rnd(380, 620), 180, vol); },
    uil() { tone('sine', 370, 345, .32, .1, 0, true); tone('sine', 370, 340, .14, .09, .5, true); tone('sine', 372, 330, .5, .1, .68, true); },
  };
  const play = (n, a) => { if (on && ctx) try { fx[n]?.(a); } catch { /* geluid mag het spel nooit stoppen */ } };
  // Doorlopend: wind, sloffende voeten en een hartslag die sneller gaat naarmate de voorste dichterbij komt
  function ambient(dt, dists) {
    if (!ctx) return;
    wind.gain.setTargetAtTime(on && dists ? .16 : 0, ctx.currentTime, .6);
    if (!on || !dists) return;
    if ((owl -= dt) <= 0) { play('uil'); owl = rnd(16, 34); }
    if (!dists.length) return;
    const near = Math.min(...dists);
    if ((step -= dt) <= 0) { play('stap', .07 + .16 * (1 - near)); step = rnd(.6, .95) / Math.sqrt(dists.length); }
    if (near < .42 && (beat -= dt) <= 0) { play('hart'); beat = .42 + near * 1.6; }
  }
  return { wake, play, ambient, names: Object.keys(fx), toggle() { on = !on; try { localStorage.setItem('zombies.geluid', on ? 'aan' : 'uit'); } catch { /* geen opslag */ } return on; }, get on() { return on; } };
})();
