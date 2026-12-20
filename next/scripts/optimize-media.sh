#!/usr/bin/env bash
# Builds lightweight web copies of the original archive media (../static)
# into next/static/media. Re-run whenever the originals change.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$ROOT/static"
OUT="$ROOT/next/static/media"
mkdir -p "$OUT/img" "$OUT/thumb" "$OUT/video" "$OUT/audio" "$OUT/poster"

paintings=(bhairav-main dipak-main hindol-main malkauns-main megh-main sri-main todi-ragini)
for p in "${paintings[@]}"; do
  ffmpeg -v error -y -i "$SRC/images/$p.jpg" -vf "scale=-2:1600" -c:v libwebp -quality 82 "$OUT/img/$p.webp"
  ffmpeg -v error -y -i "$SRC/images/$p.jpg" -vf "scale=-2:560"  -c:v libwebp -quality 78 "$OUT/thumb/$p.webp"
  # silent, web-optimised, 1200px tall video loops
  ffmpeg -v error -y -i "$SRC/video/$p.mp4" -an -vf "scale=-2:'min(1200,ih)'" -c:v libx264 -preset slow -crf 27 \
    -pix_fmt yuv420p -movflags +faststart "$OUT/video/$p.mp4"
done

seasons=(vasant_main grishma_main varsha_main sharad_main hemant_main shishir_main)
for s in "${seasons[@]}"; do
  ffmpeg -v error -y -i "$SRC/images/$s.jpg" -vf "scale=1600:-2" -c:v libwebp -quality 78 "$OUT/img/${s%_main}.webp"
done

for f in bhairav bhairavflute bhairavflute2 dipak dipakflute hindol hindolflute malkauns malkaunsflute megh meghflute sri sriflute; do
  ffmpeg -v error -y -i "$SRC/audio/$f-audio.wav" -c:a libmp3lame -b:a 128k "$OUT/audio/$f.mp3"
done
for s in vasanta grishma varsha sharad hemant shishira; do
  ffmpeg -v error -y -i "$SRC/audio/$s.mp3" -c:a libmp3lame -b:a 112k "$OUT/audio/season-$s.mp3"
done
for i in Tanpura Sitar Pakhawaj Tabla Flute; do
  ffmpeg -v error -y -i "$SRC/images/AudioUI_$i.png" -vf "scale='min(700,iw)':-2" -c:v libwebp -quality 85 "$OUT/img/instrument-${i,,}.webp"
done
ffmpeg -v error -y -i "$SRC/images/AudioUI_BG.png" -vf "scale=1920:-2" -c:v libwebp -quality 78 "$OUT/img/baithak-bg.webp"
echo "done -> $OUT"; du -sh "$OUT"/*
