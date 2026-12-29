// Alle geluiden worden ter plekke gemaakt, er zijn geen geluidsbestanden nodig.
window.Sound = (function () {
  'use strict';
  let ctx = null, out, hum, motors = [], squeal, on = true, beat = 0, wait = 0; try { on = localStorage.getItem('rondjeraak.geluid') !== 'uit'; } catch { /* geen opslag */ }
  const note = n => 440 * 2 ** ((n - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
  function wake() {
    try {
      if (!ctx) {
        ctx = new AudioContext(); out = ctx.createDynamicsCompressor(); const vol = ctx.createGain(); vol.gain.value = .85; out.connect(vol).connect(ctx.destination);
        hum = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        motors = [0, 1].map(i => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), v = ctx.createGain(), p = ctx.createStereoPanner(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; v.gain.value = 0; p.pan.value = i ? .5 : -.5; o.connect(f); o2.connect(f); f.connect(v).connect(p).connect(out); o.start(); o2.start(); return { o, o2, f, v }; });
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); squeal = ctx.createGain(); squeal.gain.value = 0; s.buffer = hum; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 5; s.connect(f).connect(squeal).connect(out); s.start();
      }
      ctx.resume();
    } catch { ctx = null; }
  }
  function env(vol, len, at) { const v = ctx.createGain(), t = ctx.currentTime + at; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.01, len * .2)); v.gain.exponentialRampToValueAtTime(.0001, t + len); v.connect(out); return v; }
  function tone(type, a, b, len, vol, at = 0) { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); o.connect(env(vol, len, at)); o.start(t); o.stop(t + len + .05); }
  function noise(len, a, b, vol, at = 0, type = 'lowpass') { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at; s.buffer = hum; s.loop = true; f.type = type; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); s.connect(f).connect(env(vol, len, at)); s.start(t, rnd(0, .8)); s.stop(t + len + .05); }
  const squeeze = (n, at, len = .3, vol = .16) => { tone('sawtooth', note(n), note(n), len, vol, at); tone('square', note(n) * 1.006, note(n) * 1.006, len, vol * .5, at); }; // trekzak
  const fx = {
    tel() { tone('triangle', 440, 440, .22, .7); }, start() { tone('triangle', 880, 880, .6, .8); noise(.4, 500, 2600, .4); },
    turbo() { noise(.5, 700, 4200, .5, 0, 'bandpass'); tone('sawtooth', 160, 560, .35, .22); }, geladen() { tone('triangle', 900, 1350, .1, .3); },
    pak() { tone('triangle', 1200, 1200, .07, .4); tone('triangle', 1600, 1600, .1, .4, .07); }, dop() { tone('triangle', 1900, 1500, .06, .2); },
    plas() { noise(.3, 1500, 400, .7, 0, 'bandpass'); tone('sine', 420, 130, .2, .4); }, bal() { noise(.18, 900, 200, .7); tone('sine', 220, 90, .2, .7); },
    tol() { tone('sawtooth', 900, 180, .8, .22); noise(.7, 2400, 700, .5, 0, 'bandpass'); }, bots() { noise(.09, 900, 200, .8); tone('triangle', 260, 110, .09, .7); }, glas() { for (const f of [2100, 3150, 4700]) tone('sine', f, f, .5, .18); noise(.06, 900, 300, .5); },
    ronde() { squeeze(79, 0, .12); squeeze(84, .12, .2); }, laatste() { for (const [i, n] of [79, 79, 84, 88].entries()) squeeze(n, i * .11, .16, .2); },
    terug() { tone('triangle', 300, 600, .2, .4); }, finish() { noise(.8, 1800, 900, .4, 0, 'bandpass'); [72, 76, 79, 84].forEach((n, i) => squeeze(n, i * .1, .3, .2)); }, uitslag() { [67, 72, 76, 79, 76, 79, 84].forEach((n, i) => { squeeze(n, .5 + i * .16, .26, .2); tone('triangle', note(n - 24), note(n - 24), .2, .4, .5 + i * .16); }); },
  };
  const play = n => { if (on && ctx) try { fx[n]?.(); } catch { /* geluid mag het spel nooit stoppen */ } };
  // Motoren en een eigen, simpel kroegwalsje. live is false in de menu's en bij pauze.
  const BASS = [48, 55, 55, 45, 52, 52, 50, 57, 57, 43, 50, 50], TUNE = [76, 0, 79, 81, 79, 76, 77, 0, 74, 71, 74, 79, 72, 0, 76, 76, 74, 72, 74, 77, 76, 74, 71, 67];
  function ambient(dt, s, live) {
    if (!ctx) return; const t = ctx.currentTime, go = on && live;
    motors.forEach((m, i) => { const c = s?.cars[i], v = c ? Math.min(1.5, Math.abs(c.speed || 0) / 345) : 0; m.v.gain.setTargetAtTime(go && c ? .035 + v * .045 : 0, t, .06); m.o.frequency.setTargetAtTime((i ? 62 : 54) + v * 105, t, .05); m.o2.frequency.setTargetAtTime((i ? 31 : 27) + v * 52, t, .05); m.f.frequency.setTargetAtTime(300 + v * 900, t, .05); });
    squeal.gain.setTargetAtTime(go && s?.cars.some(c => c.drifting && c.speed > 130) ? .16 : 0, t, .04);
    if (!go || s.t < 0 || (wait -= dt) > 0) return; const fast = s.cars.some((_, i) => Engine.lap(s, i) === s.laps); wait += fast ? .15 : .19; if (wait < 0) wait = .1;
    const i = beat++, n = BASS[i % 12]; tone('triangle', note(n), note(n), .15, i % 3 ? .16 : .3); if (i % 48 >= 24 && TUNE[i % 24]) squeeze(TUNE[i % 24], 0, .15, .05);
  }
  return { wake, play, ambient, names: Object.keys(fx), toggle() { on = !on; try { localStorage.setItem('rondjeraak.geluid', on ? 'aan' : 'uit'); } catch { /* geen opslag */ } return on; }, get on() { return on; } };
})();
