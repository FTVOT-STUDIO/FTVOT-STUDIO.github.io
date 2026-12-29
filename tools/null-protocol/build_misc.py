"""글꼴 줄이기, 첫 화면 그림, 아이콘. 인수: 원본 그림 폴더, Black Han Sans TTF, Pretendard SemiBold TTF"""
import sys, subprocess, glob
from PIL import Image
U, BHS, PT = sys.argv[1:4]
im = Image.new('RGBA', (3000, 3000))
im.alpha_composite(Image.open(f'{U}/널 클로/main.png').convert('RGBA'))
im.resize((1400, 1400), Image.LANCZOS).save('site/assets/c/n-clau-full.webp', quality=86, method=6)
ic = Image.new('RGBA', (192, 192), '#0a0a0d'); f = im.crop((560, 60, 2360, 1860)).resize((188, 188), Image.LANCZOS); ic.alpha_composite(f, (2, 2)); ic.convert('RGB').save('site/assets/icon.png')
text = ''.join(open(p, encoding='utf-8').read() for p in glob.glob('site/*.*') if p.endswith(('html', 'js', 'json')))
ascii_ = ''.join(map(chr, range(32, 127)))
open('/tmp/t.txt', 'w').write(text + ascii_)
for src, out in ((BHS, 'display'), (PT, 'text')):
    subprocess.run(['pyftsubset', src, '--text-file=/tmp/t.txt', '--flavor=woff2', f'--output-file=site/assets/f/{out}.woff2', '--layout-features=*'], check=True)
