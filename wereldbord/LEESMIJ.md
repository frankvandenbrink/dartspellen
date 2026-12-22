# Wereldbord

Veroveringsspel voor 2 tot 4 spelers op een dartbord. Losse webapp.

## Starten
Kopieer deze map en open `index.html` in Chrome of Chromium. Er hoeft niets geïnstalleerd te worden en internet is niet nodig.
Druk op F11 voor volledig scherm.

## Spelregels
- Elk land heeft een nummer op het dartbord. Nummers en landen worden elk potje opnieuw geschud. Je gooit 3 pijlen per beurt.
- Eigen land: legers erbij (1, dubbel 2, triple 3). Vijandelijk buurland: legers eraf, op nul is het van jou.
- 25: 2 legers in je zwakste grensland. Roos: tot 3 legers weg bij het sterkste land van de sterkste tegenstander, er blijft altijd 1 staan.
- Heel werelddeel aan het begin van je beurt: 1 tot 3 legers extra. Geen land meer: je mag overal binnenvallen.
- 2 spelers: 12 rondes of 15 landen. 3 spelers: 9 rondes of 13 landen. 4 spelers: 7 rondes of 12 landen.

## Bestanden
- `js/rules.js` spelregels, `js/board.js` maten van het dartbord, `js/app.js` scherm, `js/map-data.js` gegenereerde kaart
- `tests/` testen: `node --test tests/*.test.js`
- `tools/` kaart en reliëf opnieuw maken, en `simuleer.js` voor de balans

## Autodarts
Het spel luistert mee met de Board Manager van Autodarts op poort 3180 (getest met versie 1.0.7) en stuurt zelf niets terug.
Draait het spel op de dartcomputer, dan werkt het vanzelf. Vanaf een andere computer vul je op het startscherm het adres in, of open je `index.html?bord=192.168.1.50`.
Pijlen eruit halen geeft de beurt door. Zonder bord speel je met nepdarts.
Is het bord verbonden, dan vult de kaart het hele scherm en vervalt het getekende dartbord. Met de knop Nepdarts haal je het terug.
