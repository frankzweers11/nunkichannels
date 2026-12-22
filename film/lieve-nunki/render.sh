#!/bin/sh
# rendert alle shots; beelden die er al zijn worden overgeslagen, dus veilig te herstarten
cd "$(dirname "$0")/../.." || exit 1
for s in ${*:-1 2 3 4 5 6}; do
  mkdir -p .cache/lieve-nunki/s$s
  caffeinate -i blender -b -P film/lieve-nunki/film.py -- --shot $s > .cache/lieve-nunki/render$s.log 2>&1
  grep -E 'Error|Traceback' .cache/lieve-nunki/render$s.log
  echo "shot $s: $(ls .cache/lieve-nunki/s$s | wc -l) beelden, $(grep BEELD .cache/lieve-nunki/render$s.log | tail -1)"
done
