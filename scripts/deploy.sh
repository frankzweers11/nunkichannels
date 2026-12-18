#!/usr/bin/env bash
# Bouwt de site en zet httpdocs/ met rsync op de VPS. Standaard een proef: er
# wordt niets verstuurd.
#
#   scripts/deploy.sh               bouwen en tonen wat er zou veranderen
#   scripts/deploy.sh --uitvoeren   bouwen en echt versturen
#   scripts/deploy.sh --uitvoeren --toch
#                                   ook als de werkmap niet main van GitHub is
#
# Alleen main gaat live: --uitvoeren weigert als de werkmap niet op main
# staat, niet gelijk is aan main op GitHub, of bestanden heeft die niet in
# git staan. De proef werkt altijd en zegt wat er afwijkt.
#
# Met --delete: wat lokaal niet in httpdocs/ staat, verdwijnt van de server.
# Het doel en de opdracht om te bouwen staan in deploy/site.conf. Voor één
# keer is het doel te wijzigen met NUNKI_RSYNC_TARGET en NUNKI_RSYNC_PATH; het
# pad moet op /httpdocs eindigen.
# Deze site heeft geen proefomgeving: --staging bestaat hier niet.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

[ -f "$ROOT/deploy/site.conf" ] || { echo "FOUT: deploy/site.conf ontbreekt" >&2; exit 1; }
# shellcheck source=../deploy/site.conf
. "$ROOT/deploy/site.conf"

REMOTE="${NUNKI_RSYNC_TARGET:-$SSH_DOEL}"
REMOTE_PATH="${NUNKI_RSYNC_PATH:-$PAD}"
REMOTE_PATH="${REMOTE_PATH%/}"

proef="-n"
toch=0
for a in "$@"; do
    case "$a" in
        --uitvoeren) proef="" ;;
        --toch) toch=1 ;;
        --staging) echo "FOUT: $DOMEIN heeft geen proefomgeving" >&2; exit 1 ;;
        -h|--help) sed -n '2,18p' "$0"; exit 0 ;;
        *) echo "Onbekende optie: $a (zie --help)" >&2; exit 1 ;;
    esac
done

# --- Het doel op de server.
# De rsync hieronder heeft --delete: met een leeg pad of met / zou hij alles
# weghalen waar de gebruiker van de site bij kan. Dezelfde eis als in
# scripts/na-uitrol.sh, maar hier vóór er iets verstuurd wordt.
case "$REMOTE_PATH" in
    /*/httpdocs) ;;
    *) echo "FOUT: het doel op de server moet het volledige pad van httpdocs zijn, niet: '${REMOTE_PATH}' (PAD in deploy/site.conf of NUNKI_RSYNC_PATH). Niets verstuurd." >&2; exit 1 ;;
esac

# De build staat in deploy/site.conf (BOUWEN); die vraagt Pillow 12.3+:
# python3 -m pip install -r requirements.txt
[ -z "$BOUWEN" ] || ( cd "$ROOT" && bash -c "$BOUWEN" )

# --- Alleen main gaat live.
# Wat op de schijf staat, gaat naar de server, en het dashboard toont de
# commit van de werkmap. Die twee kloppen alleen met elkaar als de werkmap
# main van GitHub is, zonder los werk. De controle staat na de build: de
# build mag geen bestanden wijzigen die in git staan.
afwijkingen=()
branch="$(git -C "$ROOT" rev-parse --abbrev-ref HEAD)"
if [ "$branch" != main ]; then
    afwijkingen+=("de werkmap staat op $branch, niet op main")
elif ! git -C "$ROOT" fetch --quiet origin main 2>/dev/null; then
    afwijkingen+=("GitHub is niet bereikt: niet te zien of main hier gelijk is aan main daar")
elif [ "$(git -C "$ROOT" rev-parse HEAD)" != "$(git -C "$ROOT" rev-parse origin/main)" ]; then
    afwijkingen+=("main is hier niet gelijk aan main op GitHub (eerst pullen of pushen)")
fi
los="$(git -C "$ROOT" status --porcelain | wc -l | tr -d ' ')"
[ "$los" = 0 ] || afwijkingen+=("$los bestand(en) in de werkmap staan niet in git (git status toont ze)")

if [ "${#afwijkingen[@]}" -gt 0 ]; then
    for regel in "${afwijkingen[@]}"; do echo ">> let op: $regel"; done
    if [ -n "$proef" ]; then
        echo ">> een echte uitrol weigert dit; alleen main van GitHub gaat live"
    elif [ "$toch" = 1 ]; then
        echo ">> --toch: de uitrol gaat door; het dashboard toont de branch en het losse werk"
    else
        echo "FOUT: niet uitgerold. Alleen main van GitHub gaat live (--toch om het toch te doen)" >&2
        exit 1
    fi
fi

if [ -n "$proef" ]; then
    echo ">> PROEF (er wordt niets verstuurd). Voeg --uitvoeren toe om echt uit te rollen."
else
    echo ">> UITROL naar ${REMOTE}:${REMOTE_PATH}/"
fi

# .deploy/ staat alleen op de server (de versie voor het dashboard); de
# uitsluiting houdt hem buiten --delete.
# --checksum vergelijkt de inhoud: de build schrijft elk bestand opnieuw, en
# op tijdstip zou de proef ze dan allemaal als gewijzigd tonen.
rsync -avz --delete --checksum ${proef:+$proef} --exclude '.DS_Store' --exclude '/.deploy/' \
    "$ROOT/httpdocs/" "${REMOTE}:${REMOTE_PATH}/"

[ -n "$proef" ] && exit 0

ssh "${REMOTE}" "find '${REMOTE_PATH}' -mindepth 1 -type d -exec chmod 755 {} +; find '${REMOTE_PATH}' -type f -exec chmod 644 {} +"
"$ROOT/scripts/na-uitrol.sh" "${REMOTE}" "${REMOTE_PATH}" httpdocs
