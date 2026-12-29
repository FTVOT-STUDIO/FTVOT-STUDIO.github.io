"""실제 녹음으로 만드는 소름 소리. 재료는 모두 CC0(Freesound, ESC-50 모음에서 고름)이고 목록은 저장소 CREDITS.md에 있습니다.
인수: ESC-50 wav 폴더, 결과 폴더"""
import sys, numpy as np, wave, subprocess
from scipy.signal import resample_poly, fftconvolve, butter, sosfilt
SRC, OUT = sys.argv[1:3]; SR = 44100; rng = np.random.default_rng(9); used = {}
def rd(n):
    w = wave.open(f'{SRC}/{n}.wav'); a = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float)/32768; k = np.abs(a) > .012*max(np.abs(a).max(), .05); i = np.flatnonzero(k); a = a[i[0]:i[-1]+1] if len(i) else a; used[n] = 1
    f = min(400, len(a)//4); a[:f] *= np.linspace(0, 1, f); a[-f*4:] *= np.linspace(1, 0, f*4); return a/np.abs(a).max()
def sp(a, r): n = int(len(a)/r); return np.interp(np.arange(n)*r, np.arange(len(a)), a)  # 테이프처럼 속도와 높이를 같이 바꿉니다
def filt(a, lo=None, hi=None): return sosfilt(butter(2, [lo, hi] if lo and hi else lo or hi, 'band' if lo and hi else 'high' if lo else 'low', fs=SR, output='sos'), a, axis=0)
def hall(a, sec=1.6, wet=.4):  # 좌우가 다른 울림. 빈방에 혼자 있는 느낌
    a = np.pad(a, (0, int(sec*SR))); ir = [rng.normal(0, 1, int(sec*SR))*np.exp(-np.linspace(0, 6.5, int(sec*SR))) for _ in (0, 1)]; w = np.stack([fftconvolve(a, i)[:len(a)] for i in ir], 1); return a[:, None]*(1-wet)+w/np.abs(w).max()*np.abs(a).max()*wet
def pan(a, p): a = a if a.ndim == 2 else a[:, None].repeat(2, 1); return a*np.array([np.cos((p+1)*np.pi/4), np.sin((p+1)*np.pi/4)])*1.3
def loop(sec, *items):
    n = int(sec*SR); o = np.zeros((n, 2))
    for t, x, g in items: x = x if x.ndim == 2 else x[:, None].repeat(2, 1); idx = (int(t*SR)+np.arange(len(x))) % n; np.add.at(o, idx, x*g)
    return o
def one(sec, *items):
    n = int(sec*SR); o = np.zeros((n, 2))
    for t, x, g in items: x = x if x.ndim == 2 else x[:, None].repeat(2, 1); i = int(t*SR); x = x[:n-i]; o[i:i+len(x)] += x*g
    o[-2000:] *= np.linspace(1, 0, 2000)[:, None]; return o
def save(name, a, peak=.85, rate='96k', drive=0):
    a = a if a.ndim == 2 else a[:, None].repeat(2, 1)
    if drive: a = np.tanh(a/np.abs(a).max()*drive)
    a = a/np.abs(a).max()*peak; w = wave.open('/tmp/r.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a*32767).astype('<i2').tobytes()); w.close(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/r.wav', '-c:a', 'libmp3lame', '-b:a', rate, f'{OUT}/{name}.mp3'], check=True); print(name, round(len(a)/SR, 1))
