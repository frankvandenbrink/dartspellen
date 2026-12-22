(function () {
  'use strict';
  const { LANDS, LINKS, LENGTH } = Rules, M = MapData;
  const $ = s => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('wereldbord.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('wereldbord.' + k, JSON.stringify(v)); } catch { /* spel werkt ook zonder opslag */ } },
  };
  const LEVELS = { beginner: 'Beginner', normaal: 'Normaal', gevorderd: 'Gevorderd' };
  const SPREADS = [['Precies raak', 0], ['Geoefende hand', 14], ['Gemiddelde hand', 28], ['Losse pols', 45]];
  const PAWN = 'M0-13a5.5 5.5 0 0 1 3.4 9.8c.5 4.6 2 7.4 4.6 9.7V11H-8V6.500c2.600-2.300 4.100-5.100 4.600-9.700A5.500 5.500 0 0 1 0-13z';

  let setup = store.get('setup', [{ name: 'Speler 1', level: 'normaal' }, { name: 'Speler 2', level: 'normaal' }]);
  const levels = store.get('levels', Object.fromEntries(setup.map(p => [p.name, p.level]))), withLevel = names => names.map(name => ({ name, level: levels[name] || 'normaal' }));
  setup = withLevel(Spelers.load(setup.map(p => p.name), 2, 4));
  // Wie meedoet geldt voor alle spellen, het niveau alleen voor dit spel
  function keep(level = true) { if (level) { for (const p of setup) levels[p.name] = p.level; store.set('levels', levels); } Spelers.save(setup.map(p => p.name)); }
  Spelers.init({ min: 2, max: 4, get: () => setup.map(p => p.name), set(names) { keep(); setup = withLevel(names); keep(false); render(); } });
  let spread = store.get('spread', 14);
  let game = null, history = [];
  // Hangt het echte bord ernaast, dan krijgt de kaart het hele scherm en vervalt het getekende dartbord
  let real = store.get('echt', false), practice = false, wide = false;
  // Naamplaatjes iets uit elkaar, zodat ze ook in het groot niet overlappen
  for (const [id, x, y] of [['andes', 402, 490], ['brazilie', 546, 562], ['middenoosten', 953, 350], ['india', 1100, 420], ['scandinavie', 820, 158], ['oosteuropa', 940, 236]]) Object.assign(M.shapes[id], { x, y });

  const armiesText = n => n === 1 ? '1 leger' : n + ' legers';
  const landsText = n => n === 1 ? '1 land' : n + ' landen';
  const landName = id => M.shapes[id].name;
  const playerName = p => esc(game.players[p].name);

  /* Kaart: één keer opbouwen, daarna alleen bijwerken */
  function buildMap() {
    const w = M.width, h = M.height, k = w / (2 * Math.PI);
    const my = lat => 1.25 * Math.log(Math.tan(Math.PI / 4 + .4 * lat * Math.PI / 180)) * k;
    const y = lat => my(83.2) + 6 - my(lat);
    let lines = '';
    for (let lon = -150; lon <= 180; lon += 30) { const x = (((lon - 11 + 540) % 360) / 360) * w; lines += `M${x} -40V${h + 700}`; }
    for (const lat of [60, 30, 0, -30]) lines += `M-60 ${y(lat)}H${w + 60}`;
    const links = LINKS.map(([a, b]) => {
      const A = M.shapes[a], B = M.shapes[b];
      return a === 'alaska' && b === 'siberie'
        ? `<path class="link" d="M${A.x} ${A.y}L-30 ${A.y + 12}M${B.x} ${B.y}L${w + 30} ${A.y + 12}"/>`
        : `<path class="link" d="M${A.x} ${A.y}L${B.x} ${B.y}"/>`;
    }).join('');
    const plate = id => { const s = M.shapes[id]; if (wide) return `<g transform="translate(${s.x} ${s.y})"><g class="plate big" data-plate="${id}">
      <rect class="army-bg" x="12" y="-30" width="48" height="60" rx="8"/><rect class="num-bg" x="-60" y="-30" width="76" height="60" rx="8"/><text class="num" x="-22" y="19"></text><text class="army" x="38" y="15"></text></g></g>`;
      return `<g transform="translate(${s.x} ${s.y})"><text class="land-name" y="39">${s.name}</text>
      <g class="plate" data-plate="${id}"><rect class="army-bg" x="-6" y="-20" width="56" height="40" rx="7"/><rect class="num-bg" x="-50" y="-20" width="48" height="40" rx="7"/>
      <text class="num" x="-26" y="11"></text><path class="pawn" transform="translate(11 1) scale(.95)" d="${PAWN}"/><text class="army" x="22" y="10"></text></g></g>`; };
    const land = Object.keys(M.shapes).map(id => `<path class="land" data-land="${id}" d="${M.shapes[id].d}"><title>${M.shapes[id].name}</title></path>`).join('');
    const star = (n, r, inner, turn) => Array.from({ length: n }, (_, i) => { const a = (i * 360 / n + turn);
      return `<g transform="rotate(${a})"><path class="needle-dark" d="M0 ${-r}L${inner} ${-inner}L0 0z"/><path class="needle-light" d="M0 ${-r}L${-inner} ${-inner}L0 0z"/></g>`; }).join('');
    const compass = `<g class="compass" transform="translate(655 640)"><circle r="50"/><circle r="45"/>${star(4, 44, 7, 45)}${star(4, 66, 10, 0)}<text y="-73">N</text></g>`;
    const map = $('#map');
    map.setAttribute('viewBox', `0 0 ${w} ${h}`);
    map.setAttribute('preserveAspectRatio', wide ? 'xMidYMid meet' : 'xMidYMin meet');
    map.innerHTML = `<path class="grid-line" d="${lines}"/>
      <image href="img/kust.webp" width="${w}" height="${h}" preserveAspectRatio="none"/>
      <text class="sea-name" x="566" y="405">Atlantische Oceaan</text><text class="sea-name" x="1090" y="620">Indische Oceaan</text><text class="sea-name" x="150" y="560">Grote Oceaan</text>
      ${compass}${links}<g class="slab">${LANDS.map(id => `<path data-slab="${id}" d="${M.shapes[id].d}"/>`).join('')}</g>${land}<path class="borders" d="${M.borders}"/>
      <image class="relief" href="img/relief.webp" width="${w}" height="${h}" preserveAspectRatio="none"/><g id="plates">${LANDS.map(plate).join('')}</g><g id="shocks"></g>`;
  }

  function hover(id) {
    document.querySelectorAll('.hover').forEach(n => n.classList.remove('hover'));
    if (!id || !game) return;
    $(`[data-land="${id}"]`).classList.add('hover');
    $(`[data-wedge="${game.lands[id].number}"]`)?.classList.add('hover');
  }

  const isTarget = id => game && !game.result && Rules.canAttack(game, id);
  const isFar = id => game && !game.result && game.lands[id].owner !== game.turn && !isTarget(id);

  function paintMap() {
    $('#plates').style.display = game ? '' : 'none';
    for (const id of LANDS) {
      const L = game?.lands[id], path = $(`[data-land="${id}"]`), plate = $(`[data-plate="${id}"]`);
      path.setAttribute('class', 'land' + (L ? ` c${L.owner}${isFar(id) ? ' far' : ''}` : ''));
      $(`[data-slab="${id}"]`).setAttribute('class', L ? 'c' + L.owner : '');
      if (!L) continue;
      plate.setAttribute('class', `plate${wide ? ' big' : ''} c${L.owner}${isTarget(id) ? ' target' : ''}`);
      plate.querySelector('.num').textContent = L.number;
      plate.querySelector('.army').textContent = L.armies;
      const two = L.armies > 9; plate.querySelector('.army-bg').setAttribute('width', wide ? (two ? 66 : 48) : two ? 70 : 56);
      if (wide) plate.querySelector('.army').setAttribute('x', two ? 47 : 38);
    }
  }

  /* Dartbord: elk vak heeft de kleur van de eigenaar van het land */
  function ring(i, r1, r2, cls) {
    const a = d => (d - 90) * Math.PI / 180, p = (r, d) => `${(r * Math.cos(a(d))).toFixed(2)} ${(r * Math.sin(a(d))).toFixed(2)}`;
    const from = i * 18 - 9, to = from + 18;
    return `<path class="seg ${cls}" d="M${p(r1, from)}L${p(r2, from)}A${r2} ${r2} 0 0 1 ${p(r2, to)}L${p(r1, to)}A${r1} ${r1} 0 0 0 ${p(r1, from)}z"/>`;
  }
  function boardSvg() {
    const R = Board.R;
    const wedges = Board.ORDER.map((n, i) => {
      const id = Rules.landByNumber(game, n), far = isFar(id) ? ' far' : '', a = i * 18 * Math.PI / 180;
      return `<g class="wedge c${game.lands[id].owner}${far}" data-wedge="${n}" data-id="${id}">${ring(i, R.outer, R.tripleIn, 'single')}${ring(i, R.tripleIn, R.tripleOut, 'score')}${ring(i, R.tripleOut, R.doubleIn, 'single')}${ring(i, R.doubleIn, R.doubleOut, 'score')}</g>
        <text class="board-num${far}" x="${(Math.sin(a) * 191).toFixed(1)}" y="${(-Math.cos(a) * 191).toFixed(1)}">${n}</text>`;
    }).join('');
    const leader = Rules.ranking(game).find(r => r.player !== game.turn).player;
    const tips = game.darts.map((d, i) => { const p = d.dart.x === undefined ? Board.pointFor(d.dart) : d.dart; const f = Math.min(1, 208 / Math.hypot(p.x, p.y));
      return `<g transform="translate(${p.x * f} ${p.y * f})"><circle class="tip" r="8"/><text class="tip-num" y=".5">${i + 1}</text></g>`; }).join('');
    const locked = game.result || game.darts.length >= 3;
    return `<svg id="board" class="${locked ? 'locked' : ''}" viewBox="-214 -214 428 428" role="img" aria-label="Dartbord. Klik om een nepdart te gooien.">
      <circle r="213" fill="#14304a"/>${wedges}
      <circle class="seg single c${game.turn}" r="${R.outer}"/><circle class="seg single c${leader}" r="${R.bull}" style="stroke-width:2"/>
      <radialGradient id="light" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0c1c2c" stop-opacity=".28"/></radialGradient>
      <circle r="${R.doubleOut}" fill="url(#light)" pointer-events="none"/>${tips}</svg>`;
  }

  /* Verslag van de laatste worp */
  function story() {
    if (!game) return ''; // hier staan dan de highscores
    const say = (big, small) => `<div class="big">${big}</div>${small ? `<p>${small}</p>` : ''}`;
    if (game.result) {
      const w = game.result.winners;
      return say(w.length > 1 ? 'Gelijkspel' : `${playerName(w[0])} heeft de wereld in handen`,
        game.result.reason === 'landen' ? `${landsText(game.goal)} veroverd in ronde ${game.round}.` : `Na ${game.rounds} rondes telt wie de meeste landen heeft.`);
    }
    const e = game.darts.at(-1);
    if (!e) {
      if (game.notice) return say(`${game.notice.map(n => n.continent).join(' en ')} is helemaal van ${playerName(game.turn)}`, game.notice.map(n => `${armiesText(n.amount)} erbij in ${landName(n.land)}.`).join(' '));
      return say(`${playerName(game.turn)} is aan de beurt`, Rules.owned(game, game.turn).length ? 'Donkere nummers op de kaart kun je aanvallen.' : 'Je hebt geen land meer, dus je mag overal binnenvallen.');
    }
    const l = e.land && landName(e.land), left = e.land && game.lands[e.land].armies;
    switch (e.kind) {
      case 'verovering': return say(`${playerName(e.player)} verovert ${l}`, `${playerName(e.victim)} is het kwijt. ${armiesText(e.amount)} ${e.amount === 1 ? 'trekt' : 'trekken'} binnen.`);
      case 'aanval': return say(`${l} verliest ${armiesText(e.amount)}`, `Nog ${armiesText(left)} te gaan.`);
      case 'versterking': return say(`${armiesText(e.amount)} erbij in ${l}`, `Er staan er nu ${left}.`);
      case 'luchtaanval': return say(`Roos! Luchtaanval op ${l}`, `${playerName(e.victim)} verliest ${armiesText(e.amount)}.`);
      case 'buitenbereik': return say(`${l} ligt buiten bereik`, 'Je hebt geen land dat eraan grenst.');
      case 'niets': return say('Raak, maar zonder gevolg', 'Hier valt niets weg te halen of te versterken.');
      default: return say('Mis', 'Deze pijl telt niet.');
    }
  }

  function strip() {
    if (!game) return [['Eigen land', 'Je zet er legers bij: 1, dubbel 2, triple 3.'], ['Buurland van een ander', 'Je haalt legers weg. Op nul is het land van jou.'],
      ['25', '2 legers erbij in je zwakste grensland.'], ['Roos', 'Luchtaanval: de sterkste tegenstander verliest er tot 3.']]
      .map(([h, p]) => `<div class="rule"><h3>${h}</h3><p>${p}</p></div>`).join('');
    return game.players.map((pl, p) => { const n = Rules.owned(game, p).length;
      return `<div class="score c${p}"><div class="count">${n}</div><div class="who">${esc(pl.name)}</div><div class="sum">${armiesText(Rules.armies(game, p))}</div>
        <div class="pips" role="img" aria-label="${n} van de ${game.goal} landen">${Array.from({ length: game.goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>`; }).join('');
  }

  function sideSetup() {
    const L = LENGTH[setup.length];
    return `<form class="setup" id="setup"><h1>Wereldbord</h1><p>Gooi op een nummer om dat land te versterken of te veroveren.</p>
      ${setup.map((p, i) => `<div class="player c${i}"><span class="chip"><svg viewBox="-10 -14 20 26" aria-hidden="true"><path d="${PAWN}"/></svg></span>
        <input data-name="${i}" value="${esc(p.name)}" maxlength="14" aria-label="Naam van speler ${i + 1}">
        <select data-level="${i}" aria-label="Niveau van speler ${i + 1}">${Object.entries(LEVELS).map(([v, t]) => `<option value="${v}"${p.level === v ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}
      ${Spelers.chips()}<div class="row"><button type="button" class="btn quiet" data-act="add"${setup.length > 3 ? ' disabled' : ''}>Speler erbij</button><button type="button" class="btn quiet" data-act="remove"${setup.length < 3 ? ' disabled' : ''}>Speler eraf</button></div>
      <p>Een beginner krijgt bij elke treffer 1 leger extra kracht. Bij een gevorderde telt elke treffer 1 minder, met minstens 1.</p>
      <div class="spacer"></div>${linkForm()}
      <p>Jullie spelen ${L.rounds} rondes. Wie dan de meeste landen heeft, wint. Met ${L.goal} landen win je meteen.</p>
      <button class="btn">Start het spel</button></form>`;
  }

  function sideResult() {
    const r = game.result, w = r.winners;
    return `<div class="turn c${w[0]}"><h2>${w.length > 1 ? 'Gelijkspel' : playerName(w[0]) + ' wint'}</h2><p>${landsText(r.ranking[0].lands)}, ${armiesText(r.ranking[0].armies)}</p></div>
      <div class="setup"><ol class="final">${r.ranking.map(x => `<li class="c${x.player}"><i></i><b>${playerName(x.player)}</b><span>${landsText(x.lands)}</span></li>`).join('')}</ol>${Spelers.result('wereldbord', { players: game.players.map((p, i) => ({ name: p.name, level: p.level, won: w.includes(i) })) })}<div class="spacer"></div>
      <button class="btn" data-act="again">Nog een potje</button><div class="row"><button class="btn quiet" data-act="undo">Laatste pijl terug</button><button class="btn quiet" data-act="stop">Spelers wijzigen</button></div></div>`;
  }

  const slotList = () => `<ol class="darts" aria-label="Pijlen van deze beurt">${[0, 1, 2].map(i => { const d = game.darts[i]; return d ? `<li class="${['mis', 'buitenbereik', 'niets'].includes(d.kind) ? 'void' : 'hit'}">${history.length >= game.darts.length - i ? Verbeter.button(d.dart, i) : Board.label(d.dart)}</li>` : '<li></li>'; }).join('')}</ol>`;
  function sideWide() {
    const full = game.darts.length >= 3;
    return `<div class="turn c${game.turn}"><h2>${playerName(game.turn)}</h2><p>${full ? 'Haal je pijlen' : game.round === game.rounds ? 'Laatste ronde' : `Ronde ${game.round} van ${game.rounds}`}</p></div>
      <div class="play c${game.turn}">${slotList()}</div>
      <div class="tools">${linkLine()}<div class="row"><button class="btn quiet" data-act="next">Volgende</button><button class="btn quiet" data-act="undo"${history.length ? '' : ' disabled'}>Pijl terug</button></div>
        <div class="row"><button class="btn quiet" data-act="full">Volledig scherm</button><button class="btn quiet" data-act="practice">Nepdarts</button><button class="btn quiet" data-act="stop">Stop</button></div></div>`;
  }

  function sidePlay() {
    const full = game.darts.length >= 3, next = playerName((game.turn + 1) % game.players.length);
    const last = game.round === game.rounds && game.turn === game.players.length - 1;
    return `<div class="turn c${game.turn}"><h2>${playerName(game.turn)}</h2><p>${game.round === game.rounds ? 'Laatste ronde' : `Ronde ${game.round} van ${game.rounds}`}</p></div>
      <div class="play c${game.turn}">${boardSvg()}${slotList()}
      <button class="btn${full ? '' : ' quiet'}" data-act="next">${last ? 'Naar de uitslag' : full ? `Pijlen gepakt, ${next} gooit` : 'Beurt overslaan'}</button>
      <div class="row"><button class="btn quiet" data-act="undo"${history.length ? '' : ' disabled'}>Pijl terug</button><button class="btn quiet" data-act="stop">Stoppen</button></div>
      ${real ? '<button class="btn quiet" data-act="practice">Kaart groot, zonder dartbord</button>' : ''}${linkLine()}<div class="practice"><label>Nepworp <select id="spread">${SPREADS.map(([t, v]) => `<option value="${v}"${v === spread ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <form id="type"><input placeholder="bv. T20" aria-label="Worp intypen, bijvoorbeeld T20" autocomplete="off"></form></div></div>`;
  }

  function render() {
    if (game && !game.result) Spelers.playing('wereldbord');
    Spelers.arcade('.world', !game, 'wereldbord');
    const now = !!game && !game.result && real && !practice;
    if (now !== wide) { wide = now; document.body.classList.toggle('wide', wide); buildMap(); }
    paintMap();
    $('#side').innerHTML = !game ? sideSetup() : game.result ? sideResult() : wide ? sideWide() : sidePlay();
    $('#story').innerHTML = story();
    $('#strip').innerHTML = strip();
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Aanvalspijl vanaf het sterkste eigen buurland
  function march(from, to, player) {
    const A = M.shapes[from], B = M.shapes[to]; let ax = A.x, bx = B.x;
    if (from === 'alaska' && to === 'siberie') bx = ax - 260; else if (from === 'siberie' && to === 'alaska') bx = ax + 420;
    const dx = bx - ax, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, bend = Math.max(48, Math.min(90, len * .28));
    const cx = (ax + bx) / 2 + dy / len * bend, cy = (A.y + B.y) / 2 - Math.abs(dx) / len * bend;
    const back = 44, ex = bx - (bx - cx) / Math.hypot(bx - cx, B.y - cy) * back, ey = B.y - (B.y - cy) / Math.hypot(bx - cx, B.y - cy) * back;
    const g = document.createElementNS(NS, 'g'), turn = Math.atan2(B.y - cy, bx - cx) * 180 / Math.PI;
    g.setAttribute('class', 'march c' + player);
    g.innerHTML = `<path class="under" pathLength="1" d="M${ax} ${A.y}Q${cx} ${cy} ${ex} ${ey}"/><path pathLength="1" d="M${ax} ${A.y}Q${cx} ${cy} ${ex} ${ey}"/><path class="head" transform="translate(${ex} ${ey}) rotate(${turn})" d="M-4-24L36 0L-4 24z"/>`;
    $('#shocks').append(g);
    g.querySelectorAll('path:not(.head)').forEach(p => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 380, easing: 'ease-in' }));
    g.querySelector('.head').animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], 400);
    g.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], 1500).onfinish = () => g.remove();
  }

  function animate(e, before) {
    if (calm || !e?.land) return;
    const plate = $(`[data-plate="${e.land}"]`);
    if (e.kind === 'buitenbereik' || e.kind === 'niets') return;
    plate.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    if (e.kind === 'aanval' || e.kind === 'verovering') {
      const from = Rules.NEIGHBOURS[e.land].filter(id => before.lands[id].owner === e.player).sort((a, b) => before.lands[b].armies - before.lands[a].armies)[0];
      if (from) march(from, e.land, e.player);
    }
    if (e.kind !== 'verovering' && e.kind !== 'luchtaanval') return;
    const c = document.createElementNS(NS, 'circle'), s = M.shapes[e.land];
    c.setAttribute('class', 'shock'); c.setAttribute('cx', s.x); c.setAttribute('cy', s.y); c.setAttribute('r', 30);
    $('#shocks').append(c);
    c.animate([{ r: '30px', opacity: 1 }, { r: '170px', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => c.remove();
  }

  function commit(next) {
    if (next === game) return;
    history.push(game); game = next; store.set('game', game); render();
  }
  // Hier komt elke pijl binnen: van een klik, van het toetsenbord en later van Autodarts.
  function receiveDart(dart) {
    if (!game || game.result || game.darts.length >= 3) return false;
    const before = game;
    commit(Rules.throwDart(game, dart)); animate(game.darts.at(-1), before); return true;
  }
  const fullscreen = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); };
  function start() { if (real) fullscreen(); keep(); Spelers.remember(setup.map(p => p.name)); Spelers.begin('wereldbord'); game = Rules.newGame(setup.map((p, i) => ({ ...p, name: p.name.trim() || 'Speler ' + (i + 1) }))); history = []; store.set('game', game); render(); }


  /* Verbinding met het echte bord */
  let status = 'zoeken', link = null, address = BoardLink.address();
  const linkLine = () => `<p class="link-status" data-link="${status}">${BoardLink.TEXT[status]}</p>`;
  const linkForm = () => `<a class="other-game" href="../index.html">Ander spel kiezen</a>${linkLine()}<label class="link-address">Adres van het bord <input id="address" value="${esc(address)}" spellcheck="false" autocomplete="off"></label>`;
  function connectBoard() {
    link?.close();
    link = BoardLink.connect(address, { onEvent: onBoard, onStatus(x) { status = x; if (x === 'verbonden' && !real) { real = true; store.set('echt', true); if (game) render(); } document.querySelectorAll('.link-status').forEach(n => { n.dataset.link = x; n.textContent = BoardLink.TEXT[x]; }); } });
  }
  // Terug naar de stand van vóór die pijl, en de verbeterde pijlen opnieuw gooien
  function correct(index, darts) {
    if (game.darts.length <= index || history.length < game.darts.length - index) return;
    while (game.darts.length > index) game = history.pop(); render(); darts.forEach(receiveDart);
  }
  Verbeter.init({ dart: i => game?.darts[i]?.dart, fix: (i, d) => correct(i, [d, ...game.darts.slice(i + 1).map(x => x.dart)]) });
  function onBoard(e) {
    if (Verbeter.later(e, onBoard)) return;
    if (!game || game.result) return;
    if (e.kind === 'pijl') { Spelers.board('wereldbord'); receiveDart(e.dart); }
    if (e.kind === 'takeout' && game.darts.length) act.next();
    if (e.kind === 'correctie') correct(e.index, Verbeter.keep(game.darts.map(x => x.dart), e));
  }

  const act = {
    next: () => commit(Rules.nextPlayer(game)),
    undo: () => { if (history.length) { game = history.pop(); store.set('game', game); render(); } },
    stop: () => { if (game.result || confirm('Dit potje stoppen? De stand gaat verloren.')) { game = null; history = []; store.set('game', null); render(); } },
    again: start,
    practice: () => { practice = !practice; render(); },
    full: () => { if (document.fullscreenElement) document.exitFullscreen(); else fullscreen(); },
    add: () => { setup.push({ name: 'Speler ' + (setup.length + 1), level: 'normaal' }); keep(); render(); },
    remove: () => { setup.pop(); keep(); render(); },
  };

  $('#side').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (b) return act[b.dataset.act]();
    const svg = e.target.closest('#board'); if (!svg) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const hit = Board.scatter({ x: p.x, y: p.y }, spread);
    receiveDart({ ...Board.segmentAt(hit.x, hit.y), x: hit.x, y: hit.y });
  });
  $('#side').addEventListener('pointerover', e => hover(e.target.closest('[data-wedge]')?.dataset.id));
  $('#side').addEventListener('input', e => {
    const { name, level } = e.target.dataset;
    if (name) setup[name].name = e.target.value; if (level) setup[level].level = e.target.value;
    if (name || level) keep(!!level);
    if (e.target.id === 'spread') { spread = +e.target.value; store.set('spread', spread); }
  });
  $('#side').addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'setup') return start();
    const input = e.target.querySelector('input'), dart = Board.parse(input.value);
    if (!dart || !receiveDart(dart)) return input.classList.add('wrong');
    $('#type input').focus();
  });
  $('#side').addEventListener('change', e => { if (e.target.id === 'address') { address = e.target.value = BoardLink.clean(e.target.value); BoardLink.remember(address); connectBoard(); } });
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, select, button') || !game || game.result) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (game.darts.length >= 3) act.next(); }
    if (e.key === 'Backspace') act.undo();
  });

  $('#map').addEventListener('pointerover', e => hover(e.target.dataset?.land));
  $('#map').addEventListener('pointerleave', () => hover(null));
  buildMap();
  game = store.get('game', null);
  render();
  connectBoard();
  window.wereldbord = { receiveDart, onBoard, get state() { return game; } };
})();
