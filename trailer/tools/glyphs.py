# Outline paths of the signature's six characters at thin weights (for stroke-drawn animation). → gfx/glyphs.json
import json
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R = '/Users/rentamac/Documents/boxfive-trailer/gfx/'; TEXT = '浪漫人类主编'; out = {}
for key, file, w in (('sans', 'NotoSansSC-VF.ttf', 100), ('serif', 'NotoSerifSC-VF.ttf', 200)):
    f = instancer.instantiateVariableFont(TTFont(R + 'fonts/' + file), {'wght': w}); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f['head'].unitsPerEm
    out[key] = {'upm': upm, 'g': {}}
    for ch in TEXT:
        name = cmap[ord(ch)]; pen = SVGPathPen(gs); gs[name].draw(TransformPen(pen, (1, 0, 0, -1, 0, 880)))
        out[key]['g'][ch] = {'d': pen.getCommands(), 'adv': gs[name].width}
json.dump(out, open(R + 'glyphs.json', 'w'), ensure_ascii=False)
print({k: {c: len(v['g'][c]['d']) for c in v['g']} for k, v in out.items()})
