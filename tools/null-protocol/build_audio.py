"""스토리 음악과 효과음. 모두 직접 작곡하고 합성했습니다(악기 소리: FluidR3 GM, MIT).
여섯 곡이 '바다 약속' 선율 하나를 나눠 씁니다. 처음엔 온전하다가 이야기가 무너질수록 느려지고 어긋납니다."""
import mido, subprocess, sys, os, numpy as np, wave
OUT, SF = sys.argv[1], '/usr/share/sounds/sf2/FluidR3_GM.sf2'; SR = 44100; TPB = 480
os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(5)
MOTIF = [(76, 1), (79, .5), (81, 1.5), (79, 1), (76, 1), (74, .5), (72, 1.5), (74, 1), (76, 1), (79, .5), (84, 1.5), (83, 1), (81, 1), (79, 3)]  # 16박
def render(name, bpm, beats, parts, tail=5, gain=.9, post=None, peak=.8):
    mid = mido.MidiFile(ticks_per_beat=TPB); t0 = mido.MidiTrack(); mid.tracks.append(t0); t0.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(bpm)))
    for ch, (prog, vol, pan, notes) in enumerate(parts):
        ch = ch if ch < 9 else ch+1; tr = mido.MidiTrack(); mid.tracks.append(tr)
        for m in (mido.Message('program_change', channel=ch, program=prog), mido.Message('control_change', channel=ch, control=7, value=vol), mido.Message('control_change', channel=ch, control=10, value=pan), mido.Message('control_change', channel=ch, control=91, value=80)): tr.append(m)
        ev = []
        for n, s, l, v in notes: s = max(0, s+rng.normal(0, .012)); ev += [(s, 1, n, int(np.clip(v+rng.normal(0, 4), 1, 127))), (s+l*.97, 0, n, 0)]
        last = 0
        for s, on, n, v in sorted(ev): tk = int(s*TPB); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=n, velocity=v, time=max(0, tk-last))); last = max(last, tk)
    mid.save('/tmp/m.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.6', '-r', str(SR), '-o', 'synth.reverb.room-size=0.85', '-o', 'synth.reverb.level=0.7', '-F', '/tmp/m.wav', SF, '/tmp/m.mid'], check=True, stdout=subprocess.DEVNULL)
    w = wave.open('/tmp/m.wav'); a = np.frombuffer(w.readframes(w.getnframes()), '<i2').reshape(-1, 2)/32768
    n = int(beats*60/bpm*SR); b = np.zeros((n, 2)); b += a[:n] if len(a) >= n else np.pad(a, ((0, n-len(a)), (0, 0))); r = a[n:2*n]; b[:len(r)] += r  # 끝 울림을 처음에 얹어 이음새 없이 돕니다
    if post is not None: b = post(b)
    save(name, b, '112k', peak); return b
def save(name, a, rate='80k', peak=.8):
    a = a/np.abs(a).max()*peak; ch = 1 if a.ndim == 1 else 2; w = wave.open('/tmp/o.wav', 'wb'); w.setnchannels(ch); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a*32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/o.wav', '-c:a', 'libmp3lame', '-b:a', rate, f'{OUT}/{name}.mp3'], check=True)
def tune(start, tr=0, vel=70, stretch=1, drop=(), bend={}):
    o, t = [], start
    for i, (n, l) in enumerate(MOTIF):
        if i not in drop: o.append((n+tr+bend.get(i, 0), t, l*stretch, vel))
        t += l*stretch
    return o
