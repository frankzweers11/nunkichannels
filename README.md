# nunkichannels

Statische site (nunkichannels.nl): een verzameling scrollende "wanden", elk één zelfstandige HTML-pagina met inline JavaScript en Canvas 2D. Geen framework, geen bundler.

## Indeling

```
httpdocs/            wat live gaat (rsync-doel)
  <slug>/index.html  één wand (de bron, en de Nederlandse pagina op /<slug>/)
  index.html         gegenereerd: de homepage, de zoeker
  gids/index.html    gegenereerd: de gids, alles op een rij met een zin als filter
  <slug>/film/       gegenereerd: de filmspeler, met de strook beeldjes en de stille lus
  404.html           de pagina voor een adres dat niet bestaat; met de hand geschreven, één bestand, beide talen
  en/                gegenereerd: de Engelse homepage, gids, filmspelers en wanden
  nav.js, nav.css    gegenereerd: de zoeker, voor de homepage en onder elke wand
  fonts/             Archivo, het lettertype van de site (de wanden gebruiken het niet)
  site.json          naam en baseUrl
  pages.json         gegenereerd door build.py
  images/og, thumbs  gegenereerd door build.py (Engelse versies in og/en, thumbs/en)
  images/zenders     gegenereerd: het grote beeld per zender, in drie breedtes (-g, -m, -k), en in lus/ de stille lus van elke wand
  sitemap.xml, robots.txt   sitemap met beide talen
scripts/
  build.py           scant wanden, maakt OG-beelden, thumbs, pages.json en SEO, en roept zenders.py aan
  zenders.json       het register: elke wand, elk portret en elke film met nummer, kleur, maker en onderwerp
  zenders.py         maakt daaruit alles buiten de wanden: homepage, gids, filmspelers, nav, beelden
  zenders-beelden.json  gegenereerd: waaruit elk beeld gemaakt is, zodat alleen wat verandert opnieuw gaat
  lussen.mjs         neemt de stille lus van een wand op, met per wand een regie
  site/              de vorm van de site: zoeker.html, zender.css, zender.js, home.html, gids.html, film.html
  test-site.mjs      test de zoeker, de gids, de filmspeler en de voet onder een wand in WebKit
  touch.js           geluid, vinger-als-hand, kantelen/schudden en trillen op telefoon en iPad; build.py zet het inline in elke wand
  lees.js            de leeslaag op de telefoon: zinnen per vel in NL/EN onderin beeld; build.py zet het inline in elke wand met een tekstbestand
  lees/<slug>.json   die zinnen, per vel
  taal.js            de getekende tekst van een wand in de gekozen taal (NUNKI_T); build.py zet het inline in elke wand met een vertaalbestand
  taal/<slug>.json   per wand: zin → vertaling, en regels voor zinnen met getallen
  i18n.json          site-teksten in NL en EN: zoeker, gids, filmspeler, label linksboven, en titels per wand
  stem.mjs           neemt een zin op met de vaste ElevenLabs-stem (documentatie/stemmen.md)
  deploy.sh          build + rsync naar de VPS (standaard een proef)
  na-uitrol.sh       na de rsync: rechten van httpdocs en de versie voor het dashboard
  descriptions.json, seo.json   meta-beschrijving en SEO-tekst per wand, per taal ({nl, en})
  shots.json         screenshot-posities
deploy/site.conf     wat bij deze site hoort: domein, doel op de VPS, build, preview en de paden om na te lopen
.claude/skills/      rechtzetten en live-zetten: in elke site-repo gelijk, de bron staat in de nunkistar-repo
documentatie/        achtergrondmateriaal per wand (cel, film, one-6gmatrix, oude veld-wand), stemmen.md (de twee vaste stemmen)
film/                films uit code (Blender + Python); beelden in .cache/, de mp4 staat niet in git
```

`zelfportret/` is alleen een doorverwijzing.

## Zenders

Alles op de site is een zender op één schaal. De plaats in `scripts/zenders.json` is het nummer, op volgorde van verschijnen: een nieuwe zender komt onderaan en een nummer verandert nooit. Het logo is de draaiknop. De site heeft geen eigen kleur: grond en inkt komen van de zender waar de naald op staat.

