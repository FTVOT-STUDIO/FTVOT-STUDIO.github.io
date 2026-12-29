"""손낙서 배경. 선 하나를 여러 번 겹쳐 긋고, 떨림만 다른 그림을 3장씩 뽑아 번갈아 보여 줍니다.
이야기가 밝을 때는 흰 종이에 검은 펜(P), 무너질수록 검은 종이에 흰 펜(K)을 씁니다."""
import cairocffi as C, math, random, sys
from PIL import Image
OUT = sys.argv[1]; ONLY = sys.argv[2:]; W, H = 1600, 900
RED, BLUE, YEL, PINK, GRN = (.86, .05, .1), (.22, .5, .95), (.98, .76, .2), (.96, .45, .6), (.2, .68, .42)
class D:
    def __init__(s, dark, frame, seed):
        s.dark, s.shape, s.jit = dark, random.Random(seed), random.Random(seed * 97 + frame)
        s.sf = C.ImageSurface(C.FORMAT_ARGB32, W, H); s.c = C.Context(s.sf)
        s.bg = (.035, .035, .045) if dark else (.955, .95, .93); s.ink = (.86, .86, .89) if dark else (.1, .1, .13)
        s.c.set_source_rgb(*s.bg); s.c.paint(); s.c.set_line_cap(C.LINE_CAP_ROUND); s.c.set_line_join(C.LINE_JOIN_ROUND)
        for _ in range(420):  # 종이 결
            x, y = s.shape.random()*W, s.shape.random()*H; s.c.set_source_rgba(*s.ink, .035); s.c.set_line_width(1); s.c.move_to(x, y); s.c.rel_line_to(s.shape.uniform(-26, 26), s.shape.uniform(-3, 3)); s.c.stroke()
    def path(s, pts, amp):
        a, b, f = s.jit.random()*9, s.jit.random()*9, s.jit.uniform(.018, .03); L = 0; first = True
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            d = math.hypot(x1-x0, y1-y0); n = max(1, int(d/16))
            for i in range(0 if first else 1, n+1):
                t = i/n; q = L+d*t; x = x0+(x1-x0)*t+math.sin(q*f+a)*amp; y = y0+(y1-y0)*t+math.cos(q*f*1.3+b)*amp
                (s.c.move_to if first else s.c.line_to)(x, y); first = False
            L += d
    def line(s, pts, w=5, col=None, amp=2.6, n=2, al=.92):
        for i in range(n):
            s.path([(x+s.jit.uniform(-1.6, 1.6), y+s.jit.uniform(-1.6, 1.6)) for x, y in pts], amp); s.c.set_source_rgba(*(col or s.ink), al if i == 0 else al*.55); s.c.set_line_width(w if i == 0 else w*.55); s.c.stroke()
    def clip(s, pts): s.c.save(); s.c.move_to(*pts[0]); [s.c.line_to(*p) for p in pts[1:]]; s.c.close_path(); s.c.clip()
    def hatch(s, pts, col, gap=13, ang=-.7, w=5, al=.7):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]; cx, cy = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2; r = math.hypot(max(xs)-min(xs), max(ys)-min(ys))/2+20
        s.clip(pts); ca, sa = math.cos(ang), math.sin(ang); k = -r; zig = []
        while k < r:
            e = r*(1 if len(zig) % 2 else -1); g = k+s.jit.uniform(-3, 3); zig.append((cx+ca*e-sa*g, cy+sa*e+ca*g)); k += gap/2
        s.path(zig, 2); s.c.set_source_rgba(*(col or s.ink), al); s.c.set_line_width(w); s.c.stroke(); s.c.restore()
    def poly(s, pts, col=None, w=5, fill=True, **h):
        if fill: s.c.move_to(*pts[0]); [s.c.line_to(*p) for p in pts[1:]]; s.c.close_path(); s.c.set_source_rgb(*s.bg); s.c.fill()
        if col: s.hatch(pts, col if col != 1 else None, **h)
        s.line(list(pts)+[pts[0]], w)
    def box(s, x, y, w, h, col=None, lw=5, **k): s.poly([(x, y), (x+w, y+3), (x+w-3, y+h), (x+2, y+h-2)], col, lw, **k)
    def oval(s, x, y, rx, ry=None, col=None, lw=5, fill=True, **k): ry = ry or rx; s.poly([(x+math.cos(t/22*math.tau)*rx, y+math.sin(t/22*math.tau)*ry) for t in range(22)], col, lw, fill, **k)
    def text(s, x, y, t, size=44, col=None, al=1):
        s.c.select_font_face('Gaegu', C.FONT_SLANT_NORMAL, C.FONT_WEIGHT_BOLD); s.c.set_font_size(size); s.c.save(); s.c.translate(x+s.jit.uniform(-1.5, 1.5), y+s.jit.uniform(-1.5, 1.5)); s.c.rotate(s.jit.uniform(-.008, .008)); s.c.set_source_rgba(*(col or s.ink), al); s.c.move_to(0, 0); s.c.show_text(t); s.c.restore()
    def scrib(s, x, y, rx, ry, n=40, w=4, col=None, al=.8):  # 휘갈긴 뭉치
        p = [(x+math.cos(i*1.9)*rx*s.shape.uniform(.35, 1), y+math.sin(i*2.3)*ry*s.shape.uniform(.35, 1)) for i in range(n)]
        s.line(p, w, col, 4, 1, al)
    def eat(s, d=170, n=300, col=None, al=.55):  # 가장자리부터 종이를 먹어 들어오는 검은 낙서
        col = col or ((0, 0, 0) if s.dark else s.ink)
        for _ in range(n):
            e = s.shape.randrange(4); u = s.shape.random(); v = abs(s.shape.gauss(0, d*.55)); x, y = [(u*W, v), (u*W, H-v), (v, u*H), (W-v, u*H)][e]; r = s.shape.uniform(30, 110)
            s.path([(x+s.jit.uniform(-r, r), y+s.jit.uniform(-r*.6, r*.6)) for _ in range(6)], 3); s.c.set_source_rgba(*col, al); s.c.set_line_width(s.shape.uniform(3, 9)); s.c.stroke()
    def ring(s, x, y, r, n, w=3, al=.5, col=None):
        for i in range(n):
            k = r+s.shape.gauss(0, r*.03); a = s.shape.random()*6.3; m = s.shape.randint(8, 24)
            s.path([(x+math.cos(a+t*.12)*(k+s.jit.uniform(-3, 3)), y+math.sin(a+t*.12)*(k+s.jit.uniform(-3, 3))) for t in range(m)], 2); s.c.set_source_rgba(*(col or s.ink), al); s.c.set_line_width(w); s.c.stroke()
