#!/usr/bin/env bash
# Bouwt de site en zet httpdocs/ met rsync op de VPS. Standaard een proef: er
# wordt niets verstuurd.
#
#   scripts/deploy.sh               bouwen en tonen wat er zou veranderen
#   scripts/deploy.sh --uitvoeren   bouwen en echt versturen
#
# Met --delete: wat lokaal niet in httpdocs/ staat, verdwijnt van de server.
# Het doel is te wijzigen met NUNKI_RSYNC_TARGET en NUNKI_RSYNC_PATH.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REMOTE="${NUNKI_RSYNC_TARGET:-nunkichannels-vps@nunkistar}"
REMOTE_PATH="${NUNKI_RSYNC_PATH:-/var/www/vhosts/nunkichannels.nl/httpdocs}"
REMOTE_PATH="${REMOTE_PATH%/}"

proef="-n"
for a in "$@"; do
    case "$a" in
        --uitvoeren) proef="" ;;
        -h|--help) sed -n '2,9p' "$0"; exit 0 ;;
        *) echo "Onbekende optie: $a (zie --help)" >&2; exit 1 ;;
    esac
done

# Build: Pillow 12.3+ — `python3 -m pip install -r "$ROOT/requirements.txt"`
python3 "$ROOT/scripts/build.py"

if [ -n "$proef" ]; then
    echo ">> PROEF (er wordt niets verstuurd). Voeg --uitvoeren toe om echt uit te rollen."
else
    echo ">> UITROL naar ${REMOTE}:${REMOTE_PATH}/"
fi

# .deploy/ staat alleen op de server (de versie voor het dashboard); de
# uitsluiting houdt hem buiten --delete.
rsync -avz --delete ${proef:+$proef} --exclude '.DS_Store' --exclude '/.deploy/' \
    "$ROOT/httpdocs/" "${REMOTE}:${REMOTE_PATH}/"

[ -n "$proef" ] && exit 0

ssh "${REMOTE}" "find '${REMOTE_PATH}' -mindepth 1 -type d -exec chmod 755 {} +; find '${REMOTE_PATH}' -type f -exec chmod 644 {} +"
"$ROOT/scripts/na-uitrol.sh" "${REMOTE}" "${REMOTE_PATH}" httpdocs
