#!/usr/bin/env python3
"""Freesound HTML search (no login), CC0 filter. Prints id, user, title, duration, downloads, hq preview url.
usage: fs_search.py "query words" [max]
"""
import sys, re, html, urllib.request, urllib.parse

q = sys.argv[1]
mx = int(sys.argv[2]) if len(sys.argv) > 2 else 15
url = "https://freesound.org/search/?" + urllib.parse.urlencode({"q": q, "f": 'license:"Creative Commons 0"', "s": "Downloads (most first)"})
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 PhantomArtProject/1.0"})
t = urllib.request.urlopen(req, timeout=60).read().decode("utf-8", "replace")
seen = set()
blocks = re.split(r'data-similar-sounds-modal-url="', t)[1:]
n = 0
for b in blocks:
    m = re.match(r'/people/([^/]+)/sounds/(\d+)/', b)
    if not m:
        continue
    user, sid = m.group(1), m.group(2)
    if sid in seen:
        continue
    seen.add(sid)
    def a(name):
        mm = re.search(name + r'="([^"]*)"', b)
        return html.unescape(mm.group(1)) if mm else ""
    mp3 = a("data-mp3")
    hq = mp3.replace("-lq.mp3", "-hq.mp3")
    # license check: look at text after this block for the license title
    lic = re.search(r'title="License: ([^"]+)"', b)
    print(f"{sid} | {user} | {a('data-title')[:60]} | {float(a('data-duration') or 0):.1f}s | sr={a('data-samplerate')} | dl={a('data-num-downloads')} | lic={lic.group(1) if lic else '?'} | {hq}")
    n += 1
    if n >= mx:
        break
