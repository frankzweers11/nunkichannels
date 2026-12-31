# nunkichannels

Statische site (nunkichannels.nl): een verzameling scrollende "wanden", elk één zelfstandige HTML-pagina met inline JavaScript en Canvas 2D. Geen framework, geen bundler.

## Indeling

```
httpdocs/            wat live gaat (rsync-doel)
  <slug>/index.html  één wand (de bron, en de Nederlandse pagina op /<slug>/)
  index.html         gegenereerd: de homepage, de zoeker
  zender/<slug>/     gegenereerd: de zoeker op één zender, om te delen, met de OG-kaart van die zender
  gids/index.html    gegenereerd: de gids, alles op een rij met een zin als filter
  <slug>/film/       gegenereerd: de filmspeler, met de strook beeldjes en de stille lus
  404.html           de pagina voor een adres dat niet bestaat; met de hand geschreven, één bestand, beide talen
  en/                gegenereerd: de Engelse homepage, gids, filmspelers en wanden
  nav.js, nav.css    gegenereerd: de zoeker, voor de homepage en onder elke wand
  fonts/             Archivo, het lettertype van de site; op een wand alleen voor de knoppen bovenin
  site.json          naam en baseUrl
  pages.json         gegenereerd door build.py
  geluid/            gegenereerd: het geluid bij de lus van elke zender, en flitsen.mp3 met van elk een flard
  images/og, thumbs  gegenereerd door build.py (Engelse versies in og/en, thumbs/en)
  images/zenders     gegenereerd: het grote beeld per zender, in drie breedtes (-g, -m, -k), en in lus/ de stille lus van elke wand
  sitemap.xml, robots.txt   sitemap met beide talen
scripts/
  build.py           scant wanden, maakt thumbs, pages.json en SEO, en roept zenders.py aan
  zenders.json       het register: elke wand, elk portret en elke film met nummer, kleur, maker en onderwerp
  zenders.py         maakt daaruit alles buiten de wanden: homepage, gids, filmspelers, nav, beelden, OG-kaarten
  zenders-beelden.json  gegenereerd: waaruit elk beeld gemaakt is, zodat alleen wat verandert opnieuw gaat
  lussen.mjs         neemt de lus van een wand op, en het geluid erbij, met per wand een regie
  kaarten.mjs        maakt de OG-kaarten: een foto van de zoeker op elke zender
  site/              de vorm van de site: zoeker.html, zender.css, zender.js, home.html, gids.html, film.html, en openen.js (een wand openen met geluid)
  test-site.mjs      test de zoeker, de gids, de filmspeler, het geluid en de voet onder een wand in WebKit
  klank.js           het geluid van elke wand (zie "Geluid"); build.py zet het inline in elke wand
  touch.js           vinger-als-hand, kantelen/schudden en trillen op telefoon en iPad; build.py zet het inline in elke wand
  lees.js            de leeslaag op de telefoon: zinnen per vel in NL/EN onderin beeld; build.py zet het inline in elke wand met een tekstbestand
  lees/<slug>.json   die zinnen, per vel
  taal.js            de getekende tekst van een wand in de gekozen taal (NUNKI_T); build.py zet het inline in elke wand met een vertaalbestand
  taal/<slug>.json   per wand: zin → vertaling, en regels voor zinnen met getallen
  stem/<slug>.json   opnames van een wand die echt spreekt, per taal, met de tijd per woord (documentatie/stemmen.md)
  stem/<slug>.lijn.json   alleen de tijden, als de wand helemaal wordt voorgelezen; het geluid staat in httpdocs/<slug>/stem/
  i18n.json          site-teksten in NL en EN: zoeker, gids, filmspeler, de knoppen bovenin, en titels per wand
  stem.mjs           neemt een zin op met de vaste ElevenLabs-stem (documentatie/stemmen.md)
  deploy.sh          build + rsync naar de VPS (standaard een proef)
  na-uitrol.sh       na de rsync: rechten van httpdocs en de versie voor het dashboard
  descriptions.json, seo.json   meta-beschrijving en SEO-tekst per wand, per taal ({nl, en})
  shots.json         screenshot-posities
deploy/site.conf     wat bij deze site hoort: domein, doel op de VPS, build, preview en de paden om na te lopen
.claude/skills/      rechtzetten, live-zetten en voorlezen (ElevenLabs): gedeeld met de andere repo's, de bron staat in de nunkistar-repo
documentatie/        achtergrondmateriaal per wand (cel, film, one-6gmatrix, oude veld-wand), stemmen.md (de twee vaste stemmen)
film/                films uit code (Blender + Python); beelden in .cache/, de mp4 staat niet in git
```

