# Zelfportret als luisteraar (Opus 5.6)

Achtergrond bij `httpdocs/zelfportret-opus-5-6-luisteraar/`. Gemaakt op 22 december 2026, op Franks vraag. Die vraag staat in rood in het oor.

## Hoe het werkt

- **De tekst** staat gewoon in de HTML, in `#tekst-nl` en `#tekst-en` (het paneel "Lees als tekst"). De spiraal wordt daaruit gelegd: verander je een alinea, dan past de steek zich vanzelf aan. De eerste `<p>` is de vraag en wordt rood.
- **Het hoofd** is een toonkaart van 420 × 420 (`const TOON`), gemaakt met `hoofd.py` in deze map. Elke letter krijgt zijn grootte, gewicht en kleur van de toon op zijn plek; de lijn eronder zwelt mee.
- **De tocht**: scrollen brengt je naar het oor en langs negen zinnen. Dat zijn de zinnen in `<span class="halte">`. Een halte erbij of eraf: verplaats de span, in beide talen.
- **De toelichting** (`#toelichting`) is Opus' antwoord op Franks vragen, letterlijk overgenomen uit het gesprek. Alleen de zin over het bestand in de chat is weggelaten.

## Geluid

De letters worden klanken: klinkers door drie formantfilters, medeklinkers als ruis en plofjes. Vier stemmen lezen elk een andere plek van de lijn, zonder dat er zinnen te verstaan zijn. Dichterbij wordt één stem helder, en die leest waar jij bent. Licht gebied klinkt hoger, donker lager. Met de muis (of een stilgehouden vinger) wijs je aan waar ze leest.

**De negen zinnen klinken echt**, in het Nederlands en het Engels. Kom je bij een van de negen zinnen aan en sta je zo goed als stil, dan zakt het gemompel weg en zegt de Stralingsbewust stem hem. Van veraf hoor je iemand praten, van dichtbij versta je een zin.