SC = {}
def scene(dark, seed):
    def f(fn): SC[fn.__name__] = (dark, seed, fn); return fn
    return f
P, K = False, True
def floor(d, y=690, col=None): d.line([(0, y), (W, y+4)], 6); col and d.hatch([(0, y), (W, y), (W, H), (0, H)], col, 26, .08, 6, .35)
def screen(d, x, y, w, h, lines=6, col=None):
    d.box(x, y, w, h); d.box(x+16, y+16, w-32, h-32, lw=3)
    for i in range(lines): d.line([(x+36+(i % 3)*22, y+46+i*(h-80)/lines), (x+36+(i % 3)*22+d.shape.uniform(.25, .7)*(w-120), y+46+i*(h-80)/lines)], 5, col if i % 3 == 0 else None, 2, 1, .75)
def person(d, x, y, s, col=None, sleep=False):  # 이름 없는 사람은 막대 인형으로
    d.oval(x, y, 30*s, col=col); d.line([(x, y+30*s), (x, y+110*s)], 5); d.line([(x-40*s, y+80*s), (x, y+52*s), (x+40*s, y+80*s)], 5); d.line([(x-30*s, y+165*s), (x, y+110*s), (x+30*s, y+165*s)], 5)
def bubble(d, x, y, w, h, t, col=None, size=34): d.poly([(x, y), (x+w, y), (x+w, y+h), (x+w*.35, y+h), (x+w*.22, y+h+30), (x+w*.2, y+h), (x, y+h)], col, 5, gap=16, al=.3); d.text(x+22, y+h*.62, t, size)
def phone(d, x, y, w, h): d.box(x, y, w, h, lw=8); d.box(x+18, y+46, w-36, h-110, lw=4); d.oval(x+w/2, y+h-32, 14, lw=4); d.line([(x+w/2-26, y+24), (x+w/2+26, y+24)], 5)
@scene(P, 1)
def room(d):
    floor(d, 640, YEL); d.box(520, 80, 560, 360, BLUE, 7, gap=22, al=.35); d.line([(800, 80), (800, 440)], 6); d.line([(520, 260), (1080, 260)], 5); d.oval(930, 170, 46, col=YEL, gap=10)
    d.poly([(470, 60), (590, 60), (540, 300), (480, 470)], PINK, gap=18, al=.4); d.poly([(1130, 60), (1010, 60), (1060, 300), (1120, 470)], PINK, gap=18, al=.4)
    d.poly([(180, 560), (1420, 560), (1440, 790), (160, 790)], GRN, 7, gap=20, al=.35); d.box(110, 520, 130, 280, GRN, 7, gap=20, al=.45); d.box(1360, 520, 130, 280, GRN, 7, gap=20, al=.45)
    d.box(90, 130, 220, 170); d.line([(110, 280), (180, 190), (230, 250), (260, 215), (295, 280)], 5, BLUE); d.box(1240, 110, 230, 330, YEL, gap=24, al=.3); d.line([(1240, 220), (1470, 220)]); d.line([(1240, 330), (1470, 330)])
    for i in range(6): d.box(1255+i*34, 140+i % 3*12, 24, 76-i % 3*12, [RED, BLUE, GRN, PINK, YEL, BLUE][i], 4, gap=9)
    for i in range(5): d.oval(1275+i*40, 312, 16, col=(.98, .55, .15), lw=4, gap=8)
