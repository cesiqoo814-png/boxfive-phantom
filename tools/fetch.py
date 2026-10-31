#!/usr/bin/env python3
"""Download + verify + record. stdin lines (TAB-separated):
group  filename  url  what  source_page  author_date  license
Writes files under assets/raw/<group>/ and appends JSON lines to assets/raw/_records.jsonl.
Images whose long side > 4500 px are downscaled to 4000 px (JPEG q92) and noted."""
import sys, os, json, io, time, urllib.request, urllib.parse
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ROOT = "/Users/rentamac/Documents/phantom/assets/raw"
UA = "PhantomArtProject/1.0 (contact: none)"
REC = os.path.join(ROOT, "_records.jsonl")

def dl(url):
    url = urllib.parse.quote(url, safe=":/?&=%,~+")
    for i in range(6):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=180) as r:
                return r.read()
        except Exception as e:
            sys.stderr.write(f"retry {i} {url[:90]} {str(e)[:40]}\n")
            time.sleep((30 + 30 * i) if "429" in str(e) else (4 + 8 * i))
    raise RuntimeError("download failed " + url)

done = set()
if os.path.exists(REC):
    for l in open(REC):
        try:
            done.add(json.loads(l)["file"])
        except Exception:
            pass

for line in sys.stdin:
    if not line.strip() or line.startswith("#"):
        continue
    parts = line.rstrip("\n").split("\t")
    group, fname, url, what, page, auth, lic = (parts + [""] * 7)[:7]
    rel = f"{group}/{fname}"
    path = os.path.join(ROOT, rel)
    if rel in done and os.path.exists(path):
        print("skip", rel)
        continue
    os.makedirs(os.path.dirname(path), exist_ok=True)
    try:
        data = dl(url)
    except Exception as e:
        print("FAIL", rel, url, flush=True)
        continue
    im = Image.open(io.BytesIO(data))
    im.load()
    w0, h0 = im.size
    note = ""
    if max(w0, h0) > 4500:
        im = im.convert("RGB")
        im.thumbnail((4000, 4000), Image.LANCZOS)
        path = os.path.splitext(path)[0] + ".jpg"
        rel = os.path.splitext(rel)[0] + ".jpg"
        im.save(path, quality=92)
        note = f"downscaled from {w0}x{h0}"
    else:
        with open(path, "wb") as f:
            f.write(data)
    Image.open(path).verify()
    w, h = Image.open(path).size
    rec = dict(file=rel, what=what, page=page, author_date=auth, license=lic, w=w, h=h, bytes=os.path.getsize(path), note=note, url=url)
    with open(REC, "a") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
    print("ok", rel, w, h, note, flush=True)
    time.sleep(20 if "wikimedia" in url else 1)
