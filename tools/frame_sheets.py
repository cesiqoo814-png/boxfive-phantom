#!/usr/bin/env python3
"""Rows of frames per target. usage: frame_sheets.py <log> <frdir> <out_prefix> [targets...]"""
import sys, os, re, glob
from PIL import Image, ImageDraw

log, frdir, prefix = sys.argv[1:4]
want = set(sys.argv[4:])
starts = {}
for line in open(log):
    m = re.match(r"^(\d+)\.0 ([\d.]+) \d+ ", line)
    if m:
        starts[m.group(1)] = float(m.group(2))
targets = sorted({os.path.basename(p).split("_")[0] for p in glob.glob(f"{frdir}/*_*.jpg")}, key=int)
if want:
    targets = [t for t in targets if t in want]
W, H, step = 150, 108, 2
per_sheet = 7
for si in range(0, len(targets), per_sheet):
    grp = targets[si:si + per_sheet]
    maxn = 15
    sheet = Image.new("RGB", (W * maxn, len(grp) * (H + 12)), "black")
    d = ImageDraw.Draw(sheet)
    for r, t in enumerate(grp):
        files = sorted(glob.glob(f"{frdir}/{t}_*.jpg"), key=lambda p: int(p.rsplit("_", 1)[1][:-4]))
        files = files[::step][:maxn]
        for c, f in enumerate(files):
            k = int(f.rsplit("_", 1)[1][:-4])
            im = Image.open(f).convert("RGB")
            im.thumbnail((W, H))
            sheet.paste(im, (c * W, r * (H + 12)))
            ts = starts.get(t, 0) + k / 2
            d.text((c * W + 2, r * (H + 12) + H), f"{t}:{k} {ts:.1f}", fill="yellow")
    out = f"{prefix}_{si // per_sheet:02d}.jpg"
    sheet.save(out, quality=80)
    print(out, grp)
