// Klik op een gegooide pijl en wijs op een groot dartbord aan waar hij echt zit. Gedeeld door alle spellen.
window.Verbeter = (function () {
  'use strict';
  const { ORDER, R } = Board, box = document.createElement('dialog');
  let game = null, index = 0, dart = null, waiting = [];
  const at = (r, deg) => { const a = deg * Math.PI / 180; return [(Math.sin(a) * r).toFixed(2), (-Math.cos(a) * r).toFixed(2)]; };
  const wedge = (r1, r2, i) => `M${at(r1, i * 18 - 9)}A${r1} ${r1} 0 0 1 ${at(r1, i * 18 + 9)}L${at(r2, i * 18 + 9)}A${r2} ${r2} 0 0 0 ${at(r2, i * 18 - 9)}Z`;
  function svg() {
    const now = d => dart.number === d.number && dart.multiplier === d.multiplier ? ' now' : '';
    const rings = [[R.outer, R.tripleIn, 1], [R.tripleIn, R.tripleOut, 3], [R.tripleOut, R.doubleIn, 1], [R.doubleIn, R.doubleOut, 2]];
    const bed = (number, i) => rings.map(([a, b, multiplier]) => `<path class="${multiplier > 1 ? 'ring' : 'bed'}${i % 2 ? ' odd' : ''}${now({ number, multiplier })}" data-dart="${Board.label({ number, multiplier })}" d="${wedge(a, b, i)}"/>`).join('');
    const digit = (number, i) => { const [x, y] = at(187, i * 18); return `<text x="${x}" y="${y}">${number}</text>`; };
    return `<svg viewBox="-206 -206 412 412" role="img" aria-label="Dartbord. Klik waar de pijl zit."><circle class="rim" r="204"/>${ORDER.map((n, i) => bed(n, i) + digit(n, i)).join('')}
      <circle class="ring odd${now({ number: 25, multiplier: 1 })}" data-dart="25" r="${R.outer}"/><circle class="ring${now({ number: 25, multiplier: 2 })}" data-dart="Roos" r="${R.bull}"/></svg>`;
  }
  function open(i) {
    dart = game?.dart(i); if (!dart) return; index = i;
    box.innerHTML = `${svg()}<div class="verbeter-side"><h2>Waar zit pijl ${i + 1}?</h2><p>Nu telt <b>${Board.label(dart)}</b>. Klik op het vak waar hij echt zit.</p><output>&nbsp;</output>
      <form><label>Of typ het <input placeholder="bv. T20" autocomplete="off"></label></form><button type="button" data-dart="Mis">Naast het bord</button><button type="button" class="stay" data-close>Laat zo</button></div>`;
    box.showModal();
  }
  function choose(d) {
    const i = index; box.close();
    if (d.number !== dart.number || d.multiplier !== dart.multiplier) game.fix(i, { ...d, fixed: true });
  }
  box.className = 'verbeter';
  // Wat het bord ondertussen meldde, komt pas na de verbetering
  box.addEventListener('close', () => { const list = waiting; waiting = []; list.forEach(([e, fn]) => fn(e)); });
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) return box.close(); const t = e.target.closest('[data-dart]'); if (t) choose(Board.parse(t.dataset.dart)); });
  box.addEventListener('pointerover', e => { box.querySelector('output').textContent = e.target.closest('svg [data-dart]')?.dataset.dart || '\u00a0'; });
  box.addEventListener('submit', e => { e.preventDefault(); const f = box.querySelector('input'), d = Board.parse(f.value); if (d) choose(d); else f.classList.add('wrong'); });
  box.addEventListener('keydown', e => e.stopPropagation());
  document.addEventListener('click', e => { const b = e.target.closest('[data-fix]'); if (b) open(+b.dataset.fix); });
  document.body.append(box);
  return {
    // dart(i) geeft de pijl die er nu staat, fix(i, pijl) verwerkt de verbetering
    init(g) { game = g; },
    get open() { return box.open; },
    button: (d, i) => `<button type="button" class="fix" data-fix="${i}" title="Klopt deze pijl niet? Klik om hem te verbeteren" aria-label="Pijl ${i + 1}: ${Board.label(d)}. Verbeteren">${Board.label(d)}</button>`,
    later(e, fn) { if (box.open) waiting.push([e, fn]); return box.open; },
    // Verbetert Autodarts ook iets, dan blijft staan wat jullie zelf hebben aangewezen
    keep: (now, e) => e.darts.map((d, i) => now[e.index + i]?.fixed ? now[e.index + i] : d),
  };
})();
