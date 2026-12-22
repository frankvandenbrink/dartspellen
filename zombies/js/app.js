(function () {
  'use strict';
  const $ = q => document.querySelector(q), esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('zombies.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('zombies.' + k, JSON.stringify(v)); } catch { /* werkt ook zonder opslag */ } } };
  const SPREADS = [['Precies raak', 0], ['Geoefende hand', 14], ['Gemiddelde hand', 28], ['Losse pols', 45]];
  const LEVELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
  const ABOUT = { makkelijk: 'Een pijl in het vak ernaast telt ook als treffer.', normaal: 'Alleen een pijl in het goede vak telt.', moeilijk: 'Ze lopen veel sneller. Een renner is in 16 seconden bij het huis.' };
  let names = Spelers.load(store.get('names', ['Speler 1', 'Speler 2']), 1, 6), level = store.get('level', 'normaal'), spread = store.get('spread', 14);
  let s = null, paused = false, shoutTimer = 0, last = performance.now(), nextGroan = 4;

  function shout(big, small = '', secs = 2.6) { $('#shout').innerHTML = esc(big) + (small ? `<small>${esc(small)}</small>` : ''); shoutTimer = secs; }

  function sideSetup() {
    return `<h1 class="title">Zombies op het bord</h1><p>De doden lopen op jullie huis af. Gooi op hun nummer voordat ze binnen zijn. Jullie zijn één team: om de beurt drie pijlen, samen vijf levens. Ze lopen altijd door, ook als je je pijlen haalt.</p>
      <form id="setup" style="display:contents"><div class="names">${names.map((n, i) => `<input data-name="${i}" value="${esc(n)}" maxlength="14" aria-label="Naam van speler ${i + 1}">`).join('')}</div>
      ${Spelers.chips()}<div class="row"><button type="button" class="btn quiet" data-act="add"${names.length > 5 ? ' disabled' : ''}>Speler erbij</button><button type="button" class="btn quiet" data-act="remove"${names.length < 2 ? ' disabled' : ''}>Speler eraf</button></div>
      <fieldset class="levels"><legend>Moeilijkheid</legend>${Object.entries(LEVELS).map(([v, t]) => `<label><input type="radio" name="level" value="${v}"${v === level ? ' checked' : ''}>${t}</label>`).join('')}</fieldset>
      <p>${ABOUT[level]}</p><div class="spacer"></div>${linkForm()}
      <p>Elke beurt komen er drie bij. Een dubbel raakt er twee, een triple drie. De 25 is een granaat bij het huis, de roos raakt het hele kerkhof.</p>
      <button class="btn go">Verdedig het huis</button></form>`;
  }
  const list = () => s.players.length < 2 ? '' : `<ol class="board-list">${s.players.map((p, i) => `<li class="${i === s.turn ? 'now' : ''}"><span>${esc(p.name)}</span><span>${i === s.turn ? 'gooit' : i === (s.turn + 1) % s.players.length ? 'staat klaar' : ''}</span></li>`).join('')}</ol>`;
  function sideEnd() {
    const won = s.result === 'gewonnen', ranking = Spelers.result('zombies', { level: s.difficulty, points: s.points, wave: s.wave, won, players: s.players.map(p => ({ name: p.name })) });
    return `<h1>${won ? 'Het huis staat nog' : 'Ze zijn binnen'}</h1><p>${won ? `Alle ${Engine.WAVES.length} golven verslagen, met ${s.lives} van de ${Engine.LIVES} ramen nog verlicht.` : `Jullie hielden stand tot golf ${s.wave} van ${Engine.WAVES.length}.`}</p>
      <div class="facts"><div><span>Teamscore</span><b>${s.points}</b></div><div><span>Record</span><b>${Spelers.top('zombies', s.difficulty)[0]?.value || 0}</b></div><div><span>Neergehaald</span><b>${s.kills}</b></div><div><span>Net op tijd</span><b>${s.saves}</b></div></div>${ranking}<div class="spacer"></div>
      <button class="btn" data-act="again">Nog een keer</button><button class="btn quiet" data-act="stop">Spelers of niveau wijzigen</button>`;
  }
  function sidePlay() {
    const wait = s.phase === 'ophalen', next = esc(s.players[(s.turn + 1) % s.players.length].name);
    return `<h2>${esc(s.players[s.turn].name)}</h2>
      <ol class="darts" aria-label="Pijlen van deze beurt">${[0, 1, 2].map(i => s.darts[i] ? `<li class="used">${Verbeter.button(s.darts[i], i)}</li>` : '<li></li>').join('')}</ol>
      <button class="btn" data-act="next"${wait ? '' : ' disabled'}>${wait ? `Pijlen gepakt, ${next} gooit` : 'Gooi drie pijlen'}</button>
      <p>${paused ? 'Pauze. Alles staat stil.' : wait ? 'Haal snel je pijlen, ze lopen door!' : 'Rood is bijna binnen. Vlak voor het huis raak telt dubbel.'}</p>
      <div class="facts"><div><span>Golf</span><b>${s.wave}<i> van ${Engine.WAVES.length}</i></b></div><div class="${s.lives < 3 ? 'low' : ''}"><span>Levens</span><b>${s.lives}<i> van ${Engine.LIVES}</i></b></div><div><span>Teamscore</span><b>${s.points}</b></div></div>
      ${list()}<div class="spacer"></div>
      <div class="row"><button class="btn quiet" data-act="pause">${paused ? 'Verder' : 'Pauze'}</button><button class="btn quiet" data-act="sound">${Sound.on ? 'Geluid uit' : 'Geluid aan'}</button><button class="btn quiet" data-act="stop">Stoppen</button></div>
      ${linkLine()}<div class="practice"><label>Nepworp <select id="spread">${SPREADS.map(([t, v]) => `<option value="${v}"${v === spread ? ' selected' : ''}>${t}</option>`).join('')}</select></label><form id="type"><input placeholder="bv. T20" aria-label="Worp intypen, bijvoorbeeld T20" autocomplete="off"></form></div>`;
  }
  Spelers.init({ min: 1, max: 6, get: () => names, set(list) { names = list; Spelers.save(names); render(); } });
  const render = () => { if (s && !s.result) Spelers.playing('zombies'); Spelers.arcade('.stage', !s, 'zombies', level); $('#side').innerHTML = !s ? sideSetup() : s.result ? sideEnd() : sidePlay(); };

  function handle(events) {
    if (!events?.length) return;
    let side = false;
    for (const e of events) {
      Scene.event(e);
      if (e.kind === 'dood') { Sound.play('dood', e.zombie.type); if (e.close) { Sound.play('netoptijd'); shout('Net op tijd!', `Dubbele punten voor het team.`, 1.8); } side = true; }
      if (e.kind === 'geraakt') Sound.play('raak');
      if (e.kind === 'leeg' || e.kind === 'mis') Sound.play('leeg');
      if (e.kind === 'granaat') { Sound.play('boem'); shout(e.roos ? 'Roos!' : 'Granaat!', e.roos ? 'Het hele kerkhof gaat eraan.' : 'Alles bij het huis is geraakt.'); }
      if (e.kind === 'verschijnt') { Sound.play('uitgraf'); Sound.play(e.zombie.type === 'baas' ? 'baas' : 'grom', e.zombie.type); if (e.zombie.type === 'baas') shout('De baas', 'Zes levens. Triples tellen voor drie.', 4); }
      if (e.kind === 'binnen') { Sound.play('binnen'); shout('Binnen!', s.lives ? `Nog ${s.lives} ${s.lives === 1 ? 'raam' : 'ramen'} verlicht.` : ''); side = true; }
      if (e.kind === 'golf') { Sound.play('golf'); shout('Golf ' + e.wave, (e.wave === Engine.WAVES.length ? 'De laatste. De baas komt mee.' : 'Ze worden sneller.') + (e.repaired ? ' Er brandt weer meer licht.' : ''), 3.5); side = true; }
    }
    if (s.result && !s.saved) { s.saved = true; Sound.play(s.result); $('#shout').innerHTML = ''; side = true; }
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
  function start() { Sound.wake(); if (status === 'verbonden' && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); Scene.clear(); s = Engine.newGame(names.map((n, i) => n.trim() || 'Speler ' + (i + 1)), level); Spelers.remember(names); Spelers.begin('zombies'); paused = false; shout('Golf 1', 'Daar komen ze.', 3.5); Sound.play('golf'); render(); }

  /* Verbinding met het echte bord */
  let status = 'zoeken', link = null, address = BoardLink.address();
  const linkLine = () => `<p class="link-status" data-link="${status}">${BoardLink.TEXT[status]}</p>`;
  const linkForm = () => `<a class="other-game" href="../index.html">Ander spel kiezen</a>${linkLine()}<label class="link-address">Adres van het bord <input id="address" value="${esc(address)}" spellcheck="false" autocomplete="off"></label>`;
  function connectBoard() {
    link?.close();
    link = BoardLink.connect(address, { onEvent: onBoard, onStatus(x) { status = x; document.querySelectorAll('.link-status').forEach(n => { n.dataset.link = x; n.textContent = BoardLink.TEXT[x]; }); } });
  }
  // Vervangt de pijlen vanaf index: door het bord verbeterd of door jullie aangewezen
  function correct(index, darts) { if (!s?.darts[index]) return; const ev = Engine.correct(s, index, darts); if (!s.result) s.saved = false; handle(ev); render(); }
  Verbeter.init({ dart: i => s?.darts[i], fix: (i, d) => correct(i, [d, ...s.darts.slice(i + 1)]) });
  function onBoard(e) {
    if (Verbeter.later(e, onBoard)) return;
    if (e.kind === 'correctie' && s) return correct(e.index, Verbeter.keep(s.darts, e));
    if (!s || s.result || paused) return;
    if (e.kind === 'pijl') { Spelers.board('zombies'); receiveDart(e.dart); }
    // Ook met minder dan drie herkende pijlen (afketser) is de beurt voorbij zodra ze eruit gaan
    if ((e.kind === 'ophalen' || e.kind === 'takeout') && s.darts.length) { s.phase = 'ophalen'; render(); }
    if (e.kind === 'takeout') takeout();
  }

  const act = {
    next: takeout, again: start,
    pause() { paused = !paused; render(); }, sound() { Sound.toggle(); render(); },
    stop() { if (s.result || confirm('Dit potje stoppen?')) { s = null; $('#shout').innerHTML = ''; Scene.clear(); render(); } },
    add() { names.push('Speler ' + (names.length + 1)); Spelers.save(names); render(); }, remove() { names.pop(); Spelers.save(names); render(); },
  };
  $('#yard').addEventListener('click', e => { const p = Board.scatter(Scene.toBoard(e.clientX, e.clientY), spread); receiveDart({ ...Board.segmentAt(p.x, p.y), x: p.x, y: p.y }); });
  $('#side').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](); });
  $('#side').addEventListener('input', e => {
    if (e.target.dataset.name) { names[e.target.dataset.name] = e.target.value; Spelers.save(names); }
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
    if (Verbeter.open) return; // tijdens het verbeteren staat alles stil
    if (s && !paused) { handle(Engine.tick(s, dt)); if (s && !s.result && s.zombies.length && (nextGroan -= dt) < 0) { Sound.play('grom', s.zombies[Math.floor(Math.random() * s.zombies.length)].type); nextGroan = 3 + Math.random() * 4; } }
    Sound.ambient(dt, s && !paused && !s.result ? s.zombies.map(z => z.dist) : null);
    if (shoutTimer > 0 && (shoutTimer -= dt) <= 0) $('#shout').innerHTML = '';
  }
  let walk = 0;
  function frame(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now; step(dt);
    const moving = s && !paused && !Verbeter.open && !s.result; if (moving) walk += dt;
    Scene.draw(s, dt, walk); requestAnimationFrame(frame);
  }
  render(); document.fonts.load('40px Bowlby').finally(() => requestAnimationFrame(frame));
  connectBoard();
  window.zombies = { receiveDart, takeout, step, onBoard, get state() { return s; } };
})();
