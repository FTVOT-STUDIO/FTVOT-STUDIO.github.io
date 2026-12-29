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
