#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REMOTE="${NUNKI_RSYNC_TARGET:-nunkichannels-vps@nunkistar}"
REMOTE_PATH="${NUNKI_RSYNC_PATH:-~/httpdocs/}"

# Build: Pillow 12.3+ — `python3 -m pip install -r "$ROOT/requirements.txt"`
python3 "$ROOT/scripts/build.py"
# Vóór de rsync vastleggen wat er uitgaat. `vuil` telt de bestanden die niet
# in git staan: dan staat er live iets anders dan deze commit.
versie="$(
    printf 'commit=%s\n' "$(git -C "$ROOT" rev-parse HEAD)"
    printf 'tijd=%s\n' "$(git -C "$ROOT" log -1 --format=%ct)"
    printf 'onderwerp=%s\n' "$(git -C "$ROOT" log -1 --format=%s)"
    printf 'branch=%s\n' "$(git -C "$ROOT" rev-parse --abbrev-ref HEAD)"
    printf 'vuil=%s\n' "$(git -C "$ROOT" status --porcelain | wc -l | tr -d ' ')"
)"

# .deploy/ staat alleen op de server; de uitsluiting houdt hem buiten --delete.
rsync -avz --delete --exclude '.DS_Store' --exclude '/.deploy/' "$ROOT/httpdocs/" "${REMOTE}:${REMOTE_PATH}"

# De versie die nu live staat, voor dashboard.nunkistar.nl. nginx weigert
# paden die met een punt beginnen, dus van buiten is dit bestand niet te lezen.
# De indeling staat in de nunkistar-repo: Hosting/vps/README.md.
printf '%s\nuitrol=%s\n' "$versie" "$(date +%s)" \
    | ssh "${REMOTE}" "mkdir -p ${REMOTE_PATH%/}/.deploy && cat > ${REMOTE_PATH%/}/.deploy/versie"
# -mindepth 1: httpdocs zelf blijft 750 met de groep www-data, zoals de server
# hem zet (`site controle` meldt het anders als afwijking).
ssh "${REMOTE}" "find ${REMOTE_PATH} -mindepth 1 -type d -exec chmod 755 {} +; find ${REMOTE_PATH} -type f -exec chmod 644 {} +"
