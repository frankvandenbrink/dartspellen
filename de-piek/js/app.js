(function () {
  'use strict';
  const $ = q => document.querySelector(q), esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('piek.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('piek.' + k, JSON.stringify(v)); } catch { /* werkt ook zonder opslag */ } } };
  const SPREADS = [['Precies raak', 0], ['Geoefende hand', 14], ['Gemiddelde hand', 28], ['Losse pols', 45]];
  let players = store.get('players', [{ name: 'Speler 1', level: 'normaal' }, { name: 'Speler 2', level: 'normaal' }]), spread = store.get('spread', 14);
  const levels = store.get('levels', Object.fromEntries(players.map(p => [p.name, p.level]))), withLevel = names => names.map(name => ({ name, level: levels[name] || 'normaal' }));
  players = withLevel(Spelers.load(players.map(p => p.name), 1, 6));
  // Wie meedoet geldt voor alle spellen, het niveau alleen voor dit spel
  function keep(level = true) { if (level) { for (const p of players) levels[p.name] = p.level; store.set('levels', levels); } Spelers.save(players.map(p => p.name)); }
  Spelers.init({ min: 1, max: 6, get: () => players.map(p => p.name), set(names) { keep(); players = withLevel(names); keep(false); render(); } });
  let s = null, past = [], shoutTimer = 0, last = performance.now();

  function shout(big, small = '', secs = 2.4) { $('#shout').innerHTML = esc(big) + (small ? `<small>${esc(small)}</small>` : ''); shoutTimer = secs; }
  const who = i => s.players[i].name;

  function sideSetup() {
    return `<h1>De Piek</h1><p>Gooi de boom leeg, van onder naar boven. Onderin telt elke treffer, daarboven een dubbel, dan een triple. De roos haalt de piek eraf voor 200 punten.</p>
      <form id="setup"><div class="names">${players.map((p, i) => `<div><input data-name="${i}" value="${esc(p.name)}" maxlength="14" aria-label="Naam van speler ${i + 1}"><select data-level="${i}" aria-label="Niveau van speler ${i + 1}"><option value="normaal"${p.level === 'normaal' ? ' selected' : ''}>Normaal</option><option value="makkelijk"${p.level === 'makkelijk' ? ' selected' : ''}>Makkelijk</option></select></div>`).join('')}</div>
      ${Spelers.chips()}<div class="row"><button type="button" class="btn quiet" data-act="add"${players.length > 5 ? ' disabled' : ''}>Speler erbij</button><button type="button" class="btn quiet" data-act="remove"${players.length < 2 ? ' disabled' : ''}>Speler eraf</button></div>
      <p>Op Makkelijk telt elke ring, de verkeerde voor de helft. De piek valt al bij één keer 25.</p><div class="spacer"></div>${linkForm()}
      <button class="btn go">Start het spel</button></form>`;
  }
  const list = () => { const top = Math.max(...s.players.map(p => p.points)); return `<ol class="score">${s.players.map((p, i) => `<li class="${i === s.turn && !s.result ? 'now' : ''}"><span>${esc(p.name)}${p.peaks ? `<i>${p.peaks} ${p.peaks > 1 ? 'pieken' : 'piek'}</i>` : ''}</span><b class="${top && p.points === top ? 'top' : ''}">${p.points}</b></li>`).join('')}</ol>`; };
  function sideEnd() {
    const w = Engine.winners(s);
    return `<h1>${w.length > 1 ? 'Gelijkspel' : esc(who(w[0])) + ' wint'}</h1><p>${w.length > 1 ? w.map(i => esc(who(i))).join(' en ') + ' hebben evenveel punten.' : `Met ${s.players[w[0]].points} punten uit ${Engine.TREES} bomen.`}</p>${list()}${Spelers.result('de-piek', { players: s.players.map((p, i) => ({ name: p.name, level: p.level, points: p.points, won: w.includes(i) })) })}<div class="spacer"></div><button class="btn" data-act="again">Nog een keer</button><button class="btn quiet" data-act="stop">Spelers wijzigen</button>`;
  }
  function sidePlay() {
    const wait = s.phase === 'ophalen', next = esc(who((s.turn + 1) % s.players.length)), end = s.fallen && s.tree === Engine.TREES;
    const hint = s.fallen ? 'De piek is eraf. Haal je pijlen.' : wait ? 'Haal je pijlen uit het bord.' : Engine.peakOpen(s) ? (s.wobble ? 'De piek wiebelt! Nog één keer 25 en hij valt.' : 'De piek is vrij: roos in één keer, of twee keer 25.') : 'Gooi op een bal die licht geeft.';
    return `<p class="treeno">Boom ${s.tree} van ${Engine.TREES}</p><h2>${esc(who(s.turn))}</h2>
      <ol class="darts" aria-label="Pijlen van deze beurt">${[0, 1, 2].map(i => s.darts[i] ? `<li class="used">${Verbeter.button(s.darts[i], i)}</li>` : '<li></li>').join('')}</ol>
      <button class="btn" data-act="next"${wait ? '' : ' disabled'}>${!wait ? 'Gooi drie pijlen' : end ? 'Naar de uitslag' : s.fallen ? 'Volgende boom' : `Pijlen gepakt, ${next} gooit`}</button><p class="hint">${hint}</p>${list()}<div class="spacer"></div>
      <div class="row"><button class="btn quiet" data-act="undo"${past.length ? '' : ' disabled'}>Pijl terug</button><button class="btn quiet" data-act="sound">${Sound.on ? 'Geluid uit' : 'Geluid aan'}</button><button class="btn quiet" data-act="stop">Stoppen</button></div>
      ${linkLine()}<div class="practice"><label>Nepworp <select id="spread">${SPREADS.map(([t, v]) => `<option value="${v}"${v === spread ? ' selected' : ''}>${t}</option>`).join('')}</select></label><form id="type"><input placeholder="bv. T20" aria-label="Worp intypen, bijvoorbeeld T20" autocomplete="off"></form></div>`;
  }
  const render = () => { if (s && !s.result) Spelers.playing('de-piek'); Spelers.arcade('.stage', !s, 'de-piek'); $('#side').innerHTML = !s ? sideSetup() : s.result ? sideEnd() : sidePlay(); };

  function handle(events) {
    for (const e of events || []) {
      Scene.event(e);
      if (e.kind === 'bal') Sound.play('bal', e.ball.row * 2);
      if (e.kind === 'vrij') Sound.play('vrij');
      if (e.kind === 'open') { Sound.play('open'); shout('De piek is vrij!', 'Roos in één keer, of twee keer 25.', 3.2); }
      if (e.kind === 'dof') { Sound.play('dof'); shout('Nog niet vrij', 'Gooi eerst een bal eronder weg.', 1.8); }
      if (e.kind === 'ring') { Sound.play('ring'); shout('Bijna!', `Hier heb je ${['', 'een dubbel', 'een triple'][e.ball.row]} ${e.ball.number} voor nodig.`, 2.4); }
      if (e.kind === 'leeg' || e.kind === 'mis') Sound.play('dof');
      if (e.kind === 'vast') { Sound.play('vast'); shout('De piek zit vast', 'Eerst moet er een triple uit de top.', 2.2); }
      if (e.kind === 'wiebel') { Sound.play('wiebel'); shout('Hij wiebelt!', 'Nog één keer 25 en hij valt.', 2.6); }
      if (e.kind === 'piek') { Sound.play('piek'); shout('De piek!', `200 punten voor ${who(e.player)}.`, 5); }
      if (e.kind === 'omgewaaid') { Sound.play('omgewaaid'); shout('Omgewaaid', 'De piek viel vanzelf. Geen punten.', 3); }
      if (e.kind === 'boom') { Sound.play('boom'); shout('Boom ' + e.tree, e.tree === Engine.TREES ? 'De laatste boom.' : 'Een verse boom, met nieuwe nummers.', 3); }
      if (e.kind === 'klaar') { Sound.play('klaar'); $('#shout').innerHTML = ''; }
    }
  }
  // Hier komt elke pijl binnen: van een klik, van het toetsenbord of van Autodarts.
  function receiveDart(dart) {
    if (!s || s.result || s.phase !== 'gooien') return false;
    past.push(JSON.stringify(s)); if (past.length > 60) past.shift();
    const ev = Engine.throwDart(s, { number: dart.number, multiplier: dart.multiplier, fixed: dart.fixed }); Sound.play('worp'); handle(ev); render(); return true;
  }
  function takeout() { if (s && !s.result && s.phase === 'ophalen') { past.push(JSON.stringify(s)); Sound.play('beurt'); handle(Engine.nextPlayer(s)); render(); } }
  function undo() { if (!past.length) return; do s = JSON.parse(past.pop()); while (s.phase === 'ophalen' && past.length); Scene.clear(); $('#shout').innerHTML = ''; render(); }
  function start() { Sound.wake(); if (status === 'verbonden' && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); Scene.clear(); past = []; keep(); Spelers.remember(players.map(p => p.name)); Spelers.begin('de-piek'); s = Engine.newGame(players.map((p, i) => ({ name: p.name.trim() || 'Speler ' + (i + 1), level: p.level }))); Sound.play('boom'); shout('Boom 1', 'Begin met de singles onderin.', 3); render(); }

  /* Verbinding met het echte bord */
  let status = 'zoeken', link = null, address = BoardLink.address();
  const linkLine = () => `<p class="link-status" data-link="${status}">${BoardLink.TEXT[status]}</p>`;
  const linkForm = () => `<a class="other-game" href="../index.html">Ander spel kiezen</a>${linkLine()}<label class="link-address">Adres van het bord <input id="address" value="${esc(address)}" spellcheck="false" autocomplete="off"></label>`;
  function connectBoard() { link?.close(); link = BoardLink.connect(address, { onEvent: onBoard, onStatus(x) { status = x; document.querySelectorAll('.link-status').forEach(n => { n.dataset.link = x; n.textContent = BoardLink.TEXT[x]; }); } }); }
  // Terug naar de stand van vóór die pijl, en de verbeterde pijlen opnieuw gooien
  function correct(index, darts) {
    if (s.darts.length <= index || past.length < s.darts.length - index) return;
    const ended = s.phase === 'ophalen' && !s.fallen; while (s.darts.length > index) s = JSON.parse(past.pop());
    Scene.clear(); $('#shout').innerHTML = ''; darts.forEach(receiveDart); if (ended) s.phase = 'ophalen'; render();
  }
  Verbeter.init({ dart: i => s?.darts[i], fix: (i, d) => correct(i, [d, ...s.darts.slice(i + 1)]) });
  function onBoard(e) {
    if (Verbeter.later(e, onBoard)) return;
    if (!s || s.result) return;
    if (e.kind === 'pijl') { Spelers.board('de-piek'); receiveDart(e.dart); }
    if (e.kind === 'correctie') correct(e.index, Verbeter.keep(s.darts, e));
    // Ook met minder dan drie herkende pijlen (afketser) is de beurt voorbij zodra ze eruit gaan
    if ((e.kind === 'ophalen' || e.kind === 'takeout') && s.darts.length && s.phase === 'gooien') { s.phase = 'ophalen'; render(); }
    if (e.kind === 'takeout') takeout();
  }

  const act = {
    next: takeout, again: start, undo, sound() { Sound.toggle(); render(); },
    stop() { if (s.result || confirm('Dit potje stoppen?')) { s = null; $('#shout').innerHTML = ''; Scene.clear(); render(); } },
    add() { players.push({ name: 'Speler ' + (players.length + 1), level: 'normaal' }); keep(); render(); }, remove() { players.pop(); keep(); render(); },
  };
  $('#tree').addEventListener('click', e => { const t = s && !s.result && Scene.target(e.clientX, e.clientY, s); if (!t) return; const p = Board.scatter(Board.pointFor(t), spread); receiveDart(Board.segmentAt(p.x, p.y)); });
  $('#side').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](); });
  $('#side').addEventListener('input', e => {
    if (e.target.dataset.name) { players[e.target.dataset.name].name = e.target.value; keep(false); }
    if (e.target.dataset.level) { players[e.target.dataset.level].level = e.target.value; keep(); }
    if (e.target.id === 'spread') { spread = +e.target.value; store.set('spread', spread); }
  });
  $('#side').addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'setup') return start(); const input = e.target.querySelector('input'), d = Board.parse(input.value); if (!d || !receiveDart(d)) return input.classList.add('wrong'); $('#type input')?.focus(); });
  $('#side').addEventListener('change', e => { if (e.target.id === 'address') { address = e.target.value = BoardLink.clean(e.target.value); BoardLink.remember(address); connectBoard(); } });
  document.addEventListener('keydown', e => { if (e.target.closest('input, select, button')) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); takeout(); } });

  function frame(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; Sound.ambient(dt, s && !s.result); if (shoutTimer > 0 && (shoutTimer -= dt) <= 0) $('#shout').innerHTML = ''; Scene.draw(s, dt); requestAnimationFrame(frame); }
  Scene.init($('#tree')); render(); document.fonts.load('40px Titan').finally(() => requestAnimationFrame(frame)); connectBoard();
  window.piek = { receiveDart, takeout, undo, onBoard, get state() { return s; } };
})();