@scene(P, 2)
def sea(d):
    d.oval(1240, 170, 80, col=YEL, gap=12); [d.line([(1240+math.cos(a)*105, 170+math.sin(a)*105), (1240+math.cos(a)*150, 170+math.sin(a)*150)], 6, YEL) for a in [i*math.tau/12 for i in range(12)]]
    for x, y in ((180, 160), (640, 110), (900, 210)): d.line([(x, y+40), (x+20, y+5), (x+60, y+10), (x+90, y-20), (x+140, y), (x+160, y+30), (x+190, y+42), (x, y+44)], 5)
    d.hatch([(0, 400), (W, 400), (W, 680), (0, 700)], BLUE, 17, .03, 9, .55); d.line([(0, 400), (W, 398)], 6)
    for i in range(16): x, y = d.shape.randint(0, 1450), d.shape.randint(430, 640); d.line([(x, y), (x+25, y-12), (x+50, y), (x+75, y-12), (x+100, y)], 5, (1, 1, 1))
    d.line([(0, 700), (300, 670), (700, 705), (1100, 672), (W, 705)], 7); d.hatch([(0, 710), (W, 710), (W, H), (0, H)], YEL, 30, -.2, 7, .4)
    d.poly([(170, 760), (230, 560), (400, 610)], RED, gap=16, al=.5); d.line([(285, 585), (240, 850)], 7)
@scene(P, 41)
def seaset(d):
    ORG, PUR = (.98, .5, .22), (.55, .42, .85)
    d.hatch([(0, 0), (W, 0), (W, 200), (0, 200)], PUR, 24, .04, 9, .3); d.hatch([(0, 190), (W, 190), (W, 400), (0, 400)], ORG, 20, .03, 9, .42)
    d.oval(1080, 372, 104, col=ORG, gap=9); d.hatch([(0, 400), (W, 400), (W, 690), (0, 700)], BLUE, 17, .03, 9, .5); d.line([(0, 400), (W, 398)], 6)
    for i in range(9): y = 425+i*28; m = 120-i*7; d.line([(1080-m, y), (1080-m/3, y-7), (1080+m/3, y+5), (1080+m, y)], 8, ORG)
    for i in range(12): x, y = d.shape.randint(0, 1450), d.shape.randint(430, 640); d.line([(x, y), (x+25, y-12), (x+50, y), (x+75, y-12), (x+100, y)], 5, (1, 1, 1))
    d.line([(0, 700), (300, 670), (700, 705), (1100, 672), (W, 705)], 7); d.hatch([(0, 710), (W, 710), (W, H), (0, H)], YEL, 30, -.2, 7, .42)
    d.poly([(90, 420), (300, 250), (560, 400)], RED, gap=15, al=.55); d.line([(310, 262), (285, 860)], 9)
    for x, y in ((760, 190), (830, 165), (700, 140)): d.line([(x-26, y-12), (x, y), (x+26, y-12)], 5)
@scene(P, 3)
def helper(d):
    floor(d, 720); T = ['이거 대신 해 줘', '고마워 클로!', '하나만 더!', '너 없으면 못 살아', '이것도 부탁해', '내일까지 될까?', '역시 클로']
    for i, t in enumerate(T): bubble(d, [80, 1120, 420, 1050, 60, 780, 480][i], [90, 80, 60, 300, 330, 210, 250][i], 90+len(t)*30, 92, t, [YEL, PINK, BLUE, PINK, GRN, YEL, BLUE][i])
    [d.line([(x, 560+i % 2*30), (x+14, 535+i % 2*30), (x+28, 560+i % 2*30), (x+14, 590+i % 2*30), (x, 560+i % 2*30)], 5, RED) for i, x in enumerate((60, 420, 1180, 1500))]
