import json, sys, re
d = json.load(open(sys.argv[1]))
for p in d['query']['pages'].values():
    if 'revisions' not in p: print('MISSING', p.get('title')); continue
    t = p['revisions'][0]['slots']['main']['*']
    # strip lyrics blocks and poem/quote blocks to avoid lyric content
    t = re.sub(r'(?is)<poem>.*?</poem>', '[POEM REMOVED]', t)
    t = re.sub(r'(?is)\{\{Lyrics.*?\}\}', '[LYRICS REMOVED]', t)
    t = re.sub(r'(?is)\{\{Quote\|.*?\}\}', '[QUOTE REMOVED]', t)
    open(sys.argv[2], 'w').write(t)
    print(p['title'], len(t))
