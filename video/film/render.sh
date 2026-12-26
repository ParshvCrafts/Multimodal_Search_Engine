#!/usr/bin/env bash
# Renders one format, adds the soundtrack and bakes the poster in as frame 0:  bash render.sh 45|169
# After a small change, redo only some segments (0 to 5):  bash render.sh 45 2 3
set -euo pipefail
cd "$(dirname "$0")"
F=$1; D=out/seg$F; N=6; TOTAL=3545; ONLY=${*:2}; P=45.2   # poster second: the finished picture
[ -n "$ONLY" ] || rm -rf "$D"; mkdir -p "$D"
npx remotion bundle src/index.ts --out-dir "$D/bundle" --log=error
for i in $(seq 0 $((N - 1))); do
  [ -z "$ONLY" ] || [[ " $ONLY " == *" $i "* ]] || continue
  npx remotion render "$D/bundle" "Film$F" "$D/$i.mp4" --frames=$((TOTAL * i / N))-$((TOTAL * (i + 1) / N - 1)) --codec=h264 --crf=12 --jpeg-quality=96 --muted --concurrency="${CONC:-3}" --gl=angle --timeout=120000 --props='{"audio":false}' --log=error
done
for i in $(seq 0 $((N - 1))); do echo "file '$i.mp4'"; done > "$D/list.txt"
ffmpeg -v error -y -f concat -i "$D/list.txt" -c copy "$D/all.mp4"
O=out/interlace-launch-$F
ffmpeg -v error -y -ss $P -i "$D/all.mp4" -frames:v 1 "$O-poster.png"
ffmpeg -v error -y -i "$D/all.mp4" -framerate 60 -i "$O-poster.png" -i public/audio/film.wav -filter_complex \
  "[1:v]format=yuv420p,setsar=1[p];[0:v]trim=start_frame=1,setpts=PTS-STARTPTS,setsar=1[r];[p][r]concat=n=2:v=1,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709[o]" \
  -map "[o]" -map 2:a -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 192k -movflags +faststart -shortest "$O.mp4"
echo "done $F: $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$O.mp4") frames"; ls -la $O*
