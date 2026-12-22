// Spelersnamen en uitslagen, gedeeld door alle spellen. Alles staat in de browser van deze computer (localStorage).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else {
    let storage = null; try { storage = root.localStorage; } catch { /* opslag geblokkeerd: spelen kan, bewaren niet */ }
    root.Spelers = factory(storage, root.document);
  }
})(typeof self !== 'undefined' ? self : this, function (storage, doc) {
  'use strict';
  const get = (k, d) => { try { return JSON.parse(storage.getItem('darts.' + k)) ?? d; } catch { return d; } };
  const set = (k, v) => { try { storage.setItem('darts.' + k, JSON.stringify(v)); return true; } catch { return false; } };
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const low = n => n.trim().toLowerCase(), blank = n => !n.trim() || /^speler \d+$/i.test(n.trim());

  /* Namen */
  const known = () => get('spelers', []);
  const spelling = n => known().find(k => low(k) === low(n)) || n.trim(); // jan en Jan zijn dezelfde speler
  function remember(names) { const list = known(); for (const n of names) if (!blank(n) && !list.some(k => low(k) === low(n))) list.push(n.trim()); set('spelers', list.sort((a, b) => a.localeCompare(b, 'nl'))); }
  const forget = name => { set('spelers', known().filter(k => low(k) !== low(name))); set('meedoen', get('meedoen', []).filter(k => low(k) !== low(name))); };
  // Wie er de vorige keer meededen, in welk spel dan ook. Er komt nooit vanzelf iemand bij.
  const load = (fallback, max) => get('meedoen', fallback).filter(n => n.trim()).slice(0, max);
  const save = names => set('meedoen', names);
  // Klik op een bewaarde naam: doet mee of doet niet meer mee. Lege vakken en 'Speler 1' maken plaats voor een echte naam.
  function toggle(names, name, max) {
    if (names.some(n => low(n) === low(name))) return names.filter(n => low(n) !== low(name));
    const out = names.filter(n => !blank(n)); return out.length < max ? [...out, name] : names;
  }
  // Wie er echt meedoen: zonder lege vakken en zonder dubbele namen
  const ready = names => names.map(n => n.trim()).filter((n, i, all) => n && all.findIndex(m => low(m) === low(n)) === i);

  /* Uitslagen: één lijst met potjes, de ranglijsten worden daaruit berekend */
  const games = () => get('potjes', []);
  // Welk potje hier bezig is, houdt elk venster zelf bij. De kopie in de opslag is om na herladen verder te kunnen.
  const now = {}, current = game => now[game] ??= get('nu.' + game, null);
  function track(game, n) { now[game] = n; set('nu.' + game, n); }
  const begin = game => track(game, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), board: false, saved: false });
  function board(game) { const n = current(game); if (n && !n.board) track(game, { ...n, board: true }); }
  function finish(game, entry) {
    const n = current(game); if (!n?.board) return null;
    const list = games(), old = list.find(p => p.id === n.id), played = { id: n.id, game, date: old?.date || new Date().toISOString(), ...entry, players: entry.players.map(p => ({ ...p, name: spelling(p.name) })) };
    const ok = set('potjes', [...list.filter(p => p.id !== n.id), played]); track(game, { ...n, saved: ok }); return ok ? n.id : null;
  }
  // Loopt het potje toch nog (pijl verbeterd of teruggedraaid), dan telt de uitslag niet meer
  function playing(game) { const n = current(game); if (!n) return; if (n.saved) set('potjes', games().filter(p => p.id !== n.id)); track(game, { ...n, saved: false }); }

  const TEAM = { zombies: 'golf', kaasalarm: 'pand' }; // samenspelen: een score per team, per niveau
  function top(game, level) {
    const list = games().filter(p => p.game === game && (!level || p.level === level)), rows = new Map();
    if (TEAM[game]) return list.map(p => ({ id: p.id, name: p.players.map(q => q.name).join(', '), value: p.points, note: p.won ? 'gewonnen' : TEAM[game] + ' ' + p.wave, date: p.date })).sort((a, b) => b.value - a.value);
    for (const p of list) for (const q of p.players) {
      const key = low(q.name), had = rows.get(key);
      if (game === 'wereldbord') { const r = had || { name: q.name, value: 0, played: 0 }; r.played++; if (q.won) { r.value++; r.id = p.id; } r.note = `van ${r.played} ${r.played === 1 ? 'potje' : 'potjes'}`; rows.set(key, r); continue; }
      if (game === 'de-piek' && p.players.length < 2) continue; // alleen kun je de boom rustig leeggooien
      const value = q.points;
      if (!had || value > had.value) rows.set(key, { id: p.id, name: q.name, value, note: q.level === 'normaal' ? '' : q.level, date: p.date });
    }
    return [...rows.values()].filter(r => r.value > 0).sort((a, b) => b.value - a.value || (a.played || 0) - (b.played || 0));
  }
  const TITLE = { wereldbord: 'Gewonnen potjes', zombies: 'Beste teams', kaasalarm: 'Beste teams', eendenjacht: 'Beste scores', 'de-piek': 'Beste scores' };
  const rowsHtml = (rows, id) => rows.map((r, i) => `<li class="${id && r.id === id ? 'fresh' : ''}"><b>${i + 1}</b><span>${esc(r.name)}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span><strong>${r.value}</strong></li>`).join('');

  // Voor het eindscherm: slaat de uitslag op en laat de ranglijst zien
  function result(game, entry) {
    const id = finish(game, entry), rows = top(game, entry.level), at = rows.findIndex(r => r.id === id);
    const line = !id && current(game)?.board ? 'Deze browser kan de uitslag niet bewaren.' : !id ? 'Alleen potjes met echte pijlen tellen mee voor de highscores.' : game === 'de-piek' && entry.players.length < 2 ? 'Speel met z’n tweeën of meer voor een plek op de lijst.' : at === 0 && game !== 'wereldbord' ? 'Nieuw record!' : '';
    return `<section class="ranglijst"><h3>${TITLE[game]}</h3>${line ? `<p${at === 0 && id ? ' class="record"' : ''}>${line}</p>` : ''}<ol>${rowsHtml(rows.slice(0, 5), id)}</ol></section>`;
  }

  // Arcadescherm naast de spelerskeuze: tien plekken, ook de lege. show = false haalt het weg.
  function arcadeHtml(game, level) {
    const rows = top(game, level).slice(0, 10), best = rows[0];
    const row = (r, i) => `<li class="${r ? '' : 'free'}" style="--i:${i}"><b>${i + 1}</b><span>${r ? esc(r.name) : 'Nog vrij'}${r?.note ? `<small>${esc(r.note)}</small>` : ''}</span><strong>${r ? r.value : 0}</strong></li>`;
    return `<h2>Highscores</h2><p class="kind">${TITLE[game]}${level ? `, niveau ${esc(level)}` : ''}</p><ol>${Array.from({ length: 10 }, (_, i) => row(rows[i], i)).join('')}</ol><p class="dare">${best ? `Wie verslaat ${esc(best.name)}?` : 'De eerste plek is nog vrij'}</p>`;
  }
  let screen = null, shown = '';
  function arcade(host, show, game, level) {
    if (!screen) { screen = doc.createElement('section'); screen.setAttribute('aria-label', 'Highscores'); doc.querySelector(host).append(screen); }
    const html = show ? arcadeHtml(game, level) : ''; screen.className = `arcade ${game}`; screen.hidden = !show;
    if (html !== shown) screen.innerHTML = shown = html; // alleen bij een andere lijst opnieuw, anders begint de animatie steeds overnieuw
  }

  /* Spelers kiezen op het startscherm: bewaarde namen, een kruisje per speler en een knop voor een nieuwe naam */
  let setup = null;
  function chips() {
    queueMicrotask(refresh);
    return `<div class="saved" role="group" aria-label="Bewaarde spelers">${known().map(n => `<button type="button" data-speler="${esc(n)}">${esc(n)}</button>`).join('')}<button type="button" class="new" data-erbij>+ Nieuwe naam</button></div><p class="tekort" aria-live="polite"></p>`;
  }
  const cross = (i, name) => `<button type="button" class="weg" data-weg="${i}" title="Doet niet mee" aria-label="${esc(name.trim() || 'Speler ' + (i + 1))} weghalen">×</button>`;
  // Knoppen bijwerken zonder het scherm opnieuw te tekenen, want er kan net iemand aan het typen zijn
  function refresh() {
    const form = doc.querySelector('#setup'); if (!form) return;
    const names = setup.get(), n = ready(names).length, full = names.filter(x => !blank(x)).length >= setup.max, short = setup.min - n;
    form.querySelectorAll('[data-speler]').forEach(b => { const on = names.some(x => low(x) === low(b.dataset.speler)); b.setAttribute('aria-pressed', on); b.disabled = !on && full; });
    form.querySelector('[data-erbij]').disabled = names.length >= setup.max;
    form.querySelector('.tekort').textContent = short > 0 ? (n ? `Kies nog ${short} speler${short > 1 ? 's' : ''}.` : known().length ? 'Klik op de namen van wie er meedoen.' : 'Voeg een naam toe om te beginnen.') : '';
    form.querySelector('button:not([type=button])').disabled = short > 0;
  }
  doc?.addEventListener('click', e => {
    const b = e.target.closest('[data-speler], [data-weg], [data-erbij]'); if (!b || !setup) return; const names = setup.get();
    if (b.dataset.speler) setup.set(toggle(names, b.dataset.speler, setup.max));
    else if (b.dataset.weg) setup.set(names.filter((_, i) => i !== +b.dataset.weg));
    else { let i = names.findIndex(n => !n.trim()); if (i < 0) { i = names.length; setup.set([...names, '']); } doc.querySelector(`[data-name="${i}"]`)?.focus(); }
  });
  doc?.addEventListener('input', e => { if (setup && e.target.dataset.name) setTimeout(refresh); }); // na het spel zelf, dat de naam eerst overneemt
  return { init(o) { setup = o; }, chips, cross, ready, known, remember, forget, load, save, toggle, begin, board, finish, playing, top, result, arcade, arcadeHtml, rowsHtml, TITLE, TEAM };
});