C, G, Am, F, Em, Dm = (48, 52, 55, 60), (47, 50, 55, 59), (45, 52, 57, 60), (41, 53, 57, 60), (40, 52, 55, 59), (38, 50, 57, 62)
def arp(ch, bar, v=48): return [(ch[k], bar*4+i*.5, 1.1, v) for i, k in enumerate((0, 2, 3, 2, 1, 2, 3, 2))]
def hold(ch, bar, l=4, v=40, tr=0): return [(n+tr, bar*4, l, v) for n in ch[1:]]
seq = [C, G, Am, F, C, Em, F, G]
day = lambda: [(0, 92, 58, sum((arp(c, b) for b, c in enumerate(seq*2)), [])), (10, 82, 72, tune(0)+tune(16, 0, 66)+tune(32, 0, 74)+tune(48, 0, 70)), (12, 62, 40, [(c[0]+12, b*4+k, .4, 52) for b, c in enumerate(seq*2) for k in (0, 1.5, 2, 3)]), (73, 58, 86, tune(32, -12, 50)), (89, 38, 64, sum((hold(c, b, 4, 30) for b, c in enumerate(seq*2) if b > 7), []))]
render('day', 92, 64, day())
render('memory', 58, 16, [(10, 100, 64, tune(0, 0, 62)), (89, 44, 64, hold(C, 0, 8, 34)+hold(F, 2, 8, 34))])
# 엔딩: 약속 선율이 처음으로 끊기지 않고 끝까지 갑니다. 첼로로 부르고 바이올린이 받아 답합니다
hq = [C, G, Am, Em, F, C, Dm, G]
render('home', 76, 64, [(24, 88, 52, sum((arp(c, b, 46) for b, c in enumerate(hq*2)), [])), (0, 86, 70, tune(0, 0, 58)+tune(16, 0, 62)+tune(32, 0, 60)+tune(48, 0, 66)), (10, 56, 40, tune(32, 12, 44)), (73, 46, 84, tune(48, 0, 50)), (89, 40, 60, sum((hold(c, b, 4, 32) for b, c in enumerate(hq*2) if b > 3), [])), (32, 66, 64, [(c[0]-12, b*4, 3.8, 50) for b, c in enumerate(hq*2)])])
sadq = [Am, F, C, G, Am, Dm, F, Em]
render('sad', 60, 64, [(0, 98, 60, sum(([(c[0], b*4, 3.8, 46), (c[2], b*4+1, 2.8, 36), (c[3], b*4+2, 1.9, 38)] for b, c in enumerate(sadq*2)), [])+tune(0, 0, 58)+tune(32, 0, 60)), (11, 58, 78, tune(16, 0, 44, 1)), (89, 40, 50, sum((hold(c, b, 4, 32) for b, c in enumerate(sadq*2) if b > 3), []))])
render('uneasy', 64, 48, [(0, 96, 58, [(n, t, 3.6, v) for t, n, v in ((0, 45, 44), (1.5, 76, 40), (3, 75, 34), (4, 45, 40), (6, 79, 42), (8, 41, 44), (9.5, 81, 38), (11, 80, 34), (12, 40, 42), (14, 76, 36), (16, 45, 44), (17.5, 76, 42), (19, 72, 36), (20, 44, 42), (22, 75, 38), (24, 41, 44), (26, 84, 34), (28, 40, 42), (29.5, 83, 40), (31, 76, 30), (32, 45, 44), (34, 79, 36), (36, 43, 40), (37.5, 78, 38), (40, 41, 44), (42, 76, 34), (44, 40, 44), (46, 75, 30))]), (89, 60, 70, [(n, b*8, 8, 38) for b, ch in enumerate(((45, 52, 59), (44, 51, 60), (41, 52, 59), (40, 51, 58), (45, 52, 59), (40, 47, 53))) for n in ch]), (92, 34, 40, [(88, 10, 6, 34), (87, 26, 6, 34), (83, 42, 6, 30)])])
def wow(depth, rate, low, noise):
    def f(b):
        n = len(b); t = np.arange(n); cyc = max(1, round(n/SR*rate)); ph = t+depth*SR*np.sin(2*np.pi*cyc*t/n); o = np.stack([np.interp(ph % n, t, b[:, c]) for c in (0, 1)], 1)
        S = np.fft.rfft(o, axis=0); fr = np.fft.rfftfreq(n, 1/SR); S *= (1/(1+(fr/low)**4))[:, None]; o = np.fft.irfft(S, n, axis=0); o /= np.abs(o).max(); return o+rng.normal(0, noise, o.shape)
    return f
