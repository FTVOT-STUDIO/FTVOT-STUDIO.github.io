import { makeSound } from './sound.js?v=7';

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
const idOf = (f) => f.replace(/^[nx]-/, '');
const dark = (f) => /^[nx]-/.test(f);
const KO = { clau: '클로', gemmie: '제미', grokie: '그로키', gitcat: '깃캣', geepy: '지피', yuzuha: '유즈하' };
// 제미는 어린아이라 가장 작습니다. 널 제미는 훌쩍 자란 모습이라 더 큽니다
const TALL = { clau: 1, geepy: 1.04, gemmie: .74, grokie: 1, gitcat: 1, yuzuha: .98, null: .84 };
const tallOf = (f) => (dark(f) && idOf(f) === 'gemmie' ? .93 : TALL[idOf(f)]);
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
    const px = Math.min(900, Math.max(120, Math.round((this.el.clientHeight || 500) * Math.min(devicePixelRatio, 1.5))));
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
    const w = WAVES[this.step++ % 4], v = WAVES[(this.step + 1) % 4], a = this.amp * n / Math.max(200, this.el.clientHeight || n), cut = Math.max(4, Math.round(n / 130));
    if (spare.width < n) spare.width = spare.height = n;
    const s = spare.getContext('2d'); s.clearRect(0, 0, spare.width, spare.height);
    for (let y = 0; y < n; y += cut) s.drawImage(this.flat, 0, y, n, cut, w(y / n) * a, y, n, cut);
    for (let x = 0; x < n; x += cut) g.drawImage(spare, x, 0, cut, n, x, v(x / n) * a, cut, n);
  }
}
const seeded = (n) => () => (n = n * 16807 % 2147483647) / 2147483647;
const layersOf = (f, face) => [f, ...(face ? [`${f}-${face}`] : [])];

// ── 화면 전환 ──
const views = { vn: $('vn'), battle: $('battle') };
let view = '';
function go(next) {
  if (next === view) return;
  const from = views[view], to = views[next];
  view = next; to.inert = false; document.body.dataset.view = next;
  if (from) { from.classList.add('is-leaving'); from.inert = true; to.classList.add('is-opening'); setTimeout(() => { from.classList.remove('is-leaving'); to.classList.remove('is-opening'); if (from === views.vn) clearStage(); }, STILL ? 0 : 1350); }
  if (next === 'battle') startBattle(); else stopBattle();
}

