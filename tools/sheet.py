#!/usr/bin/env python3
"""Make a labeled contact sheet from lines 'label<TAB>url' on stdin. usage: sheet.py out.jpg [cols] [cell]"""
import sys, io, urllib.request, urllib.parse, concurrent.futures, time
from PIL import Image, ImageDraw

UA = "PhantomArtProject/1.0 (contact: none)"
out = sys.argv[1]
cols = int(sys.argv[2]) if len(sys.argv) > 2 else 8
cell = int(sys.argv[3]) if len(sys.argv) > 3 else 220
items = [l.rstrip("\n").split("\t") for l in sys.stdin if l.strip()]

def fetch(u):
    for i in range(4):
        try:
            req = urllib.request.Request(urllib.parse.quote(u, safe=":/?&=%,"), headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                im = Image.open(io.BytesIO(r.read())).convert("RGB")
                im.thumbnail((cell, cell))
                return im
        except Exception as e:
            sys.stderr.write(f"{u}: {e}\n")
            time.sleep(2 + 3 * i)
    return None

with concurrent.futures.ThreadPoolExecutor(2) as ex:
    ims = list(ex.map(fetch, [u for _, u in items]))
rows = (len(items) + cols - 1) // cols
sheet = Image.new("RGB", (cols * cell, rows * (cell + 14)), "white")
d = ImageDraw.Draw(sheet)
for i, ((lab, _), im) in enumerate(zip(items, ims)):
    x, y = (i % cols) * cell, (i // cols) * (cell + 14)
    if im:
        sheet.paste(im, (x + (cell - im.width) // 2, y))
    d.text((x + 2, y + cell), lab[:36], fill="red")
sheet.save(out, quality=85)
print(out, sheet.size)
