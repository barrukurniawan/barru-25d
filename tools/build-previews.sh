#!/bin/sh
# Moving previews for README.md: short pieces of examples/<film>/proof.mp4 -> assets/previews/<film>.webp, and the banner on top.
# Usage: sh tools/build-previews.sh            all
#        sh tools/build-previews.sh light vfx  only these. New film: add a line to pieces(), "start length" in seconds. Needs ffmpeg and img2webp (brew install webp).
set -e
cd "$(dirname "$0")/.."; OUT=assets/previews; TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT; mkdir -p "$OUT"
FILMS="anak-koboi vfx crowd-vehicles toons-3d gents-3d light interior motions buildings environment kucing-pasar surat-terakhir grizzly-attack-3d grizzly-attack"
BANNER="anak-koboi crowd-vehicles kucing-pasar vfx toons-3d"
pieces() { case $1 in
  anak-koboi) echo "0.3 1.3 4.3 1.2 18.0 1.2 30.0 1.3" ;;
  vfx) echo "0.7 1.1 5.6 1.3 8.8 1.3 14.5 1.3" ;;
  crowd-vehicles) echo "0.4 1.2 5.8 1.2 9.0 1.2 15.7 1.4" ;;
  toons-3d) echo "0.4 1.1 3.6 1.0 8.7 1.0 11.2 1.0 18.4 1.1" ;;
  gents-3d) echo "0.3 1.1 4.9 1.3 8.2 1.2 14.0 1.4" ;;
  light) echo "0.1 1.7 7.7 1.7 9.6 1.7" ;;
  interior) echo "0.9 1.2 6.4 1.2 8.7 1.2 12.0 1.3" ;;
  motions) echo "1.6 1.2 4.2 1.2 6.3 1.2 12.0 1.3" ;;
  buildings) echo "0.5 1.2 3.2 1.1 8.2 1.2 11.0 1.3" ;;
  environment) echo "0.9 1.1 3.9 1.0 6.3 1.0 8.7 1.1" ;;
  kucing-pasar) echo "0.3 4.4" ;;
  surat-terakhir) echo "0.2 1.1 2.7 1.1 5.0 2.2" ;;
  grizzly-attack-3d | grizzly-attack) echo "6.1 1.9" ;;
  *) echo "unknown film: $1" >&2; exit 2 ;; esac; }
# pictures <film> <folder> <width>: 12 pictures a second
pictures() { mkdir -p "$2"; set -- "$1" "$2" "$3" $(pieces "$1"); film=$1 dir=$2 wide=$3; shift 3; part=0
  while [ $# -gt 0 ]; do part=$((part + 1)); ffmpeg -nostdin -v error -ss "$1" -t "$2" -i "examples/$film/proof.mp4" -vf "fps=12,scale=$wide:-2:flags=lanczos" "$dir/$part-%03d.png"; shift 2; done; }
preview() { pictures "$1" "$TMP/$1" 270; img2webp -loop 0 -lossy -q 58 -m 5 -d 83 "$TMP/$1"/*.png -o "$OUT/$1.webp" > /dev/null; }
banner() { inputs="" n=0
  for film in $BANNER; do pictures "$film" "$TMP/b/$film" 200; i=0; for f in "$TMP/b/$film"/*.png; do i=$((i + 1)); mv "$f" "$TMP/b/$film/f$(printf %03d $i).png"; done; inputs="$inputs -framerate 12 -i $TMP/b/$film/f%03d.png"; n=$((n + 1)); done
  mkdir -p "$TMP/banner"; ffmpeg -nostdin -v error $inputs -filter_complex "hstack=inputs=$n:shortest=1" "$TMP/banner/%03d.png"; img2webp -loop 0 -lossy -q 50 -m 5 -d 83 "$TMP/banner"/*.png -o "$OUT/banner.webp" > /dev/null; }
if [ $# -gt 0 ]; then for film in "$@"; do preview "$film"; done; exit; fi
banner & running=1
for film in $FILMS; do preview "$film" & running=$((running + 1)); if [ $running -ge 5 ]; then wait; running=0; fi; done; wait
ls -l "$OUT" | awk 'NR > 1 { s += $5; print $5, $9 } END { print s, "bytes in all" }'
