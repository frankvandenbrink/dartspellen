// Genereert js/map-data.js uit Natural Earth (publiek domein) via world-atlas.
// npm i world-atlas topojson-client polygon-clipping
// node maak-kaart.mjs <pad naar map-data.js>
import fs from 'fs';
import { createRequire } from 'module';
import * as topo from 'topojson-client';
import pc from 'polygon-clipping';
const require = createRequire(import.meta.url);
const world = JSON.parse(fs.readFileSync(require.resolve('world-atlas/countries-50m.json')));

const R = {
  canada: ['Canada', 'St. Pierre and Miquelon'],
  groenland: ['Greenland', 'Iceland'],
  middenamerika: ['Mexico','Guatemala','Belize','Honduras','El Salvador','Nicaragua','Costa Rica','Panama','Cuba','Haiti','Dominican Rep.','Jamaica','Bahamas','Puerto Rico'],
  andes: ['Venezuela','Colombia','Ecuador','Peru','Bolivia','Guyana','Suriname','Trinidad and Tobago'],
  brazilie: ['Brazil'],
  argentinie: ['Argentina','Chile','Uruguay','Paraguay','Falkland Is.'],
  scandinavie: ['Norway','Sweden','Finland','Denmark','Estonia','Latvia','Lithuania'],
  westeuropa: ['United Kingdom','Ireland','France','Spain','Portugal','Belgium','Netherlands','Luxembourg','Germany','Switzerland','Austria','Italy','Liechtenstein','Andorra','Monaco','San Marino','Vatican','Malta','Slovenia'],
  oosteuropa: ['Poland','Czechia','Slovakia','Hungary','Croatia','Bosnia and Herz.','Serbia','Montenegro','Kosovo','Albania','Macedonia','North Macedonia','Greece','Bulgaria','Romania','Moldova','Ukraine','Belarus'],
  noordafrika: ['Morocco','W. Sahara','Algeria','Tunisia','Libya','Egypt','Mauritania','Mali','Niger','Senegal','Gambia','Guinea-Bissau','Guinea','Sierra Leone','Liberia',"Côte d'Ivoire",'Ghana','Togo','Benin','Burkina Faso','Nigeria'],
  centraalafrika: ['Chad','Sudan','S. Sudan','Ethiopia','Eritrea','Djibouti','Somalia','Somaliland','Kenya','Uganda','Rwanda','Burundi','Dem. Rep. Congo','Congo','Gabon','Eq. Guinea','Cameroon','Central African Rep.'],
  zuidafrika: ['Tanzania','Angola','Zambia','Malawi','Mozambique','Zimbabwe','Botswana','Namibia','South Africa','Lesotho','eSwatini','Madagascar'],
  middenoosten: ['Turkey','Cyprus','N. Cyprus','Syria','Lebanon','Israel','Palestine','Jordan','Iraq','Iran','Kuwait','Saudi Arabia','Bahrain','Qatar','United Arab Emirates','Oman','Yemen','Georgia','Armenia','Azerbaijan','Turkmenistan','Uzbekistan','Tajikistan','Kyrgyzstan','Afghanistan'],
  india: ['India','Pakistan','Nepal','Bhutan','Bangladesh','Sri Lanka','Siachen Glacier'],
  china: ['China','Mongolia','North Korea','South Korea','Japan','Taiwan','Hong Kong','Macao'],
  zuidoostazie: ['Myanmar','Thailand','Laos','Vietnam','Cambodia','Malaysia','Indonesia','Philippines','Brunei','Timor-Leste','Singapore'],
  australie: ['Australia','New Zealand','Papua New Guinea','New Caledonia','Solomon Is.','Vanuatu','Fiji'],
  siberie: ['Kazakhstan'], alaska: [], vs: [],
};
const wrap=lon=>lon<-169?lon+360:lon;
const features = topo.feature(world, world.objects.countries).features;
const polys = f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
const area = ring => Math.abs(ring.reduce((s,[x,y],i)=>{const [u,v]=ring[(i+1)%ring.length];return s+x*v-u*y},0)/2);
const parts = Object.fromEntries(Object.keys(R).map(k=>[k,[]]));
const where = {}; for (const k in R) for (const n of R[k]) where[n]=k;
const missed=[], found=new Set();
const box=(a,b)=>[[[a,-89],[b,-89],[b,89],[a,89],[a,-89]]];
for (const f of features) {
  const n=f.properties.name, ps=polys(f).map(p=>n==='Russia'?p.map(r=>r.map(([x,y])=>[wrap(x),y])):p).filter(p=>area(p[0])>0.35);
  if (n==='Russia') { parts.oosteuropa.push(...pc.intersection(ps, box(15,60))); parts.siberie.push(...pc.difference(ps, box(15,60))); }
  else if (n==='United States of America') for (const p of ps) { const [x,y]=p[0][0]; if (y<24) continue; ((x<-129||x>170)&&y>50?parts.alaska:parts.vs).push(p); }
  else if (n==='France') parts.westeuropa.push(...ps.filter(p=>p[0][0][1]>35)), parts.andes.push(...ps.filter(p=>p[0][0][1]<=35&&p[0][0][1]>0&&p[0][0][0]<-50));
  else if (where[n]) { found.add(n); parts[where[n]].push(...ps); }
  else if (ps.length) missed.push(n);
}
console.log('niet toegewezen:', missed.join(', '));
console.log('naam niet gevonden:', Object.keys(where).filter(n=>!found.has(n)).join(', '));

