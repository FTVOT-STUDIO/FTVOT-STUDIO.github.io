"""지금 사이트에서 쓰는 글자만 남겨 글꼴을 다시 만듭니다. README가 있는 폴더에서 실행하세요: python3 tools/build_fonts.py"""
import glob, os, subprocess, sys, tempfile
text = ''.join(sorted(set(''.join(open(p, encoding='utf-8').read() for p in glob.glob('site/*.*') if p.endswith(('.html', '.js', '.json'))) + ''.join(map(chr, range(32, 127))))))
with tempfile.TemporaryDirectory() as d:
    chars = os.path.join(d, 'chars.txt'); open(chars, 'w', encoding='utf-8').write(text)
    for src, out in (('BlackAndWhitePicture', 'display'), ('KirangHaerang', 'pop'), ('EastSeaDokdo', 'hand')):
        subprocess.run([sys.executable, '-m', 'fontTools.subset', f'fonts-src/{src}-Regular.ttf', f'--text-file={chars}', '--flavor=woff2', f'--output-file=site/assets/f/{out}.woff2', '--layout-features=*'], check=True); print(out, len(text), '자')
