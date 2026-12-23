#!/bin/sh
# Moving previews for README.md: short pieces of examples/<film>/proof.mp4 -> assets/previews/<film>.webp, and the banner on top.
# Usage: sh tools/build-previews.sh            all
#        sh tools/build-previews.sh light vfx  only these, "banner" = the banner. New film: add a line to pieces(), "start length" in seconds. Needs ffmpeg and img2webp (brew install webp).
set -e
cd "$(dirname "$0")/.."; OUT=assets/previews; TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT; mkdir -p "$OUT"
FILMS="anak-koboi vfx crowd-vehicles toons-3d gents-3d light interior motions buildings environment kucing-pasar surat-terakhir grizzly-attack-3d grizzly-attack"
# the five columns of the banner, 4.4 s each: "film start length ..."
column() { case $1 in
  1) echo "anak-koboi 0.3 1.3 anak-koboi 4.3 1.2 anak-koboi 18.0 1.9" ;;
  2) echo "crowd-vehicles 0.4 1.2 crowd-vehicles 5.8 1.2 crowd-vehicles 9.0 1.2 crowd-vehicles 16.2 0.8" ;;
  3) echo "grizzly-attack-3d 0.05 1.35 surat-terakhir 5.3 3.05" ;;
  4) echo "vfx 0.7 1.1 vfx 5.6 1.3 vfx 8.8 1.3 vfx 14.8 0.7" ;;
  5) echo "gents-3d 0.3 0.8 gents-3d 4.9 0.9 gents-3d 8.4 0.8 gents-3d 11.9 0.8 gents-3d 13.5 1.2" ;; esac; }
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
  kucing-pasar) echo "0.3 4.1 7.8 1.4" ;;
  surat-terakhir) echo "0.2 1.1 2.7 1.1 5.0 2.2" ;;
  grizzly-attack-3d | grizzly-attack) echo "6.1 1.9" ;;
  *) echo "unknown film: $1" >&2; exit 2 ;; esac; }
# pictures <film> <folder> <width>: 12 pictures a second
pictures() { mkdir -p "$2"; set -- "$1" "$2" "$3" $(pieces "$1"); film=$1 dir=$2 wide=$3; shift 3; part=0
  while [ $# -gt 0 ]; do part=$((part + 1)); ffmpeg -nostdin -v error -ss "$1" -t "$2" -i "examples/$film/proof.mp4" -vf "fps=12,scale=$wide:-2:flags=lanczos" "$dir/$part-%03d.png"; shift 2; done; }
preview() { pictures "$1" "$TMP/$1" 270; img2webp -loop 0 -lossy -q 58 -m 5 -d 83 "$TMP/$1"/*.png -o "$OUT/$1.webp" > /dev/null; }
banner() { inputs=""
  for c in 1 2 3 4 5; do dir=$TMP/b$c; mkdir -p "$dir"; set -- $(column $c); part=0
    while [ $# -gt 0 ]; do part=$((part + 1))
      ffmpeg -nostdin -v error -ss "$2" -t "$3" -i "examples/$1/proof.mp4" -vf "fps=12,scale=200:356:flags=lanczos" "$dir/$part-%03d.png"; shift 3; done
    i=0; for f in "$dir"/*.png; do i=$((i + 1)); mv "$f" "$dir/f$(printf %03d $i).png"; done; inputs="$inputs -framerate 12 -i $dir/f%03d.png"; done
  mkdir -p "$TMP/banner"; ffmpeg -nostdin -v error $inputs -filter_complex "hstack=inputs=5:shortest=1" "$TMP/banner/%03d.png"; img2webp -loop 0 -lossy -q 50 -m 5 -d 83 "$TMP/banner"/*.png -o "$OUT/banner.webp" > /dev/null; }
if [ $# -gt 0 ]; then for film in "$@"; do if [ "$film" = banner ]; then (banner); else preview "$film"; fi; done; exit; fi
banner & running=1
for film in $FILMS; do preview "$film" & running=$((running + 1)); if [ $running -ge 5 ]; then wait; running=0; fi; done; wait
ls -l "$OUT" | awk 'NR > 1 { s += $5; print $5, $9 } END { print s, "bytes in all" }'