render('dark', 50, 32, [(0, 92, 56, [(n, t, 6, v) for t, n, v in ((0, 33, 58), (3, 64, 34), (4.5, 65, 30), (8, 32, 56), (11.5, 68, 32), (13, 63, 28), (16, 33, 58), (18.5, 64, 34), (20, 65, 34), (21, 71, 28), (24, 31, 56), (27, 62, 32), (29.5, 61, 30))]), (10, 60, 84, tune(1, 0, 46, 1.9, (2, 5, 8, 11), {4: 1, 7: -1, 10: 1})), (52, 46, 50, [(n, b*8, 8, 34) for b, ch in enumerate(((45, 52), (44, 51), (45, 52), (43, 50))) for n in ch]), (47, 84, 64, [(33, b*2+k, .4, v) for b in range(16) for k, v in ((0, 52), (.42, 38))]), (14, 34, 40, [(57, 7, 7, 34), (56, 23, 7, 34)])], post=wow(.005, .3, 3000, .002))
render('null', 44, 32, [(10, 92, 64, tune(0, -3, 60, 2, (3, 8), {5: 1, 10: -1, 12: 1})), (52, 52, 50, [(n, b*8, 8, 42) for b, ch in enumerate(((45, 52, 57), (44, 51, 56), (41, 48, 57), (40, 47, 56))) for n in ch]), (38, 44, 64, [(33, 0, 16, 46), (29, 16, 8, 46), (28, 24, 8, 46)])], post=wow(.012, .55, 2600, .004))
# ── 효과음 ──
T = lambda s: np.arange(int(s*SR))/SR
def env(t, a, d): return np.minimum(t/a, 1)*np.exp(-np.maximum(t-a, 0)/d)
def band(x, lo, hi): S = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1/SR); S *= 1/(1+(lo/np.maximum(f, 1))**6)/(1+(f/hi)**6); return np.fft.irfft(S, len(x))
def noise(s, lo, hi): x = band(rng.normal(0, 1, int(s*SR)), lo, hi); return x/np.abs(x).max()
def at(L, *items):
    o = np.zeros(int(L*SR))
    for s, x in items: i = int(s*SR); x = x[:len(o)-i]; o[i:i+len(x)] += x
    return o
