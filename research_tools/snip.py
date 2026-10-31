import sys, re
# usage: snip.py file width maxhits kw1 [kw2 ...]
path, width, maxhits = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
t = open(path, encoding='utf-8', errors='replace').read()
t = re.sub(r'\s+', ' ', t)
for kw in sys.argv[4:]:
    print('### ' + kw)
    n = 0
    last = -10**9
    for m in re.finditer(kw, t, flags=re.I):
        if m.start() - last < width: continue
        last = m.start()
        print('  ..' + t[max(0, m.start()-width):m.end()+width] + '..')
        n += 1
        if n >= maxhits: break
