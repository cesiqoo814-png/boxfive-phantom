#!/usr/bin/env python3
"""Met Open Access helper. usage: met.py search "<q>" [max] [extra params like dateBegin=1860&dateEnd=1890]"""
import json, sys, urllib.request, urllib.parse, time

UA = "PhantomArtProject/1.0 (contact: none)"
BASE = "https://collectionapi.metmuseum.org/public/collection/v1"

def get(url):
    for i in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            sys.stderr.write(f"retry {i} {e}\n")
            time.sleep(2 + 3 * i)
    return {}

def search(q, n=30, extra=""):
    url = f"https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&limit={n}&q={urllib.parse.quote(q)}" + (("&" + extra) if extra else "")
    ids = get(url).get("objectIDs") or []
    out = []
    for oid in ids[:n]:
        o = get(f"{BASE}/objects/{oid}")
        time.sleep(0.05)
        if not o or not o.get("isPublicDomain") or not o.get("primaryImage"):
            continue
        out.append(o)
        print(f"{oid} | {o.get('objectDate')} | {o.get('title')[:70]} | {o.get('department')} | {o.get('artistDisplayName')[:30]} | {o.get('primaryImage')}", flush=True)
    return out

if __name__ == "__main__":
    if sys.argv[1] == "search":
        search(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 30, sys.argv[4] if len(sys.argv) > 4 else "")
    elif sys.argv[1] == "obj":
        for oid in sys.argv[2:]:
            o = get(f"{BASE}/objects/{oid}")
            print(json.dumps({k: o.get(k) for k in ["objectID", "title", "objectDate", "artistDisplayName", "medium", "department", "isPublicDomain", "primaryImage", "additionalImages", "objectURL", "creditLine", "culture"]}, indent=1))