// ── 소리 단추, 창 ──
function paintSound() { for (const b of document.querySelectorAll('.b-sound')) b.setAttribute('aria-pressed', sound.on); }
for (const b of document.querySelectorAll('.b-sound')) b.addEventListener('click', () => { sound.toggle(); store.set('sound', sound.on ? 'on' : 'off'); paintSound(); });
if (store.get('sound') === 'off') sound.toggle();
paintSound();
addEventListener('pointerdown', () => sound.wake(), { capture: true });
addEventListener('keydown', () => sound.wake(), { capture: true });
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
document.addEventListener('click', (e) => { if (e.target.closest('.btn, .vn__bar button, .top button, .chaps button')) sound.fx('button', .5); });
function openPanel(panel, from) {
  panel.showModal();
  if (STILL) return;
  const a = from.getBoundingClientRect(), b = panel.getBoundingClientRect(), side = (v) => `${Math.max(0, v)}px`;
  panel.animate([{ clipPath: `inset(${side(Math.min(a.top - b.top, b.height - 40))} ${side(Math.min(b.right - a.right, b.width - 40))} ${side(b.bottom - a.bottom)} ${side(a.left - b.left)} round 20px)` }, { clipPath: 'inset(0 0 0 0 round 26px)' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
}
for (const d of document.querySelectorAll('dialog')) { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); d.addEventListener('close', () => sound.fx('close', .5)); }

// ── 스토리 ──
const PAPER = new Set(['room', 'sea', 'helper', 'empty', 'twophones', 'desk', 'credits', 'podium', 'groom', 'stream', 'school', 'nullscape']);
let story = null, at = 0, typing = 0, auto = false, autoTimer = 0, shownBg = '', lastWho = '';
const actors = new Map();
/** i번째 장면의 배경, 음악, 색 빠짐, 등장인물을 처음부터 접어 계산합니다. 챕터 이동에서도 같은 결과가 나옵니다. */
function stateAt(i) {
  let bg = 'dark', bgm = 'none', drain = 0, cast = [];
  const one = (v) => { const [f, e = ''] = v.split(':'); return { f, e }; };
  for (let k = 0; k <= i; k++) {
    const b = story.beats[k];
    if (b.bg) { bg = b.bg; cast = []; }
    if (b.t === 'card') cast = [];
    if (b.bgm) bgm = b.bgm;
    if (b.drain !== undefined) drain = b.drain;
    if (b.on) cast = b.on.map(one);
    if (b.t === 's' && b.f) {
      const n = cast.findIndex((c) => idOf(c.f) === idOf(b.f)), now = { f: b.f, e: b.e || '' };
      if (n >= 0) cast = cast.map((c, j) => (j === n ? now : c)); else cast = [...cast.slice(-2), now];
    }
  }
  return { bg, bgm, drain, cast };
}
function clearStage() { for (const a of actors.values()) a.el.remove(); actors.clear(); $('bg').replaceChildren(); $('echo').replaceChildren(); shownBg = ''; }
function paintActors(cast, speaker, drain) {
  const many = cast.length > 3, keep = new Set(cast.map((c) => c.f));
  for (const [f, a] of actors) if (!keep.has(f)) { a.el.classList.add('gone'); setTimeout(() => a.el.remove(), STILL ? 0 : 290); actors.delete(f); }
  const eat = Math.max(0, (drain - .4) / .55);
  let tail = 50;
  cast.forEach((c, i) => {
    const x = many ? 9 + i * 82 / (cast.length - 1) : cast.length === 2 ? 28 + i * 44 : (i + 1) * 100 / (cast.length + 1);
    let a = actors.get(c.f);
    const fresh = !a;
    if (fresh) {
      const el = make('div', 'act new'), box = make('div', 'act__in'), breath = make('div', 'breath');
      a = { el, e: c.e, x: 0, art: new Doodle(layersOf(c.f, c.e), { drain: dark(c.f) ? 0 : drain, eaten: dark(c.f) ? 0 : eat, seed: 11 + idOf(c.f).length * 97 + c.f.charCodeAt(0) }) };
      el.style.setProperty('--b', `${{ gemmie: 2.6, grokie: 4.6, clau: 3.8, yuzuha: 3 }[idOf(c.f)] ?? 3.4}s`); el.style.setProperty('--d', `${-i * .7}s`);
      breath.append(a.art.el); box.append(breath); el.append(box);
      actors.set(c.f, a); $('stage').append(el);
    }
    a.el.style.setProperty('--s', tallOf(c.f) * (many ? .66 : 1)); a.el.style.setProperty('--x', `${x}%`); a.x = x;
    if (fresh) a.art.bake();
    if (a.e !== c.e) { a.e = c.e; a.art.set(layersOf(c.f, c.e)); }
    const quiet = !!speaker && speaker !== c.f;
    a.art.tint(dark(c.f) ? 0 : Math.min(1, drain + (quiet ? .12 : 0)), dark(c.f) ? 0 : eat); a.art.amp = dark(c.f) ? 3 : 1.8 + drain * 1.6;
    a.el.classList.toggle('quiet', quiet); a.el.classList.toggle('talk', speaker === c.f);
    if (speaker === c.f) { tail = x; if (!fresh) { a.el.classList.remove('hop'); void a.el.offsetWidth; a.el.classList.add('hop'); } }
  });
  return tail;
}
function paintBg(name) {
  if (name === shownBg) return;
  const first = !shownBg; shownBg = name;
  $('vn').classList.toggle('night', !PAPER.has(name));
  const sheet = make('div', first ? 'sheet' : 'sheet in'), box = $('bg');
  for (const f of STILL ? [0] : [0, 1, 2]) { const i = new Image(); i.src = `${BASE}assets/bg/${name}-${f}.webp`; i.alt = ''; sheet.append(i); }
  box.append(sheet);
  setTimeout(() => { while (box.children.length > 1 && box.firstChild !== sheet) box.firstChild.remove(); }, 700);
}
let boil = 0;
function startBoil() { clearInterval(boil); if (!STILL) boil = setInterval(() => { if (document.hidden) return; if (view === 'vn') { for (const a of actors.values()) a.art.draw(); drawGaze(); } else boilBattle(); revealed?.draw(); }, BOIL_MS); }

let revealed = null;
function cardFor(b) {
  revealed = null;
  if (b.t === 'phone') {
    const d = make('div', 'phone'); d.append(make('h2', '', b.l));
    for (const line of b.x.split('\n')) { const [who, ...rest] = line.split('  '), p = make('p'); if (rest.length) p.append(make('b', '', who), rest.join('  ')); else p.append(line); d.append(p); }
    return d;
  }
  if (b.t === 'big') { const d = make('p', 'big'); let k = 0; for (const word of b.x.split(' ')) { for (const ch of word) { const s = make('span', '', ch); s.style.animationDelay = `${k++ * 45}ms`; d.append(s); } d.append(' '); } return d; }
  if (b.t === 'reveal') {
    const d = make('div', 'reveal'), fig = make('div', 'fig'), breath = make('div', 'breath'), say = make('div');
    revealed = new Doodle([`${b.f}-deco`, ...layersOf(b.f, b.f === 'n-yuzuha' ? 'd' : b.f === 'n-gitcat' ? 'o' : 'n')], { amp: 3 });
    breath.append(revealed.el); fig.append(breath); say.append(make('small', '', b.sub), make('h2', '', b.x), make('p', '', b.say)); d.append(fig, say); return d;
  }
  if (b.t === 'logo') { const d = make('div', 'logo'), h = make('h2'); h.append('NULL', make('br'), 'PROTOCOL'); d.append(h, make('p', '', '클로 친구들의 세계가 침공당했다')); return d; }
  const d = make('div', 'ch');
  if (b.l) d.append(make('small', '', b.l));
  d.append(make('h2', '', b.x));
  if (b.sub) d.append(make('p', '', b.sub));
  if (!b.l) d.append(make('span', 'start', '눌러서 시작'), make('p', 'warn', '소리를 켜 주세요. 사이버불링과 스토킹, 깊은 무력감을 다루는 이야기입니다'));
  return d;
}
const plain = (b) => [b.l, b.x, b.sub, b.say].filter(Boolean).join('\n');
const PACE = { gemmie: 24, geepy: 34, clau: 44, grokie: 54, gitcat: 30, yuzuha: 32, null: 70 };
// 상처 준 말은 지나가도 화면에 남습니다
let echoSeat = 0;
function echo(b) {
  if (STILL || b?.t !== 's' || b.x.length < 5 || b.x.length > 34) return;
  const p = make('p', '', b.x), [x, y] = [[4, 12], [55, 20], [8, 44], [60, 50], [30, 6], [46, 34]][echoSeat++ % 6];
  p.style.left = `${x + Math.random() * 4}%`; p.style.top = `${y + Math.random() * 5}%`; p.style.rotate = `${(Math.random() * 14 - 7).toFixed(1)}deg`;
  $('echo').append(p); while ($('echo').children.length > 6) $('echo').firstChild.remove();
}
// 여백의 눈: 많이 무너진 장면에서만 천천히 뜨고, 커서(없으면 말하는 아이)를 봅니다
const LOOK = { x: .5, y: .5, open: 0, want: 0, n: 0 };
const EYES = [[.07, .2, 1], [.93, .33, 1.15], [.13, .58, .8], [.88, .62, .85], [.3, .09, .7], [.7, .1, .75], [.03, .42, .6], [.97, .1, .6]];
addEventListener('pointermove', (e) => { LOOK.x = e.clientX / innerWidth; LOOK.y = e.clientY / innerHeight; });
function drawGaze() {
  const c = $('gaze'), w = innerWidth, h = innerHeight; LOOK.open += (LOOK.want - LOOK.open) * .035;
  if (LOOK.open < .02) { if (c.width) c.width = 0; return; }
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'), j = () => (Math.random() - .5) * 3; g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.strokeStyle = '#e8e8ee'; g.fillStyle = '#060608';
  EYES.slice(0, LOOK.n).forEach(([ex, ey, s], i) => {
    const x = ex * w, y = ey * h, a = 46 * s * Math.min(1, h / 700), blink = Math.sin(performance.now() / 1300 + i * 2.7) > .985 ? .05 : 1, b = a * .56 * LOOK.open * blink, d = Math.hypot(LOOK.x * w - x, LOOK.y * h - y) || 1, px = x + (LOOK.x * w - x) / d * a * .34, py = y + (LOOK.y * h - y) / d * b * .4;
    g.globalAlpha = Math.min(1, LOOK.open * 1.1) * .85; g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(x - a + j(), y + j()); g.quadraticCurveTo(x + j(), y - b * 2 + j(), x + a + j(), y + j()); g.quadraticCurveTo(x + j(), y + b * 1.8 + j(), x - a + j(), y + j()); g.fill(); g.stroke();
    if (b > a * .12) { g.save(); g.clip(); g.lineWidth = 3; g.beginPath(); for (let t = 0; t < 22; t++) g.lineTo(px + Math.cos(t * .9) * a * (.1 + t * .008) + j() * .6, py + Math.sin(t * .9) * a * (.1 + t * .008) + j() * .6); g.stroke(); g.restore(); }
  });
}
function restart(el, cls) { el.classList.remove('shake', 'glitch', 'heart', 'zoom'); if (cls) { void el.offsetWidth; el.classList.add(cls); } }
function show(i, quiet = false) {
  clearTimeout(typing); clearTimeout(autoTimer); typing = 0;
  at = i; store.set('at', i);
  const before = story.beats[i - 1], b = story.beats[i], s = stateAt(i), talk = b.t === 's' || b.t === 'n', box = $('box'), solid = ['card', 'big', 'reveal', 'logo'].includes(b.t);
  if (b.bg || b.t === 'card') $('echo').replaceChildren();
  paintBg(s.bg); sound.music(s.bgm);
  const night = !PAPER.has(s.bg);
  if (night && s.drain >= 65 && !quiet) echo(before);
  LOOK.want = night && s.drain >= 80 && !['card', 'big', 'reveal', 'logo'].includes(b.t) ? 1 : 0; LOOK.n = s.drain >= 88 ? 8 : 5;
  $('vn').style.setProperty('--rot', night || s.drain >= 45 ? s.drain / 100 : 0); $('box').style.setProperty('--lean', (i * 7 % 5 - 2) * .7);
  if (b.sfx && !quiet) sound.fx(b.sfx); if (b.t === 'reveal') sound.fx('impact'); if (b.t === 'logo') { sound.fx('glitch'); sound.fx('impact'); }
  if (b.t === 'card' && i > 0) sound.fx('page');
  if (b.fx === 'heart') sound.fx('heart');
  const tail = paintActors(s.cast, b.t === 's' ? b.f || '-' : '', s.drain / 100);
  restart($('vn'), ['shake', 'glitch', 'heart', 'zoom'].includes(b.fx) ? b.fx : '');
  $('veil').classList.toggle('on', b.fx === 'black');
  $('prog').style.transform = `scaleX(${(i + 1) / story.beats.length})`;
  $('card').className = `vn__card${solid ? ' solid' : ''}${i === 0 ? ' first' : ''}`;
  $('card').replaceChildren(...(talk ? [] : [cardFor(b)])); revealed?.bake();
  $('live').textContent = (b.w ? `${b.w}: ` : '') + plain(b);
  box.className = `vn__box${talk ? '' : ' hide'}${b.t === 'n' ? ' note' : !b.f ? ' far' : dark(b.f) ? ' dark' : ''}${b.t === 's' && /!!$/.test(b.x) ? ' loud' : ''}`;
  preload(i);
  if (!talk) { lastWho = ''; return finish(b); }
  const who = b.t === 'n' ? 'note' : b.w;
  if (who !== lastWho) { void box.offsetWidth; box.classList.add('pop'); } lastWho = who;
  const r = box.getBoundingClientRect(); // 꼬리는 말하는 아이를 가리킵니다
  box.style.setProperty('--tail', `${((tail / 100 * innerWidth - r.left) / r.width * 100).toFixed(1)}%`);
  $('who').textContent = b.w || '';
  const text = $('text'), full = b.x, voice = b.t === 'n' ? 'note' : b.f ? idOf(b.f) : 'crowd', pace = b.t === 'n' ? 30 : (PACE[voice] ?? 36) + (b.f && dark(b.f) ? 14 : 0);
  let n = 0;
  const draw = () => text.replaceChildren(full.slice(0, n), make('u', '', full.slice(n))); // 아직 안 나온 글자도 자리를 차지해 줄이 밀리지 않습니다
  if (STILL) { n = full.length; draw(); return finish(b); }
  const tick = () => {
    const ch = full[n++]; draw();
    if (/[가-힣A-Za-z0-9]/.test(ch)) sound.blip(voice, !!b.f && dark(b.f), n);
    if (n >= full.length) { typing = 0; return finish(b); }
    typing = setTimeout(tick, pace + (/[.…,]/.test(ch) ? 130 : /[!?]/.test(ch) ? 90 : ch === ' ' ? 12 : 0));
  };
  draw(); typing = setTimeout(tick, 60);
}
function finish(b) { $('box').classList.add('done'); if (auto && at > 0) autoTimer = setTimeout(next, 1200 + plain(b).length * 60); }
function preload(i) {
  for (const b of story.beats.slice(i + 1, i + 14)) {
    for (const v of [...(b.on ?? []), ...(b.t === 's' && b.f ? [`${b.f}:${b.e || ''}`] : []), ...(b.t === 'reveal' ? [b.f] : [])]) { const [f, e] = v.split(':'); layersOf(f, e).forEach(pic); }
    if (b.t === 'reveal') { pic(`${b.f}-deco`); pic(`${b.f}-n`); }
    if (b.bg) for (const f of [0, 1, 2]) new Image().src = `${BASE}assets/bg/${b.bg}-${f}.webp`;
    if (b.bgm) sound.load(b.bgm);
  }
}
function next() {
  if (!story || view !== 'vn') return;
  if (typing) { clearTimeout(typing); typing = 0; $('text').textContent = story.beats[at].x; return finish(story.beats[at]); }
  if (at + 1 < story.beats.length) return show(at + 1);
  leaveStory();
}
function leaveStory() { pauseAuto(); clearTimeout(typing); typing = 0; store.set('done', '1'); store.set('at', 0); go('battle'); }
async function startStory(i) {
  go('vn');
  try {
    if (!story) { const r = await fetch(`${BASE}story.json?v=7`); if (!r.ok) throw new Error(`story ${r.status}`); story = await r.json(); }
  } catch {
    const d = make('div', 'ch'), again = make('button', 'btn', '다시 불러오기'); again.type = 'button'; again.addEventListener('click', (e) => { e.stopPropagation(); startStory(i); });
    d.append(make('h2', '', '이야기를 못 불러왔어요'), make('p', '', '인터넷 연결을 확인하고 다시 눌러 주세요'), again); $('card').className = 'vn__card solid'; $('card').replaceChildren(d); $('box').className = 'vn__box hide'; return;
  }
  if (!$('chaps').children.length) $('chaps').append(...story.chapters.map((c) => { const li = make('li'), b = make('button'); b.type = 'button'; b.dataset.i = c.i; b.append(make('small', '', c.l), make('span', '', c.x)); li.append(b); return li; }));
  preloadBattle();
  // 보다가 나갔다면 그 챕터의 처음부터 다시 엽니다
  show(story.chapters.findLast((c) => c.i <= i)?.i ?? 0);
}
$('vn').addEventListener('click', (e) => { if (!e.target.closest('.vn__bar, .vn__skip')) next(); });
$('b-skip').addEventListener('click', leaveStory);
$('b-auto').addEventListener('click', () => { auto = !auto; $('b-auto').setAttribute('aria-pressed', auto); clearTimeout(autoTimer); if (auto && !typing && story) finish(story.beats[at]); });
function pauseAuto() { auto = false; clearTimeout(autoTimer); $('b-auto').setAttribute('aria-pressed', 'false'); }
$('b-chap').addEventListener('click', (e) => {
  if (!story) return; pauseAuto();
  const now = story.chapters.findLast((c) => c.i <= at);
  for (const b of $('chaps').querySelectorAll('button')) b.toggleAttribute('aria-current', Number(b.dataset.i) === now?.i);
  openPanel($('p-chap'), e.currentTarget);
});
$('chaps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { $('p-chap').close(); show(Number(b.dataset.i), true); } });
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
// 자리: [가로 %, 키 vh, (세로 화면 전용) 획에서 떨어진 거리 vh, 시차, 앞뒤]
const FRONT = { wide: [47, 66], tall: [45, 53] }; // 기여도 100%일 때 획의 왼쪽 끝과 오른쪽 끝 높이(vh)
const TOP = {
  'n-gemmie': [[7, 47, 0, -6, 3], [17, 20, -17, -5, 3]], 'n-yuzuha': [[20.5, 52, 0, -7, 2], [17, 22, -34, -4, 1]], 'n-geepy': [[34, 53, 0, -6, 1], [50, 22, -38, -4, 1]],
  'n-grokie': [[66, 58, 0, -7, 1], [83, 21, -18.5, -5, 3]], 'n-gitcat': [[79, 62, 0, -9, 2], [83, 22, -36, -4, 1]], 'n-clau': [[92.5, 68, 0, -12, 3], [50, 25, -27, -6, 2]],
};
const LOW = {
  clau: [[6.5, 63, 0, -14, 2], [17, 22, 2, -7, 2]], gitcat: [[21.5, 55, 0, -10, 3], [17, 22, 18, -8, 4]], yuzuha: [[34.5, 52, 0, -8, 1], [39, 21, 14, -6, 3]],
  grokie: [[66, 48, 0, -8, 1], [83, 21, 2, -7, 2]], geepy: [[79, 45, 0, -9, 2], [83, 21, 17, -8, 4]], gemmie: [[92, 33, 0, -10, 3], [61, 15, 19, -8, 5]],
};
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
const wide = matchMedia('(min-aspect-ratio: 4/5)');
const units = [];
function buildUnits() {
  for (const [box, set] of [['crew', CREW], ['foes', FOES]]) Object.entries(set).forEach(([f, [say, mood]], i) => {
    const put = (layers, back) => {
      const el = make('div', 'unit'), breath = make('div', 'breath'), art = new Doodle(layers, { drain: dark(f) ? 0 : .12, amp: back ? 3 : 2 });
      breath.style.setProperty('--b', `${3 + i % 3 * .5}s`); breath.style.setProperty('--d', `${-i * .8}s`); breath.append(art.el); el.append(breath); $(box).append(el);
      const u = { el, f, art, back, mood }; units.push(u); return u;
    };
    if (box === 'foes') put([`${f}-deco`], true).el.setAttribute('aria-hidden', 'true'); // 붉은 조각과 펫은 맨 뒤에 두어 얼굴을 가리지 않습니다
    const u = put(layersOf(f, mood)), hit = make('button', 'unit__hit');
    hit.type = 'button'; hit.setAttribute('aria-label', `${dark(f) ? '널 ' : ''}${KO[idOf(f)]}`); hit.addEventListener('click', () => speak(u, say)); u.el.append(hit); layersOf(f, 's').forEach(pic);
  });
}
const mixTo = (a, b, t) => a + (b - a) * t;
/** 지금 획의 양 끝 높이(vh) */
function front() { const [l, r] = FRONT[wide.matches ? 'wide' : 'tall'], q = 1 - shown / 100; return [l - q * (r + 6), r - q * (r + 6)]; }
/** full이면 그림을 새 크기로 다시 굽습니다. 숫자가 굴러가는 동안에는 자리만 옮깁니다 */
function placeUnits(full = true) {
  const k = wide.matches ? 0 : 1, fit = k ? 1 : Math.min(1.1, Math.max(.6, innerWidth / innerHeight / 1.6)), [l, r] = front(), [l0, r0] = FRONT[k ? 'tall' : 'wide'], q = 1 - shown / 100;
  const box = $('battle').style; box.setProperty('--l', `${l}vh`); box.setProperty('--r', `${r}vh`);
  const eye = k ? 13 : 15.5; box.setProperty('--eye', `${Math.max(eye + 2, (l + r) / 2)}vh`);
  for (const u of units) {
    const foe = dark(u.f), [x, tall, off, depth, z] = (foe ? TOP : LOW)[u.f][k], at = x / 100, grow = foe ? 1 : 1 + q * (k ? .2 : .1), h = tall * fit * grow, s = u.el.style;
    const start = mixTo(l0, r0, at), y = foe ? mixTo(l, r, at) + (k ? off : -h * .64) : mixTo(start + (k ? off : 1.5), k ? start + off - 14 : 99 - h * .97, q);
    s.setProperty('--x', `${x}%`); s.setProperty('--y', `${y.toFixed(2)}vh`); s.setProperty('--h', `${h.toFixed(2)}vh`); s.setProperty('--z', u.back ? 0 : z); u.depth = depth;
    if (full) { u.art.bake(); u.art.draw(); }
  }
}
let bubbleTimer = 0;
function speak(u, text) {
  const r = u.el.getBoundingClientRect(), b = $('bubble');
  b.className = `say${dark(u.f) ? ' null' : ''}`; b.style.left = '0'; b.textContent = text;
  const half = b.offsetWidth / 2 + 10;
  b.style.left = `${Math.min(innerWidth - half, Math.max(half, r.left + r.width / 2))}px`; b.style.top = `${Math.max(b.offsetHeight + 64, r.top + r.height * .05)}px`;
  void b.offsetWidth; b.classList.add('on'); u.el.classList.remove('hop'); void u.el.offsetWidth; u.el.classList.add('hop');
  [...text].forEach((ch, k) => { if (/[가-힣]/.test(ch) && k < 14) setTimeout(() => sound.blip(idOf(u.f), dark(u.f), k), k * 60); });
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('on'), 2800);
}
// 하늘: 눈을 둘러싼 펜 낙서. 획 위쪽은 빨강, 아래쪽은 파랑입니다
const SKY = [make('canvas'), make('canvas'), make('canvas')], EYE = [make('canvas'), make('canvas'), make('canvas')], CUT = [make('canvas'), make('canvas'), make('canvas')];
let percent = 100, shown = 100, frame = 0;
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
    for (let i = 0; i < 230; i++) { // 가장자리와 바닥을 먹어 들어오는 검은 낙서
      const low = i % 5 < 3, x = r() * w, y = low ? h - Math.abs(r() + r() - 1) * h * .3 : r() * h * .16 * (r() < .5 ? 1 : .4), z = (26 + r() * 80) * k; g.strokeStyle = `rgb(4 4 6 / ${.55 + r() * .4})`; g.lineWidth = (3 + r() * 9) * k; g.beginPath();
      for (let t = 0; t < 7; t++) g.lineTo(x + (r() - .5) * z * 2 + (j() - .5) * 5, y + (r() - .5) * z + (j() - .5) * 5); g.stroke();
    }
  });
}
/** 전선: 두꺼운 펜으로 여러 번 덧그은 획 */
function bakeCut() {
  const k = Math.min(devicePixelRatio, 1.5), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), [l, rt] = front().map((v) => v / 100 * h);
  CUT.forEach((c, f) => {
    c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(63), j = seeded(520 + f); g.lineCap = 'round'; g.lineJoin = 'round';
    const pen = (col, wide, spread, n) => { g.strokeStyle = col; for (let i = 0; i < n; i++) { const a = (r() - .5) * spread * k, b = (r() - .5) * spread * k; g.lineWidth = wide * k * (.6 + r() * .7); g.beginPath(); for (let t = -1; t <= 41; t++) g.lineTo(t / 40 * w, l + (rt - l) * t / 40 + a + (b - a) * t / 40 + (j() - .5) * 5 * k); g.stroke(); } };
    pen('#f1f0ec', 11, 26, 5); pen('#060608', 9, 15, 6); pen('#f1f0ec', 2.4, 34, 3);
  });
}
/** 홍채: 안쪽으로 뻗친 털 같은 획. 빨간 몫이 곧 기여도입니다 */
function bakeEye() {
  const n = Math.max(200, Math.round($('eye').clientWidth * Math.min(devicePixelRatio, 1.5))), R = n / 2;
  EYE.forEach((c, f) => {
    c.width = c.height = n; const g = c.getContext('2d'), r = seeded(41), j = seeded(300 + f); g.fillStyle = '#050506'; g.beginPath(); g.arc(R, R, R * .97, 0, 7); g.fill(); g.lineCap = 'round';
    for (let i = 0; i < 1300; i++) {
      const u = r(), a = u * Math.PI * 2 - Math.PI / 2, p = shown / 100, red = u < p, edge = p > 0 && p < 1 ? Math.min(Math.abs(u - p), u, 1 - u) : 1, mix = Math.max(0, 1 - edge / .06), hue = red ? 354 - mix * 34 : 222 + mix * 78, out = R * (.955 - r() * .05), inn = R * (.6 + r() ** .6 * .24);
      g.strokeStyle = `hsl(${hue} 90% ${26 + r() * 32}% / .8)`; g.lineWidth = R * (.006 + r() * .016); g.beginPath(); g.moveTo(R + Math.cos(a) * out, R + Math.sin(a) * out);
      const b = a + (r() - .5) * .07 + (j() - .5) * .025; g.quadraticCurveTo(R + Math.cos(a) * (out + inn) / 2 + (j() - .5) * 4, R + Math.sin(a) * (out + inn) / 2 + (j() - .5) * 4, R + Math.cos(b) * inn, R + Math.sin(b) * inn); g.stroke();
    }
    g.strokeStyle = '#ececf0'; for (let q = 0; q < 3; q++) { g.lineWidth = R * .012; g.beginPath(); for (let t = 0; t <= 60; t++) { const a = t / 60 * Math.PI * 2.06, m = R * (.965 + (j() - .5) * .012); g.lineTo(R + Math.cos(a) * m, R + Math.sin(a) * m); } g.stroke(); }
  });
}
const blit = (el, src) => { if (el.width !== src.width || el.height !== src.height) { el.width = src.width; el.height = src.height; } el.getContext('2d').drawImage(src, 0, 0); };
function boilBattle() {
  frame++;
  if (frame % 2 === 0) { blit($('sky'), SKY[frame / 2 % 3]); const c = $('iris'); if (c.width) c.getContext('2d').clearRect(0, 0, c.width, c.height); blit(c, EYE[frame / 2 % 3]); const t = $('slash'); if (t.width) t.getContext('2d').clearRect(0, 0, t.width, t.height); blit(t, CUT[frame / 2 % 3]); }
  units.forEach((u, i) => { if ((i + frame) % 2 === 0) u.art.draw(); }); // 절반씩 나눠 그려 부담을 줄입니다
  if (frame % 11 === 0) { const live = units.filter((u) => !u.back), u = live[Math.floor(Math.random() * live.length)]; u.art.set(layersOf(u.f, 's')); setTimeout(() => u.art.set(layersOf(u.f, u.mood)), 150); }
}
function paintMeter() {
  $('num').textContent = shown < 10 && shown > 0 ? Math.max(.1, shown).toFixed(1) : String(Math.ceil(shown - .001)); $('meter').setAttribute('aria-valuenow', percent);
  const won = percent === 0 && shown === 0; $('battle').classList.toggle('won', won); $('foes').inert = won;
  if (won) for (const u of units) if (!dark(u.f)) u.mood = 'h';
  $('call-text').textContent = won ? '널 프로토콜이 멈췄습니다' : '모두 힘을 모아 0%로 만들어 주세요';
}
let roll = 0;
function setPercent(v) {
  percent = v; cancelAnimationFrame(roll);
  const from = shown, t0 = performance.now(), ms = STILL ? 0 : 1500; let last = 0;
  if (from === v) return paintMeter();
  const tick = (t) => { const p = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1; shown = p === 1 ? v : from + (v - from) * (1 - (1 - p) ** 4); paintMeter(); if (p < 1) { if (t - last > 90) { last = t; bakeEye(); bakeCut(); placeUnits(false); blit($('iris'), EYE[0]); $('slash').getContext('2d').clearRect(0, 0, $('slash').width, $('slash').height); blit($('slash'), CUT[0]); } roll = requestAnimationFrame(tick); } else layout(); };
  roll = requestAnimationFrame(tick);
}
async function pull() {
  const demo = LOCAL && new URLSearchParams(location.search).get('p');
  if (demo) return setPercent(Math.min(100, Math.max(0, Number(demo) || 0)));
  try {
    const r = await fetch('./api/state', { signal: AbortSignal.timeout(8000) }), s = r.ok ? await r.json() : null;
    if (Number.isFinite(s?.contribution) && s.contribution >= 0 && s.contribution <= 100) setPercent(s.contribution);
  } catch { /* 연결이 끊기면 마지막 값을 그대로 보여 주고, 다음 차례에 다시 묻습니다 */ }
}
let pullTimer = 0;
function layout() { placeUnits(); bakeSky(); bakeEye(); bakeCut(); frame = 1; boilBattle(); }
function startBattle() {
  if (!units.length) buildUnits();
  layout(); paintMeter(); sound.music('battle'); pull(); clearInterval(pullTimer); pullTimer = setInterval(() => { if (!document.hidden) pull(); }, POLL_MS);
}
function stopBattle() { clearInterval(pullTimer); }
// 가끔 문구가 떴다가, 아무 말도 오지 않은 채 사라집니다
setInterval(() => { if (view !== 'battle' || document.hidden || percent === 0) return; $('typing').classList.add('on'); setTimeout(() => $('typing').classList.remove('on'), 6500); }, 38000);
const TITLE = document.title;
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? '우리 바다 언제 가냐' : TITLE; });
let sizing = 0;
addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(() => { if (view === 'battle') layout(); else for (const a of actors.values()) { a.art.bake(); a.art.draw(); } }, 120); });
if (!STILL && matchMedia('(hover: hover)').matches) $('battle').addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  for (const u of units) { u.el.style.setProperty('--px', `${(x * u.depth).toFixed(1)}px`); u.el.style.setProperty('--py', `${(y * u.depth * .4).toFixed(1)}px`); }
});
$('open-missions').addEventListener('click', (e) => openPanel($('p-missions'), e.currentTarget));
$('t-story').addEventListener('click', () => startStory(0));

// 처음 온 사람은 언제나 스토리부터, 다 봤거나 건너뛴 사람은 대결로
startBoil();
if (store.get('done')) go('battle'); else startStory(Number(store.get('at')) || 0);
