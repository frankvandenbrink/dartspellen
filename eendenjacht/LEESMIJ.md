# Eendenjacht

Dartspel voor 1 tot 6 spelers. Open `index.html`; er hoeft niets geïnstalleerd te worden.

- Elke beurt vliegen er drie eenden op. Gooi op het nummer op hun bordje voordat ze wegvliegen.
- Wilde eend 100, snelle taling 200, gouden eend 500 (verspringt elke 3,5 seconde naar het volgende vak). Dubbel ×2, triple ×3.
- 25 pakt de duurste eend, de roos pakt ze allemaal. Alle drie raak: 300 bonus. Heb je dan nog pijlen, dan volgt een gouden toegift.
- Niveau per speler: op Makkelijk blijven ze langer en telt het buurvak voor de helft, op Moeilijk zijn ze sneller weg.
- Vliegt alles weg zonder dat er een pijl in het bord zit, dan gaat de beurt vanzelf door.

Tijden en punten staan bovenin `js/engine.js`. Testen: `node --test tests/*.test.js`. Balans meten: `node tools/simuleer.js`.
Het spel luistert mee met Autodarts op poort 3180, net als de andere spellen. Zonder bord klik je op een eend.
