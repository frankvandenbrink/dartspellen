# Natte Voeten

Platformspel voor 2 spelers, of alleen tegen de computer. Twee schapen plukken klavertjes in een polder die steeds onderloopt. Wie na 2 minuten de meeste heeft, wint. Net als bij Rondje Raak bepaalt de uitslag later met hoeveel punten je aan het darten begint: 200 tegen 220 bij een nipte zege, tot 180 tegen 240.

| | Controller | Speler 1 | Speler 2 |
|---|---|---|---|
| Lopen | linker stick of kruisje | A en D | pijltjes |
| Springen | A | W of spatie | pijl omhoog |
| Kopstoot | X of B | E of Shift links | Enter of Shift rechts |
| Omlaag door een platform | stick omlaag | S | pijl omlaag |
| Pauze | Start | Escape | Escape |

- **Het water** komt vier keer op, steeds na een sirene van 3 seconden. De rode stippellijn laat zien tot waar.
- **Nat geworden?** Dat kost 3 klavertjes. Je wordt vanzelf omhoog gespoeld.
- **Op de ander springen** kost die 3 klavertjes, een kopstoot 2. Ze vallen op de grond en iedereen mag ze oprapen.
- **De laatste 20 seconden** groeit er een gouden klaver, goed voor 5.
- **Velden:** De Dijk, De Molen (de wieken nemen je mee) en De Haven (boten drijven, de kraan zwaait).

`node tools/simuleer.js` meet de balans, `node --test tests/*.test.js` controleert de regels.