`zelfportret/` is alleen een doorverwijzing.

## Zenders

Alles op de site is een zender op één schaal. De plaats in `scripts/zenders.json` is het nummer, op volgorde van verschijnen: een nieuwe zender komt onderaan en een nummer verandert nooit (één keer wel, op 23 december 2026: Fable 5 is het oudste portret en ging naar 1). Is een wand elders begonnen, dan staat dat als `herkomst` (`naam`, `url`) in zijn regel: de zoeker, de gids en een strook onder de wand noemen die maker, met een link. Het logo is de draaiknop. De site heeft geen eigen kleur: grond en inkt komen van de zender waar de naald op staat.

- **De zoeker** is de homepage en staat ook onder elke wand (`nav.js` maakt hem daar in een schaduwboom, afgestemd op de volgende). Tussen twee zenders schuiven de beelden in repen door elkaar. Elke zender heeft er een eigen adres, `/zender/hart/` (Engels `/en/zender/hart/`), en de adresbalk loopt mee als je draait. Dat is het adres om te delen: het geeft de OG-kaart van hart en opent de zoeker op hart. Een `#` kan dat niet, want die stuurt een browser of Facebook nooit mee; oude links als `/#hart` werken nog en springen naar het nieuwe adres. Voor zoekmachines blijft de wand het hoofdadres: de canonical van `/zender/hart/` is `/hart/`, en de sitemap noemt alleen de wand. `/zender/` zonder naam gaat door naar de homepage. Wie van een wand komt, begint op die wand.
- **De gids** (`/gids/`) toont alles op een rij. De keuze staat in het adres: `/gids/?maker=opus&over=water`.
- **De filmspeler** (`/<slug>/film/`) gebruikt dezelfde schaal als tijdlijn, met scènes.

Per zender in `zenders.json`: `slug`, `serie`, `maand`, `maker` (leeg = onbekend, valt weg in het filter), `over` (onderwerpen), `bg` en `ink`, `midden` (het punt van het beeld dat altijd in zicht blijft, x en y van 0 tot 1) en eventueel `uitsnede`, `stijl` (css die alleen voor de still en de lus geldt, om iets weg te laten of te verplaatsen: de naam staat al in de zoeker) en `uit_lus` (de still is het eerste beeldje van de lus). Een nieuwe serie of een nieuw onderwerp is een regel boven in hetzelfde bestand: de schaal krijgt er een rij bij en de gids een keuze.

**De lussen.** Staat de naald stil op een zender, dan gaat de still over in een lus van vijf tot negen seconden zonder geluid. De build neemt die zelf op als de wand verandert (ongeveer een halve minuut per wand, Nederlands en Engels) met `scripts/lussen.mjs`. Die geeft de wand een eigen klok, die alleen per beeldje verdergaat, dus de lus hapert nooit en gaat in het tempo van de wand zelf (`tempo` in de regie maakt hem sneller). In `REGIE` staat per wand wat er gebeurt: welke baan de muis aflegt, waar er getikt wordt, hoe lang het duurt. Een wand zonder regel krijgt zes seconden van wat hij uit zichzelf doet. De wand zelf verandert er nooit door. Een regie bekijk je zonder te bouwen met `NUNKI_LOS=8`, dat geeft acht losse beeldjes. Wie minder beweging of databesparing aan heeft, ziet alleen de still.

