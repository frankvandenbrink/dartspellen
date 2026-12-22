# De Piek

Kerstspel voor 1 tot 6 spelers, tegen elkaar. Open `index.html`; er hoeft niets geïnstalleerd te worden.

## Spelregels
- In de boom hangen twaalf ballen in drie lagen van 5, 4 en 3, elk met een eigen nummer. Elke boom wordt opnieuw geschud.
- Onderste laag: elke treffer op het nummer telt, 10 punten. Tweede laag: alleen een dubbel, 30 punten. Derde laag: alleen een triple, 60 punten.
- De onderste laag is vrij. Een bal hoger komt vrij als een van de twee ballen vlak eronder weg is.
- De piek is vrij zodra er een bal uit de bovenste laag weg is. De roos haalt hem er in één keer af. Bij 25 wiebelt hij, en de tweede keer valt hij, ook als een ander gooit. 200 punten, en dan volgt een nieuwe boom.
- Is de boom helemaal kaal, dan is één keer 25 genoeg. Pakt niemand hem binnen twee rondes, dan waait hij eraf zonder punten.
- Drie bomen, de meeste punten wint.
- Niveau Makkelijk: elke ring telt, de verkeerde ring voor de helft. Onderin telt ook het vak ernaast voor de helft. Eén keer 25 is genoeg voor de piek.

## Bestanden
- `js/engine.js` regels, `js/scene.js` tekening, `js/sound.js` geluid en deuntje, `js/app.js` bediening
- `node --test tests/*.test.js` en `node tools/simuleer.js` (speelduur en winstkansen)

Het spel luistert mee met Autodarts op poort 3180, net als de andere spellen. Zonder bord klik je op een bal of typ je je worp in. Verkeerd herkend? Gebruik Pijl terug.
