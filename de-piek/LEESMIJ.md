# De Piek

Kerstspel voor 1 tot 6 spelers, tegen elkaar. Open `index.html`; er hoeft niets geïnstalleerd te worden.

## Spelregels
- In de boom hangen twintig ballen in rijen van 6, 5, 4, 3 en 2. Elk nummer van het bord komt één keer voor, elke boom opnieuw geschud.
- De onderste rij is vrij. Een bal hoger komt vrij als een van de twee ballen vlak eronder weg is.
- Van onder naar boven zijn de ballen 10, 20, 30, 40 en 50 punten waard. Dubbel telt twee keer, triple drie keer.
- De piek is vrij zodra er een bal van 50 weg is. De roos haalt hem er in één keer af. Bij 25 wiebelt hij, en de tweede keer valt hij, ook als een ander gooit. 200 punten, en dan volgt een nieuwe boom.
- Is de boom helemaal kaal, dan is één keer 25 genoeg. Pakt niemand hem binnen twee rondes, dan waait hij eraf zonder punten.
- Drie bomen, de meeste punten wint.
- Niveau Makkelijk: het vak ernaast telt voor de helft, en één keer 25 is genoeg voor de piek.

## Bestanden
- `js/engine.js` regels, `js/scene.js` tekening, `js/sound.js` geluid en deuntje, `js/app.js` bediening
- `node --test tests/*.test.js` en `node tools/simuleer.js` (speelduur en winstkansen)

Het spel luistert mee met Autodarts op poort 3180, net als de andere spellen. Zonder bord klik je op een bal of typ je je worp in. Verkeerd herkend? Gebruik Pijl terug.