**De ruis.** De zoeker klinkt als een radio, en dat geluid staat aan (`geluid uit` zet het af). Bij binnenkomst komt de zender kort uit de ruis. Naast elkaar gelegen zenders wisselen in ruim een halve seconde; verder weg duurt het langer, tot 3,6 seconde, met flitsen van de zenders waar je langskomt: beeld, naam en een flard van hun eigen geluid. Er zijn nooit meer dan drie flitsen per seconde, en wie minder beweging aan heeft krijgt ze niet. Een tik op de draaiknop zoekt verder in de richting waarin je het laatst draaide (op de homepage eerst terug), keert om op zender 1 en op de nieuwste, en slaat "nog vrij" over; daar kom je alleen door er zelf heen te draaien. `shuffle`, in het rijtje ernaast, springt naar een willekeurige zender die je in dit tabblad nog niet had (`nunki:gehad`); zijn ze allemaal geweest, dan begint hij opnieuw. Vóór de eerste klik of toets mag een browser niets laten horen: tot dan staat er `geluid aan`, en die eerste klik laat hem meteen horen. De flarden staan achter elkaar in één mp3, op volgorde van nummer. De build maakt ze uit het geluid bij de lussen.

**Het geluid bij de lus.** Staat de naald stil, dan hoor je de zender zolang je blijft, in een spoor dat precies zo lang is als zijn lus en ermee gelijk loopt. De build neemt het op met dezelfde regie en op dezelfde vaste klok als het beeld: de wand krijgt een rekenende `AudioContext` die per half beeldje een stukje verder gaat (`NEP` in `lussen.mjs`), dus een tik valt op het beeldje waarop je hem ziet. Moet er voor het geluid iets anders dan voor het beeld, dan staat dat in `KLANK`. De kopie van de wand waar de build mee werkt heeft geen opgenomen stem; met `stem: true` in `KLANK` komt die erbij (uit `scripts/stem/`), en dan krijgt elke taal een eigen spoor (`geluid/en/`), zoals bij de luisteraar. Alle sporen zijn even luid gemaakt en naadloos rond. In de zoeker volgt het geluid het beeld: lopen ze meer dan een tiende uit elkaar, dan schuift het geluid bij. Onder een wand klinkt een zender één keer, want daar speelt de wand zelf al.

**De OG-kaarten** zijn de zoeker zelf: `zenders.py` zet hem per zender en per taal klaar en `kaarten.mjs` maakt er een foto van, met het beeld, de naam, de schaal en de kleurenbalk. De buren staan ook op de schaal, dus na een nieuwe zender worden alle kaarten vernieuwd. De kaart van de homepage tekent `og_beeld()`.

Verander je de vorm, bewerk dan `scripts/site/` en draai de build. De homepage, `gids/`, `film/`, `nav.js` en `nav.css` bewerk je nooit met de hand.

## Geluid

Een browser geeft pas geluid na een klik, en die klik telt niet meer op een volgende pagina. "Open de wand" is hier toch die klik: `scripts/site/openen.js` opent de wand ter plekke, in een venster (iframe) over de pagina, en maakt tijdens de klik een `AudioContext` die de wand te leen krijgt. Zo komt iedereen binnen met geluid, vanuit de zoeker, de gids, de voet onder een wand en bij een taalwissel. Het adres, de titel, terug, vooruit en herladen werken als bij een gewone pagina, en de link blijft een gewone link (cmd-klik, zoekmachines).

- Naar huis gaat ook met geluid. Ligt de homepage al onder het venster, dan gaat het venster dicht en staat de naald op de wand waar je was; anders (rechtstreeks op een wand, na een taalwissel, vanuit de gids of de film) opent de homepage zelf in een venster met een geleende `AudioContext`. Het adres volgt de naald (`NUNKI_ADRES`). Aan of uit op een wand gaat mee naar huis: wie het daar uitzette, vindt de radio stil, en wie een wand met geluid had, vindt de radio aan, ook als die eerder uit stond. Zet je thuis alleen de radio uit, dan opent een wand nog steeds met geluid; zet je hem thuis aan, dan klinkt ook de volgende wand.
- Wie rechtstreeks op het adres van een wand komt, krijgt geluid bij de eerste klik, tik of toets.
- Rechtsboven staat in tekst wat een klik doet: `geluid uit` als het klinkt, anders `geluid aan`. Wie het uitzet, houdt het uit op de volgende wanden, tot het tabblad dichtgaat.
- De naam naast de n en alle knoppen rechtsboven vallen samen weg, zodat alleen de n blijft staan: zodra je naar beneden scrolt, en anders na zes seconden stilte (`WEG_JS` en `RUST` in `build.py`). Ze komen terug als je omhoog scrolt, met de muis of een vinger bij de bovenrand, en met Tab. Een tik op de plek van een verborgen knop haalt alleen de rij terug. Heeft een eigen knop van de wand iets nieuws te melden (een gevonden hartje, een nieuwe boventoon), dan komt de rij even terug.
- `scripts/klank.js` staat in elke wand. Elke `AudioContext` loopt daar langs één volumeknop, dus stil maken hoeft een wand niet te kunnen en een eigen geluidsknop heeft hij niet.
- De afspraak met een wand is `window.audio()`: die zet zijn geluid aan. Heeft een wand zelf een begin waar je op klikt (opus 5.5, sonnet 5.5, fable 5.2), dan opent `audio()` dat ook. `audio()` komt al bij het laden: moet de wand eerst iets klaarzetten, dan wacht hij daar zelf op.
- Een wand zonder geluid staat in `ZONDER_GELUID` in `build.py`. Die heeft geen knop en opent als een gewone pagina, net als een film.

