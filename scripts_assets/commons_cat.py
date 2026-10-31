#!/usr/bin/env python3
"""List files in a Commons category with license/duration.
usage: commons_cat.py "Category:Name" [grep-substring]
"""
import sys, json, urllib.request, urllib.parse, re
sys.path.insert(0, "/Users/rentamac/Documents/phantom/scripts_assets")
from wmget import get

UA = "PhantomArtProject/1.0 (asset research)"
API = "https://commons.wikimedia.org/w/api.php"


def _old_get(params):
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def strip(s):
    return re.sub(r"<[^>]+>", "", s or "").strip()


def main():
    cat = sys.argv[1]
    flt = sys.argv[2].lower() if len(sys.argv) > 2 else None
    cont = {}
    while True:
        params = {
            "action": "query", "format": "json", "generator": "categorymembers",
            "gcmtitle": cat, "gcmtype": "file", "gcmlimit": 200,
            "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime",
            "iiextmetadatafilter": "LicenseShortName|Artist|DateTimeOriginal",
        }
        params.update(cont)
        d = get(params)
        for p in d.get("query", {}).get("pages", {}).values():
            if flt and flt not in p["title"].lower():
                continue
            ii = (p.get("imageinfo") or [{}])[0]
            md = ii.get("extmetadata", {})
            lic = md.get("LicenseShortName", {}).get("value", "?")
            print(f"{p['title']} | lic={lic} | {ii.get('mime')} | {ii.get('size')} | dur={ii.get('duration')}")
        if "continue" in d:
            cont = d["continue"]
        else:
            break


if __name__ == "__main__":
    main()
