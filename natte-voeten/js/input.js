// Controllers en toetsenbord. Geeft per speler { steer, jump, down, butt }.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Input = factory(root); })(typeof self !== 'undefined' ? self : this, function (win) {
  'use strict';
  const KEYS = [{ left: ['KeyA'], right: ['KeyD'], jump: ['KeyW', 'Space'], down: ['KeyS'], butt: ['KeyE', 'ShiftLeft'] }, { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'], butt: ['Enter', 'ShiftRight', 'Slash'] }];
  const down = new Set(), touch = { steer: 0, jump: false, butt: false, down: false, on: false }; let swapped = false, was = [], playing = false;
  if (win?.addEventListener) {
    const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'radio';
    win.addEventListener('keydown', e => { if (typing(e)) return; down.add(e.code); if (playing && /Arrow|Space|Enter|Slash/.test(e.code)) e.preventDefault(); });
    win.addEventListener('keyup', e => down.delete(e.code)); win.addEventListener('blur', () => down.clear());
  }
  const zone = v => Math.abs(v || 0) < .25 ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - .25) / .6);
  // Xbox-controllers komen in twee soorten nummering binnen: 'standard', of die van Linux zelf (xpad)
  function parse(p) {
    const on = i => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > .4); }, ax = p.axes, std = p.mapping === 'standard', six = ax.length >= 8;
    const px = std ? (on(15) ? 1 : 0) - (on(14) ? 1 : 0) : six && Math.abs(ax[6]) > .5 ? Math.sign(ax[6]) : 0, py = std ? on(13) : six && ax[7] > .5;
    return { steer: px || zone(ax[0]), jump: on(0) || on(3), down: !!py || (ax[1] || 0) > .65, butt: on(2) || on(1) || on(5) || on(4), start: on(std ? 9 : 7), ok: on(0) };
  }
  function pads() { try { return [...(win.navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false && p.buttons.length > 3); } catch { return []; } }
  const NONE = { steer: 0, jump: false, down: false, butt: false };
  const merge = (...l) => l.reduce((a, k) => ({ steer: Math.abs(k.steer) > Math.abs(a.steer) ? k.steer : a.steer, jump: a.jump || k.jump, down: a.down || k.down, butt: a.butt || k.butt }), NONE);
  const keys = i => { const d = n => KEYS[i][n].some(c => down.has(c)); return { steer: (d('right') ? 1 : 0) - (d('left') ? 1 : 0), jump: d('jump'), down: d('down'), butt: d('butt') }; };
  function read(alone) {
    let p = pads().slice(0, 2).map(parse); if (alone) return [merge(keys(0), keys(1), ...p, touch.on ? touch : NONE), NONE];
    if (swapped) p = [p[1] || NONE, p[0] || NONE]; return [merge(keys(0), p[0] || NONE), merge(keys(1), p[1] || NONE)];
  }
  // Net ingedrukt op een controller: voor de menu's
  function pressed() { const now = pads().map(parse), out = { start: false, ok: false }; now.forEach((k, i) => { if (k.start && !was[i]?.start) out.start = true; if (k.ok && !was[i]?.ok) out.ok = true; }); was = now; return out; }
  function rumble(i, strong, ms) { try { const l = pads(); l[swapped ? 1 - i : i]?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong }).catch(() => {}); } catch { /* niet elke controller kan trillen */ } }
  return { read, pads, parse, pressed, rumble, touch, swap() { swapped = !swapped; }, get swapped() { return swapped; }, active(v) { playing = v; down.clear(); } };
});
