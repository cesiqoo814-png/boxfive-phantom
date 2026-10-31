#!/bin/zsh
# Subset Noto Serif SC to the glyphs actually used in the web piece.
cd ~/Documents/phantom/web
python3 - <<'PY'
import re,glob
s=''
for f in glob.glob('js/**/*.js',recursive=True)+['index.html']: s+=open(f,encoding='utf-8').read()
chars=sorted(set(c for c in s if ord(c)>0x2000))
open('/tmp/pho_chars.txt','w',encoding='utf-8').write(''.join(chars)+'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:;!?\'"()-–—…·“”‘’《》「」')
print(len(chars),'glyphs')
PY
python3 -m fontTools.subset ~/.local/share/media-tools/fonts/NotoSerifSC.ttf --text-file=/tmp/pho_chars.txt --flavor=woff2 --output-file=fonts/NotoSerifSC-sub.woff2 --layout-features='*' 2>&1 | tail -2
ls -la fonts/NotoSerifSC-sub.woff2
