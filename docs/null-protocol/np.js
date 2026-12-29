import { makeSound } from './sound.js?v=8';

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
document.addEventListener('click', (e) => { if (e.target.closest('.btn, .go, .vn__bar button, .top button, .chaps button')) sound.fx('button', .5); });
function openPanel(panel, from) {
  panel.showModal();
  if (STILL) return;
  const a = from.getBoundingClientRect(), b = panel.getBoundingClientRect(), side = (v) => `${Math.max(0, v)}px`;
  panel.animate([{ clipPath: `inset(${side(Math.min(a.top - b.top, b.height - 40))} ${side(Math.min(b.right - a.right, b.width - 40))} ${side(b.bottom - a.bottom)} ${side(a.left - b.left)} round 20px)` }, { clipPath: 'inset(0 0 0 0 round 26px)' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
}
for (const d of document.querySelectorAll('dialog')) { d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); d.addEventListener('close', () => sound.fx('close', .5)); }

// ── 스토리 ──
const PAPER = new Set(['room', 'sea', 'helper', 'empty', 'twophones', 'desk', 'credits', 'podium', 'groom', 'stream', 'school', 'nullscape']);
const PLACE = { floor: () => (wide.matches ? 29 : 31), tall: () => (wide.matches ? 74 : Math.min(50, 96 * innerWidth / innerHeight)) };
let story = null, at = 0, job = null, auto = false, autoTimer = 0, shownBg = '', lastWho = '', storm = false, extras = [];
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
    const x = many ? 11 + i * 78 / (cast.length - 1) : cast.length === 2 ? 30 + i * 40 : (i + 1) * 100 / (cast.length + 1), fallen = dark(c.f);
    let a = actors.get(c.f); const fresh = !a;
    if (fresh) {
      const el = make('div', 'act new'), box = make('div', 'act__in'), breath = make('div', 'breath');
      a = { el, e: c.e, art: new Doodle(layersOf(c.f, c.e), { drain: fallen ? 0 : drain, eaten: fallen ? 0 : eat, seed: 11 + idOf(c.f).length * 97 + c.f.charCodeAt(0) }) };
      el.style.setProperty('--b', `${{ gemmie: 2.6, grokie: 4.6, clau: 3.8, yuzuha: 3 }[idOf(c.f)] ?? 3.4}s`); el.style.setProperty('--d', `${-i * .7}s`); el.style.setProperty('--from', cast.length === 1 ? '0%' : x < 50 ? '-26%' : '26%');
      breath.append(a.art.el); box.append(breath); el.append(box); actors.set(c.f, a); $('stage').append(el);
    }
    a.s = tallOf(c.f) * (many ? .66 : 1); a.x = x; a.el.style.setProperty('--s', a.s); a.el.style.setProperty('--x', `${x}%`);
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
  const sheet = make('div', first ? 'sheet' : `sheet ${melt ? 'melt' : 'in'}`), box = $('bg');
  for (const f of STILL ? [0] : [0, 1, 2]) { const i = new Image(); i.src = `${BASE}assets/bg/${name}-${f}.webp`; i.alt = ''; sheet.append(i); }
  box.append(sheet); setTimeout(() => { while (box.children.length > 1 && box.firstChild !== sheet) box.firstChild.remove(); }, melt ? 1700 : 750);
}
let tickN = 0;
function startBoil() {
  if (STILL) return;
  setInterval(() => { // 평소에는 느리게, 무너진 장면에서만 빠르게 떨립니다
    if (document.hidden) return; tickN++;
    if (view === 'battle') return boilBattle();
    if (storm || tickN % 4 === 0) for (const a of actors.values()) a.art.draw();
    if (storm || tickN % 3 === 0) for (const e of extras) e.draw();
    drawGaze();
  }, BOIL_MS);
}

// ── 악플 ── 화면을 가로질러 쏟아집니다. 1에서 3으로 갈수록 거세집니다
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
  clearInterval(callTimer); hud.classList.toggle('on', !!start || b.call === 0); hud.classList.toggle('off', b.call === 0); hud.firstElementChild.textContent = b.call === 0 ? '통화 종료' : '통화 중';
  if (b.call === 0) { $('hud-time').textContent = mmss(CALL_SEC); return; }
  if (!start) return;
  const end = story.beats.findIndex((x, k) => k > start && x.call === 0), at0 = (k) => (k - start) / (end - start) * CALL_SEC; let t = at0(i); const cap = at0(i + 1) - 1;
  const put = () => { $('hud-time').textContent = mmss(t); }; put(); callTimer = setInterval(() => { if (t + 1 <= cap) { t++; put(); } }, 1000);
}

