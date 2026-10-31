#!/usr/bin/env python3
"""Search Wikimedia Commons File: namespace, print license/duration/url.
usage: commons_search.py "query" [limit] [filetype-filter e.g. audio]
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
    q = sys.argv[1]
    limit = int(sys.argv[2]) if len(sys.argv) > 2 else 20
    params = {
        "action": "query", "format": "json", "generator": "search",
        "gsrsearch": q, "gsrnamespace": 6, "gsrlimit": limit,
        "prop": "imageinfo", "iiprop": "url|extmetadata|size|mediatype|mime",
        "iiextmetadatafilter": "LicenseShortName|Artist|DateTimeOriginal|ImageDescription|UsageTerms|Credit",
    }
    d = get(params)
    pages = d.get("query", {}).get("pages", {})
    for p in sorted(pages.values(), key=lambda x: x.get("index", 0)):
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata", {})
        lic = md.get("LicenseShortName", {}).get("value", "?")
        dur = ii.get("duration")
        print(f"{p['title']}")
        print(f"   lic={lic} | mime={ii.get('mime')} | size={ii.get('size')} | dur={dur}")
        print(f"   artist={strip(md.get('Artist',{}).get('value',''))[:100]} | date={strip(md.get('DateTimeOriginal',{}).get('value',''))[:40]}")
        print(f"   desc={strip(md.get('ImageDescription',{}).get('value',''))[:200]}")
        print(f"   url={ii.get('url')}")


if __name__ == "__main__":
    main()
