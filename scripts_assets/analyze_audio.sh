#!/bin/bash
# usage: analyze_audio.sh file [file...]
# prints duration, codec info, overall RMS, noise floor, side/mid ratio (stereo width), HF energy (>8k)
for f in "$@"; do
  info=$(ffmpeg -hide_banner -i "$f" 2>&1 | grep -E "Duration|Stream.*Audio" | sed 's/^ *//' | tr '\n' ' ')
  st=$(ffmpeg -hide_banner -nostats -i "$f" -af "aformat=channel_layouts=mono,astats=metadata=0:measure_perchannel=none:measure_overall=RMS_level+Peak_level+Noise_floor+Dynamic_range" -f null - 2>&1 | grep -E "RMS level|Peak level|Noise floor|Dynamic range" | awk -F: '{gsub(/ /,"",$2); printf "%s=%s ", $1, $2}' | sed 's/\[Parsed[^]]*\] *//g')
  mid=$(ffmpeg -hide_banner -nostats -i "$f" -af "pan=mono|c0=0.5*c0+0.5*c1,volumedetect" -f null - 2>&1 | grep mean_volume | awk '{print $5}')
  side=$(ffmpeg -hide_banner -nostats -i "$f" -af "pan=mono|c0=0.5*c0-0.5*c1,volumedetect" -f null - 2>&1 | grep mean_volume | awk '{print $5}')
  full=$(ffmpeg -hide_banner -nostats -i "$f" -af "aformat=channel_layouts=mono,volumedetect" -f null - 2>&1 | grep mean_volume | awk '{print $5}')
  hf=$(ffmpeg -hide_banner -nostats -i "$f" -af "aformat=channel_layouts=mono,highpass=f=8000,highpass=f=8000,volumedetect" -f null - 2>&1 | grep mean_volume | awk '{print $5}')
  echo "== $(basename "$f")"
  echo "   $info"
  echo "   $st"
  echo "   mean=${full}dB  mid=${mid}dB side=${side}dB  HF>8k=${hf}dB"
done