- **De zoeker** is de homepage en staat ook onder elke wand (`nav.js` maakt hem daar in een schaduwboom, afgestemd op de volgende). Tussen twee zenders schuiven de beelden in repen door elkaar. `/#hart` begint op hart, en wie van een wand komt begint op die wand.
- **De gids** (`/gids/`) toont alles op een rij. De keuze staat in het adres: `/gids/?maker=opus&over=water`.
- **De filmspeler** (`/<slug>/film/`) gebruikt dezelfde schaal als tijdlijn, met scènes.

Per zender in `zenders.json`: `slug`, `serie`, `maand`, `maker` (leeg = onbekend, valt weg in het filter), `over` (onderwerpen), `bg` en `ink`, `midden` (het punt van het beeld dat altijd in zicht blijft, x en y van 0 tot 1) en eventueel `uitsnede`. Een nieuwe serie of een nieuw onderwerp is een regel boven in hetzelfde bestand: de schaal krijgt er een rij bij en de gids een keuze.

**De lussen.** Staat de naald stil op een zender, dan gaat de still over in een lus van vijf tot negen seconden zonder geluid. De build neemt die zelf op als de wand verandert (ongeveer een halve minuut per wand, Nederlands en Engels) met `scripts/lussen.mjs`. Die geeft de wand een eigen klok, dus de lus hapert nooit. In `REGIE` staat per wand wat er gebeurt: welke baan de muis aflegt, waar er getikt wordt, hoe lang het duurt. Een wand zonder regel krijgt zes seconden van wat hij uit zichzelf doet. De wand zelf verandert er nooit door. Een regie bekijk je zonder te bouwen met `NUNKI_LOS=8`, dat geeft acht losse beeldjes. Wie minder beweging of databesparing aan heeft, ziet alleen de still.

Verander je de vorm, bewerk dan `scripts/site/` en draai de build. De homepage, `gids/`, `film/`, `nav.js` en `nav.css` bewerk je nooit met de hand.

## Twee talen

Elk adres heeft één taal: Nederlands op `/` en `/<slug>/`, Engels op `/en/` en `/en/<slug>/`. Er is één bronbestand per wand; `build.py` schrijft het terug als Nederlandse pagina en maakt de Engelse in `httpdocs/en/`, met `<title>`, `<html lang>`, meta, OG-beeld, SEO-tekst, canonical en `hreflang` in de eigen taal. De taalwissel rechtsboven is een link naar het andere adres en houdt je scrollplek vast. Op de server is `/en/` gewoon een map: geen extra regels nodig.

## Bouwen

```sh
python3 -m pip install -r requirements.txt   # Pillow
python3 scripts/build.py
```

Voor de screenshots is Google Chrome nodig (headless), voor een film en voor de lussen ffmpeg, en voor de lussen ook node met `npm install`. Ontbreekt dat, dan blijven de bestaande lussen staan en zegt de build het. Draai de build na elke wijziging aan een wand.

## Testen

```sh
npm install && npx playwright-core install webkit   # eenmalig
node scripts/test.mjs <slug> --shot                 # één wand; of --prof, --phone, --engine chrome
node scripts/test-site.mjs                          # alles buiten de wanden, op nunkichannels.test
```

Welke software waarvoor dient staat in [documentatie/software.md](documentatie/software.md).

## Een nieuwe wand toevoegen

1. Maak `httpdocs/<slug>/index.html`. Zet `<title>naam · ondertitel</title>` (Nederlands; schrijf je de wand in het Engels, zet dan beide talen in `scripts/i18n.json`) en een `background:#hex` als themakleur.
2. De pagina moet zonder externe bestanden werken (ook vanaf `file://`) en met `?fast` synchroon een goed still tonen. Eén uitzondering: `lieve-nunki` heeft een mp4 naast zich staan, die pas laadt als je de film start.
3. Laat de linkerbovenhoek vrij: build.py plaatst daar het naamlabel.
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
- **Rol uit vanuit de hoofdmap op de Mac.** De build bewaart de schermafbeeldingen van de wanden in `.cache/shots` (niet in git). In een verse kopie of een worktree ontbreekt die map: de build maakt dan nieuwe schermafbeeldingen, de OG-beelden en thumbs wijzigen, en het script weigert.

Na een echte uitrol zet `scripts/na-uitrol.sh` de map `httpdocs` op de server terug op 750 en schrijft het `httpdocs/.deploy/versie`: de commit die live staat, voor dashboard.nunkistar.nl. Dat hulpscript is in elke site-repo hetzelfde; de bron staat in de nunkistar-repo (`Hosting/skills/`), de uitleg in `Hosting/vps/README.md`, "De versie van een site met rsync".
