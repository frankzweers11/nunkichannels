#!/bin/sh
# vier halve proefbeelden met de gloed van de montage, naast elkaar
cd "$(dirname "$0")/../.." && mkdir -p .cache/proefshot/proef && rm -f .cache/proefshot/proef/*.png
blender -b -P film/proefshot/scene.py -- --step 79 --pct 50 --samples 32 2>&1 | grep -E 'Error|Trace|line |deining|Saved'
G='format=gbrp,split=3[a][b][c];[b]gblur=6[b1];[c]gblur=34[c1];[a][b1]blend=all_mode=screen:all_opacity=.30[d];[d][c1]blend=all_mode=screen:all_opacity=.26'
ffmpeg -loglevel error -y -pattern_type glob -i '.cache/proefshot/proef/*.png' -vf "$G,tile=2x2:padding=6" -frames:v 1 .cache/proefshot/sheet.png