def room(x, d=.5, m=.25, L=1): k = rng.normal(0, 1, int(L*SR))*np.exp(-T(L)/d*3); n = len(x)+len(k); w = np.fft.irfft(np.fft.rfft(x, n)*np.fft.rfft(k, n), n); return np.pad(x, (0, n-len(x)))+w/np.abs(w).max()*np.abs(x).max()*m
def bell(f, s, ps=((1, 1), (2.01, .5), (3.02, .25), (5.4, .12))): t = T(s); return sum(a*np.sin(2*np.pi*f*p*t)*np.exp(-t*p*2.2/s*2) for p, a in ps)*np.minimum(t/.003, 1)
def stroke(s): t = T(s); return noise(s, 1500, 7000)*np.sin(np.pi*t/s)**.6*(.6+.4*np.sin(2*np.pi*38*t))
def sweep(a, b, s, d): t = T(s); f = a*(b/a)**(t/s); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(t, .003, d)
S = {
 'scribble': at(1, *[(i*.13, stroke(.14)*(.6+.4*(i % 2))) for i in range(7)]), 'page': noise(.5, 700, 6000)*np.sin(np.pi*T(.5)/.5)**2*(1+.5*np.sin(2*np.pi*11*T(.5))),
 'bell': room(at(1.7, (0, bell(659, 1.1)), (.5, bell(523, 1.2))), .5, .3), 'vib': at(1.3, *[(k, np.sign(np.sin(2*np.pi*155*T(.42)))*.4*np.sin(np.pi*T(.42)/.42)**.3+noise(.42, 100, 700)*.3) for k in (0, .62)]),
 'hang': at(1.9, *[(i*.6, np.sin(2*np.pi*480*T(.33))*np.minimum(1, np.minimum(T(.33), .33-T(.33))/.01)) for i in range(3)]), 'msg': at(.3, (0, sweep(620, 760, .1, .05)), (.09, sweep(930, 1100, .16, .06))),
 'type': at(.7, *[(i*.085+rng.uniform(0, .02), noise(.03, 1200, 7000)*np.exp(-T(.03)*160)) for i in range(7)]), 'glitch': np.sign(np.concatenate([np.sin(2*np.pi*rng.choice([90, 220, 610, 1400, 55])*T(.035))*rng.uniform(.1, 1) for _ in range(16)]))*.4+noise(.56, 200, 9000)[:int(.035*SR)*16]*.35,
 'clatter': room(at(1.1, *[(d, bell(f, .4, ((1, 1), (2.76, .7), (5.4, .4), (8.9, .2)))*g) for d, f, g in ((0, 1480, 1), (.11, 1720, .7), (.19, 1300, .5), (.25, 1910, .4), (.3, 1550, .3), (.34, 1650, .22), (.37, 1600, .15))]), .3, .2),
 'heart': at(1.7, *[(k, sweep(72, 38, .28, .1)*g) for k, g in ((0, 1), (.3, .7), (.85, 1), (1.15, .7))]), 'siren': band(np.sin(2*np.pi*np.cumsum(760+190*np.sign(np.sin(2*np.pi*.8*T(5))))/SR)*np.sin(np.pi*T(5)/5), 300, 1300),
 'wave': noise(6, 150, 2600)*(np.sin(np.pi*T(6)/6)**2)*(.6+.4*np.sin(2*np.pi*.34*T(6))), 'knock': room(at(.9, *[(i*.22, sweep(210, 120, .1, .03)+noise(.1, 200, 1800)*np.exp(-T(.1)*70)*.5) for i in range(3)]), .3, .35),
 'thud': room(sweep(120, 42, .4, .09)+noise(.4, 80, 900)*np.exp(-T(.4)*26)*.5, .3, .2), 'impact': room(sweep(95, 26, 1.6, .5)+noise(1.6, 40, 2200)*np.exp(-T(1.6)*9)*.6, .9, .5, 2.2),
 'rec': np.sin(2*np.pi*1046*T(.16))*env(T(.16), .004, .08), 'rip': noise(.6, 1200, 9000)*(np.abs(np.sin(2*np.pi*31*T(.6)))**.4)*np.linspace(.4, 1, int(.6*SR))*np.minimum(1, (.6-T(.6))/.04),
 'rain': noise(8, 900, 8000)*np.minimum(1, np.minimum(T(8), 8-T(8))/1.2), 'switch': at(.12, (0, noise(.02, 900, 6000)*np.exp(-T(.02)*200)), (.05, noise(.03, 500, 4000)*np.exp(-T(.03)*150)*.7)), 'cheer': sum(noise(2.4, f, f*2.2) for f in (400, 900, 1700))*np.sin(np.pi*T(2.4)/2.4)**1.2*(1+.3*np.sin(2*np.pi*9*T(2.4))),
 'whisper': noise(2.6, 1800, 6500)*(np.abs(np.sin(2*np.pi*2.7*T(2.6))*np.sin(2*np.pi*4.3*T(2.6))))*np.sin(np.pi*T(2.6)/2.6), 'rise': noise(2.6, 60, 3000)*(T(2.6)/2.6)**3+np.sin(2*np.pi*np.cumsum(50*(6**(T(2.6)/2.6)))/SR)*(T(2.6)/2.6)**2*.7, 'step': at(1.5, *[(i*.5, sweep(100, 55, .15, .04)+noise(.15, 200, 1500)*np.exp(-T(.15)*60)*.25) for i in range(3)]),
 'button': sweep(430, 720, .09, .04), 'close': sweep(620, 360, .1, .045)}
