# Rondje Raak

Race met klompen op wieltjes over een bartafel. Voor 2 spelers, of alleen tegen de computer. Dit is de eerste helft van het spel: later bepaalt de uitslag met hoeveel punten je aan het darten begint. Een nipte zege is 200 tegen 220, een ruime 180 tegen 240.

Een race duurt ongeveer 2 minuten. Er zijn drie banen: De Toog, De Biljarttafel en Het Terras.

| | Controller | Speler 1 | Speler 2 |
|---|---|---|---|
| Sturen | linker stick of kruisje | A en D | pijltjes |
| Gas | A of RT | W | pijl omhoog |
| Rem en achteruit | B of LT | S | pijl omlaag |
| Drift | RB | Shift links | Shift rechts |
| Voorwerp gebruiken | X | E | Enter |
| Pauze | Start | Escape | Escape |

- **Drift:** houd de knop vast in een bocht. Zie je gele vonken, laat dan los voor een turbo.
- **Kroonkurken:** geven een turbo, een plas bier (valt achter je) of een bitterbal (rolt naar je tegenstander).
- **Rode viltjes:** geven een turbo als je eroverheen rijdt.
- **Naast de baan** rijd je half zo snel. Afsnijden zet je terug op de baan.

Een browser ziet een controller pas als je er een knop op indrukt. Onder "Controllers testen" zie je wat er binnenkomt en hoeveel beelden per seconde de computer haalt. Is dat te weinig, dan tekent de race zichzelf vanzelf iets grover.

`node tools/simuleer.js` meet de duur van een race en de verschillen, `node --test tests/*.test.js` controleert de regels.
