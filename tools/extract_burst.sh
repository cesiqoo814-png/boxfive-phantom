#!/bin/bash
# usage: extract_burst.sh <t_seconds> <outdir> [dur] [fps]
URL="${SRC_URL:-https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c4/The_Phantom_of_the_Opera_%281925%29.webm/The_Phantom_of_the_Opera_%281925%29.webm.1080p.vp9.webm}"
t=$1; out=$2; dur=${3:-7}; fps=${4:-2}
s=$((t-3)); [ $s -lt 0 ] && s=0
ffmpeg -nostdin -hide_banner -loglevel error -user_agent "PhantomArtProject/1.0 (contact: none)" -ss $s -i "$URL" -t $dur -vf fps=$fps -q:v 2 "$out/t${t}_%02d.jpg"
