// Alle geluiden worden ter plekke gemaakt, er zijn geen geluidsbestanden nodig.
window.Sound = (function () {
  'use strict';
  let ctx = null, out, hum, sea, on = true, beat = 0, wait = 0; try { on = localStorage.getItem('nattevoeten.geluid') !== 'uit'; } catch { /* geen opslag */ }
  const note = n => 440 * 2 ** ((n - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
  function wake() {
    try {
      if (!ctx) {
        ctx = new AudioContext(); out = ctx.createDynamicsCompressor(); const vol = ctx.createGain(); vol.gain.value = .85; out.connect(vol).connect(ctx.destination);
        hum = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); sea = ctx.createGain(); sea.gain.value = 0; s.buffer = hum; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; s.connect(f).connect(sea).connect(out); s.start();
      }
      ctx.resume();
    } catch { ctx = null; }
  }
  function env(vol, len, at) { const v = ctx.createGain(), t = ctx.currentTime + at; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.012, len * .2)); v.gain.exponentialRampToValueAtTime(.0001, t + len); v.connect(out); return v; }
  function tone(type, a, b, len, vol, at = 0) { const o = ctx.createOscillator(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); o.connect(env(vol, len, at)); o.start(t); o.stop(t + len + .05); }
  function noise(len, a, b, vol, at = 0, type = 'lowpass') { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at; s.buffer = hum; s.loop = true; f.type = type; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); s.connect(f).connect(env(vol, len, at)); s.start(t, rnd(0, .8)); s.stop(t + len + .05); }
  // Blaten: een schorre toon die trilt, door een neusklank
  function baa(pitch, len = .5, at = 0, vol = .5) { const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), am = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime + at; o.type = 'sawtooth'; o.frequency.setValueAtTime(pitch * 1.12, t); o.frequency.linearRampToValueAtTime(pitch * .88, t + len); l.frequency.value = 13; lg.gain.value = .45; am.gain.value = .55; l.connect(lg).connect(am.gain); f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 1.3; o.connect(f).connect(am).connect(env(vol, len, at)); o.start(t); l.start(t); o.stop(t + len + .05); l.stop(t + len + .05); }
  const horn = (n, at, len = .3, vol = .16) => { tone('sawtooth', note(n), note(n), len, vol, at); tone('triangle', note(n - 12), note(n - 12), len, vol, at); };
  const voice = i => i ? 270 : 370;
  const fx = {
    tel() { tone('triangle', 440, 440, .22, .7); }, start(i) { tone('triangle', 880, 880, .5, .7); baa(voice(0), .5, .1); baa(voice(1), .5, .3); },
    sprong(i) { tone('sine', i ? 190 : 240, i ? 420 : 520, .13, .3); }, land() { noise(.07, 500, 150, .35); },
    pak(i) { const n = i ? 76 : 79; tone('triangle', note(n), note(n), .08, .38); tone('triangle', note(n + 5), note(n + 5), .12, .38, .06); }, goud() { [79, 83, 86, 91].forEach((n, i) => tone('triangle', note(n), note(n), .2, .45, i * .06)); }, gouden() { [91, 86, 91].forEach((n, i) => tone('sine', note(n), note(n), .3, .3, i * .12)); },
    stoot() { noise(.14, 1600, 500, .4, 0, 'bandpass'); }, raak(i) { noise(.1, 800, 150, .8); tone('triangle', 200, 80, .14, .7); baa(voice(1 - i) * 1.15, .4, .05); }, plet(i) { tone('sine', 520, 110, .22, .6); noise(.08, 600, 200, .5); baa(voice(1 - i) * 1.3, .45, .06); },
    nat(i) { noise(.6, 2600, 350, .9); noise(.3, 900, 1800, .3, .15, 'bandpass'); baa(voice(i) * 1.25, .6, .12, .6); },
    sirene() { const o = ctx.createOscillator(), t = ctx.currentTime, v = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(230, t); for (let k = 0; k < 2; k++) { o.frequency.linearRampToValueAtTime(520, t + .7 + k * 1.4); o.frequency.linearRampToValueAtTime(260, t + 1.4 + k * 1.4); } v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(.17, t + .2); v.gain.setValueAtTime(.17, t + 2.5); v.gain.linearRampToValueAtTime(.0001, t + 2.9); o.connect(v).connect(out); o.start(t); o.stop(t + 3); },
    vloed() { noise(3, 300, 900, .5); }, eb() { noise(2, 800, 200, .3); }, laatste() { [79, 79, 84, 88].forEach((n, i) => horn(n, i * .11, .16, .18)); },
    uitslag() { [67, 71, 74, 79, 74, 79, 83].forEach((n, i) => horn(n, .3 + i * .15, .26, .18)); baa(voice(0), .6, 1.5); baa(voice(1), .6, 1.8); },
  };
  const play = (n, i) => { if (on && ctx) try { fx[n]?.(i); } catch { /* geluid mag het spel nooit stoppen */ } };
  // Een eigen, hobbelend boerendeuntje in vier maten; sneller in de laatste seconden
  const BASS = [43, 50, 47, 50, 48, 55, 52, 55, 45, 52, 48, 52, 50, 57, 54, 57], TUNE = [79, 0, 74, 76, 79, 0, 83, 0, 84, 83, 81, 0, 76, 0, 0, 0, 81, 0, 76, 78, 81, 0, 84, 0, 86, 84, 83, 81, 78, 0, 74, 0];
  function ambient(dt, s, live) {
    if (!ctx) return; const go = on && live, low = Engine.FIELDS[s.field].low; sea.gain.setTargetAtTime(go ? .05 + Math.min(.3, (low - s.water) / 900) : 0, ctx.currentTime, .2);
    if (!go || s.t < 0 || (wait -= dt) > 0) return; wait += s.t > Engine.LENGTH - Engine.GOLD ? .115 : .15; if (wait < 0) wait = .1;
    const i = beat++; if (i % 2 === 0) { const n = BASS[(i >> 1) % 16]; tone('triangle', note(n), note(n), .16, .26); } const n = TUNE[i % 32]; if (n && i % 128 >= 32) tone('square', note(n - 12), note(n - 12), .11, .055);
  }
  return { wake, play, ambient, names: Object.keys(fx), toggle() { on = !on; try { localStorage.setItem('nattevoeten.geluid', on ? 'aan' : 'uit'); } catch { /* geen opslag */ } return on; }, get on() { return on; } };
})();
