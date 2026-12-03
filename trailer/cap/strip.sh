#!/bin/sh
# strip.sh <out.jpg> <cols> <w> clip:frame clip:frame ...  → one sheet of exact frames (label = clip:frame)
FF=$HOME/.local/bin/ffmpeg; out=$1; cols=$2; w=$3; shift 3; tmp=$(mktemp -d); i=0
for cf in "$@"; do c=${cf%%:*}; f=${cf##*:}; $FF -v error -y -i ../out/$c.mp4 -vf "select='eq(n\,$f)',scale=$w:-2" -frames:v 1 -q:v 3 $tmp/$(printf %03d $i).jpg; i=$((i+1)); done
$FF -v error -y -i $tmp/%03d.jpg -vf "tile=${cols}x$(( (i + cols - 1) / cols ))" -frames:v 1 -q:v 4 "$out"; rm -rf $tmp; echo "$out ($i frames)"
