# Zombies op het bord

Samenwerkspel voor 1 tot 6 spelers op een dartbord. Losse webapp.

## Starten
Kopieer deze map en open `index.html` in Chrome of Chromium. Er hoeft niets geïnstalleerd te worden. F11 is volledig scherm.

## Spelregels
- Zombies lopen over de nummervakken naar het huis in de roos. Gooi op hun nummer: single 1 schade, dubbel 2, triple 3.
- Slenteraar 1 leven, renner 1 leven maar snel, bruut 3 levens, baas 6 levens.
- 25: granaat, 1 schade aan alles dicht bij het huis. Roos: 3 schade aan alle zombies.
- Een misser helpt niet: de zombies lopen gewoon door. Alleen op makkelijk telt een pijl in het buurvak als treffer.
- Eén team: samen vijf levens, zes golven en één teamscore. De zombies lopen altijd door, ook als je je pijlen haalt.
- Elke beurt komen er drie zombies bij, bovenop wat er nog loopt. Een golf is drie beurten. Daarna worden er ramen hersteld: 1 op makkelijk, 2 op normaal en moeilijk.
- Wat overblijft van een dubbel of triple slaat door naar de zombie die het dichtst bij het huis is.
- Een zombie vlak voor het huis neerhalen is 'net op tijd' en telt dubbel.

## Bestanden
- `js/engine.js` regels, `js/scene.js` tekening, `js/sound.js` geluid, `js/app.js` bediening, `js/board.js` maten van het bord (kopie uit wereldbord)
- `node --test tests/*.test.js` en `node tools/simuleer.js` (speelduur en moeilijkheid)

## Autodarts
Het spel luistert mee met de Board Manager van Autodarts op poort 3180 (getest met versie 1.0.7) en stuurt zelf niets terug.
Draait het spel op de dartcomputer, dan werkt het vanzelf. Vanaf een andere computer vul je op het startscherm het adres in, of open je `index.html?bord=192.168.1.50`.
Pijlen eruit halen geeft de beurt door. Zonder bord speel je met nepdarts.
