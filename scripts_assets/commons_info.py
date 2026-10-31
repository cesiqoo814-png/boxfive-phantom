import sys, re
sys.path.insert(0, "/Users/rentamac/Documents/phantom/scripts_assets")
from wmget import get
titles = sys.argv[1:]
n = int(__import__('os').environ.get('N', '1400'))
for i in range(0, len(titles), 20):
    d = get({"action": "query", "format": "json", "prop": "revisions|imageinfo", "rvprop": "content", "rvslots": "main",
             "iiprop": "url|size", "titles": "|".join(titles[i:i+20])})
    for p in d["query"]["pages"].values():
        print("#####", p["title"])
        if "revisions" not in p:
            print("  MISSING"); continue
        t = p["revisions"][0]["slots"]["main"]["*"]
        t = re.sub(r"\n\s*\n", "\n", t)
        print(t[:n])
        print("  URL:", p.get("imageinfo", [{}])[0].get("url"))
