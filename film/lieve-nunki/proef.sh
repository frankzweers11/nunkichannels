#!/bin/sh
# proef.sh <shot> <beelden, 4 of 6 stuks>: halve beelden met de gloed, op een vel
cd "$(dirname "$0")/../.." || exit 1; P=.cache/lieve-nunki/proef; mkdir -p $P; rm -f $P/s$1_*.png
blender -b -P film/lieve-nunki/film.py -- --shot $1 --frames $2 --pct 50 --samples 20 2>&1 | grep -E 'Error|Traceback|line |BEELD|rror:'
G='format=gbrp,split=3[a][b][c];[b]gblur=6[b1];[c]gblur=34[c1];[a][b1]blend=all_mode=screen:all_opacity=.30[d];[d][c1]blend=all_mode=screen:all_opacity=.26'
ffmpeg -loglevel error -y -pattern_type glob -i "$P/s$1_*.png" -vf "$G,tile=2x3:padding=4" -frames:v 1 .cache/lieve-nunki/vel$1.png
