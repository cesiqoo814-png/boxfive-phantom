import sys, json, urllib.request, urllib.parse
q = sys.argv[1]; rows = sys.argv[2] if len(sys.argv) > 2 else "40"
url = "https://archive.org/advancedsearch.php?" + urllib.parse.urlencode(
    [("q", q), ("fl[]", "identifier"), ("fl[]", "title"), ("fl[]", "creator"), ("fl[]", "date"), ("fl[]", "year"),
     ("fl[]", "licenseurl"), ("fl[]", "collection"), ("rows", rows), ("output", "json"), ("sort[]", "downloads desc")])
req = urllib.request.Request(url, headers={"User-Agent": "PhantomArtProject/1.0"})
d = json.load(urllib.request.urlopen(req, timeout=60))
print("found", d["response"]["numFound"])
for x in d["response"]["docs"]:
    cr = x.get("creator"); cr = "; ".join(cr) if isinstance(cr, list) else cr
    col = x.get("collection"); col = ",".join(col) if isinstance(col, list) else col
    print(f"{x.get('identifier')} | {str(x.get('title'))[:70]} | {str(cr)[:60]} | {x.get('year') or x.get('date')} | {x.get('licenseurl')} | {str(col)[:40]}")
