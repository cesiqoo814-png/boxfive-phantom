#!/usr/bin/env python3
"""Download freesound HQ previews (ogg preferred, mp3 fallback) without login.
usage: fs_dl.py outdir listfile   (listfile lines: name<TAB>hq-mp3-url)
"""
import sys, os, urllib.request

UA = "Mozilla/5.0 PhantomArtProject/1.0"
outdir, listfile = sys.argv[1], sys.argv[2]


def fetch(u):
    req = urllib.request.Request(u, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


for line in open(listfile):
    line = line.strip()
    if not line:
        continue
    name, mp3 = line.split("\t")
    data, ext = None, None
    try:
        d = fetch(mp3.replace("-hq.mp3", "-hq.ogg"))
        if d[:4] == b"OggS":
            data, ext = d, "ogg"
    except Exception:
        pass
    if data is None:
        data, ext = fetch(mp3), "mp3"
    p = os.path.join(outdir, f"{name}.{ext}")
    with open(p, "wb") as f:
        f.write(data)
    print(len(data), p.split("/")[-1])
