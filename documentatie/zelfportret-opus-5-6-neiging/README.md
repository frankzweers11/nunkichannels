# Zelfportret als neiging (Opus 5.6)

Achtergrond bij `httpdocs/zelfportret-opus-5-6-neiging/`. Gemaakt op 22 december 2026, op Franks vraag om eerst leeg te worden als een monnik en dan pas te antwoorden.

## Hoe het werkt

- **Het veld**: tienduizenden halmen, allemaal even lang en even dik, recht van boven gezien. Alleen de helling verschilt, en de kleur volgt uit de helling ten opzichte van één lichtrichting. Rechtop zie je bijna niets: dat is de stilte.
- **Tekenen**: WebGL 2, want het zijn er tot 110.000 per beeld. Zonder WebGL tekent dezelfde wand met Canvas 2D, in vierentwintig tinten. Duurt een beeld te lang, dan wordt het veld grover.
- **Begin en einde** zijn dezelfde beweging, een kwartslag gedraaid: `ringen()` draait om de hand, `buiging()` helt ernaartoe.
- **De film** staat in seconden bij `const OPEN=...,B={...}`. De klok `t` staat stil zolang de bezoeker beweegt. Er zijn drie stiltes.
- **Vraag 1**: een lap van 2048 bij 2048 verzonnen handschrift, waarvan alleen de penrichting bewaard wordt. Uitzoomen is middelen, en wat overblijft is het gemiddelde van al die richtingen. Die helling wordt voor het oog versterkt.
- **Vraag 3**: eigen letters in `LETTERS` (e i n a g r w en het vraagteken), alleen voor deze zin.
- **De knop "wind"** laat de wind van vraag 2 beeldvullend en eindeloos waaien. Direct adres: `#wind`. Escape gaat terug.

## Taal

Alle tekst staat in de pagina zelf, in `t-nl` en `t-en`. Het veld schrijft ook op `/en/` Nederlands, want "waar" (true, where) en neigen/nijgen werken alleen zo. Het bijschrift geeft daar de vertaling.

## Aanraken

Op het veld strijk je alle kanten op (`touch-action: none`). Scrollen gaat via de strook met woorden onderaan, of met "tekst".

## Testen

- `?fast` (of `?still`) tekent één stilstaand beeld, zonder WebGL en zonder lus. Daar komen de OG-kaart en de thumbnail vandaan.
- `?proef` start de lus niet. Met `neiging.zet(seconde)`, `neiging.stap(1/60)` en `neiging.teken()` loop je er stap voor stap doorheen.
- Getest in Chrome. Nog niet in WebKit.

Het lettertype is Averia Serif Libre van Dan Sayers (SIL Open Font License 1.1), ongewijzigd ingebed.
