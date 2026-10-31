import sys, json, urllib.request
for ident in sys.argv[1:]:
    req = urllib.request.Request("https://archive.org/metadata/" + ident, headers={"User-Agent": "PhantomArtProject/1.0"})
    d = json.load(urllib.request.urlopen(req, timeout=60))
    m = d.get("metadata", {})
    print("==", ident, "|", m.get("date"), "|", str(m.get("notes", ""))[:200].replace("\n", " "))
    for f in d.get("files", []):
        if f["name"].lower().endswith((".flac", ".mp3", ".ogg", ".wav")):
            print("   F", f["name"], f.get("size"), f.get("length"), f.get("source"))
