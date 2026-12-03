# for each generated lettering: background level, the text block's box, and the row where the English line starts (fractions of the image)
import sys, json, subprocess, numpy as np
FF = '/Users/rentamac/.local/bin/ffmpeg'; out = {}
for f in sys.argv[1:]:
    raw = subprocess.run([FF, '-v', 'error', '-i', f, '-vf', 'scale=960:540,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    g = np.frombuffer(raw, np.uint8).reshape(540, 960).astype(float) / 255
    bg = float(np.median(np.concatenate([g[:40, :40].ravel(), g[:40, -40:].ravel(), g[-40:, :40].ravel(), g[-40:, -40:].ravel()])))
    m = g > bg + 0.12; rows = np.where(m.sum(1) > 2)[0]; cols = np.where(m.sum(0) > 2)[0]
    prof = m.sum(1); y0, y1 = rows.min(), rows.max()
    # the English line: the lowest band of rows with ink, separated from the band above by a quieter stretch
    band = prof > 4; ys = [y for y in range(y1, y0, -1) if band[y]]; split = None
    lo = y1
    while lo > y0 and band[lo]: lo -= 1          # bottom band's top edge
    split = lo
    out[f] = {'bg': round(bg, 3), 'box': [round(cols.min() / 960, 3), round(y0 / 540, 3), round(cols.max() / 960, 3), round(y1 / 540, 3)], 'split': round(split / 540, 3)}
print(json.dumps(out, ensure_ascii=False, indent=0))
