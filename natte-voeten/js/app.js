(function () {
  'use strict';
  const $ = q => document.querySelector(q), esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('nattevoeten.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nattevoeten.' + k, JSON.stringify(v)); } catch { /* werkt ook zonder opslag */ } } };
  const SKILL = { rustig: .45, vlot: .75, snel: 1 };
  let names = Spelers.load(['Speler 1', 'Speler 2'], 2), field = store.get('field', 0), rival = store.get('rival', 'vlot'); if (!Engine.FIELDS[field]) field = 0; if (!SKILL[rival]) rival = 'vlot';
  let mode = 'menu', s = null, players = [], alone = false, shoutLeft = 0, acc = 0, last = performance.now(), endAt = 0, frames = [], fps = 0, slow = 0, padCheck = 0, icon = '';
  const clock = t => { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

  function shout(text, time = 1, small = false) { const el = $('#shout'); el.textContent = text; el.className = 'shout'; void el.offsetWidth; el.className = 'shout pop' + (small ? ' small' : ''); shoutLeft = time; }
  const demo = () => { Scene.clear(); s = Engine.newGame({ field, seed: Date.now() | 0 }); s.t = -.02; };

  /* Panelen */
  const padLine = () => { const n = Input.pads().length; return n ? `${n === 1 ? '1 controller' : Math.min(2, n) + ' controllers'} gevonden` : 'Geen controller gevonden. Sluit hem aan en druk op een knop.'; };
  function sideMenu() {
    return `<p>Pluk in 2 minuten de meeste klavertjes. Gaat de sirene, dan loopt de polder onder: zorg dat je hoog staat.</p>
      <form id="setup" style="display:contents"><div class="names">${names.map((n, i) => `<div><img src="${Scene.sprite(i)}" alt=""><input data-name="${i}" value="${esc(n)}" maxlength="14" placeholder="Naam" aria-label="Naam van speler ${i + 1}">${Spelers.cross(i, n)}</div>`).join('')}</div>
      ${Spelers.chips()}
      <fieldset class="pick"><legend>Veld</legend>${Engine.FIELDS.map((f, i) => `<label><input type="radio" name="field" value="${i}"${i === field ? ' checked' : ''}>${Scene.thumb(i)}${esc(f.name)}</label>`).join('')}</fieldset>
      ${names.length < 2 ? `<fieldset class="pick"><legend>Je speelt tegen de computer</legend>${Object.keys(SKILL).map(k => `<label><input type="radio" name="rival" value="${k}"${k === rival ? ' checked' : ''}>${k[0].toUpperCase() + k.slice(1)}</label>`).join('')}</fieldset>` : ''}
      <table class="keys"><thead><tr><th></th><th>Controller</th><th>Speler 1</th><th>Speler 2</th></tr></thead><tbody><tr><th>Lopen</th><td>Stick</td><td>A en D</td><td>◀ en ▶</td></tr><tr><th>Springen</th><td>A</td><td>W</td><td>▲</td></tr><tr><th>Kopstoot</th><td>X of B</td><td>E</td><td>Enter</td></tr><tr><th>Omlaag</th><td>Stick omlaag</td><td>S</td><td>▼</td></tr></tbody></table>
      <p>Spring op de ander of geef een kopstoot, dan valt er klaver uit die trui.</p>
      <div class="spacer"></div><p class="padline" id="pads">${padLine()}</p><button type="button" class="link" data-act="test">Controllers testen</button>
      <a class="link" href="../index.html">Ander spel kiezen</a><button class="btn go">Start het spel</button></form>`;
  }
  function sideEnd() {
    const r = s.result, start = Engine.startScores(r), F = Engine.FIELDS[s.field], rec = store.get('record.' + s.field, null), first = r.winner ?? 0;
    return `<h2>${r.winner == null ? 'Gelijkspel' : `${esc(players[r.winner])} wint`}</h2><p>${r.winner == null ? `Allebei ${r.scores[0]} klavertjes in ${esc(F.name)}.` : `Met ${r.margin === 1 ? '1 klavertje' : r.margin + ' klavertjes'} meer in ${esc(F.name)}.`}</p>
      <h3>Zo begin je straks aan het darten</h3><ol class="result">${[first, 1 - first].map(i => `<li class="p${i}"><b>${esc(players[i])}</b><strong>${start[i]}</strong><span>${r.scores[i]} klavertjes</span><span>${s.wet[i]} keer nat</span></li>`).join('')}</ol>
      <p>Wie het eerst op nul staat, wint de ronde. Het darten zelf bouwen we hierna.</p>
      ${rec ? `<p><b>${s.fresh ? 'Nieuw veldrecord!' : 'Veldrecord'}</b> ${esc(rec.name)}, ${rec.score} klavertjes.</p>` : ''}<div class="spacer"></div>
      <button class="btn" data-act="again">Nog een keer</button><button class="btn quiet" data-act="next">Volgend veld</button><button class="btn quiet" data-act="menu">Spelers of veld wijzigen</button>`;
  }
  const sidePause = () => `<h2>Pauze</h2><p>Druk op Start of Escape om verder te gaan.</p><div class="spacer"></div><button class="btn" data-act="resume">Verder spelen</button><button class="btn quiet" data-act="sound">${Sound.on ? 'Geluid uit' : 'Geluid aan'}</button><button class="btn quiet" data-act="menu">Spel stoppen</button>`;
  const sideTest = () => `<h2>Controllers testen</h2><p>Druk op elke knop en beweeg de stick. Wat je indrukt, licht op.</p><div id="testing" style="display:contents"></div><div class="spacer"></div><p class="padline" id="fps"></p><button class="btn quiet" data-act="swap">Controllers omwisselen</button><button class="btn" data-act="menu">Klaar</button>`;
  function render() { document.body.className = mode === 'spel' ? '' : 'menu' + (mode === 'eind' || mode === 'pauze' ? ' done' : ''); Input.active(mode === 'spel'); $('#side').innerHTML = mode === 'spel' ? '' : { menu: sideMenu, eind: sideEnd, pauze: sidePause, test: sideTest }[mode](); if (mode !== 'spel') $('#side').scrollTop = 0; hud(true); }
  function testing() {
    const parts = [['Springen', 'jump'], ['Kopstoot', 'butt'], ['Omlaag', 'down'], ['Start', 'start']];
    $('#testing').innerHTML = Input.pads().slice(0, 2).map((p, i) => { const k = Input.parse(p), who = Input.swapped ? 1 - i : i; return `<div class="pad p${who}"><span>Speler ${who + 1}</span><div class="stick"><i style="left:${50 + k.steer * 50}%"></i></div><ul>${parts.map(([t, key]) => `<li class="${k[key] ? 'on' : ''}">${t}</li>`).join('')}</ul></div>`; }).join('') || `<p>${padLine()}</p>`;
    $('#fps').textContent = fps ? `Deze computer haalt ${fps} beelden per seconde${fps < 45 ? ', dat is aan de lage kant.' : '.'}` : '';
  }

  /* Balk onder het veld: alleen bijwerken wat verandert */
  let shownHud = {};
  function hud(fresh) {
    if (mode === 'menu' || mode === 'test' || !players.length) return;
    if (fresh) { shownHud = {}; $('#hud').innerHTML = [0, 1].map(i => `<div class="team p${i}"><span class="who">${esc(players[i])}</span><span class="count"><img src="${icon}" alt=""><span id="count${i}"></span></span></div>`).join('<div class="clock" id="clockbox"><span id="clock"></span><small id="fieldname"></small></div>'); $('#fieldname').textContent = Engine.FIELDS[s.field].name; }
    const put = (id, v) => { if (shownHud[id] !== v) { shownHud[id] = v; $('#' + id).textContent = v; } }, left = Engine.LENGTH - Math.max(0, s.t);
    put('clock', clock(left)); s.sheep.forEach((a, i) => put('count' + i, String(a.score))); const hurry = left <= Engine.GOLD; if (shownHud.hurry !== hurry) { shownHud.hurry = hurry; $('#clockbox').classList.toggle('hurry', hurry); }
  }

  /* Spel */
  function start() {
    const list = Spelers.ready(names); if (!list.length) return; names = list; Spelers.save(names); Spelers.remember(names); play();
    if (matchMedia('(pointer: fine)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function play() { Sound.wake(); alone = names.length < 2 || (T.on && !Input.pads().length); /* op een aanraakscherm is er maar één stel knoppen */ players = [names[0], alone ? 'Computer' : names[1]]; Scene.clear(); s = Engine.newGame({ field, seed: Date.now() | 0 }); s.wet = [0, 0]; acc = 0; mode = 'spel'; render(); shout('3', .9); Sound.play('tel'); }
  function pause(on) { if (on && mode === 'spel') { mode = 'pauze'; render(); } else if (!on && mode === 'pauze') { mode = 'spel'; last = performance.now(); render(); } }
  function handle(events) {
    for (const e of events) {
      Scene.event(e, s); if (mode === 'menu' || mode === 'test') { if (e.type === 'uitslag') demo(); continue; }
      Sound.play(e.type, e.i);
      if (e.type === 'tel') shout(String(e.n), .9); if (e.type === 'start') shout('Pluk!', .8);
      if (e.type === 'sirene') shout('Het water komt!', 2, true); if (e.type === 'laatste') shout('Gouden klaver: 5 punten', 2.2, true);
      if (e.type === 'nat') { s.wet[e.i]++; Input.rumble(e.i, .8, 300); } if (e.type === 'plet' || e.type === 'raak') Input.rumble(1 - e.i, 1, 260);
      if (e.type === 'uitslag') {
        s.sheep.forEach((a, i) => { const rec = store.get('record.' + s.field, null); if (a.score && !(alone && i) && (!rec || a.score > rec.score)) { store.set('record.' + s.field, { name: players[i], score: a.score }); s.fresh = true; } });
        endAt = performance.now(); $('#shout').textContent = ''; mode = 'eind'; render();
      }
    }
  }
  function advance() { const k = mode === 'spel' ? Input.read(alone) : null; handle(Engine.step(s, k ? [k[0], alone ? Engine.bot(s, 1, SKILL[rival]) : k[1]] : [Engine.bot(s, 0, .8), Engine.bot(s, 1, .8)])); }

  function frame(now) {
    requestAnimationFrame(frame); const gap = now - last, dt = Math.min(.1, gap / 1000); last = now;
    frames.push(gap); if (frames.length >= 60) { const mid = frames.sort((a, b) => a - b)[30]; fps = Math.round(1000 / mid); frames = []; slow = mid > 22 && mode === 'spel' ? slow + 1 : 0; if (slow > 1 && Scene.scale === 1) Scene.size(.62); }
    const press = Input.pressed(); if (press.start) { if (mode === 'spel') pause(true); else if (mode === 'pauze') pause(false); else if (mode === 'menu') start(); else if (mode === 'eind') play(); } else if (press.ok && mode === 'eind' && now - endAt > 2500) play();
    if (mode !== 'pauze' && mode !== 'eind') { acc += dt; for (let n = 0; acc >= Engine.STEP && n < 7; n++) { acc -= Engine.STEP; advance(); if (s.result) break; } if (acc > .1) acc = 0; }
    if (mode !== 'pauze') Scene.draw(s, dt); hud(); Sound.ambient(dt, s, mode === 'spel');
    if (shoutLeft > 0 && (shoutLeft -= dt) <= 0) $('#shout').textContent = '';
    if (mode === 'test') testing(); else if (mode === 'menu' && (padCheck -= dt) < 0) { padCheck = .4; const el = $('#pads'), text = padLine(); if (el && el.textContent !== text) el.textContent = text; }
  }

  Spelers.init({ min: 1, max: 2, get: () => names, set(list) { names = list; Spelers.save(names); render(); } });
  const acts = { again: play, resume: () => pause(false), next() { field = (field + 1) % Engine.FIELDS.length; store.set('field', field); play(); }, menu() { mode = 'menu'; $('#shout').textContent = ''; demo(); render(); }, test() { mode = 'test'; render(); }, swap() { Input.swap(); }, sound() { Sound.toggle(); render(); } };
  document.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) acts[a](); });
  document.addEventListener('submit', e => { e.preventDefault(); start(); });
  document.addEventListener('input', e => { if (e.target.dataset.name) { names[e.target.dataset.name] = e.target.value; Spelers.save(names); } if (e.target.name === 'field') { field = +e.target.value; store.set('field', field); demo(); } if (e.target.name === 'rival') { rival = e.target.value; store.set('rival', rival); } });
  document.addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP' && !/INPUT/.test(e.target.tagName)) pause(mode === 'spel'); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(true); }); // Escape sluit eerst het volledige scherm
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
  const T = Input.touch, held = new Set(), touches = () => { T.on = matchMedia('(pointer: coarse)').matches; T.steer = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); T.jump = held.has('jump'); T.butt = held.has('butt'); };
  for (const b of document.querySelectorAll('#touch button')) { b.addEventListener('pointerdown', e => { e.preventDefault(); held.add(b.dataset.t); touches(); }); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, () => { held.delete(b.dataset.t); touches(); }); } touches();

  Scene.init($('#land'), $('#play')); icon = Scene.icon(); document.fonts?.load('20px Bagel').catch(() => {});
  demo(); render(); requestAnimationFrame(frame);
  window.nattevoeten = { get state() { return s; }, get mode() { return mode; }, get fps() { return fps; }, bots(n = 60) { for (let i = 0; i < n && !s.result; i++) handle(Engine.step(s, [Engine.bot(s, 0, .9), Engine.bot(s, 1, .7)])); } };
})();
