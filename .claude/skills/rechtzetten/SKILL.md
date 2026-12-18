---
name: rechtzetten
description: >-
  Zet de Mac recht na een merge: main pullen, gemergde branches en worktrees
  opruimen, de site bouwen en de lokale preview nalopen. Gebruik bij
  /rechtzetten of als Frank om rechtzetten vraagt. Niet uit jezelf na een
  merge of bij opruimen. Alleen in de hoofdmap. Raakt niets live.
---

# Rechtzetten (na de merge)

Na een merge op GitHub staat de Mac nog op de branch van de PR. Dit zet hem weer op `main` en ruimt op. Het raakt niets live; dat is de skill `live-zetten`.

Deze tekst is in elke site-repo gelijk en komt uit de nunkistar-repo (`Hosting/skills/`). Wijzig hem daar, niet hier.

## Wat bij deze site hoort

- `deploy/site.conf`: de opdracht om te bouwen (`BOUWEN`), het adres van de lokale preview (`PREVIEW`), de paden om na te lopen (`NALOPEN`) en het workflow-bestand van CI (`CI`). Een lege waarde betekent: die stap is er bij deze site niet.
- `deploy/site.md`, als het bestaat: lees het deel "Rechtzetten". Daar staat wat deze site extra vraagt, en bij welke stap.

## Stappen

0. **Alleen op verzoek, alleen in de hoofdmap.** Vroeg Frank er niet om, en roept geen skill van deze repo je uitdrukkelijk aan: stop. Dan de map: `git rev-parse --absolute-git-dir` moet gelijk zijn aan `git rev-parse --path-format=absolute --git-common-dir`. Verschillen ze, dan zit je in een worktree: stop en meld dat rechtzetten in de hoofdmap hoort.
1. **Eerst kijken.** `git status --short` en `git branch --show-current`. De werkmap moet schoon zijn. Daarna de eigen commits: `git log --oneline HEAD --not --remotes` moet leeg zijn. Staat er iets, dan zijn dat commits die niet gepusht zijn, en stap 4 gooit ze met de branch weg. Kijk dit na vóór stap 2: `fetch --prune` haalt de verwijzing naar een gemergde branch weg, en daarna toont de opdracht ook de commits van de PR zelf. Is de lijst daardoor niet leeg, kijk dan met `gh pr list --state merged --search "$(git rev-parse HEAD)" --json number,headRefOid`: is `headRefOid` gelijk aan `git rev-parse HEAD`, dan is alles gepusht en gemerged. Blijft er een eigen commit over, of is de werkmap niet schoon: stop en meld het. Niets weggooien, geen stash zonder vraag.
2. `git checkout main && git pull --ff-only && git fetch --prune`. Lukt `--ff-only` niet, stop en meld het; geen merge, rebase of reset.
3. **Worktrees.** `git worktree list`. Een worktree waarvan de branch gemerged is, haal je weg met `git worktree remove <pad>` (zonder `--force`; weigert het, meld het). Daarna `git worktree prune`.
4. **Branches.** Alleen lokale branches waarvan de PR gemerged is, gaan weg:
   - `git branch -vv | grep ': gone]'`: de remote branch is na de merge verwijderd.
   - Ruimt de repo remote branches niet zelf op, dan blijft de remote staan. Vergelijk dan per lokale branch de kop met `gh pr list --state merged --head <branch> --json headRefOid`: is die gelijk aan `git rev-parse <branch>`, dan is de branch gemerged.

   Laat de lijst aan Frank zien en verwijder ze met `git branch -D <branch>`. Andere lokale branches blijven staan. Een remote branch verwijder je nooit zonder Franks OK.
5. **Bouwen.** Draai `BOUWEN`. Daarna moet `git status --short` leeg zijn. Zo niet, meld welke bestanden de build wijzigde; niet committen.
6. **De preview.** Vraag elk pad uit `NALOPEN` op bij `PREVIEW`: `curl -sk -o /dev/null -w '%{http_code}\n' <PREVIEW><pad>`. Verwacht 200.
7. **CI op `main`.** Heeft de site een workflow (`CI`): `gh run list --workflow <CI> --branch main --limit 1`. Loopt de run nog, meld dat; dat is nog geen uitslag. Is hij rood, meld de commit aan Frank. Niet zelf repareren in deze stap.

## Rapport

Eén korte regel per stap: op welke commit `main` nu staat, welke branches en worktrees weg zijn, de uitslag van de build, de statuscodes van de preview en de stand van CI. Zeg erbij welke stap er bij deze site niet is.
