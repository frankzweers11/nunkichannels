# De stemmen van de site

Er zijn twee vaste stemmen. Frank heeft ze allebei op gehoor goedgekeurd.

| Stem | Wat het is | Waar te horen | Kies hem voor |
|---|---|---|---|
| **MOND** | Stem uit code: een trillende bron en vijf klankholtes, in de wand zelf berekend | [Opus 5.6](../httpdocs/zelfportret-opus-5-6/index.html), de klas (`var MOND`) | koor, geroezemoes, zingen, losse klanken, een stem die live meebeweegt |
| **Stralingsbewust stem** | Menselijke stem uit ElevenLabs, model `eleven_v4`, als opname in de wand | [Fable 5.2](../httpdocs/zelfportret-fable-5-2/index.html), de woorden voor blauw (`const VO`) | woorden of zinnen die je echt moet verstaan, en andere talen |

Al het andere geluid op de wanden komt uit code. Past MOND, neem dan MOND: dat kost niets en houdt de pagina klein. Een opname maken kost tegoed; doe dat alleen als Frank erom vraagt.

## Stralingsbewust stem (v4)

De sleutel en het ID van de stem staan in `.env` (`ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`). Dat bestand staat niet in git, want deze repo is openbaar. De sleutel mag alleen spraak maken; stemmen, modellen of het tegoed opvragen geeft een 401.

```sh
node --env-file=.env scripts/stem.mjs cy "glas" .cache/stem/glas.mp3      # taal, tekst, bestand
node --env-file=.env scripts/stem.mjs cy "glas" .cache/stem/glas-2.mp3 58 # andere seed, andere opname
```

- **Model:** altijd `eleven_v4`, met de taal erbij (`nl`, `en`, `el`, `ja`, `cy` …). Zonder taal kan een los woord als "glas" in de verkeerde taal klinken.
- **Niet v2 of v3.** `eleven_multilingual_v2` kent geen Welsh en negeert de taal; `eleven_v3` werd in de proef van december 2026 het vaakst verkeerd verstaan.
- **Instellingen:** die van de stem zelf, dus geen `voice_settings` meesturen. Seed 11 was in de proef bijna altijd de keuze. Dezelfde seed geeft niet precies hetzelfde bestand terug, dus bewaar een goedgekeurde opname in git.
- **Lastige woorden:** neem er twee of drie op, met een andere seed, met een punt erachter of anders gespeld (青 of あお). Laat Frank kiezen; Claude kan niet luisteren. `whisper-cli` helpt als eerste zeef, maar vergist zich in heel korte woorden.

## Een opname in een wand zetten

[zelfportret-fable-5-2/stemproef/](zelfportret-fable-5-2/stemproef/) is het voorbeeld, met alle opnames, een luisterpagina en de scripts:

1. `pagina.py` maakt een luisterpagina waarop Frank per woord kiest.
2. `keuze.json` bewaart die keuze.
3. `zet-in.py` knipt de stilte weg, maakt de woorden even luid (rond -18 dB RMS, piek tot -1,5) en zet ze als mp3 (mono, 64 kbit/s) in base64 in de wand. Reken op ongeveer 11 kB per seconde.
4. Daarna `python3 scripts/build.py`.

In de wand:

- Speel de opname af via het geluid van de wand (`decodeAudioData`), zodat de geluidsknop en het volume blijven werken.
- Houd de galm licht, zodat het woord voorop staat. In Fable 5.2 vond Frank dit goed: een galm van 1,8 s op 0,42 en een echo op 0,12, naast het droge geluid op 0,8.
- Een woord ligt daar 11 tot 15 dB boven het geruis van de wand.
- Laat een nieuwe opname de vorige zacht wegdrukken, anders praten ze door elkaar.
