// Luistert mee met Autodarts (Board Manager 1.x, poort 3180). Leest alleen, stuurt niets naar het bord.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BoardLink = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Autodarts: straal 1 = buitenkant dubbelring (170 mm), y omhoog. Wij: millimeters, y omlaag.
  function toDart(t) {
    const g = t.segment || {}, miss = !g.number || !g.multiplier;
    const d = { number: miss ? 0 : g.number, multiplier: miss ? 0 : g.multiplier };
    if (t.coords) { d.x = t.coords.x * 170; d.y = -t.coords.y * 170; }
    return d;
  }
  const same = (a, b) => a.number === b.number && a.multiplier === b.multiplier;

  // Vergelijkt de vorige pijlen met een nieuwe melding en zegt wat er gebeurd is.
  function diff(prev, data) {
    const now = (data.throws || []).map(toDart), events = [];
    const changed = prev.findIndex((d, i) => now[i] && !same(d, now[i]));
    if (!now.length && prev.length) events.push({ kind: 'takeout' });
    else if (changed >= 0) events.push({ kind: 'correctie', index: changed, darts: now.slice(changed) });
    else now.slice(prev.length).forEach(dart => events.push({ kind: 'pijl', dart }));
    if (data.event === 'Takeout started' && now.length) events.push({ kind: 'ophalen' });
    return { now, events };
  }

  function connect(address, { onEvent, onStatus }) {
    let ws, prev = null, stopped = false, timer, wait = 1000;
    const open = () => {
      onStatus('zoeken');
      try { ws = new WebSocket(`ws://${address}/api/events`); } catch { return onStatus('fout'); }
      ws.onopen = () => { wait = 1000; onStatus('verbonden'); };
      ws.onmessage = m => {
        let msg; try { msg = JSON.parse(m.data); } catch { return; }
        if (msg.type !== 'state' || !msg.data) return;
        onStatus(msg.data.running === false ? 'gestopt' : 'verbonden');
        if (prev === null) { // eerste melding: een enkele nieuwe pijl telt, wat er al in zat niet
          prev = msg.data.event === 'Throw detected' ? (msg.data.throws || []).slice(0, -1).map(toDart) : (msg.data.throws || []).map(toDart);
        }
        const r = diff(prev, msg.data); prev = r.now; r.events.forEach(onEvent);
      };
      ws.onclose = () => { if (stopped) return; onStatus('weg'); timer = setTimeout(open, wait); wait = Math.min(wait * 1.6, 8000); };
    };
    open();
    return { close() { stopped = true; clearTimeout(timer); ws?.close(); } };
  }

  // Adres: ?bord=... in de link, anders het laatst ingevulde adres, anders deze computer.
  function address() {
    let a; try { a = new URLSearchParams(location.search).get('bord') || localStorage.getItem('bord.adres'); } catch { /* geen opslag */ }
    return clean(a || 'localhost');
  }
  function clean(a) { a = a.trim().replace(/^\w+:\/\//, '').replace(/\/.*$/, '') || 'localhost'; return /:\d+$/.test(a) ? a : a + ':3180'; }
  function remember(a) { try { localStorage.setItem('bord.adres', a); } catch { /* geen opslag */ } }
  const TEXT = { zoeken: 'Bord zoeken', verbonden: 'Bord verbonden', gestopt: 'Bord staat stil, start de detectie in Autodarts', weg: 'Geen bord gevonden, speel met nepdarts', fout: 'Dit adres klopt niet' };
  return { diff, toDart, connect, address, clean, remember, TEXT };
});