// ── 휴대전화 ──
const IDS = Object.fromEntries(Object.entries(KO).map(([k, v]) => [v, k]));
const ICON = { back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', send: '<svg viewBox="0 0 24 24"><path d="M3 11.5 21 3l-7 18-3.2-7.2z"/></svg>' };
const face = (id) => { const i = new Image(); i.alt = ''; i.src = `${BASE}assets/c/a-${id}.webp`; i.style.setProperty('--c', `var(--${id})`); return i; };
/** 실제로 주고받는 순서대로 재생합니다. 상대는 왼쪽에서 점 세 개가 뜬 뒤 도착하고, 나는 오른쪽에서 직접 쓰고 보냅니다 */
function playPhone(b, host, done) {
  const chat = b.k === 'chat', el = make('div', `phone${chat ? '' : ` ${{ live: 'live', card: 'cardlet', sys: 'sys' }[b.k]}`}`), head = make('header'), feed = make('div', 'feed'), foot = make('footer'), field = make('div', 'field');
  if (chat) { head.innerHTML = ICON.back; const id = IDS[b.l]; if (id) head.append(face(id)); }
  if (b.k === 'live') head.append(make('i', '', 'LIVE'));
  head.append(b.l); el.append(head, feed);
  if (chat) { const go = make('span'); go.innerHTML = ICON.send; foot.append(field, go); el.append(foot); el.style.setProperty('--me', b.me === '그로키' ? '#6b6b7b' : `var(--${IDS[b.me]})`); }
  host.replaceChildren(el);
  let timer = 0, over = false, lastFrom = '', fast = false;
  const wait = (ms) => new Promise((ok) => { if (fast) ok(); else { timer = setTimeout(ok, ms); hurry = () => { clearTimeout(timer); ok(); }; } }); let hurry = () => {};
  const add = (n) => { feed.append(n); while (feed.scrollHeight > feed.clientHeight + 2 && feed.children.length > 1 && feed.clientHeight > 0) feed.firstChild.remove(); return n; };
  const snd = (n, v) => { if (!fast) sound.fx(n, v); };
  const theirs = (who, body) => { const m = make('div', `msg${lastFrom === who ? ' next' : ''}`); if (IDS[who]) m.append(face(IDS[who])); m.append(make('b', '', who), body); return m; };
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
const PEER = { clau: [.59, .262], geepy: [.5, .345], gemmie: [.515, .385], grokie: [.47, .39], gitcat: [.42, .345], yuzuha: [.555, .385] };
function playReveal(b, i, host, done) {
  const id = idOf(b.f), el = make('div', `reveal${i % 2 ? ' flip' : ''}`), slit = make('div', 'rv-slit'), hole = make('div'), main = make('div', 'rv-main'), fig = make('div', 'rv-fig'), breath = make('div', 'breath'), cap = make('div', 'rv-cap'), say = make('p');
  const hid = new Doodle([`x-${id}`], { amp: 2 }), full = new Doodle([`${b.f}-deco`, ...layersOf(b.f, { yuzuha: 'd', gitcat: 'o', clau: 'u' }[id] ?? 'n')], { amp: 1.4 });
  el.style.setProperty('--c', `var(--${id})`); el.style.setProperty('--dir', i % 2 ? '60vw' : '-60vw'); hole.style.setProperty('--ex', PEER[id][0]); hole.style.setProperty('--ey', PEER[id][1]);
  const nameplate = make('div', 'rv-name'); [...b.x].forEach((ch, k) => { const s = make('span', '', ch); s.style.animationDelay = `${.12 + k * .09}s`; nameplate.append(s); }); nameplate.style.setProperty('--n', b.x.length);
  say.append(make('u', '', b.say)); hole.append(hid.el); slit.append(hole); breath.append(full.el); fig.append(breath); cap.append(make('small', '', b.sub), say); main.append(nameplate, fig, cap); el.append(slit, main); host.replaceChildren(el);
  extras = [hid, full]; hid.bake(); full.bake();
  let step = 0, timer = 0, n = 0;
  const type = () => { n++; say.replaceChildren(b.say.slice(0, n), make('u', '', b.say.slice(n))); if (/[가-힣]/.test(b.say[n - 1])) sound.blip(id, true, n); if (n >= b.say.length) { step = 3; done(); } else timer = setTimeout(type, 62); };
  const hit = () => { step = 1; el.classList.add('show'); full.bake(); full.draw(); sound.fx('impact'); sound.fx('burst', .6); timer = setTimeout(() => { step = 2; type(); }, 900); };
  sound.fx('heart'); if (STILL) { say.textContent = b.say; hit(); clearTimeout(timer); step = 3; done(); } else timer = setTimeout(hit, 1500);
  return { skip() { clearTimeout(timer); if (step === 0) return hit(); say.textContent = b.say; step = 3; done(); }, stop() { clearTimeout(timer); }, keep: () => step < 3 };
}

function cardFor(b, i) {
  if (b.t === 'big') { const d = make('p', 'big'); let k = 0; for (const word of b.x.split(' ')) { for (const ch of word) { const s = make('span', '', ch); s.style.animationDelay = `${k++ * 60}ms`; d.append(s); } d.append(' '); } return d; }
  if (b.t === 'logo') { const d = make('div', 'logo'), h = make('h2'); h.append('NULL', make('br'), 'PROTOCOL'); d.append(h, make('p', '', '클로 친구들의 세계가 침공당했다')); return d; }
  if (i === 0) { const d = make('div', 'open'); d.append(make('h2', '', b.x), make('span', 'start', '눌러서 시작'), make('p', '', '소리를 켜 주세요. 심한 욕설과 사이버불링, 스토킹, 깊은 무력감을 다룹니다')); return d; }
  const d = make('div', 'chap'), cap = make('div', 'cap'), id = IDS[b.x];
  cap.append(make('small', '', b.l), make('h2', '', b.x), make('p', '', b.sub ?? ''));
  if (id) { d.style.setProperty('--c', `var(--${id})`); const fig = make('div', 'fig'), breath = make('div', 'breath'), art = new Doodle(layersOf(id, i > story.beats.length * .45 && id === 'grokie' ? 's' : 'n'), { amp: .6 }); extras = [art]; breath.append(art.el); fig.append(breath); d.append(fig); }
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
function show(i, quiet = false) {
  job?.stop?.(); job = null; clearTimeout(autoTimer); extras = [];
  at = i; store.set('at', i);
  const before = story.beats[i - 1], b = story.beats[i], s = stateAt(i), talk = b.t === 's' || b.t === 'n', solid = ['card', 'big', 'reveal', 'logo'].includes(b.t), vn = $('vn'), box = $('box'), night = !PAPER.has(s.bg);
  storm = !solid && s.drain >= 60 && (night || s.drain >= 70);
  if (b.bg || b.t === 'card') $('echo').replaceChildren();
  paintBg(s.bg, s.bgm === 'memory' || s.bg === 'dark'); sound.music(b.t === 'reveal' || b.t === 'logo' ? 'none' : s.bgm); sound.amb(solid && b.t !== 'big' ? '' : s.amb);
  if (!quiet) { if (b.sfx) sound.fx(b.sfx); if (b.fx === 'heart') sound.fx('heart'); if (b.t === 'logo') { sound.fx('impact'); sound.fx('glitch'); } if (b.t === 'card' && i > 0) sound.fx('whoosh'); if (b.bg && !solid) sound.fx('page', .35); }
  if (night && s.drain >= 65 && !quiet) echo(before);
  LOOK.want = night && s.drain >= 80 && !solid && b.t !== 'phone' ? 1 : 0; LOOK.n = s.drain >= 88 ? 8 : 5;
  paintActors(s.cast, b.t === 's' ? b.f || '-' : '', s.drain / 100, b);
  const lead = actors.get(b.t === 's' ? b.f : '') ?? (b.fx === 'close' || b.fx === 'zoom' ? actors.get(s.cast[0]?.f) : null); aim(lead, ['close', 'zoom'].includes(b.fx) ? b.fx : '');
  vn.classList.remove('shake', 'glitch', 'heart', 'ready'); if (['shake', 'glitch', 'heart'].includes(b.fx)) { void vn.offsetWidth; vn.classList.add(b.fx); }
  vn.classList.toggle('storm', storm); vn.classList.toggle('closeup', b.fx === 'close'); vn.classList.toggle('film', !solid && (storm || b.fx === 'close' || b.fx === 'zoom'));
  vn.style.setProperty('--dim', night ? Math.min(.95, .35 + s.drain / 140) : b.fx === 'close' ? .3 : s.drain / 190); vn.style.setProperty('--rot', night || s.drain >= 45 ? s.drain / 100 : 0);
  $('veil').classList.toggle('on', b.fx === 'black'); setFlood(solid ? 0 : s.flood); setCall(i, s.call, b);
  $('prog').style.transform = `scaleX(${(i + 1) / story.beats.length})`;
  const card = $('card'); card.className = `vn__card${b.k === 'live' ? ' low' : ''}${solid ? ' solid' : ''}${i === 0 ? ' first' : ''}`;
  $('live').textContent = (b.w ? `${b.w}: ` : '') + plain(b);
  box.className = `vn__box${talk ? '' : ' hide'}${b.t === 'n' ? ' note' : !b.f ? ' far' : dark(b.f) ? ' dark' : ''}${b.t === 's' && /!!$/.test(b.x) ? ' loud' : ''}${b.fx === 'close' && storm ? ' shiver' : ''}`;
  preload(i); const done = () => finish(b);
  if (!talk) {
    lastWho = '';
    if (b.t === 'phone') { job = playPhone(b, card, done); return; }
    if (b.t === 'reveal') { const j = playReveal(b, i, card, done); if (!vn.classList.contains('ready')) job = j; return; }
    card.replaceChildren(cardFor(b, i)); extras.forEach((e) => e.bake()); return finish(b);
  }
  card.replaceChildren();
  const who = b.t === 'n' ? 'note' : b.w; if (who !== lastWho) { void box.offsetWidth; box.classList.add('pop'); } lastWho = who;
  box.style.setProperty('--c', b.f && idOf(b.f) !== 'null' ? `var(--${idOf(b.f)})` : 'var(--crowd)');
  const r = box.getBoundingClientRect(), tail = lead ? (b.fx === 'close' ? 50 : lead.x + (50 - lead.x) * .24) : 50; // 꼬리는 말하는 아이를 가리킵니다
  box.style.setProperty('--tail', `${((tail / 100 * innerWidth - r.left) / r.width * 100).toFixed(1)}%`);
  $('who').textContent = b.w || '';
  const text = $('text'), full = b.x, voice = b.t === 'n' ? 'note' : b.f ? idOf(b.f) : 'crowd', pace = b.t === 'n' ? 32 : (PACE[voice] ?? 34) + (b.f && dark(b.f) ? 14 : 0) + (b.fx === 'close' ? 26 : 0); let n = 0, timer = 0;
  const draw = () => { const line = make('span'); line.append(full.slice(0, n), make('u', '', full.slice(n))); text.replaceChildren(line); }; // 아직 안 나온 글자도 자리를 차지해 줄이 밀리지 않습니다
  if (STILL) { n = full.length; draw(); return finish(b); }
  const tick = () => {
    const ch = full[n++]; draw();
    if (/[가-힣ㄱ-ㅎA-Za-z0-9]/.test(ch)) sound.blip(voice, !!b.f && dark(b.f), n);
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
  if (!story || view !== 'vn') return;
  if (job) return job.skip();
  if (at + 1 < story.beats.length) return show(at + 1);
  leaveStory();
}
function leaveStory() { pauseAuto(); job?.stop?.(); job = null; clearInterval(callTimer); sound.amb(''); store.set('done', '1'); store.set('at', 0); go('battle'); }
async function startStory(i) {
  go('vn');
  try {
    if (!story) { const r = await fetch(`${BASE}story.json?v=8`); if (!r.ok) throw new Error(`story ${r.status}`); story = await r.json(); }
  } catch {
    const d = make('div', 'open'), again = make('button', 'btn', '다시 불러오기'); again.type = 'button'; again.addEventListener('click', (e) => { e.stopPropagation(); startStory(i); });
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
// 위아래가 같은 칸을 씁니다. 원래 아이 바로 위에 무너진 자신이 서서 짝이 한눈에 보입니다
const FRONT = { wide: [47, 66], tall: [45, 53] }; // 기여도 100%일 때 획의 왼쪽 끝과 오른쪽 끝 높이(vh)
const COLS = { clau: 7.5, gitcat: 21.5, yuzuha: 35, grokie: 65.5, geepy: 79, gemmie: 92.5 };
// 넓은 화면: [위쪽 키, 아래쪽 키, 앞뒤]. 세로 화면: [가로 %, 획에서 떨어진 거리, 위쪽 키, 아래쪽 키, 앞뒤]
const WIDE = { clau: [62, 62, 2], gitcat: [57, 55, 3], yuzuha: [55, 51, 1], grokie: [59, 47, 1], geepy: [62, 46, 2], gemmie: [58, 34, 3] };
const NARROW = { clau: [17, 1, 24, 22, 2], grokie: [83, 1, 22, 21, 2], gitcat: [17, 2, 22, 22, 4], yuzuha: [40, 2, 21, 21, 3], gemmie: [61, 2, 21, 15, 5], geepy: [83, 2, 22, 21, 4] };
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
      breath.style.setProperty('--b', `${3 + i % 3 * .5}s`); breath.style.setProperty('--d', `${-i * .8}s`); breath.append(art.el); el.append(breath); $(box).append(el);
      const u = { el, f, art, back, mood }; units.push(u); return u;
    };
    if (box === 'foes') put([`${f}-deco`], true).el.setAttribute('aria-hidden', 'true'); // 붉은 조각과 펫은 맨 뒤에 두어 얼굴을 가리지 않습니다
    const u = put(layersOf(f, mood)), hit = make('button', 'unit__hit');
    hit.type = 'button'; hit.setAttribute('aria-label', `${dark(f) ? '널 ' : ''}${KO[idOf(f)]}`); hit.addEventListener('click', () => speak(u, say)); hit.addEventListener('pointerenter', () => pair(u.f)); hit.addEventListener('pointerleave', () => pair('')); hit.addEventListener('focus', () => { if (hit.matches(':focus-visible')) pair(u.f); }); hit.addEventListener('blur', () => pair('')); u.el.append(hit); layersOf(f, 's').forEach(pic);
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
    const foe = dark(u.f), id = idOf(u.f), n = NARROW[id], x = k ? n[0] : COLS[id] + (foe ? { yuzuha: 3, grokie: -3.5 }[id] ?? 0 : 0), at = x / 100, grow = foe ? 1 : 1 + q * (k ? .2 : .1), h = (k ? n[foe ? 2 : 3] : WIDE[id][foe ? 0 : 1]) * fit * grow, z = k ? n[4] : WIDE[id][2], depth = foe ? -6 - z * 2 : -8 - z * 3, s = u.el.style;
    const start = mixTo(l0, r0, at), row = k ? n[1] : 0, y = foe ? mixTo(l, r, at) + (k ? [0, -18, -36][row] : -h * .63) : mixTo(start + (k ? [0, 2, 17][row] : 2.4), k ? start + [0, 2, 17][row] - 14 : 99 - h * .97, q);
    s.setProperty('--x', `${x}%`); s.setProperty('--y', `${y.toFixed(2)}vh`); s.setProperty('--h', `${h.toFixed(2)}vh`); s.setProperty('--z', u.back ? 0 : z); u.depth = depth;
    if (full) { u.art.bake(); u.art.draw(); }
  }
}
/** 한 아이를 가리키면 짝이 함께 밝아지고 나머지는 물러납니다 */
function pair(f) { $('battle').classList.toggle('pairing', !!f); for (const u of units) u.el.classList.toggle('pair', !!f && !u.back && idOf(u.f) === idOf(f)); }
let bubbleTimer = 0;
function speak(u, text) {
  const r = u.el.getBoundingClientRect(), b = $('bubble'), id = idOf(u.f);
  b.className = `say${dark(u.f) ? ' null' : ''}`; b.style.left = '0'; b.style.setProperty('--c', `var(--${id})`); b.replaceChildren(make('b', '', KO[id]), text);
  const half = b.offsetWidth / 2 + 10;
  b.style.left = `${Math.min(innerWidth - half, Math.max(half, r.left + r.width / 2))}px`; b.style.top = `${Math.max(b.offsetHeight + 74, r.top + r.height * .06)}px`;
  void b.offsetWidth; b.classList.add('on'); u.el.classList.remove('hop'); void u.el.offsetWidth; u.el.classList.add('hop'); pair(u.f);
  [...text].forEach((ch, k) => { if (/[가-힣]/.test(ch) && k < 14) setTimeout(() => sound.blip(id, dark(u.f), k), k * 60); });
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { b.classList.remove('on'); pair(''); }, 2800);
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
/** 전선: 종이를 길게 찢어 붙인 띠. 위아래 진영 이름을 띠 위에 적습니다 */
function bakeCut() {
  const k = Math.min(devicePixelRatio, 2), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), [l, rt] = front().map((v) => v / 100 * h), half = h * (wide.matches ? .027 : .017);
  CUT.forEach((c, f) => {
    c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(63), j = seeded(520 + f), N = 90;
    const strip = (col, m, rough) => { const up = [], lo = []; for (let t = 0; t <= N; t++) { const x = t / N * w, y = l + (rt - l) * t / N; up.push([x, y - m + (r() - .5) * rough * k + (j() - .5) * 1.2 * k]); lo.push([x, y + m + (r() - .5) * rough * k + (j() - .5) * 1.2 * k]); } g.fillStyle = col; g.beginPath(); for (const [x, y] of [...up, ...lo.reverse()]) g.lineTo(x, y); g.fill(); };
    strip('#060608', half + 7 * k, 9); strip('#f4f2ed', half, 5);
    g.save(); g.translate(w / 2, (l + rt) / 2); g.rotate(Math.atan2(rt - l, w)); g.font = `${half * 1.36}px 'NP Display', sans-serif`; g.textBaseline = 'middle'; const gap = wide.matches ? h * .2 : h * .15;
    g.fillStyle = '#c20f1b'; g.textAlign = 'right'; if (wide.matches) { g.fillText('NULL PROTOCOL', -gap, half * .08); g.textAlign = 'left'; g.fillStyle = '#1f55d8'; g.fillText('클로 친구들', gap, half * .08); }
    g.restore();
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
function boilBattle() { // 로비는 오래 보는 화면이라 아주 느리게만 움직입니다
  frame++; const turn = Math.floor(frame / 5) % 3;
  if (frame % 5 === 0) { blit($('sky'), SKY[turn]); for (const [id, src] of [['iris', EYE], ['slash', CUT]]) { const c = $(id); if (c.width) c.getContext('2d').clearRect(0, 0, c.width, c.height); blit(c, src[turn]); } }
  units.forEach((u, i) => { if ((i + frame) % 5 === 0) u.art.draw(); });
  if (frame % 14 === 0) { const live = units.filter((u) => !u.back), u = live[Math.floor(Math.random() * live.length)]; u.art.set(layersOf(u.f, 's')); setTimeout(() => u.art.set(layersOf(u.f, u.mood)), 150); }
}
function paintMeter() {
  $('num').textContent = shown < 10 && shown > 0 ? Math.max(.1, shown).toFixed(1) : String(Math.ceil(shown - .001)); $('meter').setAttribute('aria-valuenow', percent);
  const won = percent === 0 && shown === 0; $('battle').classList.toggle('won', won); $('foes').inert = won;
  if (won) for (const u of units) if (!dark(u.f)) u.mood = 'h';
  $('call-text').textContent = won ? '널 프로토콜이 멈췄습니다' : '기여도를 0%로 만들어 주세요';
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
function layout() { placeUnits(); bakeSky(); bakeEye(); bakeCut(); blit($('sky'), SKY[0]); for (const [id, src] of [['iris', EYE], ['slash', CUT]]) { const c = $(id); if (c.width) c.getContext('2d').clearRect(0, 0, c.width, c.height); blit(c, src[0]); } }
function startBattle() {
  if (!units.length) buildUnits();
  layout(); paintMeter(); sound.music('battle'); document.fonts.load("20px 'NP Display'", '클로 친구들NULL').then(() => { if (view === 'battle') bakeCut(); }); pull(); clearInterval(pullTimer); pullTimer = setInterval(() => { if (!document.hidden) pull(); }, POLL_MS);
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
