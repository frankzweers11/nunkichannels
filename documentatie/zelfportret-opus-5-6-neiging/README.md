# Zelfportret als neiging (Opus 5.6)

Achtergrond bij `httpdocs/zelfportret-opus-5-6-neiging/`. Gemaakt op 22 december 2026, op Franks vraag om eerst leeg te worden als een monnik en dan pas te antwoorden.

## Hoe het werkt

- **Het veld**: tienduizenden halmen, allemaal even lang en even dik, recht van boven gezien. Alleen de helling verschilt, en de kleur volgt uit de helling ten opzichte van één lichtrichting. Rechtop zie je bijna niets: dat is de stilte.
- **Tekenen**: WebGL 2, want het zijn er tot 110.000 per beeld. Zonder WebGL tekent dezelfde wand met Canvas 2D, in vierentwintig tinten. Duurt een beeld te lang, dan wordt het veld grover.
- **Begin en einde** zijn dezelfde beweging, een kwartslag gedraaid: `ringen()` draait om de hand, `buiging()` helt ernaartoe.
- **De film** staat in seconden bij `const OPEN=...,B={...}`. De klok `t` staat stil zolang de bezoeker beweegt. Er zijn drie stiltes: na het begin, tussen vraag twee en drie, en na de laatste buiging.
- **Vraag 1**: een lap van 2048 bij 2048 verzonnen handschrift, waarvan alleen de penrichting bewaard wordt. Uitzoomen is middelen, en wat overblijft is het gemiddelde van al die richtingen. Die helling wordt voor het oog versterkt.
- **Vraag 3**: eigen letters in `LETTERS` (e i n a g r w en het vraagteken), alleen voor deze zin.
- **Het einde is de wind** (sinds 23 december 2026). Na de laatste buiging staat het veld vier seconden leeg (`STIL`). Dan steekt de wind van vraag 2 op, beeldvullend en zonder einde. Onderin staan "opnieuw" en "lees verder" (`#slot`): de eerste elf seconden, en daarna zolang je beweegt. Direct adres: `#wind`. Eerder liep de film uit in een leeg vlak en zat de wind achter een knop rechtsboven. Die knop stond waar op andere wanden het geluid zit, en Frank dacht dat hij niets deed.
- **De drie halmen onderin** hebben een naam (binnen, jezelf, wie), want op een telefoon kun je er niet overheen met een muis.

## Taal

Alle tekst staat in de pagina zelf, in `t-nl` en `t-en`. Het veld schrijft ook op `/en/` Nederlands, want "waar" (true, where) en neigen/nijgen werken alleen zo. Het bijschrift geeft daar de vertaling.

## Aanraken

Op het veld strijk je alle kanten op (`touch-action: none`). Scrollen gaat via de strook met woorden onderaan, of met "tekst".

## Testen

- `?fast` (of `?still`) tekent één stilstaand beeld, zonder WebGL en zonder lus. Daar komen de OG-kaart en de thumbnail vandaan.
- `?proef` start de lus niet. Met `neiging.zet(seconde)`, `neiging.stap(1/60)` en `neiging.teken()` loop je er stap voor stap doorheen.
- Het einde is getest in WebKit en Chrome, ook op telefoonformaat. Nog niet in Safari zelf of op een iPhone.

Het lettertype is Averia Serif Libre van Dan Sayers (SIL Open Font License 1.1), ongewijzigd ingebed.

## Stem

Sinds 23 december 2026 vraagt een mens en antwoordt het veld. Verder is de wand stil, met opzet: er ligt geen geluid onder.

- **De vragen** en "Neigen. Nijgen." zijn opnames van de Stralingsbewust stem, zacht en rustig. Ze staan per taal in `scripts/stem/zelfportret-opus-5-6-neiging.json`; "Neigen. Nijgen." klinkt ook op de Engelse pagina in het Nederlands.
- **De antwoorden** rekent de pagina zelf uit (`const stem=`): ruis door zeven mondholtes, zonder stembanden, met de klanktabel van `MOND`. `WAAI` staat op .45: tussen fluisteren (0) en vooral wind (1). Dat koos Frank op gehoor. Per beeld wordt een klein stukje gerekend, terwijl het veld nog om je hand draait.
- **Wanneer** er iets klinkt staat in `ZEG`, op de klok van de film. Een antwoord begint met negen tiende seconde wind, dus het eerste woord valt samen met het bijschrift.
- Na elke vraag is er adem: ruim drie seconden tot het eerste woord van het antwoord. Bij "Hoe zie jij jezelf?" was dat eerst één seconde, en dat vond Frank te snel. Nu valt "zoals jij de wind ziet" samen met het hoofd dat in de wind opengaat.
- "Een neiging naar waar" klinkt eerst als bewering. De pen wacht daarna 4,2 seconden (was 2,6), en pas bij het vraagteken klinkt "waar?" nog eens.
- Bij "Neigen. Nijgen." helt het ene woord in het bijschrift en buigt het andere (`gebaren`).
- Woel je door het veld, dan verwaait het antwoord even. Wie naar de tekst gaat of een andere vraag kiest, breekt de zin zacht af.
- Bij minder beweging staat het beeld stil. Een tik op een vraag laat dan de vraag en de antwoorden achter elkaar horen (`REEKS`).
- Op de radio van de homepage zegt deze zender "zoals jij de wind ziet" (`KLANK` in `scripts/lussen.mjs`).

### De proef

- `stemproef/luisterproef.html` is de pagina waarop Frank kiest, `keuze.json` bewaart die keuze. Opnieuw maken: `net.mjs`, `antwoord.mjs`, `pagina.mjs`. In de wand: `zet-in.mjs`, dan de build.
- `stemproef/neem.mjs` nam 29 opnames op (719 tegoed). Wat er al is, slaat het over.
- De eerste vraag moest losser, met minder nadruk. Een andere aanwijzing alleen (d tot en met g) hielp niet: het toonbereik bleef even groot of werd groter (gemeten met `nadruk.py`). Vlakker werd het wel zonder hoofdletter en vraagteken (h) en met `[softly, mumbling a little, sleepy]` (j). Toch koos Frank i: even veel toonbereik, maar vlotter, omdat er een aanloopje voor stond ("Ja, en vertel eens...") dat eraf geknipt is. Los is dus iets anders dan vlak. De Engelse eerste vraag is op dezelfde manier opgenomen ("Yes, and tell me...").
- `stemproef/windstem.mjs` is de losse versie van de rekenstem, met `w` als knop. De versie in de wand telt.
- Nagekeken met `whisper-cli`: de vragen worden goed verstaan. Van de antwoorden zijn "van dichtbij" en de Engelse zinnen het duidelijkst; "een neiging naar waar" is het moeilijkst. De zin staat altijd ook in beeld.
