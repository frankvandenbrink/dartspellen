(function () {
  'use strict';
  const $ = q => document.querySelector(q), esc = x => String(x).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('eendenjacht.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('eendenjacht.' + k, JSON.stringify(v)); } catch { /* spel werkt ook zonder opslag */ } } };
  const LEVELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
  let setup = store.get('setup', [{ name: 'Speler 1', level: 'normaal' }, { name: 'Speler 2', level: 'normaal' }]), s = null, paused = false, shoutLeft = 0, last = performance.now(), later = [];
  const levels = store.get('levels', Object.fromEntries(setup.map(p => [p.name, p.level]))), withLevel = names => names.map(name => ({ name, level: levels[name] || 'normaal' }));
  setup = withLevel(Spelers.load(setup.map(p => p.name), 1, 6));
  // Wie meedoet geldt voor alle spellen, het niveau alleen voor dit spel
  function keep(level = true) { if (level) { for (const p of setup) levels[p.name] = p.level; store.set('levels', levels); } Spelers.save(setup.map(p => p.name)); }
  Spelers.init({ min: 1, max: 6, get: () => setup.map(p => p.name), set(names) { keep(); setup = withLevel(names); keep(false); render(); } });

  /* Verbinding met het echte bord */
  let status = 'zoeken', link = null, address = BoardLink.address();
  const linkLine = () => `<p class="link-status" data-link="${status}">${BoardLink.TEXT[status]}</p>`;
  function connectBoard() {
    link?.close();
    link = BoardLink.connect(address, { onEvent: onBoard, onStatus(x) { const change = (x === 'verbonden') !== (status === 'verbonden'); status = x; document.querySelectorAll('.link-status').forEach(n => { n.dataset.link = x; n.textContent = BoardLink.TEXT[x]; }); if (change && s && !s.result) render(); } });
  }
  Verbeter.init({ dart: i => s?.darts[i]?.dart, fix(i, d) { handle(Engine.correct(s, i, d)); render(); } });
  function onBoard(e) {
    if (Verbeter.later(e, onBoard)) return;
    if (!s || s.result || paused) return;
    if (e.kind === 'pijl') { Spelers.board('eendenjacht'); receiveDart(e.dart); }
    if (e.kind === 'correctie') { Verbeter.keep(s.darts.map(r => r.dart), e).forEach((d, i) => { const old = s.darts[e.index + i]?.dart; if (old && (old.number !== d.number || old.multiplier !== d.multiplier)) handle(Engine.correct(s, e.index + i, d)); }); render(); }
    if ((e.kind === 'ophalen' || e.kind === 'takeout') && s.darts.length) handle(Engine.stopTurn(s));
    if (e.kind === 'takeout') takeout();
  }

  function shout(big, small, sec = 2.4) { $('#shout').innerHTML = `<b>${big}</b>${small ? `<span>${small}</span>` : ''}`; shoutLeft = sec; }
  const wait = (sec, fn) => later.push({ sec, fn });
  const name = () => esc(s.players[s.turn].name);

  function handle(ev) {
    if (!ev?.length) return;
    for (const e of ev) {
      Scene.event(e);
      if (e.kind === 'schot') { Sound.play('schot'); if (s.darts.length < 3) wait(.55, () => Sound.play('herladen')); }
      if (e.kind === 'raak') { Sound.play('raak'); if (e.how === 'roos') shout('Roos!', 'Alles uit de lucht', 2); else if (e.points >= 400) shout('Raak!', '', 1.4); }
      if (e.kind === 'opvliegen') { Sound.play('fladder'); wait(.2 + e.duck.slot * .35, () => Sound.play('kwaak', { taling: 1.35, goud: 1.15, woerd: 1 }[e.duck.type])); if (e.duck.type === 'goud') Sound.play('goud'); if (e.duck.bonus) shout('Toegift!', 'Pak de gouden eend', 2); }
      if (e.kind === 'verspringt') Sound.play('spring');
      if (e.kind === 'ontsnapt') Sound.play('ontsnapt');
      if (e.kind === 'perfect') { wait(.7, () => Sound.play('perfect')); shout('Perfect!', 'Alle eenden geraakt', 2.6); }
      if (e.kind === 'beurtklaar') wait(1.3, () => { if (s?.phase !== 'ophalen') return; const hits = s.ducks.filter(d => d.state === 'raak').map(d => d.type); Scene.showDog(hits); Sound.play(hits.length ? 'trots' : 'lach'); if (!s.perfect) shout(['Alles mis', 'Eén eend', 'Twee eenden', 'Drie eenden'][Math.min(3, hits.length)], s.darts.length ? 'Haal je pijlen' : 'Volgende speler', 3); });
      if (e.kind === 'beurt') announce();
      if (e.kind === 'uitslag') { later = []; $('#shout').innerHTML = ''; Scene.clear(); Scene.showDog(['goud', 'woerd', 'taling'], 1e9); Sound.play('uitslag'); }
    }
    render();
  }
  function announce() { later = []; shout(name(), s.round === s.rounds ? 'Laatste ronde' : `Ronde ${s.round} van ${s.rounds}`, 3); Sound.play('beurt'); }
  function receiveDart(dart) { if (!s || s.result || paused) return false; const ev = Engine.throwDart(s, dart); if (!ev) return false; handle(ev); return true; }
  function takeout() { if (s && !s.result && s.phase === 'ophalen') handle(Engine.nextPlayer(s)); }
  const fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); };
  function start() { Sound.wake(); if (status === 'verbonden') fullscreen(); Scene.clear(); later = []; paused = false; keep(); Spelers.remember(setup.map(p => p.name)); Spelers.begin('eendenjacht'); s = Engine.newGame(setup.map((p, i) => ({ ...p, name: p.name.trim() || 'Speler ' + (i + 1) }))); announce(); render(); }

  const act = {
    add() { setup.push({ name: 'Speler ' + (setup.length + 1), level: 'normaal' }); keep(); render(); }, remove() { setup.pop(); keep(); render(); },
    next() { handle(Engine.stopTurn(s)); if (s.phase === 'intro') return; takeout(); }, pause() { paused = !paused; if (paused) shout('Pauze', '', 1e9); else shoutLeft = .01; render(); }, sound() { Sound.toggle(); render(); },
    full() { if (document.fullscreenElement) document.exitFullscreen(); else fullscreen(); }, stop() { s = null; paused = false; later = []; Scene.clear(); $('#shout').innerHTML = ''; render(); }, again: start,
  };

  const panelSetup = () => `<form id="setup"><h1>Eendenjacht</h1>
    ${setup.map((p, i) => `<div class="player c${i}"><i></i><input data-name="${i}" value="${esc(p.name)}" maxlength="12" aria-label="Naam van speler ${i + 1}"><select data-level="${i}" aria-label="Niveau van speler ${i + 1}">${Object.entries(LEVELS).map(([v, n]) => `<option value="${v}"${p.level === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div>`).join('')}
    ${Spelers.chips()}<div class="row"><button type="button" class="btn quiet" data-act="add"${setup.length > 5 ? ' disabled' : ''}>Speler erbij</button><button type="button" class="btn quiet" data-act="remove"${setup.length < 2 ? ' disabled' : ''}>Speler eraf</button></div>
    <p>Gooi op het nummer onder de eend voordat hij wegvliegt. Dubbel en triple tellen dubbel en driedubbel.</p>
    <ul class="kinds"><li><b>100</b> Wilde eend</li><li><b class="r">200</b> Snelle taling, is eerder weg</li><li><b class="g">500</b> Gouden eend, verspringt steeds</li><li><b>25</b> Pakt de duurste eend</li><li><b>Roos</b> Pakt ze allemaal</li></ul>
    <p>Op Makkelijk blijven ze langer en telt het vak ernaast voor de helft.</p>
    <div class="spacer"></div><a class="other-game" href="../index.html">Ander spel kiezen</a>${linkLine()}<label class="link-address">Adres van het bord <input id="address" value="${esc(address)}" spellcheck="false" autocomplete="off"></label>
    <button class="btn go">Start de jacht</button></form>`;
  const panelEnd = () => `<div class="end"><h1>${s.result[1]?.score === s.result[0].score ? 'Gelijk spel' : s.players.length > 1 ? esc(s.players[s.result[0].player].name) + ' wint' : 'Klaar!'}</h1>
    <ol class="final">${s.result.map(r => `<li class="c${r.player}"><i></i><span>${esc(s.players[r.player].name)}</span><span>${r.score}</span></li>`).join('')}</ol><p>Meeste eenden: ${Math.max(...s.result.map(r => r.hits))}</p>${Spelers.result('eendenjacht', { players: s.players.map(p => ({ name: p.name, level: p.level, points: p.score, won: p.score === s.result[0].score })) })}<div class="spacer"></div><button class="btn" data-act="again">Nog een keer</button><button class="btn quiet" data-act="stop">Spelers wijzigen</button></div>`;
  function bar() {
    const wait = s.phase === 'ophalen';
    return `<div class="turn c${s.turn}"><h2>${name()}</h2><p>${wait && s.darts.length ? 'Haal je pijlen' : s.round === s.rounds ? 'Laatste ronde' : `Ronde ${s.round} van ${s.rounds}`}</p></div>
      <ul class="shells" aria-label="Pijlen">${[0, 1, 2].map(i => { const d = s.darts[i]; return d ? `<li class="used${d.hits.length ? ' hit' : ''}">${Verbeter.button(d.dart, i)}</li>` : '<li></li>'; }).join('')}</ul>
      <div class="tools">${linkLine()}${status === 'verbonden' ? '' : '<form id="type"><input placeholder="Klik een eend, of typ T20" aria-label="Worp intypen, bijvoorbeeld T20" autocomplete="off"></form>'}
        <div class="row"><button class="btn quiet" data-act="next">Volgende</button><button class="btn quiet" data-act="pause">${paused ? 'Verder' : 'Pauze'}</button><button class="btn quiet" data-act="stop">Stop</button></div>
        <div class="row"><button class="btn quiet" data-act="full">Volledig scherm</button><button class="btn quiet" data-act="sound">${Sound.on ? 'Geluid uit' : 'Geluid aan'}</button></div></div>
      <ul class="scores">${s.players.map((p, i) => `<li class="c${i}${i === s.turn ? ' now' : ''}"><span class="who">${esc(p.name)}</span><span class="pts">${p.score}</span></li>`).join('')}</ul>`;
  }
  function render() {
    if (s && !s.result) Spelers.playing('eendenjacht');
    Spelers.arcade('.field', !s, 'eendenjacht');
    const typing = document.activeElement?.closest?.('#type'), h = $('#bar').offsetHeight;
    $('#panel').innerHTML = !s ? panelSetup() : s.result ? panelEnd() : ''; $('#bar').innerHTML = s && !s.result ? bar() : '';
    if (typing) $('#type input')?.focus(); if ($('#bar').offsetHeight !== h) Scene.size();
  }

  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](); });
  document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'setup') return start(); const i = e.target.querySelector('input'), d = Board.parse(i.value); if (!d || !receiveDart(d)) return i.classList.add('wrong'); $('#type input')?.focus(); });
  document.addEventListener('input', e => { const { name: n, level } = e.target.dataset; if (n) setup[n].name = e.target.value; if (level) setup[level].level = e.target.value; if (n || level) keep(!!level); });
  document.addEventListener('change', e => { if (e.target.id === 'address') { address = e.target.value = BoardLink.clean(e.target.value); BoardLink.remember(address); connectBoard(); } });
  document.addEventListener('keydown', e => { if (e.target.closest('input, select, button') || !s) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); takeout(); } });
  // Zonder bord: klik op een eend om een nepdart op zijn nummer te gooien
  $('#view').addEventListener('click', e => { if (!s || status === 'verbonden') return; const id = Scene.duckAt(e.clientX, e.clientY), d = s.ducks.find(q => q.id === id); receiveDart(d ? { number: d.number, multiplier: 1 } : { number: 0, multiplier: 0 }); });

  function step(dt) {
    if (Verbeter.open) return; // tijdens het verbeteren staat alles stil
    if (s && !paused) { handle(Engine.tick(s, dt)); for (const w of later.slice()) if ((w.sec -= dt) <= 0) { later.splice(later.indexOf(w), 1); w.fn(); } }
    if (shoutLeft > 0 && (shoutLeft -= dt) <= 0) $('#shout').innerHTML = '';
  }
  function frame(now) { const dt = Math.min(.1, (now - last) / 1000); last = now; step(dt); const still = paused || Verbeter.open; Scene.draw(s, still ? 0 : dt, !still); requestAnimationFrame(frame); }
  Scene.onsplash = () => Sound.play('plons');
  Scene.init($("#view")); render(); connectBoard();
  document.fonts.load('40px Jersey').finally(() => { Scene.size(); requestAnimationFrame(frame); });
  window.eendenjacht = { receiveDart, takeout, step, onBoard, get state() { return s; } };
})();
