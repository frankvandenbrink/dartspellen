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
  const forget = name => set('spelers', known().filter(k => low(k) !== low(name)));
  function fill(names, min) { const out = names.slice(); while (out.length < min) out.push(''); return out.map((n, i) => n.trim() ? n : 'Speler ' + (i + 1)); }
  // Wie er de vorige keer meededen, in welk spel dan ook
  const load = (fallback, min, max) => fill(get('meedoen', fallback).slice(0, max), min);
  const save = names => set('meedoen', names);
  function toggle(names, name, min, max) {
    const i = names.findIndex(n => low(n) === low(name)), out = names.slice();
    if (i >= 0) { out.splice(i, 1); return fill(out.map(n => blank(n) ? '' : n), min); }
    const free = out.findIndex(blank); if (free >= 0) out[free] = name; else if (out.length < max) out.push(name);
    return out;
  }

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

  /* Knoppen met bewaarde namen op het startscherm */
  let setup = null;
  function chips() {
    const names = setup.get(), full = names.length >= setup.max && !names.some(blank), list = known(); if (!list.length) return '';
    return `<div class="saved" role="group" aria-label="Bewaarde spelers">${list.map(n => { const on = names.some(x => low(x) === low(n)); return `<button type="button" data-speler="${esc(n)}" aria-pressed="${on}"${!on && full ? ' disabled' : ''}>${esc(n)}</button>`; }).join('')}</div>`;
  }
  doc?.addEventListener('click', e => { const b = e.target.closest('[data-speler]'); if (b && setup) setup.set(toggle(setup.get(), b.dataset.speler, setup.min, setup.max)); });
  return { init(o) { setup = o; }, chips, known, remember, forget, load, save, toggle, begin, board, finish, playing, top, result, arcade, arcadeHtml, rowsHtml, TITLE, TEAM };
});
