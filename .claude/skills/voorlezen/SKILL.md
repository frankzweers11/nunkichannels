---
name: voorlezen
description: >-
  Tekst laten inspreken met de vaste ElevenLabs-stem van Frank
  ("Stralingsbewust stem"), in het Nederlands of een andere taal: opnemen,
  uitspraak van namen bijstellen, controleren en bewaren. Gebruik bij
  voorlezen, inspreken, voice-over, ElevenLabs, een opname in een andere taal,
  of een naam die verkeerd klinkt. Opnemen kost tegoed: alleen als Frank om
  de opname vraagt.
---

# Voorlezen (ElevenLabs)

Deze tekst is in elke repo die voorleest gelijk en komt uit de nunkistar-repo (`Hosting/skills/`). Wijzig hem daar, niet hier.

## Waar het staat

Elke repo heeft een eigen script. Gebruik dat; schrijf geen nieuw script en roep de API niet los aan, behalve voor een uitspraakproef.

| Repo | Opnemen | Proef zonder tegoed | Opnamen | Uitspraak van namen |
|---|---|---|---|---|
| `6gmatrix` | `npm run data`, dan `npm run voorlezen` (Engels: `-- --taal en`; één opnieuw: `-- --opnieuw <id>`), dan `npm run build` | `npm run voorlezen -- --dry-run` | `app/audio/voorlezen/`, Engels in `en/` | `UITSPRAAK` in `web/scripts/voorlezen-lib.mjs` |
| `emfmapper-app` | `php artisan emf-scale:voice-over --locale=nl` (één regel opnieuw: `--only=<id> --force`) | dezelfde opdracht met `--dry-run` | `public/audio/emf-scale/<taal>/` | `PRONOUNCE` en `SPOKEN` in `app/Services/EmfScaleVoiceOver.php` |
| `nunkichannels` | `node --env-file=.env scripts/stem.mjs <taal> "<tekst>" <uit.mp3> [seed]` | geen | per wand, zie `documentatie/stemmen.md` | in de tekst zelf |

`documentatie/stemmen.md` in `nunkichannels` heeft meer over losse woorden, geluid in een wand en tijden per woord.

## Vaste instellingen

- **Stem:** altijd dezelfde, voor elke taal. Het ID staat in het script of in `.env` van de repo.
- **Model:** `eleven_v4`. Niet v2 of v3: v2 negeert de taal, v3 werd in de proef van december 2026 het vaakst verkeerd verstaan.
- **Taal:** altijd meesturen (`language_code`), anders kan een woord in de verkeerde taal klinken.
- **Seed:** 11. Een andere seed geeft een andere opname van dezelfde tekst.
- **Geen `voice_settings`:** de instellingen zijn die van de stem zelf.
- **Aanwijzing:** voor verteltekst `[calm, clear documentary narration]` vooraan. v4 volgt haar en spreekt haar niet uit. Ze werkt ongeveer honderd letters; neem lange tekst op in stukjes van één tot drie zinnen, elk met de aanwijzing vooraan.

## Uitspraak

- Neem een naam eerst gewoon op. Klinkt hij verkeerd, spel hem dan op klank, per taal, op de plek uit de tabel. Alleen de stem krijgt die spelling; de pagina houdt de gewone.
- Geen streepje in een klankspelling van een naam: dat gaf een gat in "Huawei".
- Een naam klinkt zoals een spreker van die taal hem zegt. Wat al bekend is:

| Naam of woord | Nederlands | Engels |
|---|---|---|
| Huawei | `Hoeawei` | gewoon `Huawei` |
| ICNIRP | `Ieknirp` | `Eyeknirp` |
| micro- (microwatt) | `miekro` | gewoon |

- Schrijf eenheden en tekens voluit: "microwatt per vierkante meter", niet "μW/m²".

## Stappen

1. **Vroeg Frank om een opname?** Anders niet opnemen. Een proef zonder tegoed mag altijd.
2. **Proef:** kijk of er alleen staat wat je verwacht. Wil het script ook goedgekeurde opnamen vervangen of weghalen, stop dan en zoek uit waarom. Dezelfde seed geeft niet precies hetzelfde bestand terug, dus een vervangen opname krijg je alleen uit git terug.
3. **Opnemen.** Bij een lastige naam: twee of drie spellingen in de kladmap van de sessie, niet in de repo.
4. **Controleren.** Claude kan niet luisteren. Zet de opname om en laat haar uitschrijven:

   ```bash
   ffmpeg -i opname.mp3 -ar 16000 -ac 1 opname.wav
   whisper-cli -m ~/.local/share/whisper/ggml-large-v3-turbo.bin -l nl -nt -np opname.wav
   ```

   Kies bij `-l` de taal van de opname. Vergelijk met de tekst. Een losse naam aan het eind laat whisper soms weg: knip hem eruit en controleer hem apart. Whisper schrijft een naam ook goed als de uitspraak niet klopt, dus dit is een zeef, geen keuring.
5. **Frank luistert.** Stuur hem de opnamen, bij meer dan een paar als één bestand achter elkaar. Pas na zijn ja is een opname goedgekeurd.
6. **Bewaren:** de goedgekeurde opname met het manifest in git, via een PR volgens de regels van de repo. Zeg in de PR of Frank heeft geluisterd.

## Sleutel

`ELEVENLABS_API_KEY` staat in `.env` van de repo en komt nooit in git, uitvoer of een PR. De sleutel mag alleen spraak maken: stemmen of het tegoed opvragen geeft een 401, dat is geen storing. Een sessie in de cloud heeft geen `.env` en kan niet opnemen.
