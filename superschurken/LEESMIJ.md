# Superschurken

Samenwerkspel voor 1 tot 6 spelers. Vier schurken stelen beroemde gebouwen uit Europa. Open `index.html`; er hoeft niets geïnstalleerd te worden.

## Spelregels
- Twintig gebouwen hebben elk een nummer op het dartbord, elk potje opnieuw geschud. Gooi op het nummer van het gebouw waar een voertuig op afgaat.
- Elke beurt komen er drie voertuigen bij, bovenop wat er nog vliegt. Een golf is drie beurten, er zijn zes golven. Ze vliegen altijd door.
- Zeppelin 1 treffer, helikopter 1 treffer maar snel, duikboot op wielen 3 treffers, Reuzenzuiger 6 treffers (laatste golf, steelt drie gebouwen tegelijk).
- Dubbel telt voor 2, triple voor 3. Wat overblijft slaat door naar het voertuig dat het verst gekomen is.
- Gestolen gebouw: raak het nummer en het komt terug, 15 punten.
- 25: 1 schade aan alles wat over de helft is. Roos: 3 schade aan alles.
- Net op tijd neergehaald telt dubbel. Bij 9 gestolen gebouwen tegelijk is het voorbij, op moeilijk bij 8.
- Op makkelijk telt een pijl in het buurvak ook.

## Bestanden
- `js/engine.js` regels, `js/art.js` gebouwen, voertuigen en schurken, `js/scene.js` kaart, `js/sound.js` geluid, `js/app.js` bediening
- `js/map-data.js` is gemaakt met `tools/maak-kaart.mjs` (Natural Earth, publiek domein)
- `node --test tests/*.test.js` en `node tools/simuleer.js`

Het spel luistert mee met Autodarts op poort 3180, net als de andere spellen. Zonder bord klik je op een gebouw of typ je je worp in.
