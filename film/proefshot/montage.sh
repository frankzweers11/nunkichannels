#!/bin/sh
# beelden + gloed + korrel + geluid -> mp4
cd "$(dirname "$0")/../.." || exit 1
C=.cache/proefshot
[ "$(ls $C/f/*.png | wc -l)" -eq 240 ] || { echo "nog geen 240 beelden"; exit 1; }
python3 film/proefshot/geluid.py $C/geluid.wav
G='format=gbrp,split=3[a][b][c];[b]gblur=12[b1];[c]gblur=68[c1];[a][b1]blend=all_mode=screen:all_opacity=.30[d];[d][c1]blend=all_mode=screen:all_opacity=.26,noise=alls=5:allf=t,fade=in:0:10,fade=out:229:11,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
ffmpeg -loglevel error -y -framerate 24 -i $C/f/%04d.png -i $C/geluid.wav -vf "$G" -c:v libx264 -preset medium -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart film/proefshot/proefshot.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,nb_frames -of compact film/proefshot/proefshot.mp4
