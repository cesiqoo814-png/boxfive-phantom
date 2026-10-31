#!/usr/bin/env python3
"""Commons helper: list category members (recursive), fetch imageinfo w/ license."""
import json, sys, urllib.request, urllib.parse, time, re

UA = "PhantomArtProject/1.0 (contact: none)"
API = "https://commons.wikimedia.org/w/api.php"

def get(params):
    params = dict(params, format="json", formatversion="2")
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            sys.stderr.write(f"retry {i}: {e}\n")
            time.sleep(2 + i * 3)
    raise RuntimeError("fail " + url)

def members(cat, depth=0, seen=None, types="file|subcat"):
    seen = seen or set()
    if cat in seen:
        return []
    seen.add(cat)
    out = []
    cont = {}
    while True:
        d = get(dict(action="query", list="categorymembers", cmtitle=cat, cmlimit=500, cmtype=types, **cont))
        for m in d["query"]["categorymembers"]:
            if m["ns"] == 14:
                if depth > 0:
                    out += members(m["title"], depth - 1, seen, types)
                else:
                    out.append(("CAT", m["title"]))
            elif m["ns"] == 6:
                out.append((cat, m["title"]))
        if "continue" in d:
            cont = {"cmcontinue": d["continue"]["cmcontinue"]}
        else:
            break
    return out

def strip(s):
    return re.sub(r"<[^>]+>", "", s or "").strip()

def info(titles, width=None):
    res = {}
    for i in range(0, len(titles), 20):
        chunk = titles[i:i + 20]
        p = dict(action="query", prop="imageinfo", titles="|".join(chunk), iiprop="url|size|extmetadata|mime")
        if width:
            p["iiurlwidth"] = width
        d = get(p)
        for pg in d["query"]["pages"]:
            if "imageinfo" not in pg:
                continue
            ii = pg["imageinfo"][0]
            em = ii.get("extmetadata", {})
            res[pg["title"]] = dict(
                title=pg["title"], w=ii.get("width"), h=ii.get("height"), size=ii.get("size"),
                url=ii.get("url"), thumb=ii.get("thumburl"), page=ii.get("descriptionurl"), mime=ii.get("mime"),
                license=strip(em.get("LicenseShortName", {}).get("value")),
                artist=strip(em.get("Artist", {}).get("value"))[:120],
                date=strip(em.get("DateTimeOriginal", {}).get("value"))[:60],
                desc=strip(em.get("ImageDescription", {}).get("value"))[:200],
                credit=strip(em.get("Credit", {}).get("value"))[:150],
            )
    return res

if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "cat":
        depth = int(sys.argv[3]) if len(sys.argv) > 3 else 0
        for c, t in members(sys.argv[2], depth):
            print(c, "|", t)
    elif cmd == "catinfo":
        depth = int(sys.argv[3]) if len(sys.argv) > 3 else 0
        files = [t for c, t in members(sys.argv[2], depth, types="file|subcat") if c != "CAT"]
        files = list(dict.fromkeys(files))
        inf = info(files)
        for t in files:
            x = inf.get(t)
            if x:
                print(f"{x['w']}x{x['h']} {x['size']//1024}KB [{x['license']}] {t} :: {x['date']} :: {x['desc'][:90]}")
    elif cmd == "search":
        q = sys.argv[2]
        n = int(sys.argv[3]) if len(sys.argv) > 3 else 50
        d = get(dict(action="query", list="search", srsearch=q, srnamespace=6, srlimit=n))
        titles = [s["title"] for s in d["query"]["search"]]
        inf = info(titles)
        for t in titles:
            x = inf.get(t)
            if x:
                print(f"{x['w']}x{x['h']} {x['size']//1024}KB [{x['license']}] {t} :: {x['date']} :: {x['desc'][:90]}")
    elif cmd == "info":
        print(json.dumps(info(sys.argv[2:]), indent=1, ensure_ascii=False))
