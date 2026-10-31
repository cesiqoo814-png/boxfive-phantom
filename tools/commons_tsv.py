#!/usr/bin/env python3
"""stdin: group<TAB>local_filename<TAB>File:Title<TAB>what  ->  stdout: fetch.py TSV lines.
Uses a ~3500 px thumb when the original's long side > 4500 px."""
import sys, time, json
sys.path.insert(0, "/Users/rentamac/Documents/phantom/tools")
import commons

rows = [l.rstrip("\n").split("\t") for l in sys.stdin if l.strip() and not l.startswith("#")]
inf = commons.info([r[2] for r in rows])
for r in rows:
    group, fname, title, what = (r + [""] * 4)[:4]
    x = inf.get(title)
    if not x:
        # title normalisation (underscores etc.)
        cand = [v for k, v in inf.items() if k.replace(" ", "_") == title.replace(" ", "_")]
        x = cand[0] if cand else None
    if not x:
        sys.stderr.write("MISSING " + title + "\n")
        continue
    url = x["url"].split("?")[0]
    w, h = x["w"], x["h"]
    if max(w, h) > 4500:
        tw = 3500 if w >= h else int(3500 * w / h)
        d = commons.get(dict(action="query", prop="imageinfo", titles=title, iiprop="url", iiurlwidth=tw))
        url = d["query"]["pages"][0]["imageinfo"][0]["thumburl"].split("?")[0]
        time.sleep(1)
    auth = (x["artist"] or "").replace("\t", " ").replace("\n", " ")[:100]
    date = (x["date"] or "").replace("\t", " ").replace("\n", " ")[:40]
    print("\t".join([group, fname, url, what or x["desc"][:120].replace("\n", " "), x["page"], f"{auth}, {date}".strip(", "), x["license"]]))
