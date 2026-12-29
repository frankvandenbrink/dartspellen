(function () {
  'use strict';
  const $ = q => document.querySelector(q), esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rondjeraak.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rondjeraak.' + k, JSON.stringify(v)); } catch { /* werkt ook zonder opslag */ } } };
  const SKILL = { rustig: .78, vlot: .9, snel: 1 };
  let names = Spelers.load(['Speler 1', 'Speler 2'], 2), track = store.get('track', 0), rival = store.get('rival', 'vlot'); if (!Engine.TRACKS[track]) track = 0;
  let mode = 'menu', s = null, players = [], alone = false, shoutLeft = 0, acc = 0, last = performance.now(), endAt = 0, frames = [], fps = 0, slow = 0, padCheck = 0, padText = '', saidPads = '';
  const secs = t => t.toFixed(1).replace('.', ','), clock = t => { t = Math.max(0, t); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };

  function shout(text, time = 1, small = false) { const el = $('#shout'); el.textContent = text; el.className = 'shout'; void el.offsetWidth; el.className = 'shout pop' + (small ? ' small' : ''); shoutLeft = time; }
  const demo = () => { Scene.clear(); s = Engine.newRace({ track, laps: 99, seed: Date.now() | 0 }); s.t = -.02; };

  /* Panelen */
  const padLine = () => { const n = Input.pads().length; return n ? `${n === 1 ? '1 controller' : Math.min(2, n) + ' controllers'} gevonden` : 'Geen controller gevonden. Sluit hem aan en druk op een knop.'; };
  function sideMenu() {
    return `<p>Race met klompen over de bartafel. Straks bepaalt de uitslag met hoeveel punten je aan het darten begint.</p>
      <form id="setup" style="display:contents"><div class="names">${names.map((n, i) => `<div><img src="${Scene.sprite(i)}" alt=""><input data-name="${i}" value="${esc(n)}" maxlength="14" placeholder="Naam" aria-label="Naam van speler ${i + 1}">${Spelers.cross(i, n)}</div>`).join('')}</div>
      ${Spelers.chips()}
      <fieldset class="pick"><legend>Baan</legend>${Engine.TRACKS.map((t, i) => `<label><input type="radio" name="track" value="${i}"${i === track ? ' checked' : ''}>${Scene.thumb(i)}${esc(t.name)}</label>`).join('')}</fieldset>
      ${names.length < 2 ? `<fieldset class="pick"><legend>Je rijdt tegen de computer</legend>${Object.keys(SKILL).map(k => `<label><input type="radio" name="rival" value="${k}"${k === rival ? ' checked' : ''}>${k[0].toUpperCase() + k.slice(1)}</label>`).join('')}</fieldset>` : ''}
      <table class="keys"><thead><tr><th></th><th>Controller</th><th>Speler 1</th><th>Speler 2</th></tr></thead><tbody><tr><th>Sturen</th><td>Stick</td><td>A en D</td><td>◀ en ▶</td></tr><tr><th>Gas</th><td>A of RT</td><td>W</td><td>▲</td></tr><tr><th>Rem</th><td>B of LT</td><td>S</td><td>▼</td></tr><tr><th>Drift</th><td>RB</td><td>Shift links</td><td>Shift rechts</td></tr><tr><th>Gooien</th><td>X</td><td>E</td><td>Enter</td></tr></tbody></table>
      <div class="spacer"></div><p class="padline" id="pads">${padLine()}</p><button type="button" class="link" data-act="test">Controllers testen</button>
      <a class="link" href="../index.html">Ander spel kiezen</a><button class="btn go">Start de race</button></form>`;
  }
  function sideEnd() {
    const r = s.result, start = Engine.startScores(r), T = Engine.TRACKS[s.track], rec = store.get('record.' + s.track, null);
    return `<h2>${esc(players[r.winner])} wint</h2><p>${r.margin < .05 ? 'Met een neuslengte.' : `Met ${secs(r.margin)} seconden voorsprong op ${esc(T.name)}.`}</p>
      <h3>Zo begin je straks aan het darten</h3><ol class="result">${[r.winner, 1 - r.winner].map(i => `<li class="p${i}"><b>${esc(players[i])}</b><strong>${start[i]}</strong><span>${s.cars[i].finish == null ? 'Niet op tijd binnen' : `Tijd ${clock(r.times[i])}`}</span><span>${s.cars[i].best ? `beste ronde ${secs(s.cars[i].best)}` : ''}</span></li>`).join('')}</ol>
      <p>Wie het eerst op nul staat, wint de ronde. Het darten zelf bouwen we hierna.</p>
      ${rec ? `<p><b>${s.fresh ? 'Nieuw baanrecord!' : 'Baanrecord'}</b> ${esc(rec.name)}, ${secs(rec.time)} seconden per ronde.</p>` : ''}<div class="spacer"></div>
      <button class="btn" data-act="again">Nog een race</button><button class="btn quiet" data-act="next">Volgende baan</button><button class="btn quiet" data-act="menu">Spelers of baan wijzigen</button>`;
  }
  const sidePause = () => `<h2>Pauze</h2><p>Druk op Start of Escape om verder te gaan.</p><div class="spacer"></div><button class="btn" data-act="resume">Verder racen</button><button class="btn quiet" data-act="sound">${Sound.on ? 'Geluid uit' : 'Geluid aan'}</button><button class="btn quiet" data-act="menu">Race stoppen</button>`;
  const sideTest = () => `<h2>Controllers testen</h2><p>Druk op elke knop en beweeg de stick. Wat je indrukt, licht op.</p><div id="testing" style="display:contents"></div><div class="spacer"></div><p class="padline" id="fps"></p><button class="btn quiet" data-act="swap">Controllers omwisselen</button><button class="btn" data-act="menu">Klaar</button>`;
  function render() { document.body.className = mode === 'race' ? '' : 'menu' + (mode === 'eind' || mode === 'pauze' ? ' done' : ''); Input.active(mode === 'race'); $('#side').innerHTML = mode === 'race' ? '' : { menu: sideMenu, eind: sideEnd, pauze: sidePause, test: sideTest }[mode](); if (mode !== 'race') $('#side').scrollTop = 0; hud(true); }
  function testing() {
    const l = Input.pads().slice(0, 2), names2 = [['A', 'gas'], ['B', 'brake'], ['RB', 'drift'], ['X', 'use'], ['Start', 'start']];
    $('#testing').innerHTML = (l.length ? l : []).map((p, i) => { const k = Input.parse(p), who = Input.swapped ? 1 - i : i; return `<div class="pad p${who}"><span>Speler ${who + 1}</span><div class="stick"><i style="left:${50 + k.steer * 50}%"></i></div><ul>${names2.map(([t, key]) => `<li class="${k[key] ? 'on' : ''}">${t}</li>`).join('')}</ul></div>`; }).join('') || `<p>${padLine()}</p>`;
    $('#fps').textContent = fps ? `Deze computer haalt ${fps} beelden per seconde${fps < 45 ? ', dat is aan de lage kant.' : '.'}` : '';
  }

  /* Balk onder de baan: alleen bijwerken wat verandert */
  let shownHud = {}; const icons = {};
  function hud(fresh) {
    if (mode === 'menu' || mode === 'test' || !players.length) return;
    if (fresh) { shownHud = {}; $('#hud').innerHTML = [0, 1].map(i => `<div class="racer p${i}"><div class="slot" id="slot${i}"></div><span class="who">${esc(players[i])}</span><span class="lap" id="lap${i}"></span></div>`).join('<div class="clock"><span id="clock"></span><small id="trackname"></small></div>'); $('#trackname').textContent = Engine.TRACKS[s.track].name; }
    const put = (id, v, html) => { if (shownHud[id] !== v) { shownHud[id] = v; $('#' + id)[html ? 'innerHTML' : 'textContent'] = v; } };
    put('clock', clock(s.t)); s.cars.forEach((c, i) => { put('lap' + i, `<small>ronde</small> ${Engine.lap(s, i)}/${s.laps}`, true); put('slot' + i, c.item ? `<img src="${icons[c.item]}" alt="${c.item}">` : '', true); });
  }

  /* Race */
  function start() {
    const list = Spelers.ready(names); if (!list.length) return; names = list; Spelers.save(names); Spelers.remember(names); race();
    if (matchMedia('(pointer: fine)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  }
  function race() { Sound.wake(); alone = names.length < 2 || (T.on && !Input.pads().length); /* op een aanraakscherm is er maar één stuur */ players = [names[0], alone ? 'Computer' : names[1]]; Scene.clear(); s = Engine.newRace({ track, seed: Date.now() | 0 }); acc = 0; mode = 'race'; render(); shout('3', .9); Sound.play('tel'); }
  function pause(on) { if (on && mode === 'race') { mode = 'pauze'; render(); } else if (!on && mode === 'pauze') { mode = 'race'; last = performance.now(); render(); } }
  function handle(events) {
    for (const e of events) {
      Scene.event(e, s); if (mode === 'menu' || mode === 'test') continue;
      if (e.type === 'tel') { shout(String(e.n), .9); Sound.play('tel'); }
      else if (e.type === 'start') { shout('Los!', .8); Sound.play('start'); }
      else if (e.type === 'gebruik') Sound.play(e.item === 'turbo' ? 'turbo' : e.item);
      else if (e.type === 'bots') { Sound.play(e.glas ? 'glas' : 'bots'); Input.rumble(e.i, .4, 90); }
      else Sound.play(e.type);
      if (e.type === 'tol') Input.rumble(e.i, 1, 380);
      if (e.type === 'finish' && e.first) shout(`${players[e.i]} is binnen`, 2.4, true);
      if (e.type === 'uitslag') {
        s.cars.forEach((c, i) => { const rec = store.get('record.' + s.track, null); if (c.best && !(alone && i) && (!rec || c.best < rec.time)) { store.set('record.' + s.track, { name: players[i], time: c.best }); s.fresh = true; } });
        endAt = performance.now(); mode = 'eind'; render();
      }
    }
  }
  function advance() { const k = mode === 'race' ? Input.read(alone) : null; handle(Engine.step(s, k ? [k[0], alone ? Engine.bot(s, 1, SKILL[rival]) : k[1]] : [Engine.bot(s, 0, .97), Engine.bot(s, 1, .93)])); }

  function frame(now) {
    requestAnimationFrame(frame); const gap = now - last, dt = Math.min(.1, gap / 1000); last = now;
    frames.push(gap); if (frames.length >= 60) { const mid = frames.sort((a, b) => a - b)[30]; fps = Math.round(1000 / mid); frames = []; slow = mid > 22 && mode === 'race' ? slow + 1 : 0; if (slow > 1 && Scene.scale === 1) Scene.size(.62); }
    const press = Input.pressed(); if (press.start) { if (mode === 'race') pause(true); else if (mode === 'pauze') pause(false); else if (mode === 'menu') start(); else if (mode === 'eind') race(); } else if (press.ok && mode === 'eind' && now - endAt > 2500) race();
    if (mode !== 'pauze' && mode !== 'eind') { acc += dt; for (let n = 0; acc >= Engine.STEP && n < 7; n++) { acc -= Engine.STEP; advance(); if (s.result) break; } if (acc > .1) acc = 0; }
    if (mode !== 'pauze') Scene.draw(s, dt); hud(); Sound.ambient(dt, s, mode === 'race');
    if (shoutLeft > 0 && (shoutLeft -= dt) <= 0) $('#shout').textContent = '';
    if (mode === 'test') testing(); else if (mode === 'menu' && (padCheck -= dt) < 0) { padCheck = .4; const el = $('#pads'), text = padLine(); if (el && el.textContent !== text) el.textContent = text; }
  }

  Spelers.init({ min: 1, max: 2, get: () => names, set(list) { names = list; Spelers.save(names); render(); } });
  const acts = { again: race, resume: () => pause(false), next() { track = (track + 1) % Engine.TRACKS.length; store.set('track', track); race(); }, menu() { mode = 'menu'; $('#shout').textContent = ''; demo(); render(); }, test() { mode = 'test'; render(); }, swap() { Input.swap(); }, sound() { Sound.toggle(); render(); } };
  document.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) acts[a](); });
  document.addEventListener('submit', e => { e.preventDefault(); start(); });
  document.addEventListener('input', e => { if (e.target.dataset.name) { names[e.target.dataset.name] = e.target.value; Spelers.save(names); } if (e.target.name === 'track') { track = +e.target.value; store.set('track', track); demo(); } if (e.target.name === 'rival') { rival = e.target.value; store.set('rival', rival); } });
  document.addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP' && !/INPUT/.test(e.target.tagName)) pause(mode === 'race'); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(true); }); // Escape sluit eerst het volledige scherm
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
  const T = Input.touch, held = new Set(), touches = () => { T.on = matchMedia('(pointer: coarse)').matches; T.steer = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); T.drift = held.has('drift'); T.use = held.has('use'); };
  for (const b of document.querySelectorAll('#touch button')) { b.addEventListener('pointerdown', e => { e.preventDefault(); held.add(b.dataset.t); touches(); }); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, () => { held.delete(b.dataset.t); touches(); }); } touches();

  Scene.init($('#table'), $('#race')); for (const k of ['turbo', 'plas', 'bal']) icons[k] = Scene.icon(k);
  document.fonts?.load('20px Shrikhand').then(() => { Scene.repaint(); }).catch(() => {});
  demo(); render(); requestAnimationFrame(frame);
  window.rondjeraak = { get state() { return s; }, get mode() { return mode; }, get fps() { return fps; }, start, race, bots(n = 60) { for (let i = 0; i < n && !s.result; i++) handle(Engine.step(s, [Engine.bot(s, 0, .95), Engine.bot(s, 1, .85)])); } };
})();
