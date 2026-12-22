// Maten van een echt dartbord in millimeters, met de roos op (0,0).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Board = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const R = { bull: 6.35, outer: 15.9, tripleIn: 99, tripleOut: 107, doubleIn: 162, doubleOut: 170 };

  // y loopt naar beneden, zoals op het scherm
  function segmentAt(x, y) {
    const r = Math.hypot(x, y);
    if (r <= R.bull) return { number: 25, multiplier: 2 };
    if (r <= R.outer) return { number: 25, multiplier: 1 };
    if (r > R.doubleOut) return { number: 0, multiplier: 0 };
    const deg = (Math.atan2(x, -y) * 180 / Math.PI + 360 + 9) % 360;
    const number = ORDER[Math.floor(deg / 18)];
    const multiplier = r >= R.doubleIn ? 2 : r >= R.tripleIn && r <= R.tripleOut ? 3 : 1;
    return { number, multiplier };
  }
  function pointFor({ number, multiplier }) {
    if (number === 25) return multiplier === 2 ? { x: 0, y: 0 } : { x: 0, y: -11 };
    if (!number) return { x: 0, y: 190 };
    const a = ORDER.indexOf(number) * 18 * Math.PI / 180;
    const r = multiplier === 3 ? 103 : multiplier === 2 ? 166 : 134;
    return { x: Math.sin(a) * r, y: -Math.cos(a) * r };
  }
  // Nepworp: normaal verdeelde afwijking rond het mikpunt, spread in mm
  function scatter(p, spread, rng = Math.random) {
    if (!spread) return p;
    const u = Math.sqrt(-2 * Math.log(1 - rng())), v = 2 * Math.PI * rng();
    return { x: p.x + spread * u * Math.cos(v), y: p.y + spread * u * Math.sin(v) };
  }
  function parse(text) {
    const t = text.trim().toLowerCase();
    if (['mis', '0'].includes(t)) return { number: 0, multiplier: 0 };
    if (['roos', 'bull', '50', 'd25'].includes(t)) return { number: 25, multiplier: 2 };
    if (t === '25') return { number: 25, multiplier: 1 };
    const m = t.match(/^([sdt]?)\s*(\d{1,2})$/);
    if (!m || +m[2] < 1 || +m[2] > 20) return null;
    return { number: +m[2], multiplier: { '': 1, s: 1, d: 2, t: 3 }[m[1]] };
  }
  const label = d => d.number === 25 ? (d.multiplier === 2 ? 'Roos' : '25') : !d.number ? 'Mis' : ['', '', 'D', 'T'][d.multiplier] + d.number;
  return { ORDER, R, segmentAt, pointFor, scatter, parse, label };
});
