"""글꼴 줄이기와 아이콘. 인수: 원본 그림 폴더, Black Han Sans TTF, ONE Mobile POP WOFF2, Gaegu Bold TTF"""
import sys, subprocess, glob
from PIL import Image
from fontTools.ttLib import TTFont
U, BHS, POP, HAND = sys.argv[1:5]
im = Image.open(f'{U}/널 클로/main.png').convert('RGBA'); ic = Image.new('RGBA', (192, 192), '#09090b')
ic.alpha_composite(im.crop((560, 60, 2360, 1860)).resize((188, 188), Image.LANCZOS), (2, 2)); ic.convert('RGB').save('site/assets/icon.png')
text = ''.join(sorted(set(''.join(open(p, encoding='utf-8').read() for p in glob.glob('site/*.*') if p.endswith(('html', 'js', 'json'))) + ''.join(map(chr, range(32, 127))))))
open('/tmp/t.txt', 'w').write(text)
for src, out in ((BHS, 'display'), (POP, 'pop'), (HAND, 'hand')):
    subprocess.run(['pyftsubset', src, '--text-file=/tmp/t.txt', '--flavor=woff2', f'--output-file=site/assets/f/{out}.woff2', '--layout-features=*'], check=True)
    cmap = TTFont(src).getBestCmap(); print(out, '없는 글자:', ''.join(c for c in text if ord(c) not in cmap and ord(c) > 32))
# 메시지 창에 쓰는 얼굴 사진
import numpy as np
FACE = {'clau': (490, 250, 420), 'geepy': (500, 300, 430), 'gemmie': (490, 340, 420), 'grokie': (430, 380, 420), 'gitcat': (500, 330, 430), 'yuzuha': (560, 330, 430)}
for k, (x, y, r) in FACE.items():
    b = Image.open(f'site/assets/c/{k}.webp').convert('RGBA'); b.alpha_composite(Image.open(f'site/assets/c/{k}-n.webp').convert('RGBA')); b.crop((x-r//2, y-r//2, x+r//2, y+r//2)).resize((112, 112), Image.LANCZOS).save(f'site/assets/c/a-{k}.webp', quality=86)

for k, (x, y, r) in FACE.items():  # 널 버전과, 정체 공개 전에 쓰는 까만 실루엣
    for v in ('n-', 'x-'):
        b = Image.new('RGBA', (1000, 1000), (0, 0, 0, 0)); im = Image.open(f'site/assets/c/{v}{k}.webp').convert('RGBA'); b.alpha_composite(im.resize((1000, 1000)))
        if v == 'n-': b.alpha_composite(Image.open(f'site/assets/c/n-{k}-n.webp').convert('RGBA').resize((1000, 1000)))
        b.crop((x-r//2, y-r//2, x+r//2, y+r//2)).resize((112, 112), Image.LANCZOS).save(f'site/assets/c/a-{v}{k}.webp', quality=86)
