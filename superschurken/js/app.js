(function () {
  'use strict';
  const $ = q => document.querySelector(q), esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('schurken.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('schurken.' + k, JSON.stringify(v)); } catch { /* werkt ook zonder opslag */ } } };
  const SPREADS = [['Precies raak', 0], ['Geoefende hand', 14], ['Gemiddelde hand', 28], ['Losse pols', 45]];
  const LEVELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
  const ABOUT = { makkelijk: 'Een pijl in het vak ernaast telt ook als treffer.', normaal: 'Alleen een pijl in het goede vak telt.', moeilijk: 'Ze zijn veel sneller. Een helikopter is er in 20 seconden.' };
  let names = store.get('names', ['Speler 1', 'Speler 2']), level = store.get('level', 'normaal'), spread = store.get('spread', 14), best = store.get('best', {});
  let s = null, paused = false, shoutTimer = 0, last = performance.now(), villain = null;

  function shout(big, small = '', secs = 2.6) { $('#shout').innerHTML = esc(big) + (small ? `<small>${esc(small)}</small>` : ''); shoutTimer = secs; }

  const pick = l => l[Math.floor(Math.random() * l.length)];
  const says = (type, kind) => { villain = { type, text: pick(Art.VILLAINS[type][kind]) }; };
  const villainBox = () => { const v = Art.VILLAINS[villain.type]; return `<div class="villain">${v.face}<div><b>${v.name}</b><span>${villain.text}</span></div></div>`; };
  const Name = p => p.name[0].toUpperCase() + p.name.slice(1);

  function sideSetup() {
    return `<h1 class="title">Super&shy;schurken</h1><div class="gang">${Object.values(Art.VILLAINS).map(v => v.face).join('')}</div><p>Vier schurken stelen Europa leeg. Gooi als team op het nummer van het gebouw waar ze op afgaan. Ze vliegen altijd door.</p>
      <form id="setup" style="display:contents"><div class="names">${names.map((n, i) => `<input data-name="${i}" value="${esc(n)}" maxlength="14" aria-label="Naam van speler ${i + 1}">`).join('')}</div>
      <div class="row"><button type="button" class="btn quiet" data-act="add"${names.length > 5 ? ' disabled' : ''}>Speler erbij</button><button type="button" class="btn quiet" data-act="remove"${names.length < 2 ? ' disabled' : ''}>Speler eraf</button></div>
      <fieldset class="levels"><legend>Moeilijkheid</legend>${Object.entries(LEVELS).map(([v, t]) => `<label><input type="radio" name="level" value="${v}"${v === level ? ' checked' : ''}>${t}</label>`).join('')}</fieldset>
      <p>${ABOUT[level]}</p><div class="spacer"></div>${linkForm()}
      <p>Gestolen? Raak het nummer en het komt terug. Een dubbel raakt er twee, een triple drie.</p>
      <button class="btn go">Bescherm Europa</button></form>`;
  }
  const list = () => s.players.length < 2 ? '' : `<ol class="board-list">${s.players.map((p, i) => `<li class="${i === s.turn ? 'now' : ''}"><span>${esc(p.name)}</span><span>${i === s.turn ? 'gooit' : i === (s.turn + 1) % s.players.length ? 'staat klaar' : ''}</span></li>`).join('')}</ol>`;
  function sideEnd() {
    const won = s.result === 'gewonnen';
    return `<h1>${won ? 'Europa is gered' : 'Europa is leeg'}</h1><p>${won ? `Alle ${Engine.WAVES.length} golven afgeslagen. Er staan nog ${20 - Engine.lost(s)} van de 20 gebouwen.` : `De schurken hadden ${Engine.lost(s)} gebouwen te pakken in golf ${s.wave} van ${Engine.WAVES.length}.`}</p>${villainBox()}
      <div class="facts"><div><span>Teamscore</span><b>${s.points}</b></div><div><span>Record</span><b>${best[s.difficulty] || 0}</b></div><div><span>Neergehaald</span><b>${s.downed}</b></div><div><span>Teruggehaald</span><b>${s.rescued}</b></div></div><div class="spacer"></div>
      <button class="btn" data-act="again">Nog een keer</button><button class="btn quiet" data-act="stop">Spelers of niveau wijzigen</button>`;
  }
  function sidePlay() {
    const wait = s.phase === 'ophalen', next = esc(s.players[(s.turn + 1) % s.players.length].name);
    return `<h2>${esc(s.players[s.turn].name)}</h2>
      <ol class="darts" aria-label="Pijlen van deze beurt">${[0, 1, 2].map(i => s.darts[i] ? `<li class="used">${Board.label(s.darts[i])}</li>` : '<li></li>').join('')}</ol>
      <button class="btn" data-act="next"${wait ? '' : ' disabled'}>${wait ? `Pijlen gepakt, ${next} gooit` : 'Gooi drie pijlen'}</button>
      <p>${paused ? 'Pauze. Alles staat stil.' : wait ? 'Haal snel je pijlen, ze vliegen door!' : 'Geel wordt aangevallen, rood is bijna te laat. Groen kun je terughalen.'}</p>
      <div class="facts"><div><span>Golf</span><b>${s.wave}<i> van ${Engine.WAVES.length}</i></b></div><div class="${Engine.limit(s) - Engine.lost(s) < 3 ? 'low' : ''}"><span>Gestolen</span><b>${Engine.lost(s)}<i> van ${Engine.limit(s)}</i></b></div><div><span>Teamscore</span><b>${s.points}</b></div></div>
      ${s.players.length < 5 ? villainBox() : ''}${list()}<div class="spacer"></div>
      <div class="row"><button class="btn quiet" data-act="pause">${paused ? 'Verder' : 'Pauze'}</button><button class="btn quiet" data-act="sound">${Sound.on ? 'Geluid uit' : 'Geluid aan'}</button><button class="btn quiet" data-act="stop">Stoppen</button></div>
      ${linkLine()}<div class="practice"><label>Nepworp <select id="spread">${SPREADS.map(([t, v]) => `<option value="${v}"${v === spread ? ' selected' : ''}>${t}</option>`).join('')}</select></label><form id="type"><input placeholder="bv. T20" aria-label="Worp intypen, bijvoorbeeld T20" autocomplete="off"></form></div>`;
  }
  const render = () => { $('#side').innerHTML = !s ? sideSetup() : s.result ? sideEnd() : sidePlay(); };

  function handle(events) {
    if (!events?.length) return;
    let side = false;
    for (const e of events) {
      Scene.event(e);
      if (e.kind === 'neer') { Sound.play('neer'); says(e.vehicle.type, 'hit'); if (e.close) { Sound.play('netoptijd'); shout('Net op tijd!', 'Dubbele punten voor het team.', 1.8); } side = true; }
      if (e.kind === 'geraakt') Sound.play('raak');
      if (e.kind === 'leeg' || e.kind === 'mis') Sound.play('leeg');
      if (e.kind === 'terug') { Sound.play('terug'); shout('Terug!', `${Name(e.site)} staat weer in ${e.site.place}.`, 2.4); side = true; }
      if (e.kind === 'afweer') { Sound.play('afweer'); shout(e.roos ? 'Roos!' : 'Afweer!', e.roos ? 'Alles in de lucht is geraakt.' : 'Alles wat dichtbij was is geraakt.'); }
      if (e.kind === 'verschijnt') { Sound.play('verschijnt', e.vehicle.type); if (e.vehicle.type === 'zuiger') { villain = { type: 'zuiger', text: 'Even stofzuigen. Voeten omhoog, Europa!' }; shout('Het geheime wapen', 'De Reuzenzuiger heeft zes treffers nodig en pakt drie gebouwen tegelijk.', 5); side = true; } }
      if (e.kind === 'gestolen') { Sound.play('gestolen', e.vehicle.type); says(e.vehicle.type, 'steal'); if (e.sites.length) shout('Gestolen!', e.sites.length > 1 ? `${e.sites.length} gebouwen tegelijk opgezogen.` : `${Name(e.sites[0])} is weg uit ${e.sites[0].place}.`, 3); side = true; }
      if (e.kind === 'golf') { Sound.play('golf'); shout('Golf ' + e.wave, e.wave === Engine.WAVES.length ? 'De laatste. Oma Orkaan komt eraan.' : 'Ze worden sneller.', 3.5); side = true; }
    }
    if (s.result && !s.saved) { s.saved = true; Sound.play(s.result); $('#shout').innerHTML = ''; if (s.points > (best[s.difficulty] || 0)) { best[s.difficulty] = s.points; store.set('best', best); } side = true; }
    if (side) render();
  }
  // Hier komt elke pijl binnen: van een klik, van het toetsenbord en later van Autodarts.
  function receiveDart(dart) {
    if (!s || paused) return false;
    const ev = Engine.throwDart(s, dart); if (!ev) return false;
    Sound.play('worp'); handle(ev); render(); return true;
  }
  // Pijlen uit het bord: de volgende mag
  function takeout() { if (s && !s.result && s.phase === 'ophalen') { const ev = Engine.nextPlayer(s); Sound.play('beurt'); handle(ev); render(); } }
  function start() { Sound.wake(); if (status === 'verbonden' && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); Scene.clear(); villain = { type: 'zeppelin', text: 'Ik zoek nog iets moois voor in de achtertuin.' }; s = Engine.newGame(names.map((n, i) => n.trim() || 'Speler ' + (i + 1)), level); paused = false; shout('Golf 1', 'Daar komen ze. Bescherm de gebouwen!', 3.5); Sound.play('golf'); render(); }

  /* Verbinding met het echte bord */
  let status = 'zoeken', link = null, address = BoardLink.address();
  const linkLine = () => `<p class="link-status" data-link="${status}">${BoardLink.TEXT[status]}</p>`;
  const linkForm = () => `<a class="other-game" href="../index.html">Ander spel kiezen</a>${linkLine()}<label class="link-address">Adres van het bord <input id="address" value="${esc(address)}" spellcheck="false" autocomplete="off"></label>`;
  function connectBoard() {
    link?.close();
    link = BoardLink.connect(address, { onEvent: onBoard, onStatus(x) { status = x; document.querySelectorAll('.link-status').forEach(n => { n.dataset.link = x; n.textContent = BoardLink.TEXT[x]; }); } });
  }
  function onBoard(e) {
    if (!s || s.result || paused) return;
    if (e.kind === 'pijl') receiveDart(e.dart);
    // Ook met minder dan drie herkende pijlen (afketser) is de beurt voorbij zodra ze eruit gaan
    if ((e.kind === 'ophalen' || e.kind === 'takeout') && s.darts.length) { s.phase = 'ophalen'; render(); }
    if (e.kind === 'takeout') takeout();
  }

  const act = {
    next: takeout, again: start,
    pause() { paused = !paused; render(); }, sound() { Sound.toggle(); render(); },
    stop() { if (s.result || confirm('Dit potje stoppen?')) { s = null; $('#shout').innerHTML = ''; Scene.clear(); render(); } },
    add() { names.push('Speler ' + (names.length + 1)); store.set('names', names); render(); }, remove() { names.pop(); store.set('names', names); render(); },
  };
  $('#map').addEventListener('click', e => { const t = s && Scene.siteAt(e.clientX, e.clientY, s.sites); if (!t) return; const p = Board.scatter(Board.pointFor({ number: t.number, multiplier: 1 }), spread); receiveDart(Board.segmentAt(p.x, p.y)); });
  $('#side').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](); });
  $('#side').addEventListener('input', e => {
    if (e.target.dataset.name) { names[e.target.dataset.name] = e.target.value; store.set('names', names); }
    if (e.target.name === 'level') { level = e.target.value; store.set('level', level); render(); $(`[value="${level}"]`).focus(); }
    if (e.target.id === 'spread') { spread = +e.target.value; store.set('spread', spread); }
  });
  $('#side').addEventListener('submit', e => {
    e.preventDefault(); if (e.target.id === 'setup') return start();
    const input = e.target.querySelector('input'), d = Board.parse(input.value);
    if (!d || !receiveDart(d)) return input.classList.add('wrong'); $('#type input')?.focus();
  });
  $('#side').addEventListener('change', e => { if (e.target.id === 'address') { address = e.target.value = BoardLink.clean(e.target.value); BoardLink.remember(address); connectBoard(); } });
  document.addEventListener('keydown', e => { if (e.target.closest('input, select, button')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); takeout(); } });

  function step(dt) {
    if (s && !paused) handle(Engine.tick(s, dt));
    Sound.ambient(dt, s && !paused && !s.result ? s.vehicles.map(v => v.dist) : null);
    if (shoutTimer > 0 && (shoutTimer -= dt) <= 0) $('#shout').innerHTML = '';
  }
  function frame(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; step(dt); Scene.draw(s, dt, !paused); requestAnimationFrame(frame); }
  Scene.init($('#map')); render(); document.fonts.load('900 40px Archivo').finally(() => requestAnimationFrame(frame));
  connectBoard();
  window.schurken = { receiveDart, takeout, step, get state() { return s; } };
})();
