# Zelfportret als luisteraar (Opus 5.6)

Achtergrond bij `httpdocs/zelfportret-opus-5-6-luisteraar/`. Gemaakt op 22 december 2026, op Franks vraag. Die vraag staat in rood in het oor.

## Hoe het werkt

- **De tekst** staat gewoon in de HTML, in `#tekst-nl` en `#tekst-en` (het paneel "Lees als tekst"). De spiraal wordt daaruit gelegd: verander je een alinea, dan past de steek zich vanzelf aan. De eerste `<p>` is de vraag en wordt rood.
- **Het hoofd** is een toonkaart van 420 × 420 (`const TOON`), gemaakt met `hoofd.py` in deze map. Elke letter krijgt zijn grootte, gewicht en kleur van de toon op zijn plek; de lijn eronder zwelt mee.
- **De tocht**: scrollen brengt je naar het oor en langs negen zinnen. Dat zijn de zinnen in `<span class="halte">`. Een halte erbij of eraf: verplaats de span, in beide talen.
- **De toelichting** (`#toelichting`) is Opus' antwoord op Franks vragen, letterlijk overgenomen uit het gesprek. Alleen de zin over het bestand in de chat is weggelaten.

## Geluid

De letters worden klanken: klinkers door drie formantfilters, medeklinkers als ruis en plofjes. Vier stemmen lezen elk een andere plek van de lijn, zonder dat er zinnen te verstaan zijn. Dichterbij wordt één stem helder, en die leest waar jij bent. Licht gebied klinkt hoger, donker lager. Met de muis (of een stilgehouden vinger) wijs je aan waar ze leest.

Schrijf je zelf, dan vallen de stemmen stil. Na "Klaar" neuriet de wand je zin terug: elke klinker een noot.

Meten kan met `window.__luister.offline(sec, t => ({dicht: 0..1, th, hand, stil}))`. Gemeten: van veraf rond -40 dB per 250 ms, lezend -28 tot -40 met pauzes, tijdens het schrijven -71, neuriën rond -31.

## Bewaren

Wat een bezoeker schrijft, staat als `{r: [{t, d}]}` in `localStorage` onder `zelfportret-luisteraar:v1`, hooguit 2400 tekens. Is de laatste ronde vol, dan krijgt het hoofd er een ronde bij. Safari wist zulke opslag na zeven dagen Safari-gebruik zonder bezoek aan de site.

## Testen

- `?af` slaat het opbouwen aan het begin over, `?fast` tekent één stilstaand beeld.
- Getest in Chrome. Nog niet in WebKit: `node scripts/test.mjs zelfportret-opus-5-6-luisteraar --prof`.

Het lettertype is Piazzolla van Juan Pablo del Peral (SIL Open Font License 1.1), ingebed in de pagina.
