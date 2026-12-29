# Dartspellen

Zeven eigen dartspellen voor op een scherm naast het bord. Ze lezen je worpen uit via de Board Manager van Autodarts die lokaal draait, en werken ook zonder bord met nepdarts.

| Spel | Spelers | Waar het om gaat |
|---|---|---|
| [Wereldbord](wereldbord/LEESMIJ.md) | 2 tot 4, tegen elkaar | Verover twintig landen, elk met een eigen nummer op het bord |
| [Zombies op het bord](zombies/LEESMIJ.md) | 1 tot 6, als team | Elke beurt drie zombies erbij: houd ze samen weg bij het huis |
| [Kaasalarm](kaasalarm/LEESMIJ.md) | 1 tot 6, als team | Klim door een grachtenpand omhoog, langs de rollende kazen, en versla de rat |
| [Rondje Raak](rondje-raak/LEESMIJ.md) | 1 of 2 | Race met controllers of toetsenbord over de bartafel. Het dartdeel volgt nog |
| [Natte Voeten](natte-voeten/LEESMIJ.md) | 1 of 2 | Platformspel met controllers of toetsenbord in een polder die onderloopt. Het dartdeel volgt nog |
| [Eendenjacht](eendenjacht/LEESMIJ.md) | 1 tot 6, om de punten | Raak het nummer van de eend voordat hij wegvliegt |
| [De Piek](de-piek/LEESMIJ.md) | 1 tot 6, tegen elkaar | Gooi de ballen uit de kerstboom en pak de piek voor 200 punten |

![De Piek](start/de-piek.jpg)

![Kaasalarm](start/kaasalarm.jpg)

![Zombies op het bord](start/zombies.jpg)

## Starten

- **Op een Linux-computer met Firefox en Python 3:** `./start.sh` start een kleine webserver die alleen op die computer bereikbaar is, en opent het keuzescherm.
- **Ergens anders:** draai `python3 -m http.server 4180 --bind 127.0.0.1` in deze map en open `http://localhost:4180`.

Er is niets te installeren of te bouwen: het is gewone HTML, CSS en JavaScript.

## Verbinden met het bord

De spellen luisteren mee op poort 3180 van de Board Manager (getest met versie 1.0.7) en sturen zelf niets terug. Draait het spel op de dartcomputer zelf, dan gaat dat vanzelf. Vanaf een andere computer vul je op het startscherm het adres van het bord in.

Dit is een hobbyproject en geen product van Autodarts. De koppeling is niet officieel gedocumenteerd en kan bij een update stoppen met werken.

## Een pijl verbeteren

Heeft het bord een pijl verkeerd gemeten, klik dan op die pijl en wijs op het dartbord aan waar hij echt zit. Dat kan in elk spel, zolang de pijlen van die beurt nog in beeld staan. Het spel wacht zolang het venster open is. Verbetert Autodarts zelf een pijl, dan nemen de spellen dat ook over. De code hiervoor staat in `gedeeld/`.

## Spelers en highscores

Namen worden bewaard zodra je een spel start, en gelden voor alle spellen. Op het startscherm klik je een bewaarde naam aan of uit. De ranglijsten staan op `highscores.html`, en op het openings- en eindscherm van elk spel.

- Alleen potjes met minstens één pijl van het echte bord tellen mee.
- Wereldbord telt gewonnen potjes, Zombies en Kaasalarm de teamscore per niveau, Eendenjacht en De Piek de beste score per speler. De Piek telt vanaf twee spelers.
- Alles staat in de browser van de computer waarop je speelt (localStorage). Wis je daar de sitegegevens, dan zijn namen en scores weg.

## Testen

```sh
node --test */tests/*.test.js
```

Met `node tools/simuleer.js` in de map van een spel meet je de moeilijkheid en de speelduur.

## Van anderen

- Kaartgegevens: Natural Earth (publiek domein).
- Lettertypen: de licenties staan in de map `fonts` van elk spel.