// Miller-projectie, de kaart begint op 169° westerlengte (Beringstraat)
const W=1600, k=W/(2*Math.PI), miller=lat=>1.25*Math.log(Math.tan(Math.PI/4+.4*lat*Math.PI/180))*k;
const TOP=miller(83.2)+6, H=Math.round(TOP-miller(-56.5));
const proj=([lon,lat])=>[(wrap(lon)+169)/360*W, TOP-miller(Math.max(lat,-80))];
// Vereenvoudigt lijnen tot een halve pixel nauwkeurig (Douglas-Peucker), dat scheelt veel tekenwerk
const simplify=(q,tol=.55)=>{ if(q.length<3) return q; const keep=new Uint8Array(q.length); keep[0]=keep[q.length-1]=1; const todo=[[0,q.length-1]];
  while(todo.length){ const [a,b]=todo.pop(), [ax,ay]=q[a],[bx,by]=q[b],len=Math.hypot(bx-ax,by-ay); let far=0,at=-1;
    for(let i=a+1;i<b;i++){ const d=len?Math.abs((bx-ax)*(ay-q[i][1])-(ax-q[i][0])*(by-ay))/len:Math.hypot(q[i][0]-ax,q[i][1]-ay); if(d>far){far=d;at=i;} }
    if(far>tol){keep[at]=1;todo.push([a,at],[at,b]);} } return q.filter((_,i)=>keep[i]); };
const line=(pts,close)=>{ const q=simplify(pts.map(proj)); if(close&&q.length<4) return ''; return 'M'+q.map(c=>c.map(v=>+v.toFixed(1)).join(' ')).join('L')+(close?'z':''); };
const names={alaska:'Alaska',canada:'Canada',groenland:'Groenland',vs:'Verenigde Staten',middenamerika:'Midden-Amerika',andes:'Andes',brazilie:'Brazilië',argentinie:'Argentinië',scandinavie:'Scandinavië',westeuropa:'West-Europa',oosteuropa:'Oost-Europa',noordafrika:'Noord-Afrika',centraalafrika:'Centraal-Afrika',zuidafrika:'Zuidelijk Afrika',middenoosten:'Midden-Oosten',india:'India',china:'China',zuidoostazie:'Zuidoost-Azië',australie:'Australië',siberie:'Siberië'};
const at={alaska:[-152,66],canada:[-106,58],groenland:[-41,73],vs:[-99,39.5],middenamerika:[-101,22],andes:[-72,1],brazilie:[-49,-11],argentinie:[-66,-35],scandinavie:[17,65],westeuropa:[1,46.5],oosteuropa:[41,55.5],noordafrika:[3,22],centraalafrika:[25,5],zuidafrika:[24,-20],middenoosten:[49,31],india:[78,21],china:[104,37],zuidoostazie:[110,5],australie:[134,-25],siberie:[98,62]};
const shapes={};
for (const k in parts) {
  // Eerst doorschuiven, dan samenvoegen: zo verdwijnt de naad op 180° door Siberië
  const shifted=parts[k].filter(p=>k!=='alaska'||p[0][0][0]>-168.9).map(p=>[p.map(r=>r.map(([x,y])=>[wrap(x),y]))]);
  const u=pc.union(...shifted);
  const [x,y]=proj(at[k]);
  shapes[k]={name:names[k],d:u.map(p=>p.map(r=>line(r,true)).join('')).join(''),x:Math.round(x),y:Math.round(y)};
}
const keep=topo.mesh(world,world.objects.countries,(a,b)=>a!==b);
fs.writeFileSync(process.argv[2],'// Gegenereerd door tools/maak-kaart.mjs. Bron: Natural Earth (publiek domein).\nwindow.MapData='+JSON.stringify({width:W,height:H,shapes,borders:keep.coordinates.map(c=>line(c)).join('')})+';\n');
console.log({W,H,kb:Math.round(fs.statSync(process.argv[2]).size/1024)});