- De stem neemt de lijn mee, dus scrollen hoeft niet. Wat nog moet klinken is lichter, de zin wordt inkt terwijl ze hem zegt.
- Scroll je haar meer dan 0,38 schermhoogte voorbij, dan zwijgt ze zacht en loopt de tocht verder vanaf waar ze was, zonder sprong (`stemTocht`). Scroll je snel langs een zin, dan klinkt hij niet.
- Bij "Volg de lijn" neemt ze het bij elke zin over (`stemVolg`). Met "minder beweging" aan spreekt ze wel, maar blijft het beeld staan.
- De opnames staan in `scripts/stem/zelfportret-opus-5-6-luisteraar.json`, per taal; de build zet alleen die van de eigen taal in de pagina (`nunki:stem`, ongeveer 0,7 MB). Zonder opname blijft het bij gemompel.
- Verander je een van die zinnen in de tekst, dan zwijgt de stem daar tot er een nieuwe opname is (melding in de console).
- Wissel je van taal, dan zwijgt de stem meteen en begint ze dezelfde zin in de andere taal. De talen lopen ongelijk (in het Engels staan vijf alinea's op een andere plek, zie `data-nr`), daarom geeft de wand zijn eigen plek door: dezelfde zin, dezelfde alinea bij "Volg de lijn", of dezelfde plek op het hoofd als je hebt ingezoomd (`NUNKI_PLEK`, `zetPlek`).
- Gemeten: stem -18 LUFS, het heldere gemompel er vlak voor -27, tijdens een zin rond -45.

**De hele lijn wordt voorgelezen**, in het Nederlands (19,7 minuten) en het Engels (19,5 minuten), sinds 23 december 2026.

- "Volg de lijn": de stem leidt en de lijn gaat op haar tempo. Wat ze gezegd heeft is inkt, wat nog komt is lichter. Slepen of scrollen legt haar stil, en waar je loslaat begint ze aan dat zinsdeel. Een tik is pauze.
- Ingezoomd leest ze wat je voor je hebt. Loopt de zin uit beeld, dan vertelt ze door tot jij verder schuift. Tik op een woord en ze begint daar, tik op waar ze leest en ze stopt.
- De tocht (scrollen) houdt zijn negen zinnen. De vraag in het midden leest ze niet voor, want die is van Frank.
- Het geluid staat per alinea in `httpdocs/zelfportret-opus-5-6-luisteraar/stem/` (per taal zo'n 37 bestanden en 9,4 MB) en laadt pas als je in de buurt bent; er zijn er hooguit drie tegelijk in het geheugen. De tijden per woord staan in de pagina (18 kB, alleen die van de eigen taal, `scripts/stem/zelfportret-opus-5-6-luisteraar.lijn.json`). Dit is een uitzondering op "geen externe bestanden": vanaf `file://` blijven alleen de negen zinnen over.
- Verander je de tekst van de lijn, dan past de som van die alinea niet meer en leest de stem niets meer voor (melding in de console). Neem de nieuwe zinnen op en draai `voorlezen/zet-samen.py` voor die taal.

Schrijf je zelf, dan vallen de stemmen stil. Na "Klaar" neuriet de wand je zin terug: elke klinker een noot.

Meten kan met `window.__luister.offline(sec, t => ({dicht: 0..1, th, hand, stil, zegt}))`, en `stand()` geeft waar je bent en wat ze zegt. Gemeten: van veraf rond -40 dB per 250 ms, lezend -28 tot -40 met pauzes, tijdens het schrijven -71, neuriën rond -31.

## Stemproef

In `stemproef/` staat hoe de opnames zijn gemaakt. Daar staan de negen zinnen van de tocht als opname met de Stralingsbewust stem (23 december 2026). In het Nederlands drie per zin: a en b zoals de zin er staat (seed 11 en 58), c met de aanwijzing `[quietly, unhurried]`. Frank koos overal c, dus het Engels is alleen zo opgenomen.

- `neem.mjs` neemt op, met de tijd per letter erbij (`/with-timestamps`). Dat werkt met onze sleutel. Een opname kost een half tegoed per teken: 27 Nederlandse opnames kostten 1.473, negen Engelse 560.
- `net.py` knipt de stilte weg, zet alles op -21 LUFS en schrijft `opnames.json`, met per woord het begin en eind in seconden. De tijden wijken rond de 0,03 s af van de echte pauzes.
- `gemompel.mjs` neemt het berekende gemompel van de wand op, als ondergrond voor de proef.
- `pagina.py` maakt `luisterproef.html` uit `pagina.html`: per zin kiezen, met het gemompel eronder (alleen Nederlands).
- `keuze.json` bewaart de keuze, `zet-in.py` maakt er `scripts/stem/zelfportret-opus-5-6-luisteraar.json` van. Daarna `scripts/build.py`.

## Voorlezen

In `voorlezen/` staat hoe de hele lijn is opgenomen:

- `neem.mjs en` neemt op wat er nog niet is; `--toon` laat alleen de verdeling en de kosten zien; `neem.mjs nl 07.14` neemt één zin opnieuw op.
- Draai `neem.mjs nl` niet zonder nummers: vijf Nederlandse alinea's (03, 07, 17, 18, 29) zijn met een oudere verdeling opgenomen, dus het script denkt dat daar stukken ontbreken en neemt ze voor niets opnieuw op.
- De stem houdt de zachte toon ongeveer honderd letters vol. Daarna wordt ze 5 dB luider en voller, ook als de aanwijzing in de tekst terugkomt. Daarom zijn het korte stukjes van hele zinnen, elk met de aanwijzing vooraan.
- `zet-samen.py nl` kiest per zin de zachtste opname, zet alles op hetzelfde volume en plakt het per alinea aan elkaar. `--meet` geeft de zinnen die nog te vol klinken. Gemeten na het samenvoegen: pauze tussen zinnen 0,5 s, volume per zin binnen 1 dB, tijd per woord binnen 0,07 s.
- `luister-nl.html` en `luister-en.html` zijn de luisterpagina's, met een nummer voor elke zin.
- Het Nederlands kostte 11.065 tegoed, waarvan 1.392 aan proeven; het Engels 9.742.

## Bewaren

Wat een bezoeker schrijft, staat als `{r: [{t, d}]}` in `localStorage` onder `zelfportret-luisteraar:v1`, hooguit 2400 tekens. Is de laatste ronde vol, dan krijgt het hoofd er een ronde bij. Safari wist zulke opslag na zeven dagen Safari-gebruik zonder bezoek aan de site.

## Testen

- `?af` slaat het opbouwen aan het begin over, `?fast` tekent één stilstaand beeld.
- De stem en de tocht zijn op 23 december 2026 nagelopen in WebKit, breed en telefoon: aankomen, doorscrollen, snel langs, terug, volgen, geluid uit en aan, minder beweging. Nog niet op een echte iPhone.
- Tekenen: 33 ms per beeld in WebKit op dubbele resolutie, met en zonder stem gelijk (30 beelden per seconde is de grens van Low Power Mode).

Het lettertype is Piazzolla van Juan Pablo del Peral (SIL Open Font License 1.1), ingebed in de pagina.
