import { makeSound } from './sound.js?v=14';
import { War } from './war.js?v=14';
import { Ink, Scrawl, boilInk, crayon, seeded } from './ink.js?v=14';

// 그림과 소리는 GitHub Pages에서 받습니다. ftvot.studio(Cloudflare 무료 경로)는 국내에서 큰 파일이 느립니다.
const LIVE = location.hostname.endsWith('ftvot.studio');
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const BASE = LIVE ? 'https://ftvot-studio.github.io/null-protocol/' : './';
const POLL_MS = 30000, BOIL_MS = 130;
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(`np3.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`np3.${k}`, v); } catch { /* 저장이 막힌 브라우저에서는 매번 스토리부터 보여 줍니다 */ } },
};
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const nameOf = (f) => (f.startsWith('n-') ? `${NICK[idOf(f)]} ` : '') + KO[idOf(f)];
const idOf = (f) => f.replace(/^[nx]-/, '');
const dark = (f) => /^[nx]-/.test(f);
const NICK = { clau: '아뉴데이', gitcat: '깃브리치', geepy: '지니어스', yuzuha: '올뮤트', grokie: '두머', gemmie: '제미나인' }; // 무너진 뒤의 이름
const KO = { clau: '클로', gemmie: '제미', grokie: '그로키', gitcat: '깃캣', geepy: '지피', yuzuha: '유즈하' };
// 제미는 어린아이라 가장 작습니다. 널 제미는 훌쩍 자란 모습이라 더 큽니다
const TALL = { clau: 1, geepy: 1.04, gemmie: .74, grokie: 1, gitcat: 1, yuzuha: .98, null: .84 };
const tallOf = (f) => (dark(f) && idOf(f) === 'gemmie' ? 1.16 : TALL[idOf(f)]);
const wide = matchMedia('(min-aspect-ratio: 4/5)');
const sound = makeSound(BASE);

// ── 그림 ── 받은 그림은 한 번만 풀어 두고 같이 씁니다
const pics = new Map();
function pic(name) {
  if (!pics.has(name)) { const i = new Image(); pics.set(name, new Promise((ok) => { i.onload = () => ok(i); i.onerror = () => { pics.delete(name); ok(null); }; })); i.src = `${BASE}assets/c/${name}.webp`; }
  return pics.get(name);
}
// 자글자글: 그림을 얇은 띠로 잘라 물결만큼 어긋나게 다시 붙입니다. 어긋남 표 4장을 번갈아 써서 펜 선이 떨립니다
const WAVES = Array.from({ length: 4 }, (_, k) => (p) => Math.sin(p * 61 + k * 2.1) * .55 + Math.sin(p * 143 + k * 4.3) * .3 + Math.sin(p * 290 + k * 1.3) * .15);
const spare = document.createElement('canvas');
class Doodle {
  /** layers: 아래부터 겹칠 그림 이름. amp: 화면 픽셀로 잰 떨림 폭 */
  constructor(layers, { drain = 0, amp = 2.1, eaten = 0, seed = 7 } = {}) { this.el = make('canvas'); this.flat = make('canvas'); this.amp = amp; this.drain = drain; this.eaten = eaten; this.seed = seed; this.step = Math.floor(Math.random() * 4); this.set(layers); }
  async set(layers) {
    this.layers = layers; const key = layers.join();
    const got = await Promise.all(layers.map(pic));
    if (this.layers.join() !== key) return; // 기다리는 사이 다른 표정으로 바뀌었습니다
    this.got = got.filter(Boolean); this.bake(); this.draw();
  }
  tint(v, eaten = 0) { if (v !== this.drain || eaten !== this.eaten) { this.drain = v; this.eaten = eaten; this.bake(); this.draw(); } }
  bake() {
    if (!this.got) return;
    const px = Math.min(1000, Math.max(120, Math.round((this.el.clientHeight || 500) * Math.min(devicePixelRatio * 1.25, 1.75))));
    this.flat.width = this.flat.height = px;
    const g = this.flat.getContext('2d');
    if (this.drain > 0) g.filter = `grayscale(${this.drain}) brightness(${1 - this.drain * .22})`;
    for (const i of this.got) g.drawImage(i, 0, 0, px, px);
    if (this.eaten > 0) { // 발끝부터 검은 낙서가 몸을 덮으며 올라옵니다
      const r = seeded(this.seed), top = 1 - this.eaten * .86; g.filter = 'none'; g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round';
      for (let i = 0; i < 150 * this.eaten; i++) {
        const y = 1 - r() ** 1.35 * (1 - top), x = .12 + r() * .76, z = .04 + r() * .1; g.strokeStyle = `rgb(6 6 9 / ${.6 + r() * .4})`; g.lineWidth = px * (.004 + r() * .012); g.beginPath();
        for (let t = 0; t < 9; t++) g.lineTo((x + (t % 2 ? z : -z) + (r() - .5) * .03) * px, (y + t * .009 + (r() - .5) * .03) * px); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    }
  }
  draw() {
    const n = this.flat.width; if (!this.got || !n) return;
    if (this.el.width !== n) this.el.width = this.el.height = n;
    const g = this.el.getContext('2d'); g.clearRect(0, 0, n, n);
    if (STILL) { g.drawImage(this.flat, 0, 0); return; }
    const w = WAVES[this.step++ % 4], v = WAVES[(this.step + 1) % 4], a = this.amp * n / Math.max(200, this.el.clientHeight || n), cut = Math.max(3, Math.round(n / 210));
    if (Math.min(spare.width, spare.height) < n) spare.width = spare.height = n;
    const s = spare.getContext('2d'); s.clearRect(0, 0, spare.width, spare.height);
    for (let y = 0; y < n; y += cut) s.drawImage(this.flat, 0, y, n, cut, w(y / n) * a, y, n, cut);
    for (let x = 0; x < n; x += cut) g.drawImage(spare, x, 0, cut, n, x, v(x / n) * a, cut, n);
  }
}
const layersOf = (f, face) => [f, ...(face ? [`${f}-${face}`] : [])];

// ── 화면 전환 ──
const views = { vn: $('vn'), battle: $('battle') };
let view = '';
const over = new Scrawl($('over')), scrawl = new Scrawl($('scrawl')); // over는 모든 화면 위, scrawl은 스토리 그림 위(대사 상자 아래)
let merged = false; // 스토리의 마지막 장면 뒤에 로비가 이미 펼쳐져 있는 상태
function go(next, soft = false) {
  if (next === view) return;
  const from = views[view], to = views[next];
  view = next; to.inert = false; document.body.dataset.view = next;
  if (from) { from.inert = true; if (!soft) { over.wipe(1300); sound.fx('scrawl'); sound.fx('boom', .7); } if (from === views.vn) clearStage(); }
  if (next === 'battle') { if (!merged) startBattle(soft); merged = false; document.body.classList.remove('merge'); $('battle').classList.remove('dawn'); } else stopBattle();
}

// ── 소리 단추, 창 ──
function paintSound() { for (const b of document.querySelectorAll('.b-sound')) b.setAttribute('aria-pressed', sound.on); }
for (const b of document.querySelectorAll('.b-sound')) b.addEventListener('click', () => { sound.toggle(); store.set('sound', sound.on ? 'on' : 'off'); paintSound(); });
if (store.get('sound') === 'off') sound.toggle();
paintSound();
// 휴대폰은 손을 뗄 때(pointerup, click)만 사용자의 누름으로 쳐 주므로 모두 듣습니다
for (const type of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
document.addEventListener('click', (e) => { if (e.target.closest('.btn, .go, .gate__go, .vn__bar button, .top button, .chaps button')) sound.fx('button', .5); });
function openPanel(panel, from) {
  panel.showModal();
  if (STILL) return;
  sound.fx('tear', .5); panel.animate([{ clipPath: 'polygon(0 48%, 34% 45%, 71% 50%, 100% 46%, 100% 53%, 66% 51%, 30% 55%, 0 52%)' }, { clipPath: 'polygon(-10% 30%, 34% 22%, 71% 34%, 110% 25%, 110% 76%, 66% 70%, 30% 80%, -10% 72%)', offset: .45 }, { clipPath: 'polygon(-10% -20%, 34% -20%, 71% -20%, 110% -20%, 110% 120%, 66% 120%, 30% 120%, -10% 120%)' }], { duration: 340, easing: 'steps(6)' });
}
for (const d of document.querySelectorAll('dialog')) { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); d.addEventListener('close', () => sound.fx('close', .5)); }

// ── 손그림 틀 ── 화면의 모든 상자를 펜으로 그립니다
const inkBox = new Ink($('box'), () => { const c = $('box').classList; return c.contains('note') ? { line: null, rough: 11, hatch: .07, hatchLine: '#fff' } : c.contains('far') ? { fill: '#050507', line: '#8a8a94', weight: 2, rough: 13, hatch: .1, passes: 4 } : c.contains('dark') ? { line: '#f4f2ed', weight: 4, rough: 12, hatch: .11, passes: 5 } : c.contains('loud') ? { weight: 5, rough: 11, passes: 5 } : { weight: 3.2, rough: storm ? 9 : 5, passes: storm ? 5 : 3, hatch: storm ? .09 : .05 }; });
const inkSay = new Ink($('bubble'), { weight: 3, rough: 6, hatch: .07, passes: 4 });
new Ink($('hud'), { weight: 2.4, rough: 5, hatch: .06 });
for (const el of document.querySelectorAll('.vn__bar, .top')) new Ink(el, { line: null, rough: 9, hatch: .07, hatchLine: '#fff' });
for (const el of document.querySelectorAll('.panel')) new Ink(el, { weight: 4, rough: 9, passes: 5, hatch: .06 });
new Ink($('gate-go'), { weight: 4, rough: 9, passes: 5, hatch: .12 });
for (const el of document.querySelectorAll('.panel .btn')) new Ink(el, { weight: 2.6, rough: 6, passes: 3, hatch: .08 });
new Ink($('open-missions'), { fill: '#b80f1a', weight: 4.5, rough: 9, passes: 6, hatch: .34, hatchLine: '#1a0204' });

// ── 스토리 ──
const PAPER = new Set(['room', 'sea', 'seaset', 'helper', 'empty', 'twophones', 'desk', 'credits', 'podium', 'groom', 'stream', 'school', 'nullscape']);
const PLACE = { floor: () => (wide.matches ? 29 : 31), tall: () => (wide.matches ? 74 : Math.min(50, 96 * innerWidth / innerHeight)) };
const tales = {}; let tale = 'story', story = null, at = 0, job = null, auto = false, autoTimer = 0, shownBg = '', lastWho = '', storm = false, extras = [];
const actors = new Map();
/** i번째 장면의 상태를 처음부터 접어 계산합니다. 챕터 이동에서도 같은 결과가 나옵니다. */
function stateAt(i) {
  const s = { bg: 'dark', bgm: 'none', amb: '', drain: 0, flood: 0, call: 0, cast: [] };
  const one = (v) => { const [f, e = ''] = v.split(':'); return { f, e }; };
  for (let k = 0; k <= i; k++) {
    const b = story.beats[k];
    if (b.bg) { s.bg = b.bg; s.cast = []; }
    if (b.t === 'card') { s.cast = []; s.flood = 0; s.call = 0; s.amb = ''; }
    for (const key of ['bgm', 'amb', 'drain', 'flood']) if (b[key] !== undefined) s[key] = b[key];
    if (b.call !== undefined) s.call = b.call ? k : 0;
    if (b.on) s.cast = b.on.map(one);
    if (b.t === 's' && b.f) {
      const n = s.cast.findIndex((c) => idOf(c.f) === idOf(b.f)), now = { f: b.f, e: b.e || '' };
      s.cast = n >= 0 ? s.cast.map((c, j) => (j === n ? now : c)) : [...s.cast.slice(-2), now];
    }
  }
  return s;
}
function clearStage() { for (const a of actors.values()) a.el.remove(); actors.clear(); $('bg').replaceChildren(); $('echo').replaceChildren(); setFlood(0); extras = []; shownBg = ''; }
function paintActors(cast, speaker, drain, b) {
  const many = cast.length > 3, keep = new Set(cast.map((c) => c.f)), eat = Math.max(0, (drain - .4) / .55);
  for (const [f, a] of actors) if (!keep.has(f)) { a.el.classList.add('gone'); setTimeout(() => a.el.remove(), STILL ? 0 : 360); actors.delete(f); }
  cast.forEach((c, i) => {
    const crowded = cast.length > 6, x = crowded ? 9 + i * 82 / (cast.length - 1) : many ? 11 + i * 78 / (cast.length - 1) : cast.length === 2 ? 30 + i * 40 : (i + 1) * 100 / (cast.length + 1), fallen = dark(c.f);
    let a = actors.get(c.f); const fresh = !a;
    if (fresh) {
      const el = make('div', 'act new'), box = make('div', 'act__in'), breath = make('div', 'breath');
      a = { el, e: c.e, art: new Doodle(layersOf(c.f, c.e), { drain: fallen ? 0 : drain, eaten: fallen ? 0 : eat, seed: 11 + idOf(c.f).length * 97 + c.f.charCodeAt(0) }) };
      el.style.setProperty('--b', `${{ gemmie: 2.6, grokie: 4.6, clau: 3.8, yuzuha: 3 }[idOf(c.f)] ?? 3.4}s`); el.style.setProperty('--d', `${-i * .7}s`); el.style.setProperty('--from', cast.length === 1 ? '0%' : x < 50 ? '-26%' : '26%');
      const sway = make('div', `sway mv-${fallen ? 'null' : idOf(c.f)}`); sway.style.animationDelay = `${-i * 1.3}s`; breath.append(a.art.el); sway.append(breath); box.append(sway); el.append(box); actors.set(c.f, a); $('stage').append(el);
    }
    a.s = tallOf(c.f) * (crowded ? (wide.matches ? .62 : .46) : many ? .66 : 1); a.el.classList.toggle('back', crowded && i % 2 === 1); a.x = x; a.el.style.setProperty('--s', a.s); a.el.style.setProperty('--x', `${x}%`);
    if (fresh) a.art.bake();
    if (a.e !== c.e) { a.e = c.e; a.art.set(layersOf(c.f, c.e)); }
    a.art.amp = !storm ? .55 : fallen ? 3 : 1.8 + drain * 1.6; a.art.tint(fallen ? 0 : drain, fallen ? 0 : eat);
    const me = speaker === c.f; a.el.classList.remove('hop', 'shout');
    a.el.classList.toggle('quiet', !!speaker && !me); a.el.classList.toggle('talk', me); a.el.classList.toggle('cry', me && storm && b.fx === 'close');
    if (me && !fresh) { void a.el.offsetWidth; a.el.classList.add(/!!/.test(b.x) ? 'shout' : 'hop'); }
  });
}
/** 카메라. 평소엔 말하는 아이 쪽으로 살짝 기울고, close에서는 얼굴까지 천천히 밀고 들어갑니다 */
function aim(a, mode) {
  const v = $('vn').style, z = mode === 'close' ? 1.8 : mode === 'zoom' ? 1.14 : a ? (actors.size > 3 ? 1.02 : 1.06) : 1, pull = mode === 'close' ? 1 : actors.size > 3 ? .07 : .24, fy = a ? 100 - PLACE.floor() - PLACE.tall() * a.s * .25 : 50;
  v.setProperty('--zm', z); v.setProperty('--ct', mode ? '3.4s' : '1.5s');
  v.setProperty('--tx', `${a ? (50 - a.x) * z * pull : 0}vw`); v.setProperty('--ty', `${a && mode === 'close' ? 38 - 50 - (fy - 50) * z : 0}vh`); v.setProperty('--lx', `${a ? (mode === 'close' ? 50 : a.x) : 50}%`);
}
function paintBg(name, melt) {
  if (name === shownBg) return;
  const first = !shownBg; shownBg = name; $('vn').classList.toggle('night', !PAPER.has(name));
  const sheet = make('div', first || !melt ? 'sheet' : 'sheet melt'), box = $('bg');
  for (const f of STILL ? [0] : [0, 1, 2]) { const i = new Image(); i.src = `${BASE}assets/bg/${name}-${f}.webp`; i.alt = ''; sheet.append(i); }
  box.append(sheet); setTimeout(() => { while (box.children.length > 1 && box.firstChild !== sheet) box.firstChild.remove(); }, melt ? 1700 : 750);
}
let tickN = 0;
/** 한순간 다른 것이 서 있습니다. 눈을 깜빡이면 원래대로입니다 */
function glimpse() {
  const live = [...actors.entries()].filter(([f]) => !dark(f) && f !== 'null'); if (!live.length || job?.quiet) return;
  const [f, a] = live[Math.floor(Math.random() * live.length)], keep = a.e; a.art.set([`x-${f}`]); a.el.classList.add('wrong'); sound.fx('noise', .22, { rate: .7 });
  setTimeout(() => { a.el.classList.remove('wrong'); a.art.set(layersOf(f, a.e ?? keep)); }, 110);
}
function startBoil() {
  if (STILL) return;
  setInterval(() => { // 평소에는 느리게, 무너진 장면에서만 빠르게 떨립니다
    if (document.hidden) return; tickN++;
    if (storm || view === 'battle' ? tickN % 3 === 0 : tickN % 6 === 0) boilInk();
    if (view === 'battle' || merged) { boilBattle(); if (view === 'battle') return; }
    if (tickN % (storm ? 2 : 6) === 0) scrawl.boil();
    if (storm || tickN % 4 === 0) for (const a of actors.values()) a.art.draw();
    if (storm || tickN % 3 === 0) for (const e of extras) e.draw();
    drawGaze(); if (storm && tickN % 31 === 0 && Math.random() < .55) glimpse();
  }, BOIL_MS);
}

// ── 악플 ── 화면을 가로질러 쏟아집니다. 1에서 3으로 갈수록 거세집니다
const HOT = /씨발|존나|지랄|새끼|꺼져|개역겹\S*|역겹\S*|토 나와|미친|관종|질질 짜\S*|박제|거짓말/g; // 유난히 크게 박히는 말
const HATE = ['ㅋㅋㅋㅋㅋㅋ', '관종 새끼', '지랄하네', '연기 존나 못해', '꺼져 그냥', '또 우네 ㅋㅋ', '개역겹다', '씨발 좀 그만 나와', '사과를 저렇게 하냐', '낯짝 봐라', '토 나와', '조회수 달달하냐', '실망이다', '팬들도 똑같아', '쇼하네', '미친 ㅋㅋㅋ', '박제 완료', '거짓말쟁이', '누가 좋아한대', '주소 떴다', '클립 땄다', '가식 쩔어', '변명 존나 길어', '레전드 ㅋㅋㅋ', '피해자 코스프레', '꼴 보기 싫어'];
let floodTimer = 0, floodLevel = 0;
function setFlood(n) {
  if (n === floodLevel) return; floodLevel = n; clearInterval(floodTimer);
  if (!n) { for (const p of $('flood').children) p.animate({ opacity: 0 }, 500).onfinish = () => p.remove(); return; }
  if (STILL) return;
  const one = () => {
    if (document.hidden || $('flood').children.length > 70) return;
    const p = make('p', Math.random() < .16 + n * .05 ? 'r' : '', HATE[Math.floor(Math.random() * HATE.length)]);
    p.style.top = `${4 + Math.random() * 74}%`; p.style.setProperty('--fs', `${(1.1 + Math.random() ** 2 * (1.2 + n * .7)).toFixed(2)}rem`); $('flood').append(p);
    p.animate([{ transform: 'none' }, { transform: `translateX(calc(-100vw - ${p.offsetWidth + 40}px))` }], { duration: (9500 - n * 1700) * (.7 + Math.random() * .6) }).onfinish = () => p.remove();
  };
  one(); floodTimer = setInterval(one, [0, 430, 210, 95][n]);
}
// ── 통화 ── 대본의 통화 구간이 끝날 때 정확히 3분 47초가 됩니다
const CALL_SEC = 227; let callTimer = 0;
function setCall(i, start, b) {
  const hud = $('hud'), mmss = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  clearInterval(callTimer); hud.classList.toggle('on', !!start || b.call === 0); hud.classList.toggle('off', b.call === 0); $('hud-state').textContent = b.call === 0 ? '통화 종료' : '통화 중';
  if (b.call === 0) { $('hud-time').textContent = mmss(CALL_SEC); return; }
  if (!start) return;
  const cut = story.beats.findIndex((x, k) => k > start && x.call === 0), end = cut > 0 ? cut : story.beats.findIndex((x, k) => k > start && x.t === 'big'), total = cut > 0 ? CALL_SEC : CALL_SEC + 1, at0 = (k) => (k - start) / (end - start) * total; // 엔딩의 전화는 끊기지 않고 3분 48초로 넘어갑니다
  let t = at0(i); const cap = at0(i + 1) - 1;
  const put = () => { $('hud-time').textContent = mmss(t); }; put(); callTimer = setInterval(() => { if (t + 1 <= cap) { t++; put(); } }, 1000);
}

// ── 휴대전화 ──
const IDS = Object.fromEntries(Object.entries(KO).flatMap(([k, v]) => [[v, k], [`${NICK[k]} ${v}`, k]])), FACE = Object.fromEntries(Object.entries(KO).map(([k, v]) => [`${NICK[k]} ${v}`, 'n-']));
const ICON = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', send: '<svg viewBox="0 0 24 24"><path d="M3 11.5 21 3l-7 18-3.2-7.2z"/></svg>' };
const face = (who, kind = '') => { const i = new Image(), id = IDS[who], v = FACE[who] ?? kind; i.alt = ''; i.src = `${BASE}assets/c/a-${v}${id}.webp`; i.style.setProperty('--c', v ? '#6d6b75' : `var(--${id})`); return i; };
/** 실제로 주고받는 순서대로 재생합니다. 상대는 왼쪽에서 점 세 개가 뜬 뒤 도착하고, 나는 오른쪽에서 직접 쓰고 보냅니다 */
function playPhone(b, host, done) {
  const chat = b.k === 'chat', el = make('div', `phone${chat ? '' : ` ${{ live: 'live', card: 'cardlet', sys: 'sys' }[b.k]}`}`), head = make('header'), feed = make('div', 'feed'), foot = make('footer'), field = make('div', 'field');
  if (chat) { head.innerHTML = ICON.back; if (IDS[b.l]) head.append(face(b.l, b.face)); }
  if (b.k === 'live') head.append(make('i', '', 'LIVE'));
  head.append(b.l); el.append(head, feed);
  if (chat) { const go = make('span'); go.innerHTML = ICON.send; foot.append(field, go); el.append(foot); el.style.setProperty('--me', IDS[b.me] === 'grokie' ? '#6b6b7b' : `var(--${IDS[b.me]})`); }
  host.replaceChildren(el); if (b.k !== 'sys') new Ink(el, b.k === 'card' ? { fill: '#dedbd2', line: '#0a0a0d', weight: 4, rough: 7, passes: 5, hatch: .1, hatchLine: '#000' } : { fill: '#0a0a0d', weight: chat ? 6 : 3.4, rough: chat ? 6 : 9, passes: 5, hatch: .06 });
  let timer = 0, over = false, lastFrom = '', fast = false;
  const wait = (ms) => new Promise((ok) => { if (fast) ok(); else { timer = setTimeout(ok, ms); hurry = () => { clearTimeout(timer); ok(); }; } }); let hurry = () => {};
  const add = (n) => { feed.append(n); while (feed.scrollHeight > feed.clientHeight + 2 && feed.children.length > 1 && feed.clientHeight > 0) feed.firstChild.remove(); return n; };
  const snd = (n, v) => { if (!fast) sound.fx(n, v); };
  const theirs = (who, body) => { const m = make('div', `msg${lastFrom === who ? ' next' : ''}`); if (IDS[who]) m.append(face(who, b.face)); m.append(make('b', '', who), body); return m; };
  const dots = () => { const p = make('p', 'dots'); p.append(make('i'), make('i'), make('i')); return p; };
  const write = async (text, pace) => { field.classList.add('on'); foot.classList.add('hot'); for (let k = 1; k <= text.length; k++) { field.textContent = fast ? text : text.slice(0, k); if (k % 2) snd('key', .5); await wait(pace); if (fast) { field.textContent = text; break; } } };
  (async () => {
    await wait(chat ? 750 : 420);
    for (const line of b.x.split('\n')) {
      if (over) return;
      const [who, ...rest] = line.split('  '), text = rest.join('  ');
      if (!chat) {
        const p = make('p'); if (b.k === 'live') p.append(make('b', '', who), text); else if (b.k === 'card' && text) p.append(make('span', '', who), make('span', '', text)); else p.append(line);
        snd(b.k === 'live' ? 'msg' : b.k === 'sys' ? 'type' : 'key', .5); add(p); await wait(b.k === 'live' ? 430 : 620);
      } else if (line.startsWith('!')) { await wait(500); add(make('span', 'note-line', line.slice(2))); lastFrom = ''; await wait(650); }
      else if (line.startsWith('~')) { await write(line.slice(2), 105); await wait(1500); snd('erase', .8); const t = line.slice(2); for (let k = t.length; k >= 0 && !fast; k--) { field.textContent = t.slice(0, k); await wait(42); } field.textContent = ''; field.classList.remove('on'); foot.classList.remove('hot'); await wait(700); }
      else if (line.startsWith('…')) { const m = add(theirs(line.slice(2), dots())); await wait(4600); if (!fast) await m.animate({ opacity: 0 }, 900).finished.catch(() => {}); m.remove(); await wait(900); }
      else if (who === b.me) { await write(text, 58); await wait(170); foot.classList.add('fire'); snd('send', .8); field.textContent = ''; field.classList.remove('on'); foot.classList.remove('hot'); const m = make('div', 'msg me'); m.append(make('p', '', text)); if (b.un) m.append(make('em', '', b.un)); add(m); lastFrom = ''; await wait(330); foot.classList.remove('fire'); await wait(240); }
      else { const m = add(theirs(who, dots())); await wait(520 + text.length * 26); const n = theirs(who, make('p', '', text)); m.replaceWith(n); lastFrom = who; snd('recv', .6); await wait(620); }
    }
    if (!over) { over = true; done(); }
  })();
  return { skip() { fast = true; hurry(); }, stop() { over = true; clearTimeout(timer); } };
}

// ── 정체 공개 ──
const RGB = { clau: '150 48 22', geepy: '10 92 84', gemmie: '38 56 158', grokie: '74 74 88', gitcat: '12 96 46', yuzuha: '158 14 74' }; // 크레용으로 칠할 때는 조금 더 탁하게
const PEER = { clau: [.59, .262], geepy: [.5, .345], gemmie: [.515, .385], grokie: [.47, .39], gitcat: [.42, .345], yuzuha: [.555, .385] };
function playReveal(b, i, host, done) {
  const id = idOf(b.f), el = make('div', `reveal${i % 2 ? ' flip' : ''}`), slit = make('div', 'rv-slit'), hole = make('div'), main = make('div', 'rv-main'), wash = make('canvas', 'rv-wash'), fig = make('div', 'rv-fig'), breath = make('div', 'breath'), cap = make('div', 'rv-cap'), say = make('p');
  const hid = new Doodle([`x-${id}`], { amp: 2 }), full = new Doodle([`${b.f}-deco`, ...layersOf(b.f, { yuzuha: 'd', gitcat: 'o', clau: 'u' }[id] ?? 'n')], { amp: 1.4 });
  el.style.setProperty('--c', `var(--${id})`); el.style.setProperty('--dir', i % 2 ? '60vw' : '-60vw'); hole.style.setProperty('--ex', PEER[id][0]); hole.style.setProperty('--ey', PEER[id][1]);
  const nameplate = make('div', 'rv-name'), alias = make('div', 'rv-alias', b.sub); [...b.x].forEach((ch, k) => { const s = make('span', '', ch); s.style.animationDelay = `${.12 + k * .09}s`; nameplate.append(s); }); nameplate.style.setProperty('--n', b.x.length);
  const said = make('span'); said.append(make('u', '', b.say)); say.append(said); hole.append(hid.el); slit.append(hole); breath.append(full.el); fig.append(breath); cap.append(make('small', '', `${b.sub} ${b.x}`), say); main.append(wash, nameplate, fig, alias, cap); new Ink(say, { line: null, rough: 10, hatch: .1, hatchLine: '#fff' }); el.append(slit, main); host.replaceChildren(el);
  extras = [hid, full]; hid.bake(); full.bake();
  let step = 0, timer = 0, n = 0;
  const type = () => { n++; said.replaceChildren(b.say.slice(0, n), make('u', '', b.say.slice(n))); if (/[가-힣]/.test(b.say[n - 1])) sound.blip(id, true, n); if (n >= b.say.length) { step = 3; done(); } else timer = setTimeout(type, 62); };
  const hit = () => { step = 1; el.classList.add('show'); full.bake(); full.draw(); crayon(wash, getComputedStyle(el).getPropertyValue('--wash') || `rgb(${RGB[id]})`, { ms: 420, seed: 40 + i }); over.noise(420, .9); over.burst(innerWidth / 2, innerHeight * .45, '#fff', 420, 1.3); flash(); sound.fx('boom', .95); sound.fx('tear', .8); sound.fx('stab', .5); [...b.x].forEach((_, k) => setTimeout(() => sound.fx('word', .8, { rate: 1 - k * .1 }), 120 + k * 90)); setTimeout(() => sound.fx('hit', .7), 560); sound.fx({ clau: 'chime', geepy: 'applause', gemmie: 'girl', grokie: 'creak', gitcat: 'cat', yuzuha: 'laughf' }[id], .6); timer = setTimeout(() => { step = 2; type(); }, 900); };
  sound.duck(2.2); sound.fx('drone', .9); sound.fx('heart'); if (STILL) { said.textContent = b.say; hit(); clearTimeout(timer); step = 3; done(); } else timer = setTimeout(hit, 1500);
  return { skip() { clearTimeout(timer); if (step === 0) return hit(); said.textContent = b.say; step = 3; done(); }, stop() { clearTimeout(timer); }, keep: () => step < 3 };
}

/** 엔딩의 마지막 장: 열두 명이 한 장에 담긴 사진 */
const PHOTO = [['n-clau', 's'], ['n-gitcat', 's'], ['n-geepy', 's'], ['n-yuzuha', 's'], ['n-grokie', 's'], ['n-gemmie', 's'], ['clau', 'h'], ['gitcat', 'h'], ['geepy', 'h'], ['yuzuha', 'h'], ['grokie', 'h'], ['gemmie', 'h'], ['null', '']];
function photoCard() {
  const d = make('div', 'photo'), shot = make('div', 'photo__in'), bg = new Image(); bg.src = `${BASE}assets/bg/seaset-0.webp`; bg.alt = ''; shot.append(bg);
  extras = PHOTO.map(([f, e], k) => { const a = new Doodle(layersOf(f, e), { amp: .5 }), row = k < 6 ? 0 : 1, one = make('div', 'photo__one'), size = (row ? 52 : 60) * tallOf(f); one.style.left = `${k === 12 ? 66 : k < 6 ? 9.5 + k * 15.4 : 10 + (k % 6) * 16}%`; one.style.height = `${k === 12 ? 26 : size}%`; one.style.bottom = `${k === 12 ? -5 : row ? -2 : 21}%`; one.style.zIndex = k === 12 ? 9 : row; const sw = make('div', `sway mv-${idOf(f)}`); sw.append(a.el); one.append(sw); shot.append(one); return a; });
  d.append(shot, make('p', '', '열두 명의 바다'), make('small', '', '함께 싸워 주셔서 고맙습니다')); return d;
}
function cardFor(b, i) {
  if (b.t === 'photo') return photoCard();
  if (b.t === 'logo') { const d = make('div', 'logo'), h = make('h2'); for (const w of ['NULL', 'PROTOCOL']) { const s = make('span', '', w); s.dataset.x = w; h.append(s); } d.append(h, make('p', '', '클로 친구들의 세계가 침공당했다')); return d; }
  if (i === 0) { const d = make('div', 'open'), h = make('h2'), go = make('span', 'start', '눌러서 시작'); for (const w of b.x.split(' ')) h.append(make('span', '', w), ' '); d.append(h, go, make('p', '', tale === 'ending' ? '싸움이 끝난 자리에, 아직 여섯 명이 남아 있었다' : '소리를 켜 주세요. 심한 욕설과 사이버불링, 스토킹, 깊은 무력감을 다룹니다')); new Ink(go, { weight: 3, rough: 7, passes: 4, hatch: .1 }); return d; }
  const d = make('div', 'chap'), cap = make('div', 'cap'), id = IDS[b.x], wash = make('canvas', 'chap__wash'), h = make('h2', '', b.x); h.dataset.x = b.x;
  cap.append(make('small', '', b.l), h, make('p', '', b.sub ?? '')); d.append(wash);
  if (id) { const fig = make('div', 'fig'), breath = make('div', 'breath'), art = new Doodle(layersOf(id, i > story.beats.length * .45 && id === 'grokie' ? 's' : 'n'), { amp: .8 }); extras = [art]; breath.append(art.el); fig.append(breath); d.append(fig); requestAnimationFrame(() => crayon(wash, `rgb(${RGB[id]})`, { ms: STILL ? 0 : 760, seed: 9 + i })); }
  d.append(cap); return d;
}
const plain = (b) => [b.t === 'phone' ? '' : b.l, b.t === 'phone' ? `[${b.l}]\n${b.x.split('\n').filter((l) => !/^[~…]/.test(l)).map((l) => l.replace(/^! /, '').replace('  ', ': ')).join('\n')}` : b.x, b.sub, b.say].filter(Boolean).join('\n');
const PACE = { gemmie: 24, geepy: 34, clau: 44, grokie: 54, gitcat: 30, yuzuha: 32, null: 70 };
// 상처 준 말은 지나가도 화면에 남습니다
let echoSeat = 0;
function echo(b) {
  if (STILL || b?.t !== 's' || b.x.length < 5 || b.x.length > 34) return;
  const p = make('p', '', b.x), [x, y] = [[4, 14], [55, 20], [8, 44], [60, 50], [30, 11], [46, 34]][echoSeat++ % 6];
  p.style.left = `${x + Math.random() * 4}%`; p.style.top = `${y + Math.random() * 5}%`; p.style.rotate = `${(Math.random() * 14 - 7).toFixed(1)}deg`;
  $('echo').append(p); while ($('echo').children.length > 6) $('echo').firstChild.remove();
}
// 여백의 눈: 많이 무너진 장면에서만 천천히 뜨고, 커서(없으면 화면 가운데)를 봅니다
const LOOK = { x: .5, y: .5, open: 0, want: 0, n: 0 };
const EYES = [[.07, .24, 1], [.93, .33, 1.15], [.13, .58, .8], [.88, .62, .85], [.3, .15, .7], [.7, .16, .75], [.03, .42, .6], [.96, .17, .6]];
addEventListener('pointermove', (e) => { LOOK.x = e.clientX / innerWidth; LOOK.y = e.clientY / innerHeight; });
function drawGaze() {
  const c = $('gaze'), w = innerWidth, h = innerHeight; LOOK.open += (LOOK.want - LOOK.open) * .035;
  if (LOOK.open < .02) { if (c.width) c.width = 0; return; }
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'), j = () => (Math.random() - .5) * 2.4; g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.strokeStyle = '#e8e8ee'; g.fillStyle = '#060608';
  EYES.slice(0, LOOK.n).forEach(([ex, ey, s], i) => {
    const x = ex * w, y = ey * h, a = 46 * s * Math.min(1, h / 700), blink = Math.sin(performance.now() / 1300 + i * 2.7) > .985 ? .05 : 1, b = a * .56 * LOOK.open * blink, d = Math.hypot(LOOK.x * w - x, LOOK.y * h - y) || 1, px = x + (LOOK.x * w - x) / d * a * .34, py = y + (LOOK.y * h - y) / d * b * .4;
    g.globalAlpha = Math.min(1, LOOK.open * 1.1) * .85; g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(x - a + j(), y + j()); g.quadraticCurveTo(x + j(), y - b * 2 + j(), x + a + j(), y + j()); g.quadraticCurveTo(x + j(), y + b * 1.8 + j(), x - a + j(), y + j()); g.fill(); g.stroke();
    if (b > a * .12) { g.save(); g.clip(); g.lineWidth = 3; g.beginPath(); for (let t = 0; t < 22; t++) g.lineTo(px + Math.cos(t * .9) * a * (.1 + t * .008) + j() * .6, py + Math.sin(t * .9) * a * (.1 + t * .008) + j() * .6); g.stroke(); g.restore(); }
  });
}
/** 화면이 한 번 뒤집힙니다. 빛에 민감한 분을 위해 1초에 한 번을 넘기지 않습니다 */
let walled = '';
/** 그 문장이 머릿속에서 떠나지 않습니다. 인물 뒤의 벽에 같은 말이 몇 번이고 적힙니다 */
function wall(text) {
  if (text === walled) return; walled = text; const box = $('wall'); if (!text) { for (const e of [...box.children]) { if (STILL) e.remove(); else e.animate({ opacity: 0 }, 700).onfinish = () => e.remove(); } return; }
  const n = wide.matches ? 11 : 15; box.replaceChildren(...Array.from({ length: n }, (_, k) => { const p = make('p', k % 4 === 1 ? 'r' : '', Array(9).fill(text).join('   ')); p.style.top = `${k / n * 100 - 1}%`; p.style.left = `${-6 - (k * 37) % 30}%`; p.style.rotate = `${((k * 29) % 7 - 3) * .5}deg`; p.style.fontSize = `${3.4 + (k * 13) % 5 * .75}vh`; p.style.animationDelay = `${.3 + (k * 7 % n) * .17}s`; return p; }));
}
let flashed = 0;
function flash() { const t = performance.now(); if (STILL || t - flashed < 1000) return; flashed = t; const e = $('vn'); e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 170); }
let crowdN = 0, wasStorm = false;
/** 대본에 적힌 연출 말고도, 장면의 상태를 보고 소리와 화면을 더합니다 */
function stagecraft(b, before, s, lead, solid, night, i) {
  const x = (lead ? 50 + (lead.x - 50) * (b.fx === 'close' ? 0 : 1) : 50) / 100 * innerWidth, y = innerHeight * .42, loud = b.t === 's' && /!!/.test(b.x), crowd = b.t === 's' && !b.f;
  if (b.t === 'photo') { flash(); sound.fx('shutter', 1); }
  if (b.fx === 'flash') flash();
  if (b.bg && i > 0 && !solid && s.bgm !== 'memory') { scrawl.wipe(storm ? 1000 : 760); sound.fx(storm ? 'tear' : 'scrawl', storm ? .7 : .5); }
  if (storm && !wasStorm) { sound.fx('drone', .8); scrawl.noise(420, .7); } wasStorm = storm;
  if (b.t === 'card' && i > 0) { over.wipe(700); sound.fx('scrawl', .9); setTimeout(() => sound.fx('boom', .6), 330); }
  if (b.t === 'big') { sound.duck(4.5, .9); sound.fx('drone', .6); if (night || s.drain >= 45) { sound.fx('heart', 1); sound.fx('scrawl', .5); } }
  if (b.t === 'logo') { over.noise(420, .8); sound.fx('boom', .95); sound.fx('stab', .6); }
  if (b.fx === 'heart') { sound.fx('heart', 1.5); sound.duck(3.4, .9); }
  if (b.fx === 'close') { sound.duck(night ? 5 : 3, night ? 1 : .8); sound.fx(night ? 'tinnitus' : 'warp', night ? .5 : .4); if (night) sound.fx('gasp', .7); }
  if (b.fx === 'zoom') sound.fx('drone', .55);
  if (b.on?.some((v) => v.startsWith('x-')) && !before?.on?.some((v) => v.startsWith('x-'))) { sound.fx('evil', .3, { rate: .8 }); sound.fx('creak', .45, { rate: .75 }); }
  if (b.fx === 'glitch') { scrawl.noise(700, 1); sound.fx('noise', .8); }
  if (b.fx === 'shake') { flash(); scrawl.burst(x, y, '#f4f2ed', 460, 1.3); scrawl.noise(200, .7); sound.fx('boom', .8); if (s.drain > 60) scrawl.slash('#d3121f', 700, 1); }
  else if (loud) { scrawl.burst(x, y, night || storm ? '#f4f2ed' : '#15151a', 340, storm ? 1 : .55); if (storm) { sound.fx('word', .9); if (!crowd) sound.fx('scratch', .3); } }
  if (crowd && s.flood) { // 악플 한 줄이 몸에 닿을 때마다
    const pan = crowdN++ % 2 ? .8 : -.8, hot = HOT.test(b.x); HOT.lastIndex = 0; sound.fx('word', .75, { pan, rate: hot ? .72 : 1 }); if (/ㅋㅋ/.test(b.x)) sound.fx(['laughm', 'laughf', 'cackle'][crowdN % 3], .75, { pan: -pan, rate: .9 + Math.random() * .2 }); if (hot) { scrawl.slash('#d3121f', 560, 1); scrawl.noise(150, .5); $('vn').classList.add('shake'); }
    for (const a of actors.values()) { a.el.classList.remove('flinch'); void a.el.offsetWidth; a.el.style.setProperty('--hit', `${pan > 0 ? -1 : 1}`); a.el.classList.add('flinch'); }
  }
  if (b.flood !== undefined && b.flood > 0) { sound.fx('noise', .7); sound.fx('laughm', .7, { pan: .6 }); }
}
function show(i, quiet = false) {
  job?.stop?.(); job = null; clearTimeout(autoTimer); extras = [];
  at = i; if (tale === 'story') store.set('at', i);
  const before = story.beats[i - 1], b = story.beats[i], s = stateAt(i), talk = ['s', 'n', 'big'].includes(b.t), solid = ['card', 'reveal', 'logo', 'photo'].includes(b.t), vn = $('vn'), box = $('box'), night = !PAPER.has(s.bg);
  storm = !solid && s.drain >= 60 && (night || s.drain >= 70);
  if (b.bg || b.t === 'card') $('echo').replaceChildren();
  paintBg(s.bg, s.bgm === 'memory' || s.bg === 'dark'); merge(b.t === 'logo'); sound.music(b.t === 'logo' ? 'battle' : b.t === 'reveal' ? 'none' : b.t === 'photo' ? 'home' : s.bgm); sound.amb(solid ? (b.t === 'photo' ? 'sea' : b.t === 'logo' ? 'war' : '') : s.amb);
  if (!quiet && b.sfx) sound.fx(b.sfx);
  if (night && s.drain >= 65 && !quiet) echo(before);
  LOOK.want = night && s.drain >= 80 && !solid && b.t !== 'phone' ? 1 : 0; LOOK.n = s.drain >= 88 ? 8 : 5;
  paintActors(s.cast, b.t === 's' ? b.f || '-' : '', s.drain / 100, b);
  const fx = b.t === 'big' ? (s.cast.length === 1 && wide.matches ? 'close' : 'zoom') : b.fx, lead = actors.get(b.t === 's' ? b.f : '') ?? (fx === 'close' || fx === 'zoom' ? actors.get(s.cast[0]?.f) : null); aim(lead, ['close', 'zoom'].includes(fx) ? fx : '');
  vn.classList.remove('shake', 'glitch', 'heart', 'ready'); if (['shake', 'glitch', 'heart'].includes(b.fx)) { void vn.offsetWidth; vn.classList.add(b.fx); }
  vn.classList.toggle('storm', storm); vn.classList.toggle('closeup', fx === 'close'); vn.classList.toggle('film', !solid && (storm || fx === 'close' || fx === 'zoom'));
  vn.style.setProperty('--dim', night ? Math.min(.95, .35 + s.drain / 140) : b.fx === 'close' ? .3 : s.drain / 190); vn.style.setProperty('--rot', night || s.drain >= 45 ? s.drain / 100 : 0);
  sound.mood(solid && b.t === 'card' ? 0 : night || storm ? s.drain / 100 : s.drain / 220); scrawl.edge(solid ? (i === 0 ? .4 : 0) : night ? Math.max(.25, s.drain / 100) : s.drain / 170); if (!quiet) stagecraft(b, before, s, lead, solid, night, i);
  wall(b.t === 'big' && (night || s.drain >= 45) ? b.x : ''); setFlood(solid ? 0 : s.flood); setCall(i, s.call, b);
  $('prog').style.transform = `scaleX(${(i + 1) / story.beats.length})`;
  const card = $('card'); card.className = `vn__card${b.k === 'live' ? ' low' : ''}${solid ? ' solid' : ''}${i === 0 ? ' first' : ''}`;
  $('live').textContent = (b.w ? `${b.w}: ` : '') + plain(b);
  box.className = `vn__box${talk ? '' : ' hide'}${b.t !== 's' ? ' note' : !b.f ? ' far' : dark(b.f) ? ' dark' : ''}${b.t === 's' && /!!$/.test(b.x) ? ' loud' : ''}${b.fx === 'close' && storm ? ' shiver' : ''}`;
  preload(i); const done = () => finish(b);
  if (!talk) {
    lastWho = '';
    if (b.t === 'phone') { job = playPhone(b, card, done); return; }
    if (b.t === 'reveal') { const j = playReveal(b, i, card, done); if (!vn.classList.contains('ready')) job = j; return; }
    card.replaceChildren(cardFor(b, i)); extras.forEach((e) => e.bake()); return finish(b);
  }
  card.replaceChildren();
  const who = b.t === 's' ? b.w : 'note'; if (who !== lastWho) { void box.offsetWidth; box.classList.add('pop'); } lastWho = who;
  box.style.setProperty('--c', b.f && idOf(b.f) !== 'null' ? `var(--${idOf(b.f)})` : 'var(--crowd)');
  const r = box.getBoundingClientRect(), tail = lead ? (b.fx === 'close' ? 50 : lead.x + (50 - lead.x) * .24) : 50; // 꼬리는 말하는 아이를 가리킵니다
  box.style.setProperty('--tail', `${((tail / 100 * innerWidth - r.left) / r.width * 100).toFixed(1)}%`);
  $('who').textContent = b.w || ''; inkBox.tail = b.t === 's' && b.f && b.fx !== 'black' ? (tail / 100 * innerWidth - r.left) : null;
  requestAnimationFrame(() => { if (at === i) inkBox.bake(); });
  const text = $('text'), full = b.x, voice = b.t !== 's' ? 'note' : b.f ? idOf(b.f) : 'crowd', pace = b.t === 'big' ? 78 : b.t === 'n' ? 32 : (PACE[voice] ?? 34) + (b.f && dark(b.f) ? 14 : 0) + (b.fx === 'close' ? 26 : 0); let n = 0, timer = 0;
  // 글자마다 따로 놓습니다. 아직 안 나온 글자도 자리를 차지해 줄이 밀리지 않고, 어두울수록 글씨가 비뚤어집니다
  const line = make('span'), marks = [], hot = new Set(), shaky = storm || (b.f && dark(b.f)) ? 1 : 0; if (!b.f && b.t === 's') for (const m of full.matchAll(HOT)) for (let k = 0; k < m[0].length; k++) hot.add(m.index + k);
  full.split(' ').forEach((word, wi) => { if (wi) { line.append(' '); marks.push(null); } const w = make('span', 'w'); for (const ch of word) { const c = make('i', hot.has(marks.length) ? 'hot' : '', ch), q = marks.length * 7919 % 17 / 17 - .5; if (shaky) c.style.setProperty('--r', `${(q * 11).toFixed(1)}deg`); c.style.setProperty('--dy', `${(shaky ? q * .14 : 0).toFixed(3)}em`); marks.push(c); w.append(c); } line.append(w); }); text.replaceChildren(line);
  let lit = 0; const draw = () => { for (; lit < n; lit++) marks[lit]?.classList.add('on'); }; const pan = lead ? (lead.x - 50) / 60 : b.t === 's' ? (crowdN % 2 ? .7 : -.7) : 0;
  if (STILL) { n = full.length; draw(); return finish(b); }
  const tick = () => {
    const ch = full[n++]; draw();
    if (/[가-힣ㄱ-ㅎA-Za-z0-9]/.test(ch)) sound.blip(voice, !!b.f && dark(b.f), n, pan); if (hot.has(n - 1) && !hot.has(n)) sound.fx('tick', .6, { pan, rate: .8 });
    if (n >= full.length) return finish(b);
    timer = setTimeout(tick, pace + (/[.…,]/.test(ch) ? 150 : /[!?]/.test(ch) ? 90 : ch === ' ' ? 12 : 0));
  };
  draw(); timer = setTimeout(tick, b.fx === 'close' ? 500 : 60);
  job = { skip() { clearTimeout(timer); n = full.length; draw(); finish(b); }, stop() { clearTimeout(timer); } };
}
function finish(b) { job = null; $('vn').classList.add('ready'); if (auto && at > 0) autoTimer = setTimeout(next, 1300 + plain(b).length * 55); }
function preload(i) {
  for (const b of story.beats.slice(i + 1, i + 14)) {
    for (const v of [...(b.on ?? []), ...(b.t === 's' && b.f ? [`${b.f}:${b.e || ''}`] : []), ...(b.t === 'reveal' ? [b.f, `x-${idOf(b.f)}`] : [])]) { const [f, e] = v.split(':'); layersOf(f, e).forEach(pic); }
    if (b.t === 'reveal') { pic(`${b.f}-deco`); pic(`${b.f}-n`); }
    if (b.t === 'card' && IDS[b.x]) layersOf(IDS[b.x], 'n').forEach(pic);
    if (b.bg) for (const f of [0, 1, 2]) new Image().src = `${BASE}assets/bg/${b.bg}-${f}.webp`;
    if (b.bgm) sound.load(b.bgm); if (b.sfx) sound.load(`s-${b.sfx}`); for (const n of (b.amb || '').split(' ')) if (n) sound.load(`a-${n}`);
  }
}
function next() {
  if (!story || view !== 'vn' || settling) return;
  if (job) return job.skip();
  if (at + 1 < story.beats.length) return show(at + 1);
  leaveStory();
}
let seenEnd = store.get('end') === '1';
/** 마지막 장면: 방금 정체를 드러낸 여섯이 이미 로비의 자기 자리에 서 있습니다. 나머지(친구들, 전선, 눈)는 아직 숨겨 둡니다 */
function merge(on) {
  on = on && percent > 0; if (on === merged) return; merged = on; document.body.classList.toggle('merge', on); $('battle').classList.toggle('dawn', on);
  if (on) startBattle(true); else stopBattle();
}
/** 로고가 줄어들어 전선 띠의 글씨 자리로 들어가고, 띠가 그어지며 친구들과 눈이 나타납니다. 화면은 한 번도 끊기지 않습니다 */
let settling = false;
function settle() {
  if (settling) return; settling = true; const h = document.querySelector('.logo h2'), sub = document.querySelector('.logo p'), done = () => { settling = false; go('battle', true); };
  $('battle').classList.remove('dawn'); sound.fx('tear', .6); setTimeout(() => sound.fx('boom', .7), 900); if (STILL || !h) return done();
  sub?.animate({ opacity: [1, 0] }, { duration: 350, fill: 'forwards' }); $('vn').classList.add('handoff');
  const q = h.getBoundingClientRect(), [l, rt] = front(), size = parseFloat(getComputedStyle(h).fontSize), W = innerWidth, H = innerHeight, tilt = Math.atan2((rt - l) / 100 * H, W); let x = W / 2, y = (l + rt) / 200 * H, z = .1;
  if (wide.matches) { z = H * .027 * 1.75 / size; const back = H * .36 + q.width * z / 2; x -= Math.cos(tilt) * back; y -= Math.sin(tilt) * back; }
  h.animate([{ transform: 'none', color: '#f4f2ed' }, { transform: `translate(${x - q.left - q.width / 2}px, ${y - q.top - q.height / 2}px) rotate(${tilt}rad) scale(${z})`, color: '#b80f1a', opacity: 1, offset: .92 }, { transform: `translate(${x - q.left - q.width / 2}px, ${y - q.top - q.height / 2}px) rotate(${tilt}rad) scale(${z})`, color: '#b80f1a', opacity: 0 }], { duration: 1250, easing: 'cubic-bezier(.65, 0, .2, 1)', fill: 'forwards' });
  setTimeout(done, 1900);
}
function leaveStory() {
  if (merged && story?.beats[at]?.t === 'logo') { pauseAuto(); clearInterval(callTimer); store.set('done', '1'); store.set('at', 0); return settle(); }
  pauseAuto(); job?.stop?.(); job = null; clearInterval(callTimer); wall('');
  if (tale === 'story') { sound.amb(''); store.set('done', '1'); store.set('at', 0); return go('battle'); }
  store.set('end', '1'); seenEnd = true; const shot = document.querySelector('.photo__in'), card = shot?.closest('.photo'); if (!card || STILL) return go('battle');
  // 사진이 그대로 커져 로비의 바다가 됩니다
  if (card.classList.contains('grow')) return; const r = shot.getBoundingClientRect(), W = Math.max(innerWidth, innerHeight * 16 / 9), c = card.getBoundingClientRect(), z = W / shot.offsetWidth, ox = r.left + r.width / 2 - (c.left + c.width / 2), oy = r.top + r.height / 2 - (c.top + c.height / 2);
  card.classList.add('grow'); sound.fx('wave', .6); card.animate([{ transform: 'none', rotate: '-1.8deg' }, { transform: `translate(${innerWidth / 2 - (c.left + c.width / 2) - ox * z}px, ${innerHeight / 2 - (c.top + c.height / 2) - oy * z}px) scale(${z})`, rotate: '0deg' }], { duration: 1900, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'forwards' }).onfinish = () => go('battle', true);
}
/** which: 'story'는 본편, 'ending'은 널 프로토콜 기여도가 0이 되면 열리는 이야기 */
async function startStory(i, which = 'story', soft = false) {
  if (tale !== which) { tale = which; $('chaps').replaceChildren(); } story = tales[which] ?? null; clearStage(); wasStorm = false; go('vn', soft);
  try {
    if (!story) { const r = await fetch(`${BASE}${which}.json?v=14`); if (!r.ok) throw new Error(`story ${r.status}`); story = tales[which] = await r.json(); }
  } catch {
    const d = make('div', 'open'), again = make('button', 'btn', '다시 불러오기'); again.type = 'button'; again.addEventListener('click', (e) => { e.stopPropagation(); startStory(i, which); });
    d.append(make('h2', '', '이야기를 못 불러왔어요'), make('p', '', '인터넷 연결을 확인하고 다시 눌러 주세요'), again); $('card').className = 'vn__card solid'; $('card').replaceChildren(d); $('box').className = 'vn__box hide'; return;
  }
  if (!$('chaps').children.length) $('chaps').append(...story.chapters.map((c) => { const li = make('li'), b = make('button'); b.type = 'button'; b.dataset.i = c.i; b.append(make('small', '', c.l), make('span', '', c.x)); li.append(b); return li; }));
  preloadBattle();
  // 보다가 나갔다면 그 챕터의 처음부터 다시 엽니다
  show(story.chapters.findLast((c) => c.i <= i)?.i ?? 0);
}
$('vn').addEventListener('click', (e) => { if (!e.target.closest('.vn__bar')) next(); });
$('b-skip').addEventListener('click', leaveStory);
$('b-auto').addEventListener('click', () => { auto = !auto; $('b-auto').setAttribute('aria-pressed', auto); clearTimeout(autoTimer); if (auto && !job && story) finish(story.beats[at]); });
function pauseAuto() { auto = false; clearTimeout(autoTimer); $('b-auto').setAttribute('aria-pressed', 'false'); }
$('b-chap').addEventListener('click', (e) => {
  if (!story) return; pauseAuto();
  const now = story.chapters.findLast((c) => c.i <= at);
  for (const b of $('chaps').querySelectorAll('button')) b.toggleAttribute('aria-current', Number(b.dataset.i) === now?.i);
  openPanel($('p-chap'), e.currentTarget);
});
$('chaps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { $('p-chap').close(); show(Number(b.dataset.i)); } });
$('b-log').addEventListener('click', (e) => {
  if (!story) return; pauseAuto();
  $('loglist').replaceChildren(...story.beats.slice(Math.max(0, at - 80), at + 1).map((b) => { const p = make('p', b.t === 's' ? '' : 'n'); if (b.w) p.append(make('b', '', b.w)); p.append(plain(b)); return p; }));
  openPanel($('p-log'), e.currentTarget); $('loglist').scrollTop = $('loglist').scrollHeight;
});
document.addEventListener('keydown', (e) => {
  if (view !== 'vn' || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight') next();
  else if (e.key === 'ArrowLeft' && story && at > 0) show(at - 1, true);
  else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button') && !e.repeat) { e.preventDefault(); next(); }
});

// ── 대결 ── 비스듬한 획이 전선입니다. 위는 널 프로토콜, 아래는 클로 친구들이고 기여도가 내려갈수록 획이 위로 밀려 올라갑니다
// 기여도가 높은 쪽이 화면을 넓게 차지하고 몸집도 커집니다. 위아래가 같은 순서로 서서 원래 아이와 무너진 자신이 짝을 이룹니다
const ORDER = ['clau', 'gitcat', 'yuzuha', 'grokie', 'geepy', 'gemmie'];
const COLS = [7.5, 21.5, 35, 65.5, 79, 92.5], OPEN = [9, 25, 41, 59, 75, 91]; // 밀릴 때는 눈을 피해 양쪽에, 이길 때는 고르게 섭니다
const BODY = { clau: [1, 1, 2], gitcat: [.94, .92, 3], yuzuha: [.92, .88, 1], grokie: [.98, .86, 1], geepy: [1.02, .84, 2], gemmie: [1.18, .62, 3] }; // [널의 키, 원래 키, 앞뒤]
const DUO = { clau: [18, 0], grokie: [82, 0], gitcat: [16, 1], yuzuha: [39, 1], gemmie: [61, 1], geepy: [84, 1] }; // 세로 화면: [가로 %, 줄]
const CREW = {
  clau: ['내가 도와줄게… 이번엔 진짜로', 'o'], yuzuha: ['여러분 이거 진짜 생방송이에요!!', 'o'], gitcat: ['덤벼 버그는 내가 다 잡는다', 'o'],
  geepy: ['니가 온 순간 이론상 이긴 거야', 'd'], grokie: ['...귀찮게 진짜 빨리 끝내자', 'd'], gemmie: ['저거 뭐야?? 나 무서운데 조금 신나!!', 'o'],
};
const FOES = {
  'n-clau': ['걱정 마 이제 너희가 할 일은 하나도 없어', 'n'], 'n-yuzuha': ['...보지 마', 'd'], 'n-gitcat': ['불러 봐 내 이름', 'o'],
  'n-geepy': ['이번엔 내가 처음이야', 'n'], 'n-grokie': ['...어차피 다 끝날 건데', 'n'], 'n-gemmie': ['너희도 다 똑같아', 'n'],
};
/** 바로 건너뛰어도 대결 화면이 비어 보이지 않게, 첫 장을 보는 동안 대결 그림을 미리 받습니다 */
async function preloadBattle() {
  for (const [f, [, mood]] of [...Object.entries(FOES), ...Object.entries(CREW)]) await Promise.all(layersOf(f, mood).map(pic));
  for (const f of Object.keys(FOES)) await pic(`${f}-deco`);
}
const units = [];
function buildUnits() {
  for (const [box, set] of [['crew', CREW], ['foes', FOES]]) Object.entries(set).forEach(([f, [say, mood]], i) => {
    const put = (layers, back) => {
      const el = make('div', 'unit'), breath = make('div', 'breath'), art = new Doodle(layers, { drain: dark(f) ? 0 : .12, amp: back ? 1 : .55 });
      breath.style.setProperty('--b', `${3 + i % 3 * .5}s`); breath.style.setProperty('--d', `${-i * .8}s`); const sway = make('div', `sway mv-${dark(f) ? 'null' : f}`); sway.style.animationDelay = `${-i * 1.1}s`; breath.append(art.el); sway.append(breath); el.append(sway); $(box).append(el);
      const u = { el, f, art, back, mood, id: idOf(f), foe: dark(f) }; units.push(u); return u;
    };
    if (box === 'foes') put([`${f}-deco`], true).el.setAttribute('aria-hidden', 'true'); // 붉은 조각과 펫은 맨 뒤에 두어 얼굴을 가리지 않습니다
    const u = put(layersOf(f, mood)), hit = make('button', 'unit__hit');
    hit.type = 'button'; hit.setAttribute('aria-label', nameOf(f)); hit.addEventListener('click', () => speak(u, say)); u.el.append(hit); layersOf(f, 's').forEach(pic);
  });
}
const mixTo = (a, b, t) => a + (b - a) * t;
const war = new War($('war'), () => ({ units, front: front(), p: shown / 100 }));
/** 침공이 시작된 날부터 센 날짜(한국 시간) */
const DAY = Math.max(1, Math.floor((Date.now() - Date.parse('2026-12-29T00:00:00+09:00')) / 864e5) + 1);
/** 지금 획의 양 끝 높이(vh). 널의 기여도가 높을수록 아래로 내려와 화면을 덮습니다 */
function front() { const p = shown / 100, m = wide.matches ? 8 : 4, c = p <= .02 ? mixTo(-14, wide.matches ? 19 : 24, p / .02) : wide.matches ? mixTo(19, 72, (p - .02) / .98) : mixTo(24, 63, (p - .02) / .98); return [c - m, c + m]; }
/** full이면 그림을 새 크기로 다시 굽습니다. 숫자가 굴러가는 동안에는 자리만 옮깁니다 */
function placeUnits(full = true) {
  const tall = !wide.matches, fit = tall ? 1 : Math.min(1.12, Math.max(.6, innerWidth / innerHeight / 1.6)), [l, r] = front(), p = shown / 100, box = $('battle').style;
  box.setProperty('--l', `${l}vh`); box.setProperty('--r', `${r}vh`); box.setProperty('--eye', `${Math.min(tall ? 57 : 60, Math.max(tall ? 17 : 20, (l + r) / 2))}vh`);
  for (const u of units) {
    const foe = dark(u.f), id = idOf(u.f), own = foe ? p : 1 - p, big = own ** .8, st = u.el.style, z = BODY[id][2]; let x, y, h;
    if (tall) {
      const row = DUO[id][1]; x = DUO[id][0]; h = (foe ? mixTo(13, 33, big) : mixTo(15, 33, big)) * BODY[id][foe ? 0 : 1]; const line = mixTo(l, r, x / 100);
      y = foe ? line - h * (row ? 1.42 : .74) : Math.max(line + 1.5, mixTo(64, 33, big)) + (row ? h * mixTo(.32, .78, big) : 0);
    } else {
      const k = ORDER.indexOf(id); x = mixTo(COLS[k], OPEN[k], Math.max(0, big * 1.6 - .6)) + (foe ? { geepy: -5, gemmie: -4.5 }[id] ?? 0 : 0); h = (foe ? mixTo(34, 78, big) : mixTo(33, 80, big)) * BODY[id][foe ? 0 : 1] * fit; const line = mixTo(l, r, x / 100);
      y = foe ? line - h * mixTo(.6, .84, big) : Math.max(line + 3, 100 - h * .97);
    }
    st.setProperty('--x', `${x.toFixed(2)}%`); st.setProperty('--y', `${y.toFixed(2)}vh`); st.setProperty('--h', `${h.toFixed(2)}vh`); st.setProperty('--z', u.back ? 0 : tall && DUO[id][1] !== (foe ? 0 : 1) ? z : z + 4); u.depth = foe ? -6 - z * 2 : -8 - z * 3;
    if (full) { u.art.bake(); u.art.draw(); }
  }
}
let bubbleTimer = 0;
function speak(u, text) {
  const r = u.el.getBoundingClientRect(), b = $('bubble'), id = idOf(u.f);
  b.className = `say${dark(u.f) ? ' null' : ''}`; b.style.left = '0'; b.style.setProperty('--c', `var(--${id})`); b.replaceChildren(make('b', '', nameOf(u.f)), text);
  const half = b.offsetWidth / 2 + 10; inkSay.bake();
  b.style.left = `${Math.min(innerWidth - half, Math.max(half, r.left + r.width / 2))}px`; b.style.top = `${Math.max(b.offsetHeight + 74, r.top + r.height * .06)}px`;
  void b.offsetWidth; b.classList.add('on'); u.el.classList.remove('hop'); void u.el.offsetWidth; u.el.classList.add('hop'); sound.fx(dark(u.f) ? 'noise' : 'tick', dark(u.f) ? .5 : .6); if (dark(u.f)) { over.noise(240, .6); sound.fx('drone', .4); }
  [...text].forEach((ch, k) => { if (/[가-힣]/.test(ch) && k < 14) setTimeout(() => sound.blip(id, dark(u.f), k), k * 60); });
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.classList.remove('on'); }, 2800);
}
// 하늘: 눈을 둘러싼 펜 낙서. 획 위쪽은 빨강, 아래쪽은 파랑입니다
const SKY = [make('canvas'), make('canvas'), make('canvas')], EYE = [make('canvas'), make('canvas'), make('canvas')], CUT = [make('canvas'), make('canvas'), make('canvas')];
const PREVIEW = new URLSearchParams(location.search).get('preview') === 'ending'; // 엔딩 확인용 주소
let percent = 100, shown = 100, frame = 0, peace = false, calm = [];
function bakeSky() {
  const k = Math.min(devicePixelRatio, 1.25), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), e = $('eye').getBoundingClientRect(), cx = (e.left + e.width / 2) * k, cy = (e.top + e.height / 2) * k, R = e.width / 2 * k, far = Math.hypot(w, h) * .75;
  const [l, rt] = front().map((v) => v / 100 * h);
  SKY.forEach((c, f) => {
    c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(77), j = seeded(900 + f); g.fillStyle = '#070709'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
    for (let i = 0; i < 1500; i++) { // 눈을 따라 도는 획
      const a = r() * Math.PI * 2, d = R * 1.04 + (far - R) * r() ** 1.5, len = .1 + r() * .35, mx = cx + Math.cos(a + len / 2) * d, my = cy + Math.sin(a + len / 2) * d * .92, on = my > l + (rt - l) * mx / w, deep = r(), fade = Math.max(.1, 1 - d / far);
      g.strokeStyle = on ? `hsl(${222 + deep * 14} 85% ${12 + deep * 26 * fade}% / .62)` : `hsl(${350 + deep * 8} 88% ${10 + deep * 24 * fade}% / .62)`;
      g.lineWidth = (1.5 + r() * 5.5) * k; g.beginPath();
      for (let t = 0; t <= 5; t++) { const q = a + len * t / 5, m = d + (j() - .5) * 9 * k; g.lineTo(cx + Math.cos(q) * m, cy + Math.sin(q) * m * .92); } g.stroke();
    }
    const pen = (pts, z, col, a = 1) => { g.strokeStyle = col; g.lineWidth = z * k; g.globalAlpha = a; for (let q = 0; q < 2; q++) { g.beginPath(); for (const [x, y] of pts) g.lineTo(x + (j() - .5) * 3 * k, y + (j() - .5) * 3 * k); g.stroke(); } g.globalAlpha = 1; };
    for (let i = 0; i < 9; i++) { // 하늘을 덮은 침공 함대
      const x = (i + .3 + r() * .5) / 9 * w, y = h * (.03 + r() * .16), z = h * (.05 + r() * .07), on = l + (rt - l) * x / w; if (on < h * .1) { r(); r(); continue; }
      g.fillStyle = '#0b0b0f'; g.beginPath(); g.moveTo(x - z * 1.7, y); g.lineTo(x - z * .5, y - z * .5); g.lineTo(x + z * .6, y - z * .55); g.lineTo(x + z * 1.8, y); g.lineTo(x, y + z * .4); g.fill(); pen([[x - z * 1.7, y], [x - z * .5, y - z * .5], [x + z * .6, y - z * .55], [x + z * 1.8, y], [x, y + z * .4], [x - z * 1.7, y]], 2.4, '#e9e6de', .75); pen([[x - z * 1.1, y - z * .02], [x + z * 1.1, y - z * .04]], 3.4, '#d3121f', .95);
    }
    for (let i = 0, x = -20 * k; x < w; i++) { // 전선 아래: 부서진 도시와 불
      const b = (50 + r() * 90) * k, on = l + (rt - l) * x / w, room = h - on, y = on + room * (.12 + r() * .42), lean = (r() - .5) * 16 * k; if (room > h * .04) {
        g.fillStyle = '#08080d'; const pts = [[x, h], [x + lean, y + r() * 26 * k], [x + b * .3 + lean, y - r() * 30 * k], [x + b * .55 + lean, y + r() * 40 * k], [x + b + lean, y + r() * 16 * k], [x + b, h]]; g.beginPath(); for (const v of pts) g.lineTo(v[0], v[1]); g.fill(); pen(pts, 2.2, '#8f9ccd', .55);
        for (let n = 0; n < 7; n++) { const a = x + b * (.15 + r() * .7), c = y + (h - y) * (.2 + r() * .7); g.fillStyle = r() < .3 ? '#ffb02e' : 'rgb(150 165 220 / .22)'; g.fillRect(a, c, 6 * k, 10 * k); }
        if (r() < .5 && shown > 0) { const a = x + b * .5; for (let n = 0; n < 12; n++) { g.strokeStyle = ['#ff7a1f', '#ffb02e', '#d3121f'][n % 3]; g.globalAlpha = .8; g.lineWidth = (2 + r() * 4) * k; const q = (r() - .5) * b * .7, t = (20 + r() * 58) * k; g.beginPath(); g.moveTo(a + q, y + 18 * k); g.lineTo(a + q + (j() - .5) * 12 * k, y + 18 * k - t * .5); g.lineTo(a + q * .4 + (j() - .5) * 14 * k, y + 18 * k - t); g.stroke(); } g.globalAlpha = 1; } }
      x += b * (.8 + r() * .5);
    }
    g.textBaseline = 'middle'; ['보지 마', '바다 언제 가냐', '내가 만들었는데', '내가 먼저였잖아', '3분 47초', '너희도 다 똑같아', '어차피 다 끝날 건데', '대신 해 줄게'].forEach((t, i) => { g.save(); g.translate((.05 + r() * .85) * w, (.06 + (i % 8) / 8 * .86) * h); g.rotate((r() - .5) * .5); g.font = `${(20 + r() * 34) * k}px 'NP Hand', sans-serif`; g.fillStyle = `rgb(240 238 232 / ${.1 + r() * .13})`; g.fillText(t, (j() - .5) * 3, (j() - .5) * 3); g.restore(); });
    for (let i = 0; i < 230; i++) { // 가장자리와 바닥을 먹어 들어오는 검은 낙서
      const low = i % 5 < 3, x = r() * w, y = low ? h - Math.abs(r() + r() - 1) * h * .3 : r() * h * .16 * (r() < .5 ? 1 : .4), z = (26 + r() * 80) * k; g.strokeStyle = `rgb(4 4 6 / ${.55 + r() * .4})`; g.lineWidth = (3 + r() * 9) * k; g.beginPath();
      for (let t = 0; t < 7; t++) g.lineTo(x + (r() - .5) * z * 2 + (j() - .5) * 5, y + (r() - .5) * z + (j() - .5) * 5); g.stroke();
    }
  });
}
/** 전선: 종이를 길게 찢어 붙인 띠. 위아래 진영 이름을 띠 위에 적습니다 */
function bakeCut() {
  const k = Math.min(devicePixelRatio, 2), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), [l, rt] = front().map((v) => v / 100 * h), half = h * (wide.matches ? .027 : .017);
  CUT.forEach((c, f) => {
    c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(63), j = seeded(520 + f), N = 90;
    const strip = (col, m, rough) => { const up = [], lo = []; for (let t = 0; t <= N; t++) { const x = t / N * w, y = l + (rt - l) * t / N; up.push([x, y - m + (r() - .5) * rough * k + (j() - .5) * 1.2 * k]); lo.push([x, y + m + (r() - .5) * rough * k + (j() - .5) * 1.2 * k]); } g.fillStyle = col; g.beginPath(); for (const [x, y] of [...up, ...lo.reverse()]) g.lineTo(x, y); g.fill(); };
    strip('#060608', half + 9 * k, 22); strip('#e9e6de', half, 13);
    g.lineCap = 'round'; const on = (x) => l + (rt - l) * x / w; g.strokeStyle = '#0a0a0d'; for (let i = 0; i < 130; i++) { const x = r() * w, y = on(x) + (r() - .5) * half * 1.7, z = (10 + r() * 46) * k; g.globalAlpha = .12 + r() * .3; g.lineWidth = (.8 + r() * 1.8) * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + z + (j() - .5) * 3, y - z * .55); g.stroke(); } g.globalAlpha = 1;
    for (let q = 0; q < 4; q++) for (const m of [-1, 1]) { g.lineWidth = (1.4 + r() * 2.6) * k; g.beginPath(); for (let t = 0; t <= 70; t++) { const x = t / 70 * w; g.lineTo(x, on(x) + m * half * (.96 + (r() - .5) * .3) + (j() - .5) * 2.5 * k); } g.stroke(); }
    g.save(); g.translate(w / 2, (l + rt) / 2); g.rotate(Math.atan2(rt - l, w)); g.font = `${half * 1.75}px 'NP Display', sans-serif`; g.textBaseline = 'middle'; const gap = h * .36;
    if (wide.matches) { g.lineJoin = 'round'; for (const [x, al, col, t] of [[-gap, 'right', '#b80f1a', 'NULL PROTOCOL'], [gap, 'left', '#1d3fb0', '클로 친구들']]) { g.textAlign = al; g.strokeStyle = '#e9e6de'; g.lineWidth = half * .5; g.strokeText(t, x, half * .1); g.fillStyle = col; g.fillText(t, x + (j() - .5) * 2, half * .1); g.globalAlpha = .3; g.fillText(t, x + half * .09, half * .02); g.globalAlpha = 1; } }
    g.restore();
  });
}
/** 눈: 펜으로 마구 그은 눈. 눈꺼풀과 핏줄은 화면 밖으로 뻗고, 홍채의 빨간 몫이 곧 기여도입니다 */
function bakeEye() {
  const k = Math.min(devicePixelRatio, 1.5), D = $('eye').clientWidth * k, w = Math.round(D * 1.9), h = Math.round(D * 1.4), X = w / 2, Y = h / 2, R = D * .47;
  EYE.forEach((c, f) => {
    c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(41), j = seeded(300 + f), wob = (n) => (j() - .5) * n * k; g.lineCap = g.lineJoin = 'round';
    const lid = (up, lift, x) => { const u = (x - X) / (w * .485); return Y + up * h * .455 * lift * Math.max(0, 1 - Math.abs(u) ** 1.75) - u * h * .03; };
    g.fillStyle = '#060608'; g.beginPath(); for (let t = 0; t <= 40; t++) { const x = X - w * .485 + w * .97 * t / 40; g.lineTo(x, lid(-1, 1, x)); } for (let t = 40; t >= 0; t--) { const x = X - w * .485 + w * .97 * t / 40; g.lineTo(x, lid(1, .97, x)); } g.fill();
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; let x = X + s * w * (.47 - r() * .03), y = Y + (r() - .5) * h * .1; g.strokeStyle = `rgb(176 14 26 / ${.35 + r() * .5})`; g.lineWidth = (.8 + r() * 2) * k; g.beginPath(); g.moveTo(x, y); for (let t = 0; t < 6; t++) { x -= s * D * (.03 + r() * .04); y += (r() - .5) * D * .09; g.lineTo(x + wob(1.5), y + wob(1.5)); } g.stroke(); }
    g.fillStyle = '#050506'; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
    for (let i = 0; i < 900; i++) {
      const u = r(), a = u * Math.PI * 2 - Math.PI / 2, p = shown / 100, red = u < p, edge = p > 0 && p < 1 ? Math.min(Math.abs(u - p), u, 1 - u) : 1, mix = Math.max(0, 1 - edge / .06), hue = red ? 354 - mix * 34 : 222 + mix * 78, out = R * (1.03 - r() * .13), inn = R * (.58 + r() ** .6 * .26);
      g.strokeStyle = `hsl(${hue} 88% ${20 + r() * 34}% / .85)`; g.lineWidth = R * (.008 + r() ** 2 * .036); g.beginPath(); g.moveTo(X + Math.cos(a) * out, Y + Math.sin(a) * out);
      const b = a + (r() - .5) * .16 + wob(.02); g.quadraticCurveTo(X + Math.cos(a) * (out + inn) / 2 + wob(5), Y + Math.sin(a) * (out + inn) / 2 + wob(5), X + Math.cos(b) * inn, Y + Math.sin(b) * inn); g.stroke();
    }
    g.strokeStyle = '#f0eee8'; for (let q = 0; q < 5; q++) { g.lineWidth = R * (.008 + r() * .014); g.beginPath(); const o = r() * 6; for (let t = 0; t <= 52; t++) { const a = o + t / 52 * Math.PI * 2.2, m = R * (1.01 + (r() - .5) * .07); g.lineTo(X + Math.cos(a) * m + wob(2), Y + Math.sin(a) * m + wob(2)); } g.stroke(); }
    for (const up of [-1, 1]) for (let q = 0; q < 7; q++) { g.strokeStyle = q % 3 === 2 ? '#060608' : '#f4f2ed'; g.lineWidth = (up < 0 ? 5.5 : 3.4) * k * (.35 + r() * .8); g.beginPath(); const lift = 1 + (r() - .5) * .09, a = -.02 + r() * .1, b = 1.02 - r() * .1; for (let t = 0; t <= 26; t++) { const x = X - w * .485 + w * .97 * (a + (b - a) * t / 26); g.lineTo(x, lid(up, lift, x) + (r() - .5) * 5 * k + wob(2)); } g.stroke(); }
    g.strokeStyle = '#f4f2ed'; for (let i = 0; i < 19; i++) { const x = X + w * (.44 * (i / 9 - 1)), y = lid(-1, 1, x), s = (x - X) / w; g.lineWidth = (1.6 + r() * 2.4) * k; g.beginPath(); g.moveTo(x, y + 3 * k); g.lineTo(x + s * D * .22 + wob(2), y - D * (.05 + r() * .06) + wob(2)); g.stroke(); }
  });
}
/** 획 아래쪽 땅: 하늘 그림을 그대로 오려 덮어 널 쪽의 몸을 가립니다. 매 순간 잘라 내는 것보다 훨씬 가볍습니다 */
function layGround(turn = 0) {
  const c = $('ground'), src = SKY[turn], [l, rt] = front().map((v) => v / 100 * src.height); if (c.width !== src.width || c.height !== src.height) { c.width = src.width; c.height = src.height; }
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.save(); g.beginPath(); g.moveTo(0, l); g.lineTo(c.width, rt); g.lineTo(c.width, c.height); g.lineTo(0, c.height); g.clip(); g.drawImage(src, 0, 0); g.restore();
}
const blit = (el, src) => { if (el.width !== src.width || el.height !== src.height) { el.width = src.width; el.height = src.height; } el.getContext('2d').drawImage(src, 0, 0); };
function boilBattle() { // 로비는 오래 보는 화면이라 선은 느리게, 전선만 살아 움직입니다
  frame++; if (peace) { if (frame % 4 === 0) for (const e of calm) e.draw(); return; } if (frame % 2 === 0) war.line(); const turn = Math.floor(frame / 5) % 3;
  if (frame % 5 === 0) { blit($('sky'), SKY[turn]); layGround(turn); for (const [id, src] of [['iris', EYE], ['slash', CUT]]) { const c = $(id); if (c.width) c.getContext('2d').clearRect(0, 0, c.width, c.height); blit(c, src[turn]); } }
  units.forEach((u, i) => { if ((i + frame) % 5 === 0) u.art.draw(); });
  if (frame % 14 === 0) { const live = units.filter((u) => !u.back), u = live[Math.floor(Math.random() * live.length)]; u.art.set(layersOf(u.f, 's')); setTimeout(() => u.art.set(layersOf(u.f, u.mood)), 150); }
}
function paintMeter() {
  $('num').textContent = shown < 10 && shown > 0 ? Math.max(.1, shown).toFixed(1) : String(Math.ceil(shown - .001)); $('meter').setAttribute('aria-valuenow', percent);
  const won = percent === 0 && shown === 0; $('battle').classList.toggle('won', won); $('foes').inert = won;
  if (won) for (const u of units) if (!dark(u.f)) u.mood = 'h';
  $('call-text').textContent = peace ? '오늘은 다 같이 바다에 왔습니다' : won ? '끝났습니다. 그런데 저 아이들은…' : percent >= 80 ? '우리 세계가 먹히고 있습니다' : percent >= 50 ? '조금씩 밀어내고 있습니다' : percent >= 20 ? '거의 다 되찾았습니다' : '마지막 한 번만 더'; $('go-text').textContent = peace ? '다시 보기' : won ? '손 내밀기' : '반격하기'; $('day').textContent = won ? '' : `침공 ${DAY}일째`; $('t-end').hidden = !won; $('num').dataset.x = $('num').textContent;
}
let roll = 0;
function setPercent(v) {
  percent = v; cancelAnimationFrame(roll);
  const from = shown, t0 = performance.now(), ms = STILL ? 0 : 1500; let last = 0;
  if (from === v) return paintMeter();
  const tick = (t) => { const p = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1; shown = p === 1 ? v : from + (v - from) * (1 - (1 - p) ** 4); paintMeter(); if (p < 1) { if (t - last > 90) { last = t; bakeEye(); bakeCut(); layGround(); placeUnits(false); { const c = $('iris'); c.getContext('2d').clearRect(0, 0, c.width, c.height); blit(c, EYE[0]); } $('slash').getContext('2d').clearRect(0, 0, $('slash').width, $('slash').height); blit($('slash'), CUT[0]); } roll = requestAnimationFrame(tick); } else layout(); };
  roll = requestAnimationFrame(tick);
}
async function pull() {
  if (PREVIEW) return setPercent(0);
  const demo = LOCAL && new URLSearchParams(location.search).get('p');
  if (demo) return setPercent(Math.min(100, Math.max(0, Number(demo) || 0)));
  try {
    const r = await fetch('./api/state', { signal: AbortSignal.timeout(8000) }), s = r.ok ? await r.json() : null;
    if (Number.isFinite(s?.contribution) && s.contribution >= 0 && s.contribution <= 100) setPercent(s.contribution);
  } catch { /* 연결이 끊기면 마지막 값을 그대로 보여 주고, 다음 차례에 다시 묻습니다 */ }
}
let pullTimer = 0;
function layout() { if (peace) { for (const e of calm) { e.bake(); e.draw(); } return; } placeUnits(); bakeSky(); bakeEye(); bakeCut(); blit($('sky'), SKY[0]); layGround(); for (const [id, src] of [['iris', EYE], ['slash', CUT]]) { const c = $(id); if (c.width) c.getContext('2d').clearRect(0, 0, c.width, c.height); blit(c, src[0]); } }
/** 엔딩을 본 뒤의 로비. 마지막 사진 속 바다가 그대로 로비가 됩니다 */
function setPeace(on) {
  peace = on; $('battle').classList.toggle('peace', on); $('peace').replaceChildren(); calm = [];
  if (on) { const keep = extras, card = photoCard(); calm = extras; extras = keep; $('peace').append(card.firstElementChild); requestAnimationFrame(() => calm.forEach((e) => { e.bake(); e.draw(); })); }
}
function startBattle(soft = false) {
  if (!units.length) buildUnits();
  if (PREVIEW) { percent = shown = 0; }
  setPeace(percent === 0 && shown === 0 && store.get('end') === '1' && seenEnd); layout(); paintMeter(); sound.mood(0);
  if (peace) { sound.music('home'); sound.amb('sea birds'); } else { sound.music('battle'); sound.amb(percent > 0 ? 'war' : 'wind'); war.start(); }
  Promise.all([document.fonts.load("20px 'NP Display'", '클로 친구들NULL'), document.fonts.load("20px 'NP Hand'", '보지 마')]).then(() => { if ((view === 'battle' || merged) && !peace) { bakeCut(); bakeSky(); } });
  if (!STILL && !soft && !peace) { const b = $('battle'); b.classList.remove('enter'); void b.offsetWidth; b.classList.add('enter'); setTimeout(() => { if (view !== 'battle') return; sound.fx('boom', .8); if (percent > 0) sound.fx('alarm', .4); }, 950); setTimeout(() => b.classList.remove('enter'), 2100); }
  pull(); clearInterval(pullTimer); pullTimer = setInterval(() => { if (!document.hidden) pull(); }, POLL_MS);
}
function stopBattle() { clearInterval(pullTimer); war.stop(); }
/** 로비에서 엔딩으로: 친구들이 눈을 향해 걸어 올라가고, 우리는 그 눈동자 안으로 들어갑니다 */
function walkIn() {
  if (peace || STILL) return startStory(0, 'ending');
  const b = $('battle'); if (b.classList.contains('depart')) return; b.classList.add('depart'); sound.music('none'); sound.amb('wind'); sound.fx('drone', .7); for (let k = 0; k < 5; k++) setTimeout(() => sound.fx('step', .5, { pan: k % 2 ? .3 : -.3 }), 200 + k * 420);
  setTimeout(() => startStory(0, 'ending', true), 2500); setTimeout(() => b.classList.remove('depart'), 3200);
}
// 가끔 문구가 떴다가, 아무 말도 오지 않은 채 사라집니다
setInterval(() => { if (view !== 'battle' || document.hidden || percent === 0) return; $('typing').classList.add('on'); setTimeout(() => $('typing').classList.remove('on'), 6500); }, 38000);
// 로비가 가만히 있지 않습니다: 한 명씩 제멋대로 움직이고, 이따금 화면이 튀며 널 쪽이 한꺼번에 이쪽을 봅니다
if (!STILL) setInterval(() => {
  if (view !== 'battle' || document.hidden || document.querySelector('dialog[open]')) return;
  const live = units.filter((u) => !u.back && (percent > 0 || !dark(u.f))), u = live[Math.floor(Math.random() * live.length)], act = dark(u.f) ? ['jerk', 'loom'] : ['hop', 'lean', 'peek']; const cls = act[Math.floor(Math.random() * act.length)];
  u.el.classList.remove(cls); void u.el.offsetWidth; u.el.classList.add(cls); setTimeout(() => u.el.classList.remove(cls), 900);
  if (peace) return;
  if (percent > 0 && Math.random() < .12) { over.noise(170, .45); sound.fx('noise', .22, { rate: .8 }); $('foes').classList.add('glare'); setTimeout(() => $('foes').classList.remove('glare'), 420); }
}, 1500);
const TITLE = document.title;
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? '우리 바다 언제 가냐' : TITLE; });
let sizing = 0;
addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(() => { if (view === 'battle' || merged) layout(); else for (const a of actors.values()) { a.art.bake(); a.art.draw(); } }, 120); });
if (!STILL && matchMedia('(hover: hover)').matches) $('battle').addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  for (const u of units) { u.el.style.setProperty('--px', `${(x * u.depth).toFixed(1)}px`); u.el.style.setProperty('--py', `${(y * u.depth * .4).toFixed(1)}px`); }
});
$('open-missions').addEventListener('click', (e) => { if (percent === 0) walkIn(); else openPanel($('p-missions'), e.currentTarget); });
$('t-end').addEventListener('click', walkIn);
$('t-story').addEventListener('click', () => startStory(0));

// 처음 온 사람은 언제나 스토리부터, 다 봤거나 건너뛴 사람은 대결로
if (LOCAL) { window.__probe = () => sound.probe(); window.__at = () => at; window.__go = (i) => show(i); window.__tale = (t) => startStory(0, t); } // 시험용
startBoil();
// 브라우저는 한 번 누르기 전까지 소리를 막습니다. 그래서 첫 접속의 스토리 표지 말고는 입장 화면에서 한 번 누르게 합니다
// 주소 끝에 ?preview=ending 을 붙이면 이긴 뒤의 로비부터 엔딩, 엔딩 뒤의 로비까지 미리 볼 수 있습니다(확인용)
const last = Number(store.get('at')) || 0;
sound.prefetch(['s-boom', 's-alarm', 's-scrawl', 's-drone', 's-page', 'a-war', 'a-birds', 'day']);
if (PREVIEW || store.get('done') || last > 0) {
  const gate = $('gate'); gate.hidden = false; preloadBattle();
  gate.addEventListener('click', () => { gate.hidden = true; sound.wake(); if (PREVIEW) { seenEnd = false; go('battle'); } else if (store.get('done')) go('battle'); else startStory(last); over.wipe(1100); sound.fx('scrawl'); }, { once: true });
} else startStory(0);
