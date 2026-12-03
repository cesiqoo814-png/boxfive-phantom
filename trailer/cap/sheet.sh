#!/bin/sh
# contact sheet of a clip: sheet.sh <clip.mp4> <every-N-frames> [cols]  → ../shots/sheet_<name>.jpg
FF=$HOME/.local/bin/ffmpeg; n=$(basename "$1" .mp4); every=${2:-10}; cols=${3:-6}
$FF -v error -y -i "$1" -vf "select='not(mod(n\,$every))',scale=480:270,drawtext=text='%{n}':x=6:y=6:fontsize=20:fontcolor=yellow:box=1:boxcolor=black@0.5,tile=${cols}x8" -frames:v 1 -q:v 4 "$(dirname "$0")/../shots/sheet_$n.jpg" && echo "sheet_$n.jpg"