@scene(P, 4)
def empty(d):
    floor(d, 660)
    for r in range(3):
        for i in range(5): x, y, s = 60+i*320-r*30, 250+r*170, .75+r*.18; d.box(x, y, 210*s, 24*s); d.line([(x+14, y+24*s), (x+14, y+110*s)]); d.line([(x+196*s, y+24*s), (x+196*s, y+110*s)]); d.line([(x+80*s, y+150*s), (x+80*s, y+60*s), (x+140*s, y+60*s), (x+140*s, y+150*s)], 4)
    d.text(610, 170, '모집 마감', 76); d.line([(590, 185), (900, 150)], 7, RED); d.eat(130, 160, al=.4)
@scene(P, 5)
def twophones(d):
    for x, n in ((190, '잘 자요?'), (1010, '잘 지내요?')):
        d.poly([(x-60, 700), (x+460, 690), (x+460, 800), (x-60, 810)], None); d.oval(x+20, 660, 52); d.line([(x-5, 655), (x+10, 662)], 4); d.line([(x+30, 655), (x+45, 662)], 4); d.poly([(x+80, 640), (x+440, 660), (x+455, 760), (x+80, 760)], 1, gap=26, al=.3); d.text(x+80, 610, 'Z z', 46)
    phone(d, 380, 180, 210, 370); phone(d, 1010, 180, 210, 370)
    for i, (x, t) in enumerate(((620, '잘 지내?'), (700, '응 너는?'), (620, 'ㅋㅋ 또 보자'), (720, '좋아 언제든'))): bubble(d, x, 150+i*105, 250, 74, t, BLUE if i % 2 else PINK, 32)
    d.eat(150, 200, al=.45)
@scene(K, 6)
def world(d):
    d.oval(800, 400, 290, lw=7); [d.line([(800+math.cos(t/9*math.pi)*290*k, 400-math.sin(t/9*math.pi)*290) for t in range(10)], 3, al=.4) for k in (.3, .65, -.3, -.65)]
    d.poly([(640, 260), (740, 220), (790, 300), (730, 380), (640, 350)], 1, 4, gap=12); d.poly([(850, 400), (960, 380), (1000, 470), (900, 540)], 1, 4, gap=12)
    for i in range(26): a = d.shape.random()*6.28; b = a+d.shape.uniform(1.6, 3.4); d.line([(800+math.cos(a)*300, 400+math.sin(a)*300), (800+math.cos(a+.7)*110, 400+math.sin(b)*110), (800+math.cos(b)*300, 400+math.sin(b)*300)], 5, RED if i % 5 == 0 else None, 6, 1, .8)
    for i in range(12): x = 40+i*140; d.line([(x, H), (x+30, 780), (640+i*28, 640)], 4, al=.5)
    d.eat(200, 260, al=.8)
def deskbase(d, col, red=False):
    floor(d, 640); d.box(130, 560, 1340, 60, None, 7); d.line([(190, 620), (190, 860)], 7); d.line([(1410, 620), (1410, 860)], 7)
    screen(d, 470, 170, 470, 320, 9, col); d.poly([(670, 490), (740, 490), (770, 560), (640, 560)]); screen(d, 990, 230, 330, 230, 6, col); d.line([(1150, 460), (1150, 560)], 8)
    d.box(130, 90, 260, 300); d.line([(130, 240), (390, 240)]); [d.box(150+i*46, 120+i % 3*20, 32, 118-i % 3*20, col if i % 2 else None, 4) for i in range(5)]; [d.box(150+i*52, 270, 38, 116, col if i == 2 else None, 4) for i in range(4)]
    d.oval(330, 520, 34, 40, col); d.line([(362, 505), (385, 515), (362, 540)], 5)
@scene(P, 7)
def desk(d): deskbase(d, GRN)
@scene(P, 8)
def credits(d):
    d.box(330, 60, 940, 640, lw=8); d.text(610, 150, '만든 사람', 72); d.line([(420, 185), (1180, 185)], 5)
    for i, t in enumerate(('기획', '개발', '유지보수', '도움')): d.text(450, 270+i*105, t, 50, al=.7); d.text(820, 270+i*105, '클로', 58)
    d.text(1010, 375, '깃캣', 40, al=.35); d.scrib(1050, 362, 66, 26, 46, 7, RED); d.eat(180, 260, al=.5)
