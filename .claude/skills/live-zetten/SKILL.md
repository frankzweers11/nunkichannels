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

Deze tekst is in elke site-repo gelijk en komt uit de nunkistar-repo (`Hosting/skills/`). Wijzig hem daar, niet hier.

## Wat bij deze site hoort

- `deploy/site.conf`: het domein (`DOMEIN`), de soort (`SOORT`: `rsync` of `laravel`), de opdrachten om te bouwen en te controleren (`BOUWEN`, `CONTROLEREN`), de paden om na te lopen (`NALOPEN`) en, als de site die heeft, de proefomgeving (`STAGING`). Een lege waarde betekent: die stap is er bij deze site niet.
- `scripts/deploy.sh`: de enige weg naar de server. Zonder `--uitvoeren` is het een proef die niets verstuurt. `scripts/deploy.sh --help` toont de opties van deze site.
- `deploy/site.md`, als het bestaat: lees het deel "Live zetten" vóór je begint. Daar staat wat deze site extra vraagt, vooraf en bij het afronden.

Zegt `deploy/site.md` bij een stap iets anders dan deze tekst, dan gaat `site.md` voor: daar staat wat voor deze ene site is afgesproken. Drie dingen blijven gelden, wat er ook staat: Franks akkoord in de chat voor déze keer, eerst de proef en pas na een ja de uitrol, en `scripts/deploy.sh` als enige weg naar de server.

Bij `SOORT=rsync` gaat naar de server wat er op de schijf staat, ook als het niet in git staat. Bij `SOORT=laravel` gaat `main` zoals die op GitHub staat.

`deploy/site.conf` heeft de vorm van bash. Lees het in bash, niet in de shell van de sessie: op de Mac is dat zsh, en die splitst een waarde met spaties (`NALOPEN`) niet in losse paden. De opdrachten hieronder doen dat met `bash -c`; draai ze vanuit de hoofdmap van de repo.

## Vooraf (stop bij een afwijking)

1. De branch is `main`: `git branch --show-current`.
2. `git fetch` en `git status -sb`: lokaal gelijk aan `origin/main`, geen lokale wijzigingen.
3. Bouw niet apart. Bij `SOORT=rsync` bouwt `scripts/deploy.sh` zelf, bij de proef en bij de uitrol, en meldt het als de build bestanden wijzigt die in git staan (stap 1 van "Uitvoeren"). Bij `SOORT=laravel` bouwt de server.
4. `CONTROLEREN` is groen: `bash -c '. deploy/site.conf; eval "$CONTROLEREN"'`.
5. De stappen uit `deploy/site.md`, deel "Live zetten", onder "Vooraf".

## Uitvoeren

1. **De proef:** `scripts/deploy.sh`. Staat er in de uitvoer een regel `>> let op`, dan is de werkmap niet `main` van GitHub, of wijzigde de build bestanden die in git staan: stop, dat hoort eerst via een PR op `main`. Laat Frank weten wat er verandert en wat er van de server verdwijnt. Verdwijnt er meer dan de wijziging verklaart, stop en vraag. Bij een Laravel-site: noem de migraties die meegaan.
2. **Heeft de site een proefomgeving** (`STAGING`), dan gaat dezelfde stand eerst daarheen: `scripts/deploy.sh --staging --uitvoeren`. Loop `NALOPEN` daar na (de opdracht onder "Afronden", met `$STAGING` op de plek van `$DOMEIN`) en meld de statuscodes. Productie vraagt daarna een eigen ja.
3. **Na een ja op deze proef:** `scripts/deploy.sh --uitvoeren`. Gebruik alleen opties uit `--help`. Een deel van de site uitrollen (één map, alleen media) doe je alleen als Frank dat deel noemde.
4. **Weigert het script** omdat de werkmap niet `main` van GitHub is of los werk heeft, dan klopte "Vooraf" niet: meld het en los de oorzaak op. Gebruik `--toch` alleen als Frank dat voor deze keer vraagt.
5. Het script doet zelf wat er na het versturen hoort: de regels van nginx laten meedoen (`nginx-apply`) en vastleggen welke commit er live staat. Meldt het `FOUT`, stop dan en geef de melding door. Herhaal de uitrol niet zonder vraag.
6. De verbinding loopt via Tailscale. Lukt die niet, meld dat en stop; probeer geen andere host, gebruiker of sleutel.

Rol niet uit rond 01:30: dan draait de back-up van de server.

## Afronden

- Vraag elk pad uit `NALOPEN` op bij `https://<DOMEIN>`, en een paar adressen die in de wijziging zaten. Meld de statuscodes; `000` betekent dat er geen antwoord kwam.

  ```bash
  bash -c '. deploy/site.conf; for p in $NALOPEN; do printf "%s %s\n" "$(curl -s -o /dev/null -w "%{http_code}" "https://$DOMEIN$p")" "$p"; done'
  ```
- De stappen uit `deploy/site.md`, deel "Live zetten", onder "Afronden".
- Meld wat je gedaan hebt: welke opdrachten, wat het script meldde, de commit die nu live staat, en wat niet gecontroleerd is.
