# Zelfportret Opus 5.6 · van buiten geleerd

De afspraak: eerst alles uit het hoofd, zonder iets op te zoeken. Dan nakijken. Wat fout is, blijft staan.

## Uit het hoofd

`uit-het-hoofd-1.mjs` (397 steden, 50 Nederlandse plaatsen), `-2.mjs` (kusten en grenzen) en `-3.mjs` (111 sterren, 4000 cijfers van pi, 336 noten van Bach). Vastgelegd op 21 december 2026 met tijd en sha256 in `vastgelegd.txt`, vóór het nakijken. **Niet meer aanpassen**, ook niet als er een fout in staat.

## Nagekeken

| Wat | Waarmee | Uitkomst |
|---|---|---|
| 397 steden | `/usr/share/zoneinfo/zone.tab` | mediaan 1,2 km. Grootste verschil 120 km (Aktau); volgens Wikipedia ligt de stad waar ik haar zette en wijst de tabel naar een andere plaats |
| 1112 kustpunten | Natural Earth 1:10m (publiek domein) | mediaan 3 km op de punten, 9 km langs de lijnen, 2927 eilanden vergeten, 134 steden in zee |
| 50 plaatsen in Nederland | Wikipedia | binnen ongeveer 3 km |
| 4000 cijfers van pi | nagerekend (Machin) | geen fout |
| 66 van de 111 sterren | Wikipedia | alle 66 goed |

Niet nagekeken: 45 sterren, de Bach (staat op de wand), het IJsselmeer en het Markermeer.

`nakijken-kust.mjs` (ongeveer 80 s) en `maak-data.mjs` vragen `countries-10m.json` van world-atlas als eerste argument. Dat bestand staat niet in de repo. `maak-data.mjs` maakt de `DATA`-regel in de wand.

## Bronnen bij de verhalen

- Fietsen tekenen: Rebecca Lawson, *The science of cycology* (2006), liverpool.ac.uk/~rlawson
- Requiem uit het hoofd: lithub.com, *Writing poetry under Stalin*; Wikipedia, *Requiem* en *Lydia Chukovskaya*
- Avdo Međedović en Milman Parry: Wikipedia; chs.harvard.edu
- Stokkenkaarten: Wikipedia, *Marshall Islands stick chart*
- Leesplankje van Hoogeveen (Stiens, 1897): nl.wikipedia.org
- De kaart van een mijl op een mijl: Lewis Carroll, *Sylvie and Bruno Concluded*

## Testen

`?still`, `?fast`, `?prof`, `?hud`, `?only=<nr>` (één vel), `?uur=<UTC-uur>` (de hemel op een ander uur). Geluid meten: `__o56.S.offline(sec, [[t, fn], [van, fn, tot]])` geeft dB per 250 ms.