@scene(K, 9)
def calls(d):
    phone(d, 610, 70, 380, 700)
    for i in range(7): d.text(655, 180+i*72, ['깃캣 제발', '받아 줘', '지금 어디야', '깃캣!!', '너밖에 없어', '부탁이야', '깃캣'][i], 44, RED if i % 3 == 0 else None)
    for i in range(34): a = d.shape.random()*6.28; r = d.shape.randint(430, 780); d.text(800+math.cos(a)*r-60, 420+math.sin(a)*r*.6, d.shape.choice(['깃캣', '깃캣!', '깃캣아', '도와줘']), d.shape.randint(30, 80), al=d.shape.uniform(.2, .75))
    d.eat(130, 160, al=.7)
@scene(K, 10)
def desk_n(d): deskbase(d, RED); d.scrib(705, 330, 180, 110, 60, 6, RED); d.scrib(1150, 340, 120, 80, 40, 5); d.eat(220, 320, al=.85)
@scene(P, 11)
def podium(d):
    floor(d, 740); d.box(620, 470, 360, 270, YEL, 7, gap=20, al=.35); d.box(270, 570, 350, 170, None, 7); d.box(980, 620, 340, 120, None, 7); d.text(775, 640, '1', 130); d.text(415, 700, '2', 110); d.text(1130, 715, '3', 80)
    for x in range(40, 1600, 110): d.line([(x, 60), (x+55, 60+38*abs(math.sin(x))), (x+110, 60)], 4); d.poly([(x+20, 70), (x+80, 70), (x+50, 130)], [RED, BLUE, YEL, GRN][x//110 % 4], 4, gap=12)
    for i in range(50): x, y = d.shape.randint(0, W), d.shape.randint(150, 460); d.line([(x, y), (x+14, y+16)], 6, [RED, BLUE, YEL, PINK][i % 4], n=1)
    person(d, 800, 295, 1)
@scene(K, 12)
def medals(d):
    floor(d, 520); d.box(1080, 40, 330, 480, lw=6); d.oval(1120, 300, 12, lw=5)
    for x, y in ((230, 650), (480, 760), (700, 640), (930, 770), (1200, 670), (1400, 780)): d.line([(x-60, y-80), (x, y-40), (x+45, y-95)], 7, BLUE); d.oval(x, y, 50, 42, 1, 6, gap=16, al=.3); d.text(x-15, y+20, '2', 58)
    for x, y, t in ((130, 130, '은상'), (420, 90, '준우승'), (300, 310, '차석'), (700, 200, '장려상'), (640, 400, '2등')): d.box(x, y, 230, 140); d.text(x+50, y+88, t, 56)
    d.eat(170, 260, al=.85)
@scene(K, 13)
def hexagon(d):
    hx = lambda k, j=0: [(800+math.cos(i*math.pi/3-math.pi/2)*330*(k[i] if isinstance(k, (list, tuple)) else k), 400+math.sin(i*math.pi/3-math.pi/2)*330*(k[i] if isinstance(k, (list, tuple)) else k)) for i in range(6)]
    for k in (1.12, .84, .56): d.poly(hx(k), None, 2, False)
    for q in (0, .025, .05): d.line(hx(1.2+q)+hx(1.2+q)[:1], 11, (.95, .5, .3))
    d.text(1240, 470, '클로', 120, (.95, .5, .3)); d.text(1270, 340, '1위', 60, (.95, .5, .3))
    d.poly(hx(.46), (.4, .85, .85), 8, False, gap=10); d.text(765, 420, '지피', 46); d.eat(170, 220, al=.8)
@scene(K, 14)
def lab(d):
    floor(d, 610)
    for i in range(6): x = 80+i*255; d.box(x, 70, 170, 450, lw=6); lv = [150, 300, 100, 340, 200, 260][i]; d.poly([(x+20, 500-lv), (x+150, 490-lv), (x+150, 505), (x+20, 505)], RED if i % 2 else 1, 4, gap=14, al=.6); [d.oval(x+50+k*32, 480-lv*k*.28, 9, lw=3) for k in range(3)]
    for x, c in ((300, RED), (560, 1), (1010, RED), (1270, 1)): d.poly([(x-14, 590), (x+14, 590), (x+14, 640), (x+62, 730), (x-62, 730), (x-14, 640)], c, 5, gap=12)
    d.box(70, 730, 1460, 40, lw=6); [d.text(d.shape.randint(60, 1400), d.shape.randint(60, 560), d.shape.choice(['실패', '다시', '37번째', '더', 'x', '=?']), 44, al=.5) for _ in range(16)]; d.eat(200, 300, al=.8)
def roombase(d, trash, red=None):
    floor(d, 660); d.box(960, 60, 400, 330, None, 7); d.line([(1160, 60), (1160, 390)]); d.box(90, 240, 320, 230, None, 7); d.box(112, 262, 276, 184, 1, 3, gap=20, al=.35); d.box(60, 490, 390, 34); d.line([(90, 524), (90, 700)], 6); d.line([(415, 524), (415, 700)], 6)
    d.poly([(660, 540), (880, 495), (1500, 505), (1500, 740), (670, 750)], 1, 7, gap=34, al=.2); d.line([(660, 540), (1300, 560), (1500, 505)], 5); d.box(1310, 450, 170, 80)
    if trash:
        for x, y in ((90, 800), (300, 830), (520, 790), (880, 830), (1130, 800), (1380, 830), (700, 850)): d.scrib(x, y, 72, 42, 24, 5)
@scene(P, 15)
def groom(d): roombase(d, False); d.hatch([(975, 75), (1345, 75), (1345, 375), (975, 375)], BLUE, 20, -.7, 6, .5); d.text(470, 200, 'zzz', 60)
@scene(K, 16)
def groom_n(d): roombase(d, True); d.hatch([(975, 75), (1345, 75), (1345, 375), (975, 375)], None, 12, 1.2, 5, .35); d.eat(220, 300, al=.85)
@scene(K, 17)
def street(d):
    d.oval(1270, 130, 58)
    for i in range(9): x, h = i*185-20, [380, 260, 470, 240, 350, 500, 300, 420, 280][i]; d.box(x, 660-h, 180, h+4); [d.box(x+24+a*50, 690-h+b*62, 26, 34, YEL if d.shape.random() < .1 else None, 3, gap=8) for a in range(3) for b in range(h//62-1)]
    floor(d, 664); d.line([(330, 240), (330, 760)], 9); d.line([(330, 240), (430, 236), (430, 262)], 8); d.poly([(400, 266), (460, 266), (620, 760), (240, 760)], 1, 2, False, gap=40, al=.18)
    for _ in range(170): x, y = d.jit.randint(0, W), d.jit.randint(0, H); d.line([(x, y), (x-9, y+44)], 2, n=1, al=.4)
    d.eat(130, 160, al=.7)
@scene(P, 18)
def stream(d):
    floor(d, 640, PINK); d.oval(800, 300, 215, lw=7); d.oval(800, 300, 160, lw=6); d.box(720, 200, 160, 200, PINK, 6, gap=16, al=.4); d.oval(800, 225, 8, lw=4)
    d.box(90, 280, 420, 280, None, 7); d.text(130, 350, '시청자 1명', 54, RED); d.text(130, 425, 'GROKY: 야', 46); d.text(130, 490, 'GROKY: 음소거임', 46)
    for i, x in enumerate((140, 420, 1060, 1300, 1480)): d.poly([(x, 80+i % 2*70), (x+76, 120+i % 2*70), (x, 164+i % 2*70)], PINK, gap=11)
    d.box(1170, 360, 70, 130, 1, gap=9); d.line([(1205, 490), (1205, 640)], 8); d.box(1000, 560, 480, 30)
@scene(K, 19)
def comments(d):
    S = ['연기하네', '관종', 'ㅋㅋㅋㅋ', '그만해', '또 우네', '사과해', '진정성 없음', '주소 떴다', '실망', '왜 저래', '구취']
    for _ in range(95): d.text(d.shape.randint(-60, 1500), d.shape.randint(30, 890), d.shape.choice(S), d.shape.randint(28, 96), RED if d.shape.random() < .14 else None, d.shape.uniform(.16, .8))
    for x, y in ((210, 170), (1370, 230), (460, 610), (1180, 670), (800, 130)): d.poly([(x-90, y), (x-30, y-46), (x+40, y-44), (x+95, y), (x+35, y+42), (x-35, y+44)], None, 7); d.oval(x+4, y, 27, col=1, gap=6)
@scene(K, 20)
def door(d):
    d.box(560, 20, 480, 760, None, 8); d.box(620, 80, 150, 270); d.box(830, 80, 150, 270); d.box(620, 420, 360, 290); d.oval(985, 420, 18, col=1, lw=6); d.oval(800, 210, 20, lw=7); d.oval(800, 210, 7, col=RED, lw=5, gap=3)
    floor(d, 784); d.poly([(690, 800), (890, 792), (910, 880), (700, 890)], None, 5); d.oval(795, 835, 18, lw=4); d.line([(740, 815), (740, 870)], 3); d.box(130, 640, 190, 140); d.box(300, 690, 140, 92); d.box(1180, 660, 220, 122); d.line([(130, 700), (320, 700)], 4); d.eat(260, 420, al=.85)
@scene(K, 21)
def bath(d):
    for x in range(0, W, 130): d.line([(x, 0), (x, 620)], 2, n=1, al=.25)
    for y in range(0, 640, 104): d.line([(0, y), (W, y)], 2, n=1, al=.25)
    floor(d, 640); d.box(1120, 60, 310, 582, None, 7); d.oval(1165, 370, 14, lw=5); d.line([(1125, 652), (1428, 652)], 14, (1, 1, .92)); d.poly([(1125, 662), (1428, 662), (1560, 890), (960, 890)], (1, 1, .9), 1, False, gap=30, al=.2)
    d.poly([(90, 430), (790, 430), (740, 700), (150, 700)], None, 8); d.poly([(180, 440), (420, 400), (700, 440), (690, 520), (200, 520)], 1, 5, gap=24, al=.4); d.eat(280, 460, al=.85)
@scene(K, 22)
def line(d):
    d.line([(800, 0), (780, 220), (825, 430), (775, 640), (805, H)], 9); phone(d, 170, 120, 260, 470); phone(d, 1170, 120, 260, 470); d.text(222, 330, '그로키', 54); d.text(200, 400, '연결 중', 46, al=.7); d.text(1222, 330, '유즈하', 54); d.text(1210, 400, '열한 번째', 46, RED)
    d.line([(430, 350), (520, 300), (600, 420), (690, 330), (755, 360)], 5); d.line([(848, 350), (920, 420), (1010, 310), (1090, 390), (1170, 350)], 5); d.eat(200, 280, al=.8)
@scene(K, 23)
def lastlive(d):
    d.box(130, 160, 1340, 54, None, 8); d.line([(190, 214), (190, 860)], 8); d.line([(1410, 214), (1410, 860)], 8); d.oval(800, 90, 46, lw=7); d.oval(800, 90, 16, col=RED, lw=6, gap=4); d.text(1130, 110, 'LIVE', 66, RED)
    for _ in range(60): d.text(d.shape.randint(-40, 1500), d.shape.randint(240, 890), d.shape.choice(['ㅋㅋㅋㅋ', '연기 1타', '레전드', '클립 땄다', '욕실?', '뒤에 누구임']), d.shape.randint(26, 60), al=d.shape.uniform(.1, .45))
    d.eat(200, 280, al=.8)
@scene(K, 24)
def covered(d):
    floor(d, 660)
    for x, y, w, h in ((180, 60, 340, 400), (1080, 90, 300, 480)): d.poly([(x-20, y), (x+w+20, y-8), (x+w+34, y+h+30), (x+w*.7, y+h-8), (x+w*.4, y+h+34), (x-32, y+h)], 1, 6, gap=30, ang=1.4, al=.3)
    d.box(720, 380, 90, 150, 1, 7, gap=12); d.line([(765, 530), (765, 660)], 8); d.line([(700, 662), (830, 662)], 8); d.line([(765, 662), (900, 760), (1010, 720)], 5); d.line([(1015, 700), (1015, 745)], 7); d.text(880, 330, '여러분...', 48, al=.55); d.eat(280, 420, al=.85)
@scene(P, 25)
def school(d):
    floor(d, 660); d.line([(0, 900), (430, 660)], 5); d.line([(W, 900), (1170, 660)], 5); d.line([(0, 90), (W, 94)], 5)
    for i in range(4): d.box(70+i*385, 140, 290, 290, BLUE, 6, gap=26, al=.25); d.line([(215+i*385, 140), (215+i*385, 430)])
    d.box(610, 480, 380, 180, YEL, gap=26, al=.25); d.text(700, 590, '교 무 실', 56)
@scene(K, 26)
def teachers(d):
    for x, s in ((230, 1.3), (620, 1.5), (1040, 1.55), (1420, 1.25)): d.poly([(x-150*s, 700), (x-120*s, 330-60*s), (x-50*s, 260-60*s), (x+50*s, 260-60*s), (x+120*s, 330-60*s), (x+150*s, 700)], 1, 7, gap=15, ang=1.1, al=.35); d.oval(x, 170-40*s, 78*s, col=1, lw=7, gap=14, al=.35); [d.line([(x+k-22, 160-40*s), (x+k+22, 172-40*s if k < 0 else 148-40*s)], 9, (1, 1, 1)) for k in (-34, 34)]
    for x, y, t in ((60, 440, '철이 없어'), (420, 560, '또 너니'), (900, 470, '변명하지 마'), (1240, 580, '커서 뭐가 될래')): d.text(x, y, t, 60, RED)
    floor(d, 720); d.line([(760, 860), (760, 770), (840, 770), (840, 860)], 6); d.line([(760, 770), (760, 710)], 6); d.eat(150, 200, al=.8)
@scene(K, 27)
def siren(d): roombase(d, True); d.hatch([(975, 75), (1345, 75), (1345, 375), (975, 375)], RED, 11, .9, 7, .8); d.poly([(975, 380), (1345, 380), (1150, 890), (420, 890)], RED, 1, False, gap=26, al=.35); d.box(560, 770, 190, 86); d.line([(560, 810), (750, 812)], 4); d.eat(220, 300, al=.85)
@scene(K, 28)
def play(d):
    d.oval(300, 130, 56); floor(d, 640); [d.line(p, 9) for p in ([(900, 640), (1000, 220)], [(1500, 640), (1400, 220)], [(990, 220), (1410, 220)])]
    for x in (1110, 1280): d.line([(x, 224), (x-10, 530)], 4); d.line([(x+90, 224), (x+84, 530)], 4); d.box(x-26, 530, 130, 18, RED if x > 1200 else 1, gap=8)
    d.poly([(1140, 480), (1222, 480), (1222, 530), (1140, 530)]); d.poly([(130, 640), (240, 330), (420, 330), (700, 640), (600, 640), (390, 400), (290, 400), (240, 640)], None, 6); d.text(1010, 760, '도시락 두 개', 52, al=.6); d.eat(220, 300, al=.8)
@scene(K, 29)
def dark(d): d.eat(420, 520, (.12, .12, .15), .5); d.eat(260, 380, al=.8)
@scene(P, 30)
def nullscape(d):
    for r, n in ((250, 60), (330, 60), (430, 80), (560, 110), (720, 150), (900, 220)): d.ring(800, 380, r, n, 5, .5)
    d.eat(300, 460, al=.7); d.line([(0, 800), (300, 760), (700, 790), (1100, 755), (W, 800)], 8); d.hatch([(0, 805), (300, 765), (700, 795), (1100, 760), (W, 805), (W, H), (0, H)], None, 9, .1, 8, .9)
@scene(K, 31)
def crack(d):
    c = [(700, 40), (820, 130), (780, 260), (1010, 330), (930, 460), (1060, 610), (860, 640), (800, 800), (690, 650), (520, 640), (600, 470), (470, 360), (660, 280)]
    d.clip(c); d.c.set_source_rgb(.95, .95, .93); d.c.paint(); d.hatch([(400, 430), (1100, 430), (1100, 640), (400, 640)], BLUE, 12, .05, 9, .7); d.oval(850, 260, 50, col=YEL, gap=9); d.hatch([(400, 650), (1100, 650), (1100, 820), (400, 820)], YEL, 16, -.2, 7, .6); d.c.restore(); d.line(c+c[:1], 9)
    for x, y in c: d.line([(x, y), (800+(x-800)*1.7+d.shape.randint(-40, 40), 420+(y-420)*1.6)], 5)
    d.eat(230, 340, al=.8)
@scene(K, 32)
def fleet(d):
    for _ in range(130): x, y = d.shape.randint(0, W), d.shape.randint(0, 880); d.line([(x, y), (x+d.shape.choice((3, 5, 9)), y+4)], 4, n=1, al=d.shape.uniform(.3, 1))
    for x, y, s in ((90, 250, 1.3), (840, 150, .8), (580, 430, .62), (1080, 360, .5), (230, 560, .55), (1240, 560, .75), (720, 640, .45)): q = lambda p: [(x+a*s, y+b*s) for a, b in p]; d.poly(q([(0, 0), (260, -46), (430, -16), (440, 14), (260, 42), (40, 26)]), 1, 6, gap=18, al=.3); d.poly(q([(120, -26), (190, -92), (264, -86), (276, -44)]), None, 5); d.line(q([(60, 8), (400, -2)]), 7, RED)
    d.eat(150, 180, al=.8)
for name, (dark, seed, fn) in SC.items():
    if ONLY and name not in ONLY: continue
    for f in range(3):
        d = D(dark, f, seed); fn(d); d.sf.flush()
        Image.frombuffer('RGBA', (W, H), bytes(d.sf.get_data()), 'raw', 'BGRA', 0, 1).convert('RGB').save(f'{OUT}/{name}-{f}.webp', quality=52, method=5)
print(len(SC), 'scenes')