## Twee talen

Elk adres heeft één taal: Nederlands op `/` en `/<slug>/`, Engels op `/en/` en `/en/<slug>/`. Er is één bronbestand per wand; `build.py` schrijft het terug als Nederlandse pagina en maakt de Engelse in `httpdocs/en/`, met `<title>`, `<html lang>`, meta, OG-beeld, SEO-tekst, canonical en `hreflang` in de eigen taal. De taalwissel rechtsboven (`english`, op een telefoon `en`) is een link naar het andere adres en houdt je scrollplek vast. Op de server is `/en/` gewoon een map: geen extra regels nodig.

## Bouwen

```sh
python3 -m pip install -r requirements.txt   # Pillow
python3 scripts/build.py
```

Voor de screenshots is Google Chrome nodig (headless), voor een film en voor de lussen ffmpeg, en voor de lussen en de OG-kaarten ook node met `npm install`. Ontbreekt dat, dan blijven de bestaande lussen en kaarten staan en zegt de build het. Draai de build na elke wijziging aan een wand.

## Testen

```sh
npm install && npx playwright-core install webkit   # eenmalig
node scripts/test.mjs <slug> --shot                 # één wand; of --prof, --phone, --engine chrome
node scripts/test-site.mjs                          # alles buiten de wanden, op nunkichannels.test; --alleen <deel> voor een deel
```

Welke software waarvoor dient staat in [documentatie/software.md](documentatie/software.md).

## Een nieuwe wand toevoegen

1. Maak `httpdocs/<slug>/index.html`. Zet `<title>naam · ondertitel</title>` (Nederlands; schrijf je de wand in het Engels, zet dan beide talen in `scripts/i18n.json`) en een `background:#hex` als themakleur.
2. De pagina moet zonder externe bestanden werken (ook vanaf `file://`) en met `?fast` synchroon een goed still tonen. Twee uitzonderingen: `lieve-nunki` heeft een mp4 naast zich staan, die pas laadt als je de film start, en de luisteraar heeft zijn voorleesstem per alinea in `stem/`.
3. Laat de bovenhoeken vrij: build.py plaatst links het naamlabel en rechts het geluid en de taalwissel. Zet het geluid aan in `window.audio()` (of een `function audio()`).
4. Voeg een beschrijving toe in `scripts/descriptions.json` en `scripts/seo.json` (`{"nl": …, "en": …}`), de titel in de andere taal in `scripts/i18n.json`, en een scrollpositie in `scripts/shots.json`. Getekende tekst vertaal je in `scripts/taal/<slug>.json`.
5. Zet onderaan `scripts/zenders.json` een regel voor de wand. Vergeet je dat, dan doet hij toch mee, met zijn themakleur, en zegt de build het.
6. Beweegt de wand pas als je iets doet, geef hem dan een regel in `REGIE` in `scripts/lussen.mjs`.
7. `python3 scripts/build.py`.

## Een film toevoegen

