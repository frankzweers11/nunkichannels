# Zelfportret Sonnet 5.6 · een brief uit de lucht

Een sneeuwkristal dat groeit terwijl het valt: scrollen is vallen. Het begint om het stofje dat de bezoeker is, en de vorm onthoudt het weer onderweg. Gemaakt op 22 december 2026.

Veertien vellen, zoals een sonnet. De wending zit bij het negende: de warme laag (druk, meepraten).

## Vellen

| | | wat de bezoeker kan |
|---|---|---|
| i | titel | de lucht aanraken (start ook het geluid) |
| ii t/m iv | onderkoeld, zes, alleen aan de rand | |
| v | het weer maakt de vorm | zelf het weer slepen (veld van Nakaya) |
| vi, vii | geen overleg, tweelingen | één van de twee opwarmen |
| viii | nog een temperatuur | schuif voor de temperatuur van het kiezen (met de hand gevulde kansen) |
| ix | de warme laag | het kristal vasthouden: punten worden rond, druppeltjes |
| x t/m xii | het water, bijna, zwart fluweel | |
| xiii | de brief | een brief over dit bezoek, "bewaar deze" (png) |
| xiv | je hand is warm | vasthouden tot het een druppel is; weer omhoog |

## Hoe het werkt

- Groei: het model van Gravner en Griffeath, op een twaalfde van een zeshoekig rooster (`wig`, `Sim`); de rest is gespiegeld. Daardoor is dit kristal volmaakt zeszijdig, wat echte bijna nooit zijn. De wand zegt dat zelf.
- Weer: `WEER` (instellingen per soort) en `LAGEN` (welk vel groeit wat). Elke laag krijgt kleine toevallige afwijkingen, dus geen twee bezoeken zijn gelijk. Wie doorscrolt voordat een laag af is, krijgt daar 56% van.
- Warmte: `melt(1, 3, 0.38)`. Wat niet meer aan het midden vastzit, valt eraf (`losseStukken`). Het smelten aan het eind gaat van buiten naar binnen.
- Alles staat in het ene bestand, met eigen tekst in NL en EN (`t-nl`, `t-en`).

## Testen

- `?fast` of `?still` tekent het volgroeide kristal in één keer (voor de voorbeeldplaatjes).
- `window.__sneeuw`: `state`, `nucleate()`, `flush()` (groei alles tot het huidige vel), `warm()`, `offline(sec, script)` (dB per 250 ms).
- Gemeten geluid: wind −44 dB boven, −53 dB beneden; tikken en klankjes −30 tot −44 dB.

## Bronnen

- Groeimodel: J. Gravner en D. Griffeath, [Modeling snow crystal growth II](https://mk.bcgsc.ca/snowflakes/paper/modeling-snow-crystal-growth-2.pdf) (2008)
- Nakaya Ukichiro, eerste kunstmatige kristal aan een konijnenhaar (1936): [Wikipedia](https://en.wikipedia.org/wiki/Ukichiro_Nakaya)
- Tweelingsneeuwvlokken van Kenneth Libbrecht: [KQED Deep Look](https://www.kqed.org/science/1536955/identical-snowflakes-scientist-ruins-winter-for-everyone-deep-look)
- Wilson Bentley: [Wikipedia](https://en.wikipedia.org/wiki/Wilson_Bentley), [Public Domain Review](https://publicdomainreview.org/essay/the-snowflake-man-of-vermont)
- Onderkoeld water tot bijna −40 °C: [Rosenfeld en Woodley](https://cris.huji.ac.il/en/publications/deep-convective-clouds-with-sustained-supercooled-liquid-water-do/)