for k, x in S.items(): save('s-'+k, x, '64k', .45 if k in ('rain', 'wave', 'vib', 'hang', 'siren') else .7)
# ── 환경음 ── 주파수 쪽에서 만든 소음은 처음과 끝이 이어지므로 그대로 돌려도 이음새가 없습니다
def loop(L, *items):  # 끝을 넘어간 울림은 처음으로 돌려보냅니다
    n = int(L*SR); o = np.zeros(n)
    for s, x in items: i = int(s*SR) % n; idx = (i+np.arange(len(x))) % n; np.add.at(o, idx, x)
    return o
def swell(L, k, lo=.3, ph=0): t = T(L); return lo+(1-lo)*(.5+.5*np.sin(2*np.pi*k*t/L+ph))
def talk(L, n, lo, hi):  # 알아들을 수 없는 웅성거림
    o = np.zeros(int(L*SR))
    for _ in range(n):
        f = rng.uniform(lo, hi); d = rng.uniform(.09, .2); t = T(d); v = np.sign(np.sin(2*np.pi*f*t*(1+.06*np.sin(2*np.pi*5*t))))*np.sin(np.pi*t/d)
        i = rng.integers(0, len(o)); idx = (i+np.arange(len(v))) % len(o); np.add.at(o, idx, v*rng.uniform(.2, 1))
    return band(o, 260, 1500)
