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

Zegt `deploy/site.md` bij een stap iets anders dan deze tekst, dan gaat `site.md` voor: daar staat wat voor deze ene site is afgesproken. Drie dingen blijven gelden, wat er ook staat: je doet dit niet uit jezelf (stap 0), je gooit nooit werk weg dat niet gepusht of niet gecommit is, en een remote branch verwijder je niet zonder Franks OK. Bouwuitvoer die in git staat en die `site.md` bij naam noemt, is geen werk: de build van stap 5 maakt haar opnieuw. Die zet je terug zoals `site.md` zegt, en alleen die.

`deploy/site.conf` heeft de vorm van bash. Lees het in bash, niet in de shell van de sessie: op de Mac is dat zsh, en die splitst een waarde met spaties (`NALOPEN`) niet in losse paden. De opdrachten in stap 5 en 6 doen dat met `bash -c`; draai ze vanuit de hoofdmap van de repo.

## Stappen

0. **Alleen op verzoek, alleen in de hoofdmap.** Vroeg Frank er niet om, en roept geen skill van deze repo je uitdrukkelijk aan: stop. Dan de map: `git rev-parse --absolute-git-dir` moet gelijk zijn aan `git rev-parse --path-format=absolute --git-common-dir`. Verschillen ze, dan zit je in een worktree: stop en meld dat rechtzetten in de hoofdmap hoort.
1. **Eerst kijken.** `git status --short` en `git branch --show-current`. De werkmap moet schoon zijn. Daarna de eigen commits: `git log --oneline HEAD --not --remotes` moet leeg zijn. Staat er iets, dan zijn dat commits die niet gepusht zijn, en stap 4 gooit ze met de branch weg. Kijk dit na vóór stap 2: `fetch --prune` haalt de verwijzing naar een gemergde branch weg, en daarna toont de opdracht ook de commits van de PR zelf. Is de lijst daardoor niet leeg, kijk dan met `gh pr list --state merged --search "$(git rev-parse HEAD)" --json number,headRefOid`: is `headRefOid` gelijk aan `git rev-parse HEAD`, dan is alles gepusht en gemerged. Blijft er een eigen commit over, of is de werkmap niet schoon: stop en meld het. Niets weggooien, geen stash zonder vraag.
2. `git checkout main && git pull --ff-only && git fetch --prune`. Lukt `--ff-only` niet, stop en meld het; geen merge, rebase of reset.
3. **Worktrees.** `git worktree list`. Een worktree waarvan de branch gemerged is, haal je weg met `git worktree remove <pad>` (zonder `--force`; weigert het, meld het). Daarna `git worktree prune`.
4. **Branches.** Alleen lokale branches waarvan de PR gemerged is, komen in aanmerking. Zo vind je ze:
   - `git branch -vv | grep ': gone]'`: de remote branch is na de merge verwijderd.
   - Ruimt de repo remote branches niet zelf op, dan blijft de remote staan. Vergelijk dan per lokale branch de kop met `gh pr list --state merged --head <branch> --json number,headRefOid`: is `headRefOid` gelijk aan `git rev-parse <branch>`, dan is de branch gemerged.

   Wat je ermee doet, hangt af van de merge waar deze ronde om gaat:
   - **De branch van deze merge:** de branch waar de werkmap in stap 1 op stond, en de branch van een worktree die je in stap 3 weghaalde. Die verwijder je met `git branch -D <branch>`.
   - **Oudere gemergde branches:** die verwijder je in deze ronde niet. Ga door met stap 5 en zet ze in het rapport, elk met het nummer van de PR, met de vraag of ze weg mogen. Na een ja van Frank: `git branch -D <branch>`.

   Andere lokale branches blijven staan. Een remote branch verwijder je nooit zonder Franks OK.
5. **Bouwen.** `bash -c '. deploy/site.conf; eval "$BOUWEN"'`. Daarna moet `git status --short` leeg zijn. Zo niet, meld welke bestanden de build wijzigde; niet committen.
6. **De preview.** Vraag elk pad uit `NALOPEN` op bij `PREVIEW`. Verwacht 200 op elke regel; `000` betekent dat er geen antwoord kwam.

   ```bash
   bash -c '. deploy/site.conf; for p in $NALOPEN; do printf "%s %s\n" "$(curl -sk -o /dev/null -w "%{http_code}" "$PREVIEW$p")" "$p"; done'
   ```
7. **CI op `main`.** Heeft de site een workflow (`CI`): `gh run list --workflow <CI> --branch main --limit 1`. Loopt de run nog, meld dat; dat is nog geen uitslag. Is hij rood, meld de commit aan Frank. Niet zelf repareren in deze stap.

## Rapport

Eén korte regel per stap: op welke commit `main` nu staat, welke branches en worktrees weg zijn, welke oudere gemergde branches er nog staan (met het nummer van de PR en de vraag of ze weg mogen), de uitslag van de build, de statuscodes van de preview en de stand van CI. Zeg erbij welke stap er bij deze site niet is.