T = lambda s: np.arange(int(s*SR))/SR
evil, cack, girl, man, man2, wom, fem, male, lgh, lg2 = [rd(x) for x in ('4-167571-A-26', '5-259514-A-26', '4-164243-A-26', '5-263775-A-26', '5-263775-B-26', '1-72695-A-26', '3-118487-A-26', '3-119459-A-26', '4-181599-A-26', '1-36164-A-26')]
far = lambda a, hi=1500: filt(hall(a, 2.4, .8), 180, hi)
# ── 비웃음 ── 멀리서 여럿이, 속도가 조금씩 어긋난 채로 웃습니다
crowd = [(rng.uniform(0, 14), pan(far(sp(v, r), h), p), g) for v, r, h, p, g in ((girl, .92, 2600, -.8, .7), (man, .86, 1800, .7, .8), (wom, .8, 2200, .2, .7), (male, .9, 1700, -.4, .8), (fem, 1.06, 2800, .9, .6), (lgh, .78, 1500, -.9, .8), (man2, .94, 2000, 0, .7), (lg2, 1.0, 2300, .5, .6), (girl, .7, 1400, .6, .8), (evil, .72, 1100, -.2, .9))]
save('a-laugh', loop(14, *crowd), .8)
save('a-laughin', loop(12, *[(rng.uniform(0, 12), pan(hall(sp(v, r), 1.4, .45), p), g) for v, r, p, g in ((girl, .82, -1, .8), (evil, .8, 1, .9), (cack, .78, -.5, .7), (man, .74, .6, .8), (wom, .7, 0, .8), (fem, .88, .8, .6))]), .85)  # 귀 바로 옆
save('s-laughf', one(4.5, (0, hall(sp(wom, .82), 1.8, .4), 1), (.7, pan(hall(sp(fem, .9), 1.5, .5), .9), .6)))
save('s-laughm', one(5, (0, pan(hall(sp(man, .8), 1.8, .45), -.6), 1), (.5, pan(hall(sp(male, .86), 1.8, .5), .8), .8)))
save('s-cackle', one(4.8, (0, hall(sp(cack, .72), 2.2, .45), 1), (.18, pan(hall(sp(cack, .5), 2.2, .6), .8), .5)))
save('s-evil', one(6, (0, hall(sp(evil, .74), 2.6, .5), 1), (.1, pan(hall(sp(evil, .37), 2.6, .6), -.7), .7)))
save('s-girl', one(5, (0, hall(sp(girl, .78), 2, .4), 1), (.35, pan(hall(sp(girl, .6), 2, .6), -.9), .5)))
save('a-kids', loop(12, *[(rng.uniform(0, 12), pan(far(sp(v, r), 3200), p), g) for v, r, p, g in ((girl, 1.24, -.8, .9), (girl, 1.1, .7, .8), (fem, 1.3, .2, .6), (wom, 1.32, -.3, .7), (lg2, 1.35, .9, .6), (girl, .66, 0, .5))]), .75)  # 교실 웃음. 하나만 느리게 웃습니다
# ── 숨, 문, 발소리 ──
fr, fr2, sc, dp = rd('3-112557-A-23'), rd('3-112557-B-23'), rd('3-166125-A-23'), rd('1-18631-A-23')
save('a-breath', loop(9, (0, pan(hall(fr, .8, .2), -.15), 1), (4.6, pan(hall(fr2, .8, .2), .15), 1)), .85); save('a-behind', loop(11, (0, pan(filt(hall(sp(dp, .6), 1, .35), None, 2600), .95), 1), (6, pan(filt(hall(sp(dp, .52), 1, .35), None, 2000), .95), .8)), .8)  # 등 뒤에서 나는 남의 숨
save('s-pant', one(4, (0, hall(sc, .8, .25), 1))); cr = [rd('1-51805-C-33'), rd('3-103401-A-33'), rd('1-51805-F-33')]
save('s-creak', one(5, (0, hall(sp(cr[0], .62), 2.4, .5), 1), (1.3, pan(hall(sp(cr[1], .7), 2, .5), .6), .8))); save('s-knocks', one(4.6, (0, hall(sp(rd('3-144510-A-30'), .82), 1.8, .4), 1)), .95, drive=1.6); save('s-knockfar', one(5, (0, filt(hall(sp(rd('2-134915-A-30'), .8), 2.4, .65), None, 1800), 1)))
save('s-wet', one(5.5, (0, pan(hall(sp(rd('1-51147-A-25'), .8), 2.2, .5), -.5), 1))); save('a-steps', loop(10, (0, pan(filt(hall(sp(rd('1-155858-A-25'), .78), 2.4, .6), None, 2200), .5), 1), (5, pan(filt(hall(sp(rd('1-155858-C-25'), .76), 2.4, .6), None, 2200), -.4), .9)), .75)
# ── 아이마다 ──
fly = rd('4-143118-A-7'), rd('1-46938-A-7'); save('a-flies', loop(10, (0, pan(fly[0], -.8), 1), (4.7, pan(sp(fly[1], .94), .7), .8), (2, pan(sp(fly[0], .8), .3), .4)), .7)
key = rd('4-177243-A-32'), rd('3-155568-A-32'); save('a-typing', loop(9, *[(rng.uniform(0, 9), pan(hall(sp(k, r), .7, .25), p), 1) for k, r, p in ((key[0], 1.15, -.6), (key[1], 1.3, .6), (key[0], .72, 0), (key[1], .9, .9))]), .75)
cat = rd('3-146964-A-5'); save('s-cat', one(5, (0, hall(sp(cat, .56), 2.6, .55), 1)), .8)
clap = rd('5-221567-A-22'), rd('3-138114-A-22'), rd('1-115921-A-22')
def warp(a, r0, r1): t = np.cumsum(np.linspace(r0, r1, int(len(a)/((r0+r1)/2)))); return np.interp(t, np.arange(len(a)), a)
save('s-applause', one(6.5, (0, hall(warp(clap[0], 1, .28), 2.4, .4), 1)), .85); save('a-applause', loop(12, (0, pan(far(sp(clap[1], .8), 1300), -.5), 1), (5, pan(far(sp(clap[2], .7), 1100), .6), 1), (8, pan(far(sp(clap[0], .6), 900), 0), .8)), .7)  # 남이 받는 박수. 벽 너머에서 들립니다
gl = rd('3-203371-A-39'), rd('2-141563-A-39'); save('s-glass', one(3.6, (0, hall(gl[0], 1.8, .35), 1), (.12, pan(hall(sp(gl[1], .7), 1.8, .4), .7), .8)), .95)
def box(f, s=2.6): t = T(s); return sum(a*np.sin(2*np.pi*f*p*t*(1+.004*np.sin(2*np.pi*1.3*t)))*np.exp(-t*p*1.7) for p, a in ((1, 1), (2.76, .35), (5.4, .16)))
note = lambda m: 440*2**((m-69)/12); tune = [(88, 1), (91, .5), (93, 1.5), (91, 1), (88, 1), (86, .5), (84, 1.5), (86, 1), (88, 1), (91, .5), (96, 1.5), (95, 1), (93, 1), (91, 3)]
def musicbox(slow):  # 태엽이 풀리듯 느려지고 음이 가라앉는 오르골
    out, t = [], 0
    for i, (m, l) in enumerate(tune): out.append((t, hall(box(note(m-12)*(1-.0045*i*slow)), 1.4, .4), .6)); t += l*.5*(1+.07*i*slow)
    return out, t