beat = lambda g=1: at(.7, (0, sweep(68, 36, .3, .1)*g), (.29, sweep(60, 34, .3, .08)*.65*g))
chirp = lambda f: np.concatenate([np.sin(2*np.pi*np.cumsum(f+500*np.sin(2*np.pi*22*T(.09)))/SR)*np.sin(np.pi*T(.09)/.09)*rng.uniform(.3, 1) for _ in range(int(rng.integers(2, 5)))])
drop = lambda f: room(sweep(f, f*1.7, .07, .02), .7, .5, 1.4)
A = {
 'heart': loop(8, *[(i*1.0, beat()) for i in range(8)]), 'heartfast': loop(7.2, *[(i*.6, beat(1+.15*(i % 3))) for i in range(12)]),
 'static': noise(9, 700, 9000)*swell(9, 5, .35)*.5+loop(9, *[(rng.uniform(0, 9), noise(.012, 900, 9000)*rng.uniform(.5, 2)) for _ in range(90)]),
 'hum': sum(a*np.sin(2*np.pi*f*T(8)) for f, a in ((120, 1), (240, .5), (360, .22), (600, .1)))*swell(8, 3, .8)+noise(8, 2000, 7000)*.05, 'room': noise(10, 25, 170)*swell(10, 2, .5),
 'ring': (np.sin(2*np.pi*4180*T(8))+.4*np.sin(2*np.pi*4193*T(8)))*swell(8, 1, .25)+noise(8, 30, 120)*.8, 'rain': noise(9, 900, 8000)*swell(9, 2, .75)+loop(9, *[(rng.uniform(0, 9), noise(.02, 1500, 7000)*np.exp(-T(.02)*200)*rng.uniform(.3, 1.4)) for _ in range(260)]),
 'sea': noise(12, 120, 2400)*swell(12, 2, .12)**1.5+noise(12, 1800, 7000)*.35*swell(12, 2, 0, -.8)**3, 'wind': noise(11, 160, 700)*swell(11, 2, .15)*swell(11, 5, .5, 1)+noise(11, 30, 140)*.4,
 'crowd': talk(10, 520, 150, 420)+noise(10, 200, 900)*.08, 'murmur': band(noise(9, 1200, 6500)*np.abs(np.sin(2*np.pi*3*T(9)/1.0))*np.abs(np.sin(2*np.pi*47*T(9)/9)), 900, 7000)*.8+talk(9, 160, 90, 170)*.03,
 'clock': loop(8, *[(i*1.0, noise(.018, 1500, 6000)*np.exp(-T(.018)*260)*(1 if i % 2 else .7)) for i in range(8)])+noise(8, 30, 160)*.06, 'drip': loop(9, (0.4, drop(780)), (3.1, drop(690)), (4.9, drop(840)), (7.6, drop(720)))+noise(9, 40, 260)*.05,
 'birds': loop(11, *[(rng.uniform(0, 11), chirp(rng.uniform(2600, 4200))*rng.uniform(.2, .8)) for _ in range(13)])+noise(11, 250, 1600)*.05,
}
for k, x in A.items(): save('a-'+k, x, '64k', .7)
breath = lambda d, up: noise(d, 500 if up else 350, 3600 if up else 2300)*np.sin(np.pi*T(d)/d)**1.4*(1 if up else .8)
S2 = {
 'send': at(.22, (0, sweep(520, 1180, .12, .05)), (.05, noise(.1, 2500, 8000)*np.exp(-T(.1)*30)*.25)), 'recv': at(.34, (0, bell(880, .22)), (.09, bell(1174, .24))), 'key': at(.05, (0, noise(.03, 1400, 7000)*np.exp(-T(.03)*150))),
 'erase': at(.7, *[(i*.055, noise(.022, 1000, 5000)*np.exp(-T(.022)*180)) for i in range(12)]), 'breath': at(3.2, *[(i*.52, breath(.26, i % 2 == 0)*(.7+.1*i % .4)) for i in range(6)]), 'slam': room(sweep(140, 40, .5, .1)+noise(.5, 60, 2600)*np.exp(-T(.5)*22), .5, .4, 1.4),
 'crumple': sum(at(.8, (rng.uniform(0, .7), noise(.05, 1200, 8000)*np.sin(np.pi*T(.05)/.05)*rng.uniform(.3, 1))) for _ in range(30)), 'shutter': at(.3, (0, noise(.03, 900, 8000)*np.exp(-T(.03)*140)), (.09, noise(.05, 600, 6000)*np.exp(-T(.05)*90)*.8)),
 'burst': noise(.7, 300, 9000)*np.exp(-T(.7)*4)*(np.sign(np.sin(2*np.pi*23*T(.7)))*.35+.65), 'swallow': room(np.flip(sweep(150, 34, 1.5, .5))*(T(1.5)/1.5)**2, .4, .2), 'whoosh': noise(.55, 300, 5000)*np.sin(np.pi*T(.55)/.55)**2,
 'shout': sum(talk(1.6, 60, a, a*1.7) for a in (170, 260, 380))*np.sin(np.pi*T(1.6)/1.6)**.7, 'ping': at(1.4, *[(rng.uniform(0, 1.2), sweep(900+rng.uniform(-60, 200), 1250, .09, .03)*rng.uniform(.3, 1)) for _ in range(26)]), 'dial': at(2.2, (0, (np.sin(2*np.pi*440*T(1))+np.sin(2*np.pi*480*T(1)))*np.minimum(1, np.minimum(T(1), 1-T(1))/.02))),
 'crack': room(at(.6, *[(d, noise(.06, 1800, 9500)*np.exp(-T(.06)*70)*g) for d, g in ((0, 1), (.07, .6), (.12, .8), (.21, .4), (.3, .3))]), .25, .2), 'chair': band(np.sign(np.sin(2*np.pi*np.cumsum(190+60*np.sin(2*np.pi*3*T(.5)))/SR)), 300, 2600)*np.sin(np.pi*T(.5)/.5)**.5+noise(.5, 300, 2000)*.4,
}
for k, x in S2.items(): save('s-'+k, x, '64k', .45 if k in ('breath', 'dial', 'shout', 'ping') else .7)
# ── 널 연출용 소리 ── 놀람, 긁힘, 비웃음, 찢김. 대본에 적지 않아도 장면의 상태에 따라 np.js가 골라 냅니다
def laugh(L, n, pitch):  # 음정이 떨어지며 끊기는 웃음을 여럿 겹칩니다
    o = np.zeros(int(L*SR))
    for _ in range(n):
        s, f, gap = rng.uniform(0, L*.45), pitch*rng.uniform(.75, 1.5), rng.uniform(.12, .19)
        for k in range(int(rng.integers(4, 8))):
            d = gap*.62; t = T(d); v = (np.sign(np.sin(2*np.pi*f*(1-.05*k)*(1-.5*t)*t))*.6+noise(d, 700, 3000)*.5)*np.sin(np.pi*t/d)**.7; i = int((s+k*gap)*SR); m = min(len(v), len(o)-i)
            if m > 0: o[i:i+m] += v[:m]*rng.uniform(.3, 1)*(1-k*.09)
    return band(o, 320, 2300)
