import json, time, urllib.request, urllib.parse, urllib.error
UA = "PhantomArtProject/1.0 (asset research; python-urllib)"
API = "https://commons.wikimedia.org/w/api.php"
def get(params, tries=6):
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429 and i < tries - 1:
                ra = e.headers.get("Retry-After")
                w = int(ra) if ra and ra.isdigit() else 5 * (i + 1)
                time.sleep(min(w, 60))
                continue
            raise
