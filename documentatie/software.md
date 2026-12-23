# Software voor het maken en testen van wanden

Wat op deze Mac staat en waarvoor het dient. De site zelf heeft geen build-afhankelijkheden; dit zijn alleen hulpmiddelen.

| Tool | Waarvoor | Installatie |
|---|---|---|
| Python 3 + Pillow | `scripts/build.py` (OG-beelden, thumbs, pages.json) | `python3 -m pip install -r requirements.txt` |
| Google Chrome | headless screenshots in de build; tweede testengine | app |
| Safari | de echte test (Frank bekijkt het hier) | app |
| Herd | lokale site op https://nunkichannels.test; levert ook node 22 (nvm) | app |
| node (Herd, v22) | draait `scripts/test.mjs`. Homebrew-node is verwijderd, er is één node | via Herd |
| playwright-core 1.50.1 | WebKit/Chrome aansturen | `npm install` |
| Playwright WebKit | Safari-engine voor tests | `npx playwright-core install webkit` (komt in `~/Library/Caches/ms-playwright`) |
| Xcode 27.2 + iOS-simulator | iOS-Safari zonder toestel, zie "Op een iPhone testen" | Xcode: app; het iOS-toestel apart, via het simulatorpaneel in de Claude-app |
| ffmpeg / ffprobe | film- en geluidsbestanden maken, knippen, analyseren (filmwand) | `brew install ffmpeg` |
| ImageMagick (`magick`) | beelden bijwerken, formaten omzetten | `brew install imagemagick` |
| sox | geluid meten en vergelijken (RMS, spectrogram), omdat Claude niet kan luisteren | `brew install sox` |
| whisper-cli | opnames van een stem terug laten verstaan (model in `~/.local/share/whisper`) | `brew install whisper.cpp` |
| ElevenLabs (`scripts/stem.mjs`) | de vaste menselijke stem, zie [stemmen.md](stemmen.md); sleutel in `.env` | account van Frank |
| Blender 5.3 | films renderen uit Python-scripts (`film/`), zonder venster | `brew install --cask blender` |
| three.js | 3D in de browser; geïnstalleerd voor proeven, nog niet gebruikt | `npm install` |
| Lighthouse | SEO, toegankelijkheid en prestaties van een pagina | `npx lighthouse https://nunkichannels.test/<slug>/ --view` |

## Een wand testen

```sh
node scripts/test.mjs <slug> --shot               # still als PNG in .cache/test
node scripts/test.mjs <slug> --prof               # ms per frame in WebKit
node scripts/test.mjs <slug> --phone --shot       # telefoon (390x844, touch)
node scripts/test.mjs <slug> --engine chrome      # in Chrome
node scripts/test.mjs <slug> --scroll 6000 --shot # een lager blad
node scripts/test.mjs <slug> --url https://nunkichannels.test
```

- Via `file://` meldt de test altijd dat `/nav.js` niet laadt. Dat is geen fout, de nav hoort bij de echte server.
- Een lage ms per frame in Chrome zegt weinig; kijk naar WebKit. Meet je ~33 ms, dan staat Low Power Mode aan of beperkt headless WebKit het. Vergelijk dan wanden onderling.
- De headless Chrome in `build.py` kan hangen bij een lopende rAF-lus: geef een wand daarom een `?fast`- of `?still`-modus die synchroon tekent.

## Op een iPhone testen

Er zijn drie manieren. Begin bovenaan en ga alleen verder als de vraag erom vraagt.

| Manier | Goed voor | Niet voor |
|---|---|---|
| Playwright, `--phone` of `test-site.mjs --alleen telefoon` | indeling, leeslaag, beelden, fouten, reeksen over alle wanden; ongeveer 3 s per wand | het gedrag van iOS zelf: het is WebKit met een klein venster en touch |
| iOS-simulator | echte iOS-Safari: tikken op canvas, adresbalk en veilige randen, geluid na de eerste tik, wisselen en naar huis | snelheid (hij draait op de Mac), de stilknop, trillen, schudden en kantelen zoals in de hand |
| De iPhone of iPad van Frank | snelheid, geluid met de stilknop aan, kantelen en schudden | reeksen |

De simulator bedienen (Claude Code in de desktop-app, gereedschap `mcp__Claude_Code_iOS_Simulator__control`):

1. `attach`: opent het paneel en start een toestel. Zelf niets opstarten.
2. `open_url` met `https://nunkichannels.test/<slug>/`.
3. `inspect` of `read_screen` leest het scherm als tekst; dat gaat sneller dan een beeld. Neem een `screenshot` voor wat op het canvas gebeurt, want dat staat niet in die tekst.
4. `tap`, `swipe` en `touch_path` voor de vinger, `rotate` voor liggend.

Vertrouwt Safari in de simulator het certificaat van Herd niet, zet het dan één keer in het draaiende toestel:

```sh
xcrun simctl keychain booted add-root-cert ~/Library/Application\ Support/Herd/config/valet/CA/LaravelValetCASelfSigned.pem
```

Stand op 23 december 2026: Xcode staat erop, maar er is nog geen iOS-toestel geïnstalleerd. De stappen hierboven zijn op deze site dus nog niet uitgevoerd. Pas dit stuk aan na de eerste keer.

## Geluid meten

Claude kan niet luisteren. Bouw de audiograaf van de wand op een `OfflineAudioContext`, render hem, en bekijk de uitvoer met `sox`:

```sh
sox uit.wav -n stat             # RMS en piek
sox uit.wav -n spectrogram -o uit.png
```

Streefwaarden uit adem: tik-whoosh piekt rond -35 dB RMS, adem -39, drone -50, donder -26.

## Lighthouse

Draai het tegen de Herd-site, niet tegen `file://`. De SEO-onderdelen (sitemap, JSON-LD, beschrijvingen) staan in `scripts/seo.json` en `scripts/descriptions.json`.
