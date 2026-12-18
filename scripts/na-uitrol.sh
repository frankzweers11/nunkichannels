#!/usr/bin/env bash
# Na een uitrol met rsync: zet de map httpdocs op de server terug op 750 en
# legt vast welke versie er nu live staat, voor dashboard.nunkistar.nl.
#
#   scripts/na-uitrol.sh <ssh-doel> <httpdocs op de server> [<pad in de repo> ...]
#   scripts/na-uitrol.sh --geen-versie <ssh-doel> <httpdocs op de server>
#
#   scripts/na-uitrol.sh nunkichannels-vps@nunkistar /var/www/vhosts/nunkichannels.nl/httpdocs httpdocs
#
# Dit bestand is in elke site-repo met rsync hetzelfde. De bron staat in de
# nunkistar-repo: Hosting/skills/na-uitrol.sh. Wijzig het daar, niet hier;
# Hosting/skills/uitrollen.sh zet het in de site-repo's. De uitleg staat in
# Hosting/vps/README.md, "De versie van een site met rsync".
#
# Rechten: rsync en een chmod over de hele map zetten ook httpdocs zelf op
# 755. De server verwacht 750 met de groep www-data; `site controle` meldt
# het anders als afwijking.
#
# Versie: de commit, het onderwerp, de branch, het tijdstip en `vuil`, het
# aantal bestanden dat niet in git staat. Is dat meer dan 0, dan staat er live
# iets anders dan deze commit. Met paden erachter telt `vuil` alleen die
# paden: geef op wat er naar de server gaat. Het bestand komt in
# httpdocs/.deploy/versie; nginx weigert paden die met een punt beginnen, dus
# van buiten is het niet te lezen. Een rsync met --delete moet .deploy/
# overslaan.
#
# --geen-versie: alleen de rechten. Voor een uitrol van een deel van de site
# (één map, alleen media): dan zegt een commit niets over de hele site.
set -euo pipefail

versie=1
if [ "${1:-}" = "--geen-versie" ]; then versie=0; shift; fi
if [ $# -lt 2 ]; then sed -n '2,8p' "$0"; exit 1; fi
doel="$1"
pad="${2%/}"
shift 2
case "$pad" in
    /*httpdocs) ;;
    *) echo "FOUT: geef het volledige pad van httpdocs op de server, niet: $pad" >&2; exit 1 ;;
esac

if [ "$versie" = 0 ]; then
    ssh "$doel" "chmod 750 '$pad'"
    echo ">> rechten van httpdocs hersteld; de versie op het dashboard is niet bijgewerkt (deel van de site)"
    exit 0
fi

repo="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
commit="$(git -C "$repo" rev-parse HEAD)"
branch="$(git -C "$repo" rev-parse --abbrev-ref HEAD)"
vuil="$(git -C "$repo" status --porcelain -- "$@" | wc -l | tr -d ' ')"
{
    printf 'commit=%s\n' "$commit"
    printf 'tijd=%s\n' "$(git -C "$repo" log -1 --format=%ct)"
    printf 'onderwerp=%s\n' "$(git -C "$repo" log -1 --format=%s)"
    printf 'branch=%s\n' "$branch"
    printf 'vuil=%s\n' "$vuil"
    printf 'uitrol=%s\n' "$(date +%s)"
} | ssh "$doel" "chmod 750 '$pad' && mkdir -p '$pad/.deploy' && cat > '$pad/.deploy/versie' && chmod 755 '$pad/.deploy' && chmod 644 '$pad/.deploy/versie'"

echo ">> versie op de server: ${commit:0:7} ($branch)"
if [ "$vuil" != 0 ]; then
    echo ">> let op: $vuil bestand(en) stonden niet in git; het dashboard meldt 'los werk'"
fi
