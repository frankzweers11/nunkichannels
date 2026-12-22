#!/bin/sh
# zes shots en de slotkaart -> lieve-nunki.mp4. Shot 1 en 2 zijn op twaalf beelden per seconde, als stop-motion.
cd "$(dirname "$0")/../.." || exit 1; C=.cache/lieve-nunki; U=film/lieve-nunki
for x in "1 102" "2 144" "3 192" "4 252" "5 336" "6 360" "7 168"; do set -- $x; [ "$(ls $C/s$1/*.png | wc -l)" -eq $2 ] || { echo "shot $1 is niet compleet"; exit 1; }; done
G='format=gbrp,split=3[a][b][c];[b]gblur=12[b1];[c]gblur=68[c1];[a][b1]blend=all_mode=screen:all_opacity=.30[d];[d][c1]blend=all_mode=screen:all_opacity=.26'
E='scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
shot(){ # nr, beelden per seconde, extra filter
  I="-pattern_type glob -i $C/s$1/*.png"; ffmpeg -loglevel error -y -framerate $2 $(set -f; echo $I) -vf "$G,fps=24$3,noise=alls=4:allf=t,$E" -c:v libx264 -preset fast -crf 12 $C/d$1.mp4; }
set -f
shot 1 12 ",fade=in:0:22" & shot 2 12 "" & shot 3 24 "" & wait
shot 4 24 ",fade=out:234:18" & shot 5 24 ",fade=in:0:30" & shot 6 24 ",fade=out:336:24:c=0x03070e" & wait
ffmpeg -loglevel error -y -framerate 24 -i $C/s7/%04d.png -vf "noise=alls=4:allf=t,$E" -c:v libx264 -preset fast -crf 12 $C/d7.mp4
python3 $U/klank.py $C/klank.wav
for i in 1 2 3 4 5 6 7; do echo "file 'd$i.mp4'"; done > $C/lijst.txt
ffmpeg -loglevel error -y -f concat -safe 0 -i $C/lijst.txt -i $C/klank.wav -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 224k -movflags +faststart $U/lieve-nunki.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,nb_frames -of compact $U/lieve-nunki.mp4
