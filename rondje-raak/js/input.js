// Controllers en toetsenbord. Geeft per speler { steer, gas, brake, drift, use }.
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Input = factory(root); })(typeof self !== 'undefined' ? self : this, function (win) {
  'use strict';
  const KEYS = [{ left: 'KeyA', right: 'KeyD', gas: 'KeyW', brake: 'KeyS', drift: 'ShiftLeft', use: 'KeyE' }, { left: 'ArrowLeft', right: 'ArrowRight', gas: 'ArrowUp', brake: 'ArrowDown', drift: 'ShiftRight', use: 'Enter' }];
  const down = new Set(), touch = { steer: 0, drift: false, use: false, on: false }; let swapped = false, was = [], playing = false;
  if (win?.addEventListener) {
    const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'radio';
    win.addEventListener('keydown', e => { if (typing(e)) return; down.add(e.code); if (playing && /Arrow|Space|Enter/.test(e.code)) e.preventDefault(); });
    win.addEventListener('keyup', e => down.delete(e.code)); win.addEventListener('blur', () => down.clear());
  }
  
  const zone = v => Math.abs(v || 0) < .18 ? 0 : Math.sign(v) * (Math.abs(v) - .18) / .82;
  // Xbox-controllers komen in twee soorten nummering binnen: 'standard', of die van Linux zelf (xpad)
  function parse(p) {
    const on = i => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > .4); }, val = i => p.buttons[i]?.value || 0, ax = p.axes;
    if (p.mapping === 'standard') return { steer: on(14) ? -1 : on(15) ? 1 : zone(ax[0]), gas: Math.max(on(0) ? 1 : 0, val(7)), brake: Math.max(on(1) ? 1 : 0, val(6)), drift: on(5) || on(4), use: on(2) || on(3), start: on(9), ok: on(0) };
    const six = ax.length >= 6, trigger = v => Math.max(0, v || 0), pad = six ? ax[6] || 0 : 0; // onaangeraakte trekkers staan op 0 of -1
    return { steer: Math.abs(pad) > .5 ? Math.sign(pad) : zone(ax[0]), gas: Math.max(on(0) ? 1 : 0, six ? trigger(ax[5]) : 0), brake: Math.max(on(1) ? 1 : 0, six ? trigger(ax[2]) : 0), drift: on(5) || on(4), use: on(2) || on(3), start: on(7), ok: on(0) };
  }
  function pads() { try { return [...(win.navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false && p.buttons.length > 3); } catch { return []; } }
  const NONE = { steer: 0, gas: 0, brake: 0, drift: false, use: false };
  const merge = (...l) => l.reduce((a, k) => ({ steer: Math.abs(k.steer) > Math.abs(a.steer) ? k.steer : a.steer, gas: Math.max(a.gas, k.gas), brake: Math.max(a.brake, k.brake), drift: a.drift || k.drift, use: a.use || k.use }), NONE);
  const keys = i => { const k = KEYS[i], d = c => down.has(c); return { steer: (d(k.right) ? 1 : 0) - (d(k.left) ? 1 : 0), gas: d(k.gas) ? 1 : 0, brake: d(k.brake) ? 1 : 0, drift: d(k.drift), use: d(k.use) || (i === 1 && d('Slash')) }; };
  function read(alone) {
    let p = pads().slice(0, 2).map(parse); if (alone) return [merge(keys(0), keys(1), ...p, touch.on ? { steer: touch.steer, gas: 1, brake: 0, drift: touch.drift, use: touch.use } : NONE), NONE];
    if (swapped) p = [p[1] || NONE, p[0] || NONE]; return [merge(keys(0), p[0] || NONE), merge(keys(1), p[1] || NONE)];
  }
  // Net ingedrukt op een controller: voor de menu's
  function pressed() { const now = pads().map(parse), out = { start: false, ok: false }; now.forEach((k, i) => { if (k.start && !was[i]?.start) out.start = true; if (k.ok && !was[i]?.ok) out.ok = true; }); was = now; return out; }
  function rumble(i, strong, ms) { try { const l = pads(); l[swapped ? 1 - i : i]?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong }).catch(() => {}); } catch { /* niet elke controller kan trillen */ } }
  return { read, pads, parse, pressed, rumble, touch, swap() { swapped = !swapped; }, get swapped() { return swapped; }, active(v) { playing = v; down.clear(); } };
});
