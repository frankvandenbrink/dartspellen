// Genereert js/map-data.js uit Natural Earth (publiek domein) via world-atlas.
// npm i world-atlas topojson-client polygon-clipping ; node maak-kaart.mjs <pad naar map-data.js>
import fs from 'fs';
import { createRequire } from 'module';
import * as topo from 'topojson-client';
import pc from 'polygon-clipping';
const world = JSON.parse(fs.readFileSync(createRequire(import.meta.url).resolve('world-atlas/countries-50m.json')));
const W = 1440, H = 1080, rad = Math.PI / 180, LON = 8 * rad, LAT = 52 * rad;
// Vlaktegetrouwe azimutale projectie: Europa zoals je het kent, zonder opgeblazen noorden
const raw = ([lon, lat]) => { const l = lon * rad - LON, p = lat * rad, k = Math.sqrt(2 / (1 + Math.sin(LAT) * Math.sin(p) + Math.cos(LAT) * Math.cos(p) * Math.cos(l))); return [k * Math.cos(p) * Math.sin(l), -k * (Math.cos(LAT) * Math.sin(p) - Math.sin(LAT) * Math.cos(p) * Math.cos(l))]; };
const SITES = [
  ['geiser', 'de Geiser', 'IJsland', -19, 64.8, 1], ['vuurtoren', 'de Vuurtoren', 'Ierland', -8, 53, 1], ['klok', 'de Big Ben', 'Londen', -.8, 52, 1], ['molen', 'de Molen', 'Kinderdijk', 4.8, 52, 1],
  ['eiffel', 'de Eiffeltoren', 'Parijs', 2.3, 48, 0], ['belem', 'de Toren van Belém', 'Lissabon', -8.8, 39.2, 1], ['alhambra', 'het Alhambra', 'Granada', -3.4, 37.6, 1], ['paella', 'de Paella', 'Barcelona', .8, 41.7, 1],
  ['berg', 'de Matterhorn', 'Zwitserland', 7.7, 46, 0], ['colosseum', 'het Colosseum', 'Rome', 12.8, 42, 1], ['poort', 'de Brandenburger Tor', 'Berlijn', 12.8, 52, 0], ['rad', 'het Reuzenrad', 'Kopenhagen', 11, 55.9, 1],
  ['schip', 'het Vikingschip', 'Oslo', 10, 60.8, 1], ['sauna', 'de Sauna', 'Finland', 26, 62.3, 1], ['stad', 'het Zwarthoofdenhuis', 'Riga', 24.5, 56.8, 1], ['paleis', 'het Cultuurpaleis', 'Warschau', 21, 52.2, 0],
  ['brug', 'de Kettingbrug', 'Boedapest', 19, 47.3, 0], ['kasteel', 'Kasteel Bran', 'Roemenië', 25.5, 45.5, 0], ['tempel', 'het Parthenon', 'Athene', 22.8, 38.6, 1], ['galata', 'de Galatatoren', 'Istanbul', 29, 41, 1],
];
const pts = SITES.map(s => raw([s[3], s[4]])), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
const M = { l: 110, r: 110, t: 120, b: 130 }, k = Math.min((W - M.l - M.r) / (Math.max(...xs) - Math.min(...xs)), (H - M.t - M.b) / (Math.max(...ys) - Math.min(...ys)));
const ox = W / 2 - k * (Math.max(...xs) + Math.min(...xs)) / 2, oy = (H + M.t - M.b) / 2 - k * (Math.max(...ys) + Math.min(...ys)) / 2;
const proj = c => { const [x, y] = raw(c); return [ox + k * x, oy + k * y]; };
// Buren uit elkaar schuiven tot elk gebouw en nummer ruimte heeft
const home = SITES.map(s => proj([s[3], s[4]])), at = home.map(p => [...p]), DX = 158, DY = 172;
for (let n = 0; n < 4000; n++) { at.forEach((a, i) => { a[0] += (home[i][0] - a[0]) * .004; a[1] += (home[i][1] - a[1]) * .004; }); for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) { const dx = (at[i][0] - at[j][0]) / DX, dy = (at[i][1] - at[j][1]) / DY, d = Math.hypot(dx, dy) || .01; if (d < 1) { const f = (1 - d) * .25 / d; at[i][0] += dx * f * DX; at[j][0] -= dx * f * DX; at[i][1] += dy * f * DY; at[j][1] -= dy * f * DY; } }
  at.forEach(a => { a[0] = Math.min(W - 90, Math.max(90, a[0])); a[1] = Math.min(H - 95, Math.max(90, a[1])); }); }
const simplify = (q, tol = 1) => { if (q.length < 3) return q; const keep = new Uint8Array(q.length); keep[0] = keep[q.length - 1] = 1; const todo = [[0, q.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(), [ax, ay] = q[a], [bx, by] = q[b], len = Math.hypot(bx - ax, by - ay); let far = 0, i0 = -1; for (let i = a + 1; i < b; i++) { const d = len ? Math.abs((bx - ax) * (ay - q[i][1]) - (ax - q[i][0]) * (by - ay)) / len : Math.hypot(q[i][0] - ax, q[i][1] - ay); if (d > far) { far = d; i0 = i; } } if (far > tol) { keep[i0] = 1; todo.push([a, i0], [i0, b]); } } return q.filter((_, i) => keep[i]); };
const str = (q, z) => 'M' + q.map(c => c.map(v => Math.round(v * 10) / 10).join(' ')).join('L') + (z ? 'z' : '');
const window_ = [[[-45, 22], [70, 22], [70, 78], [-45, 78], [-45, 22]]], land = [];
const area = r => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y; }, 0) / 2);
for (const f of topo.feature(world, world.objects.countries).features) for (const p of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) { let c; // Rusland loopt over de datumgrens
  const q = f.properties.name === 'Russia' ? p.map(r => r.map(([x, y]) => [x < -160 ? x + 360 : x, y])) : p; try { c = pc.intersection(q, window_); } catch { continue; } land.push(...c); }
const d = pc.union(...land.map(p => [p])).map(p => p.map(r => simplify(r.map(proj))).filter(r => r.length > 3 && area(r) > 30).map(r => str(r, true)).join('')).join('');
const inside = c => c[0] > -40 && c[0] < 62 && c[1] > 25 && c[1] < 76;
const borders = topo.mesh(world, world.objects.countries, (a, b) => a !== b).coordinates.filter(l => l.every(inside)).map(l => str(simplify(l.map(proj)))).join('');
const sites = SITES.map(([id, name, place, , , coast], i) => ({ id, name, place, coast: !!coast, x: Math.round(at[i][0]), y: Math.round(at[i][1]) }));
fs.writeFileSync(process.argv[2], `// Gegenereerd door tools/maak-kaart.mjs. Bron: Natural Earth (publiek domein).\n(function (root, data) { if (typeof module === 'object' && module.exports) module.exports = data; else root.MapData = data; })(typeof self !== 'undefined' ? self : this, ${JSON.stringify({ width: W, height: H, land: d, borders, sites })});\n`);
let min = 9; for (let i = 0; i < 20; i++) for (let j = 0; j < i; j++) min = Math.min(min, Math.hypot((at[i][0] - at[j][0]) / DX, (at[i][1] - at[j][1]) / DY)); console.log('kb', fs.statSync(process.argv[2]).size / 1024 | 0, 'kleinste afstand', min.toFixed(2), 'grootste verschuiving', Math.max(...at.map((a, i) => Math.hypot(a[0] - home[i][0], a[1] - home[i][1]))).toFixed(0));
