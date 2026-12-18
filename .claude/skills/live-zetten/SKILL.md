---
name: live-zetten
description: >-
  Zet deze site live op de VPS met scripts/deploy.sh: eerst een proef, de
  echte uitrol pas na een ja van Frank. Gebruik bij live zetten, uitrollen,
  deployen, uploaden, naar de VPS, of /live-zetten. Alleen op uitdrukkelijk
  verzoek van Frank.
disable-model-invocation: true
---

# Live zetten

Publiceert de site. Draai dit nooit uit jezelf en nooit zonder akkoord van Frank in de chat voor déze keer. Een merge op `main` zet niets live.

Dit gaat rechtstreeks naar de live site. Heeft de site een proefomgeving en wil Frank daar eerst kijken, dan is dat de skill `test-staging`; deze skill zet daar niets neer.

Deze tekst is in elke site-repo gelijk en komt uit de nunkistar-repo (`Hosting/skills/`). Wijzig hem daar, niet hier.

## Wat bij deze site hoort

- `deploy/site.conf`: het domein (`DOMEIN`), de soort (`SOORT`: `rsync` of `laravel`), de opdrachten om te bouwen en te controleren (`BOUWEN`, `CONTROLEREN`) en de paden om na te lopen (`NALOPEN`). Een lege waarde betekent: die stap is er bij deze site niet.
- `scripts/deploy.sh`: de enige weg naar de server. Zonder `--uitvoeren` is het een proef die niets verstuurt. `scripts/deploy.sh --help` toont de opties van deze site.
- `deploy/site.md`, als het bestaat: lees het deel "Live zetten" vóór je begint. Daar staat wat deze site extra vraagt, vooraf en bij het afronden.

Zegt `deploy/site.md` bij een stap iets anders dan deze tekst, dan gaat `site.md` voor: daar staat wat voor deze ene site is afgesproken. Drie dingen blijven gelden, wat er ook staat: Franks akkoord in de chat voor déze keer, eerst de proef en pas na een ja de uitrol, en `scripts/deploy.sh` als enige weg naar de server.

De soort bepaalt wat er gaat, en een paar stappen hieronder verschillen erdoor. Kijk eerst welke het is: `bash -c '. deploy/site.conf; echo "$SOORT"'`.

- **`rsync`:** naar de server gaat wat er op de schijf staat, ook als het niet in git staat. Het script bouwt zelf en eist dat de werkmap `main` van GitHub is.
- **`laravel`:** naar de server gaat `main` zoals die op GitHub staat; de werkmap doet er niet toe. De server bouwt en draait de migraties. Je keurt één commit goed: de proef toont hem, en de uitrol krijgt hem mee.

`deploy/site.conf` heeft de vorm van bash. Lees het in bash, niet in de shell van de sessie: op de Mac is dat zsh, en die splitst een waarde met spaties (`NALOPEN`) niet in losse paden. De opdrachten hieronder doen dat met `bash -c`; draai ze vanuit de hoofdmap van de repo.

## Vooraf (stop bij een afwijking)

1. De branch is `main`: `git branch --show-current`.
2. `git fetch` en `git status -sb`: lokaal gelijk aan `origin/main`, geen lokale wijzigingen.

   Bij `laravel` zijn stap 1 en 2 geen reden om te stoppen: de werkmap gaat niet mee. Meld wat afwijkt en ga door.
3. Bouw niet apart. Bij `SOORT=rsync` bouwt `scripts/deploy.sh` zelf, bij de proef en bij de uitrol, en meldt het als de build bestanden wijzigt die in git staan (stap 1 van "Uitvoeren"). Bij `SOORT=laravel` bouwt de server.
4. `CONTROLEREN` is groen: `bash -c '. deploy/site.conf; eval "$CONTROLEREN"'`.
5. De stappen uit `deploy/site.md`, deel "Live zetten", onder "Vooraf".

## Uitvoeren

1. **De proef:** `scripts/deploy.sh`. Laat Frank weten wat er verandert. Een regel `>> let op` in de uitvoer betekent stoppen; wat hij zegt, hangt af van de soort:
   - **`rsync`:** de werkmap is niet `main` van GitHub, of de build wijzigde bestanden die in git staan. Dat hoort eerst via een PR op `main`. Noem ook wat er van de server verdwijnt; verdwijnt er meer dan de wijziging verklaart, stop en vraag.
   - **`laravel`:** een bestaande migratie is gewijzigd of weg (`migrate` draait die niet opnieuw), of de server staat op een commit die niet in `main` zit. Stop en vraag. Noem verder de commit die de proef toont, de commits die erbij komen en de migraties die meegaan: de uitrol draait ze zonder te vragen.
2. **Na een ja op deze proef:**
   - **`rsync`:** `scripts/deploy.sh --uitvoeren`.
   - **`laravel`:** `scripts/deploy.sh --uitvoeren <commit>`, met de commit uit de proef die Frank zag; de laatste regel van de proef geeft de opdracht. Zonder commit weigert het script.

   Gebruik alleen opties uit `--help`. Een deel van de site uitrollen (één map, alleen media) doe je alleen als Frank dat deel noemde.
3. **Weigert het script,** dan is er niets verstuurd.
   - **`rsync`:** het weigert omdat de werkmap niet `main` van GitHub is of los werk heeft. Dan klopte "Vooraf" niet: meld het en los de oorzaak op. Gebruik `--toch` alleen als Frank dat voor deze keer vraagt.
   - **`laravel`:** het weigert als `main` op GitHub inmiddels op een andere commit staat dan die van de proef. Dan is er iets bijgekomen dat Frank niet zag. Draai de proef opnieuw, leg haar voor en vraag opnieuw een ja; geef niet zelf de nieuwe commit mee. `--toch` bestaat hier niet.
4. **Wat het script na het versturen doet,** en wat er dus in je rapport mag staan:
   - **`rsync`:** de regels van nginx laten meedoen (`nginx-apply`) en vastleggen welke commit er live staat.
   - **`laravel`:** op de server de uitrol starten (de pakketten, de migraties, de caches) en daarna nakijken of de server op de commit van de proef staat. Er is geen `nginx-apply`; zet die dus ook niet in je rapport.

   Meldt het script `FOUT`, stop dan en geef de melding door. Bij `laravel` kan de nieuwe code er dan al staan; de proef toont wat er nu staat. Herhaal de uitrol niet zonder vraag.
5. De verbinding loopt via Tailscale. Lukt die niet, meld dat en stop; probeer geen andere host, gebruiker of sleutel.

Rol niet uit rond 01:30: dan draait de back-up van de server.

## Afronden

- Vraag elk pad uit `NALOPEN` op bij `https://<DOMEIN>`, en een paar adressen die in de wijziging zaten. Meld de statuscodes; `000` betekent dat er geen antwoord kwam.

  ```bash
  bash -c '. deploy/site.conf; for p in $NALOPEN; do printf "%s %s\n" "$(curl -s -o /dev/null -w "%{http_code}" "https://$DOMEIN$p")" "$p"; done'
  ```
- De stappen uit `deploy/site.md`, deel "Live zetten", onder "Afronden".
- Meld wat je gedaan hebt: welke opdrachten, wat het script meldde, de commit die nu live staat, en wat niet gecontroleerd is.
