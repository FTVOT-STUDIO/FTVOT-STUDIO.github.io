"""Clip Studio 파츠 PNG -> 웹용 WebP. 몸(base)과 표정(face)을 같은 캔버스로 뽑아 겹쳐 씁니다."""
from PIL import Image
import numpy as np, os, sys
from scipy import ndimage
SRC, OUT = sys.argv[1], sys.argv[2]
SIZE = 1000
def L(folder, name): return Image.open(f'{SRC}/{folder}/{name}.png').convert('RGBA')
def save(im, name, q=86): im.resize((SIZE, SIZE), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=q, alpha_quality=90, method=6)
def stack(folder, names):
    im = Image.new('RGBA', (3000, 3000))
    for n in names: im.alpha_composite(n if isinstance(n, Image.Image) else L(folder, n))
    return im
# 제미의 눈 파츠에는 웃는 입이 함께 들어 있어, 다른 입과 겹치지 않게 입 조각만 지웁니다
def gemmie_eyes():
    a = np.array(L('gemini', 'eyes')); lab, _ = ndimage.label(a[..., 3] > 20)
    sub = lab[1250:1370, 1270:1400]; ids = [i for i in np.unique(sub) if i and (lab == i).sum() < 9000]
    print('gemmie mouth parts', ids)
    for i in ids: a[ndimage.binary_dilation(lab == i, iterations=6)] = 0
    return Image.fromarray(a)
def claude_like(folder, body, eyes, hair):
    return folder, body, dict(n=[eyes, hair, 'Smile'], o=[eyes, hair, 'Ahhhhhhh'], d=[eyes, hair, 'Die'], s=['down', hair, 'Die'], h=["Smile11'", hair, 'Ahhhhhhh'])
Y = ['eyes_iris_background', 'eyes_iris', 'eyes', 'hair']
SETS = {
 'clau': claude_like('CLaude', 'Main', 'Eyes', 'Hair'), 'geepy': claude_like('gpt', 'Main', 'Eyes', 'Hair'),
 'gemmie': claude_like('gemini', 'main', gemmie_eyes(), 'hair'),
 'grokie': ('그록', '그록11', dict(n=['Eyes', 'Smile'], o=['Eyes', 'Ahhhhhhh'], d=['Eyes', 'Die'], s=['Down', 'Die'], h=['smile11', 'Smile'])),
 'gitcat': ('Github', 'Base', dict(n=['eyes_open', 'mouth_closed'], o=['eyes_open', 'mouth_open'], d=['eyes_open', 'mouth_sleep'], s=['eyes_closed', 'mouth_sleep'], h=['eyes_happy', 'mouth_open'])),
 'yuzuha': ('유즈하', 'base', dict(n=Y+['smile_face'], o=Y+['happy_face'], d=Y+['sleep_face'], s=['sleep', 'hair', 'sleep_face'], h=['smile', 'hair', 'happy_face'])),
}
def null(folder, m, sleep='eyes_sleep'):
    e = ['eyes_iris', 'eyes']  # 눈동자 위에 눈꺼풀과 속눈썹이 와야 원본(main.png)과 같습니다
    return folder, 'base', dict(n=e+[m[0]], o=e+[m[1]], d=['eyes_down', m[0]], s=[sleep, m[0]], u=e+[m[2]])
SETS.update({
 'n-clau': null('널 클로', ['mouse_normal', 'mouse_O', 'mouse_ugg']), 'n-geepy': null('널 지피', ['mouse_normal', 'mouse_down', 'mouse_ugg']),
 'n-gemmie': null('널 제미', ['mouse_normal', 'mouse_o', 'mouse_ugg']), 'n-grokie': null('널 그로키', ['mouse_normal', 'mouse_ohh', 'mouse_ugg'], 'eyes_slee[p'),
 'n-gitcat': null('널 깃캣', ['mouse_normalp', 'normal_o', 'normal_ugg']), 'n-yuzuha': null('널 유즈하', ['mouse_normal', 'mouse_o', 'mouse_ugg'])})
for k, (folder, body, faces) in SETS.items():
    save(L(folder, body), k)
    for f, names in faces.items(): save(stack(folder, names), f'{k}-{f}')
save(L('널', 'main'), 'null')
for k, folder, names in [('clau', '널 클로', ['deco', 'pet']), ('geepy', '널 지피', ['deco0-', 'deco1']), ('gemmie', '널 제미', ['deco']), ('grokie', '널 그로키', ['deco']), ('gitcat', '널 깃캣', ['deco', 'deco1', 'pet']), ('yuzuha', '널 유즈하', ['deco', 'pet'])]:
    save(stack(folder, names), f'n-{k}-deco')

# 정체를 숨길 때 쓰는 낙서 실루엣: 몸을 펜으로 까맣게 덮고 흰 테두리와 휘갈긴 눈만 남깁니다
from PIL import ImageDraw, ImageFilter
import random, math
EYES = {'clau': [(590, 262)], 'geepy': [(438, 345), (560, 345)], 'gemmie': [(470, 385), (560, 385)], 'grokie': [(470, 390)], 'gitcat': [(420, 345)], 'yuzuha': [(520, 385), (590, 385)]}
for k in EYES:
    body = Image.open(f'{OUT}/n-{k}.webp').convert('RGBA'); a = body.getchannel('A').point(lambda v: 255 if v > 90 else 0)
    inner = a.filter(ImageFilter.MinFilter(9)); rnd = random.Random(k)
    im = Image.new('RGBA', (SIZE, SIZE)); im.paste((236, 236, 240, 255), (0, 0), a); im.paste((8, 8, 11, 255), (0, 0), inner)
    sc = Image.new('RGBA', (SIZE, SIZE)); d = ImageDraw.Draw(sc)
    for _ in range(150):  # 몸 위의 펜 자국
        x, y = rnd.randint(150, 850), rnd.randint(40, 960); w = rnd.randint(60, 190); g = rnd.randint(26, 58)
        pts = [(x + i * w / 9 + rnd.randint(-5, 5), y - i * w / 15 + (22 if i % 2 else -22) + rnd.randint(-6, 6)) for i in range(10)]
        d.line(pts, fill=(g, g, g + 6, 255), width=3, joint='curve')
    im.paste(sc, (0, 0), Image.composite(sc.getchannel('A'), Image.new('L', (SIZE, SIZE)), inner))
    d = ImageDraw.Draw(im)
    for ex, ey in EYES[k]:
        for _ in range(3):
            pts = [(ex + math.cos(t * .55) * (22 + t * .5) + rnd.randint(-4, 4), ey + math.sin(t * .55) * (14 + t * .35) + rnd.randint(-3, 3)) for t in range(26)]
            d.line(pts, fill=(255, 255, 255, 255), width=5, joint='curve')
    im.save(f'{OUT}/x-{k}.webp', quality=84, method=6)