rasp = lambda s, f0, f1: np.sign(np.sin(2*np.pi*np.cumsum(np.linspace(f0, f1, int(s*SR))*(1+.05*np.sin(2*np.pi*27*T(s))+.03*rng.normal(0, 1, int(s*SR))))/SR))
soft = lambda x, k: np.tanh(x*k)/np.tanh(k)
S3 = {
 'boom': soft(room(at(3, (0, sweep(82, 22, 2.4, .9)), (0, noise(.5, 40, 1400)*np.exp(-T(.5)*18)*.8)), 1.5, .5, 2.5), 2.2),
 'stab': room(sum(np.sin(2*np.pi*f*T(1.5)+3*np.sin(2*np.pi*f*1.007*T(1.5))) for f in (311, 330, 466, 494, 698))*env(T(1.5), .006, .42)*(1+.4*np.sin(2*np.pi*13*T(1.5))), .8, .5, 1.6),
 'tear': noise(.95, 700, 9500)*(np.abs(np.sin(2*np.pi*np.cumsum(np.linspace(16, 62, int(.95*SR)))/SR))**.35)*np.linspace(.35, 1, int(.95*SR))*np.minimum(1, (.95-T(.95))/.05)+at(.95, (.82, noise(.12, 300, 5000)*np.exp(-T(.12)*35)*1.3)),
 'scratch': band(rasp(.8, 1500, 2700), 1300, 6500)*np.sin(np.pi*T(.8)/.8)**.5*(.55+.45*np.sin(2*np.pi*19*T(.8)))+noise(.8, 2500, 9000)*.5*np.sin(np.pi*T(.8)/.8),
 'scrawl': at(1.15, *[(i*.052, stroke(.075)*rng.uniform(.5, 1.1)) for i in range(20)]), 'noise': at(.42, (0, noise(.36, 500, 9500)*(rng.uniform(.2, 1, int(.36*SR)//700+1).repeat(700)[:int(.36*SR)]))),
 'laugh': room(laugh(2.6, 9, 230), .5, .3), 'gasp': noise(.5, 700, 5200)*(T(.5)/.5)**1.6*np.minimum(1, (.5-T(.5))/.03), 'drone': room(np.sin(2*np.pi*np.cumsum(np.linspace(116, 49, int(3.4*SR)))/SR)*np.sin(np.pi*T(3.4)/3.4)**.6+.5*np.sin(2*np.pi*np.cumsum(np.linspace(123, 51, int(3.4*SR)))/SR)*np.sin(np.pi*T(3.4)/3.4), 1, .4, 1.5),
 'suck': np.flip(room(sweep(95, 30, 1.1, .35)+noise(1.1, 200, 5000)*np.exp(-T(1.1)*5)*.7, .5, .4))[:int(1.3*SR)], 'tick': at(.09, (0, noise(.05, 900, 7000)*np.exp(-T(.05)*95)), (0, sweep(260, 120, .07, .02)*.6)), 'tinnitus': (np.sin(2*np.pi*5230*T(4.2))+.35*np.sin(2*np.pi*5246*T(4.2)))*np.exp(-T(4.2)*1.05)*np.minimum(1, T(4.2)/.02),
 'warp': np.sin(2*np.pi*np.cumsum(330*np.exp(-T(1.6)*1.6)*(1+.09*np.sin(2*np.pi*6*T(1.6))))/SR)*np.minimum(1, (1.6-T(1.6))/.2)*.8+noise(1.6, 80, 900)*.25, 'word': room(noise(.18, 200, 5200)*np.exp(-T(.18)*26)+sweep(170, 58, .18, .05), .25, .25, .5),
}
for k, x in S3.items(): save('s-'+k, x, '64k', {'tinnitus': .25, 'scratch': .4, 'laugh': .55, 'boom': .9}.get(k, .7))
