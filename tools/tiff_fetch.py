#!/usr/bin/env python3
"""Download a TIFF master, convert to JPEG (downscale to 4000 px if long side > 4500), record.
stdin TSV: group, filename(.jpg), tiff_url, what, page, author_date, license"""
import sys, os, json, urllib.request, time, tempfile
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ROOT = "/Users/rentamac/Documents/phantom/assets/raw"
UA = "PhantomArtProject/1.0 (contact: none)"
for line in sys.stdin:
    if not line.strip() or line.startswith("#"):
        continue
    group, fname, url, what, page, auth, lic = line.rstrip("\n").split("\t")
    rel = f"{group}/{fname}"
    dst = os.path.join(ROOT, rel)
    if os.path.exists(dst):
        print("skip", rel)
        continue
    tmp = tempfile.NamedTemporaryFile(suffix=".tif", delete=False, dir="/tmp/phantom_scan").name
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=600) as r, open(tmp, "wb") as f:
        while True:
            b = r.read(1 << 20)
            if not b:
                break
            f.write(b)
    im = Image.open(tmp)
    w0, h0 = im.size
    im = im.convert("RGB")
    note = f"converted from LoC TIFF master {w0}x{h0}"
    if max(w0, h0) > 4500:
        im.thumbnail((4000, 4000), Image.LANCZOS)
        note += ", downscaled"
    im.save(dst, quality=92)
    os.unlink(tmp)
    Image.open(dst).verify()
    w, h = Image.open(dst).size
    with open(os.path.join(ROOT, "_records.jsonl"), "a") as f:
        f.write(json.dumps(dict(file=rel, what=what, page=page, author_date=auth, license=lic, w=w, h=h, bytes=os.path.getsize(dst), note=note, url=url), ensure_ascii=False) + "\n")
    print("ok", rel, w, h, note, flush=True)
    time.sleep(1)