Zet onderaan `scripts/zenders.json` een zender met `serie: "film"` en een `film`-blok: `bron` (de mp4 in `httpdocs/`), `duur` in seconden, `still` (de seconde van het stilstaande beeld), eventueel `lus` (van, tot: een kort stukje dat stil meespeelt in de zoeker), `scenes` (`op`, `naam`, `bij`: de toelichting) en eventueel `ondertitels` per taal. Er zijn twee soorten:

- **Met een eigen pagina**, zoals `lieve-nunki`: de film heeft een eigen `httpdocs/<slug>/index.html` en de speler komt op `/<slug>/film/`.
- **Zonder eigen pagina**: zet `naam` en `onder` (`{"nl": …, "en": …}`) in de zender zelf. De speler is dan de pagina, op `/<slug>/`.

## Werkwijze

Alleen `main` gaat live, en een merge zet niets live: uitrollen is een eigen stap.

1. Werk op een branch, niet op `main`. Draai de build en commit ook wat de build wijzigt (de Engelse pagina's, OG-beelden, thumbs, `pages.json`, `sitemap.xml`).
2. Frank bekijkt de branch op https://nunkichannels.test. Herd toont de hoofdmap op de Mac; die staat dan op de branch.
3. Een PR naar `main`. Na akkoord samenvoegen op GitHub.
4. De Mac rechtzetten met de skill `rechtzetten`: terug naar `main`, pullen, de gemergde branch opruimen, bouwen en de preview nalopen.
5. Live zetten met de skill `live-zetten` (alleen Frank start die), of met de hand zoals hieronder.

De twee skills staan in `.claude/skills/`. Ze zijn in elke site-repo gelijk: wijzig ze in de nunkistar-repo (`Hosting/skills/`), niet hier. Wat per site verschilt, lezen ze uit `deploy/site.conf`: het domein, het doel op de VPS, de build, de preview en de paden om na te lopen.

## Deployen

```sh
scripts/deploy.sh               # proef: bouwen en tonen wat er zou veranderen
scripts/deploy.sh --uitvoeren   # bouwen en echt versturen
```

Het script bouwt en synchroniseert `httpdocs/` met `--delete` naar de VPS: wat lokaal niet in `httpdocs/` staat, verdwijnt van de server. Het doel en de opdracht om te bouwen staan in `deploy/site.conf` (`NUNKI_RSYNC_TARGET` en `NUNKI_RSYNC_PATH` overschrijven het doel voor één keer).

- **De proef** verstuurt niets en werkt altijd. Hij vergelijkt op inhoud (`--checksum`) en toont dus alleen wat echt anders is dan op de server. Staat de werkmap niet klaar voor een uitrol, dan zegt hij waarom.
- **`--uitvoeren` eist `main`:** de werkmap staat op `main`, die is gelijk aan `main` op GitHub, en `git status` is leeg, ook na de build. Anders weigert het script. Zo is wat live staat altijd een commit van `main`, en klopt de commit die het dashboard toont.
- **`--uitvoeren --toch`** rolt toch uit. Het dashboard toont dan de branch, en "+ los werk" als er bestanden buiten git bij zaten. Alleen voor een noodgeval.
- **Rol uit vanuit de hoofdmap op de Mac.** De build bewaart de schermafbeeldingen van de wanden in `.cache/shots` (niet in git). In een verse kopie of een worktree ontbreekt die map, en ook `node_modules`: verandert er dan een wand, dan kan de build de lus, het geluid en de OG-kaart niet maken.
- **De build laat beelden met rust** zolang de wand niet verandert. Twee foto's van dezelfde wand zijn nooit precies gelijk (het hart klopt), dus onthoudt hij uit welke versie elk beeld komt: `scripts/thumbs.json` voor de thumbs, `scripts/zenders-beelden.json` voor de rest. Commit die twee mee. Wil je een thumb toch opnieuw, haal dan het bestand weg en draai de build.

Na een echte uitrol zet `scripts/na-uitrol.sh` de map `httpdocs` op de server terug op 750 en schrijft het `httpdocs/.deploy/versie`: de commit die live staat, voor dashboard.nunkistar.nl. Dat hulpscript is in elke site-repo hetzelfde; de bron staat in de nunkistar-repo (`Hosting/skills/`), de uitleg in `Hosting/vps/README.md`, "De versie van een site met rsync".