o, n = musicbox(1); save('a-musicbox', loop(n+2.5, *o), .7)
ch = lambda m, r=1: sum(a*np.sin(2*np.pi*note(m)*p*r*T(3))*np.exp(-T(3)*1.5*p**.5) for p, a in ((1, 1), (2, .5), (3, .22), (4.2, .14))); save('s-chime', one(9, *[(i*.85, hall(ch(m, 1-.018*i), 2.6, .5), 1) for i, m in enumerate((69, 65, 67, 60, 60, 67, 69, 65))]), .75)  # 학교 종. 뒤로 갈수록 음이 무너집니다
# ── 심장 ── 작은 스피커에서도 들리도록 낮은 울림 위에 가슴을 치는 중저음을 얹었습니다
def lub(f, g, d=.17): t = T(.42); return (np.sin(2*np.pi*np.cumsum(f*(.55+.45*np.exp(-t*16)))/SR)*np.exp(-t/d*1.25)+.9*np.sin(2*np.pi*np.cumsum(2.3*f*(.5+.5*np.exp(-t*26)))/SR)*np.exp(-t/.055)+filt(rng.normal(0, 1, len(t)), 90, 420)*np.exp(-t/.03)*.8)*np.minimum(1, t/.004)*g
beat = lambda g=1: np.sum([np.pad(lub(82, g), (0, int(.3*SR))), np.pad(lub(70, g*.78), (int(.3*SR), 0))], 0)
save('a-heart', loop(8, *[(i, hall(beat(), .5, .12), 1) for i in range(8)]), .97, drive=2.2); save('a-heartfast', loop(7.2, *[(i*.6, hall(beat(1+.12*(i % 3)), .4, .1), 1) for i in range(12)]), .97, drive=2.6); save('s-heart', one(2.3, (0, hall(beat(1.1), .5, .15), 1), (1.0, hall(beat(.9), .5, .15), 1)), .98, drive=2.4)
# ── 침공 ── 공습경보, 불, 멀리서 무너지는 소리
sir = rd('1-54084-A-42'); fire = rd('4-182369-A-12'); boom = lambda f: filt(np.sin(2*np.pi*np.cumsum(f*np.exp(-T(2.6)*1.1)+24)/SR)*np.exp(-T(2.6)*1.9)+rng.normal(0, .5, int(2.6*SR))*np.exp(-T(2.6)*3.2), None, 420)
save('a-war', loop(24, (0, pan(far(sp(sir, .8), 1500), -.4), .8), (12, pan(far(sp(sir, .74), 1200), .5), .7), *[(i*4.6, pan(filt(fire, 300, 6000), (-1)**i*.6), .28) for i in range(5)], *[(t, pan(hall(boom(f), 2, .4), p), g) for t, f, p, g in ((2, 60, -.7, 1), (6.5, 48, .8, .8), (9, 70, .1, .7), (14.5, 52, -.3, 1), (18, 66, .6, .8), (21.5, 45, -.8, .9))]), .85); save('s-alarm', one(5, (0, hall(sp(sir, .86), 1.6, .3), 1)), .7)
save('s-hit', one(1.2, (0, hall(boom(120)[:int(.9*SR)], .6, .25), 1), (0, sp(gl[1], 1.3)[:int(.35*SR)], .3)), .95, drive=1.8)
open('/tmp/used.txt', 'w').write('\n'.join(used))
