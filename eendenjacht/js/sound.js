// Alle geluiden worden ter plekke gemaakt, er zijn geen geluidsbestanden nodig.
(function () {
  'use strict';
  let ac, out, noise, on = true; try { on = localStorage.getItem('eendenjacht.geluid') !== 'uit'; } catch { /* geen opslag */ }
  function wake() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const vol = ac.createGain(); vol.gain.value = 1.3; out.connect(vol).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
  }
  // Toon van f1 naar f2, begint na `at` seconden
  function tone(at, len, f1, f2 = f1, { type = 'square', vol = .15, filter = 0, q = 1 } = {}) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setValueAtTime(vol, t + len * .6); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    let n = o; if (filter) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = filter; b.Q.value = q; n = o.connect(b); } n.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
  }
  function hiss(at, len, f1, f2, vol = .3, type = 'lowpass') {
    const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f1, t); b.frequency.exponentialRampToValueAtTime(f2, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len);
  }
  const tune = (notes, step, opt) => notes.forEach((n, i) => n && tone(i * step, step * .85, 440 * 2 ** ((n - 69) / 12), undefined, opt));
  const quack = (at, p = 1, vol = .5) => { tone(at, .13, 330 * p, 210 * p, { type: 'sawtooth', vol, filter: 1150 * p, q: 3 }); tone(at, .13, 334 * p, 205 * p, { type: 'square', vol: vol * .5, filter: 2300 * p, q: 5 }); };
  const S = {
    schot() { hiss(0, .42, 5200, 180, .9); tone(0, .2, 150, 38, { type: 'sine', vol: .8 }); hiss(.12, .5, 900, 120, .18); },
    herladen() { hiss(0, .04, 3200, 2200, .3, 'bandpass'); hiss(.13, .05, 2200, 1500, .35, 'bandpass'); },
    kwaak(p = 1) { quack(0, p); quack(.17, p * .96); quack(.32, p * .92, .35); },
    fladder() { for (let i = 0; i < 9; i++) hiss(i * .075, .05, 900, 350, .28, 'bandpass'); },
    raak() { quack(.08, 1.5, .55); tone(.45, .75, 1500, 260, { type: 'triangle', vol: .22 }); },
    plons() { hiss(0, .4, 1800, 300, .5); tone(0, .16, 260, 70, { type: 'sine', vol: .4 }); },
    goud() { tune([84, 88, 91, 96], .07, { vol: .1 }); },
    spring() { tone(0, .07, 1200, 1800, { vol: .06 }); },
    ontsnapt() { quack(0, 1.15, .3); quack(.14, 1.25, .25); quack(.27, 1.35, .2); },
    lach() { for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const f = 620 - i * 45; tone(r * .85 + i * .14, .1, f, f * .72, { vol: .16 }); tone(r * .85 + i * .14, .1, f * .5, f * .36, { type: 'triangle', vol: .2 }); } },
    trots() { tone(0, .1, 340, 190, { type: 'sawtooth', vol: .4, filter: 800, q: 1.5 }); hiss(0, .08, 1500, 500, .25); tone(.22, .12, 380, 200, { type: 'sawtooth', vol: .45, filter: 850, q: 1.5 }); hiss(.22, .09, 1500, 500, .25); },
    beurt() { tune([67, 0, 67, 72, 0, 76, 74, 72, 79], .13, { vol: .1 }); tune([48, 0, 55, 48, 0, 55, 50, 55, 48], .13, { type: 'triangle', vol: .22 }); },
    perfect() { tune([72, 76, 79, 84, 0, 79, 84, 88], .095, { vol: .13 }); tune([48, 52, 55, 60, 0, 55, 60, 64], .095, { type: 'triangle', vol: .25 }); },
    uitslag() { tune([67, 67, 67, 72, 0, 76, 74, 72, 74, 76, 0, 79, 0, 84, 84], .14, { vol: .12 }); tune([48, 0, 55, 48, 0, 55, 53, 52, 50, 48, 0, 55, 0, 60, 48], .14, { type: 'triangle', vol: .25 }); },
  };
  window.Sound = { wake, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('eendenjacht.geluid', on ? 'aan' : 'uit'); } catch { /* geen opslag */ } }, names: Object.keys(S), play(name, a) { if (!on || !ac) return; try { S[name](a); } catch { /* geluid mag het spel nooit stoppen */ } } };
})();
