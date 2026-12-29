// 그림과 소리는 GitHub Pages에서 받습니다. ftvot.studio(Cloudflare 무료 경로)는 국내에서 큰 파일이 느립니다.
const LIVE = location.hostname.endsWith('ftvot.studio');
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const BASE = LIVE ? 'https://ftvot-studio.github.io/null-protocol/' : './';
const ART = `${BASE}assets/c/`;
const POLL_MS = 30000;
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem(`np.${k}`); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(`np.${k}`, v); } catch { /* 저장이 막힌 브라우저에서는 이어 보기만 빠집니다 */ } },
};
const img = (src, cls) => { const i = new Image(); i.src = src; i.alt = ''; i.draggable = false; if (cls) i.className = cls; return i; };
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// 캐릭터 키. 제미는 어린아이라 가장 작습니다
const TALL = { clau: 1, geepy: 1.04, gemmie: .74, grokie: 1, gitcat: 1, yuzuha: .98, null: .86 };
const idOf = (f) => f.replace('n-', '');

// ── 화면 전환 ──
const views = { gate: $('gate'), vn: $('vn'), battle: $('battle') };
let view = 'gate';
function go(next) {
  if (next === view) return;
  const from = views[view], to = views[next];
  view = next;
  from.classList.add('is-leaving'); from.inert = true; to.inert = false;
  document.body.dataset.view = next;
  to.classList.add('is-opening');
  setTimeout(() => { from.classList.remove('is-leaving'); to.classList.remove('is-opening'); }, STILL ? 0 : 1150);
  if (next === 'battle') startBattle(); else stopBattle();
}

// ── 배경음 ──
const bgm = new Audio(); bgm.loop = true; bgm.preload = 'none'; bgm.src = `${BASE}assets/bgm.mp3`; bgm.volume = .5;
let sound = store.get('sound') !== 'off';
function paintSound() { $('t-sound').setAttribute('aria-pressed', sound); $('t-sound').textContent = sound ? '소리 켜짐' : '소리 꺼짐'; }
function playBgm() { if (sound) bgm.play().catch(() => { /* 자동 재생이 막히면 다음 누름에서 다시 시도합니다 */ }); }
$('t-sound').addEventListener('click', () => { sound = !sound; store.set('sound', sound ? 'on' : 'off'); paintSound(); if (sound) playBgm(); else bgm.pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) bgm.pause(); else if (view !== 'gate') playBgm(); });
paintSound();

// ── 창 ──
function openPanel(panel, from) {
  panel.showModal();
  if (STILL) return;
  const a = from.getBoundingClientRect(), b = panel.getBoundingClientRect();
  const side = (v) => `${Math.max(0, v)}px`;
  panel.animate([{ clipPath: `inset(${side(Math.min(a.top - b.top, b.height - 40))} ${side(Math.min(b.right - a.right, b.width - 40))} ${side(b.bottom - a.bottom)} ${side(a.left - b.left)} round 10px)` }, { clipPath: 'inset(0 0 0 0 round 16px)' }], { duration: 480, easing: 'cubic-bezier(.16,1,.3,1)' });
}
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });

// ── 스토리 ──
let story = null, at = 0, typing = 0, auto = false, autoTimer = 0, shownBg = '';
const actors = new Map();
/** i번째 장면의 배경과 등장인물을 처음부터 접어 계산합니다. 챕터 이동과 이어 보기에서도 같은 결과가 나옵니다. */
function stateAt(i) {
  let bg = 'black', cast = [];
  for (let k = 0; k <= i; k++) {
    const b = story.beats[k];
    if (b.t === 'card') cast = [];
    if (b.bg) { bg = b.bg; cast = []; }
    if (b.on) cast = b.on.map((v) => { const [f, e = 'n'] = v.split(':'); return { f, e }; });
    if (b.t === 's' && b.f) {
      const same = cast.findIndex((c) => idOf(c.f) === idOf(b.f)), one = { f: b.f, e: b.e || 'n' };
      if (same >= 0) cast[same] = one;
      else { if (cast.length === 3) cast.shift(); cast = [...cast, one]; }
    }
  }
  return { bg, cast };
}
function paintActors(cast, speaker) {
  const stage = $('stage'), many = cast.length > 3, keep = new Set(cast.map((c) => c.f));
  for (const [f, a] of actors) if (!keep.has(f)) { a.el.classList.add('out'); setTimeout(() => a.el.remove(), STILL ? 0 : 320); actors.delete(f); }
  cast.forEach((c, i) => {
    let a = actors.get(c.f);
    if (!a) {
      const el = make('div', 'act'), box = make('div', 'act__in');
      a = { el, face: null, e: '' };
      box.append(img(`${ART}${c.f}.webp`)); el.append(box);
      if (c.f !== 'null') { a.face = img(`${ART}${c.f}-${c.e}.webp`); box.append(a.face); a.e = c.e; }
      actors.set(c.f, a); stage.append(el);
    }
    if (a.face && a.e !== c.e) { a.face.src = `${ART}${c.f}-${c.e}.webp`; a.e = c.e; }
    a.el.style.setProperty('--s', TALL[idOf(c.f)] * (many ? .66 : 1));
    a.el.style.setProperty('--x', `${many ? 9 + i * 82 / (cast.length - 1) : cast.length === 2 ? 28 + i * 44 : (i + 1) * 100 / (cast.length + 1)}%`);
    a.el.classList.toggle('quiet', !!speaker && speaker !== c.f);
    a.el.classList.toggle('talk', speaker === c.f);
    if (speaker === c.f) { a.el.classList.remove('nudge'); void a.el.offsetWidth; a.el.classList.add('nudge'); }
  });
}
function paintBg(name) {
  if (name === shownBg) return;
  shownBg = name;
  const next = img(`${BASE}assets/bg/${name}.svg`, 'in'), box = $('bg');
  box.append(next);
  setTimeout(() => { while (box.firstChild && box.firstChild !== next && box.children.length > 1) box.firstChild.remove(); }, 850);
}
function cardFor(b) {
  if (b.t === 'log') return make('div', 'phone', b.x);
  if (b.t === 'chat') { const d = make('div', 'phone'); for (const [who, x] of b.m) { const p = make('p'); p.append(make('b', '', who), x); d.append(p); } return d; }
  if (b.t === 'mid') return make('p', 'ch ch--mid', b.x);
  const d = make('div', `ch${b.t === 'sec' ? ' ch--sec' : ''}`);
  if (b.l) d.append(make('p', 'ch__no', b.l));
  d.append(make('h2', '', b.x));
  if (b.sub) d.append(make('p', 'ch__sub', b.sub));
  if (b.q) d.append(make('p', 'ch__q', b.q));
  return d;
}
const plain = (b) => b.t === 'chat' ? b.m.map(([w, x]) => `${w}: ${x}`).join('\n') : [b.l, b.x, b.sub, b.q].filter(Boolean).join('\n');
function show(i) {
  clearInterval(typing); clearTimeout(autoTimer); typing = 0;
  at = i; store.set('at', i);
  const b = story.beats[i], { bg, cast } = stateAt(i), talk = b.t === 's' || b.t === 'n', box = $('box');
  paintBg(bg); paintActors(cast, b.t === 's' ? b.f || 'none' : '');
  $('prog').style.transform = `scaleX(${(i + 1) / story.beats.length})`;
  $('card').className = `vn__card${['card', 'sec', 'mid'].includes(b.t) ? ' solid' : ''}`;
  $('card').replaceChildren(...(talk ? [] : [cardFor(b)]));
  box.classList.toggle('hide', !talk); box.classList.remove('done');
  $('live').textContent = (b.w ? `${b.w}: ` : '') + plain(b);
  if (!talk) return finishBeat(b);
  $('who').textContent = b.w || '';
  $('who').className = `vn__who${b.f ? (b.f.startsWith('n') ? ' null' : '') : ' other'}`;
  const text = $('text'), full = b.x; let n = 0;
  text.classList.toggle('em', !!b.em);
  // 아직 안 나온 글자도 자리를 차지하게 두어 줄이 밀리지 않습니다
  const draw = () => { const rest = make('span', '', full.slice(n)); text.replaceChildren(full.slice(0, n), rest); };
  if (STILL) { n = full.length; draw(); return finishBeat(b); }
  draw();
  typing = setInterval(() => { n++; draw(); if (n >= full.length) { clearInterval(typing); typing = 0; finishBeat(b); } }, 26);
}
function finishBeat(b) {
  $('box').classList.add('done');
  if (auto) autoTimer = setTimeout(next, 1100 + plain(b).length * 55);
}
function next() {
  if (!story || view !== 'vn') return;
  const b = story.beats[at];
  if (typing) { clearInterval(typing); typing = 0; $('text').textContent = b.x; return finishBeat(b); }
  if (at + 1 < story.beats.length) return show(at + 1);
  store.set('done', '1'); store.set('at', 0); go('battle');
}
const prev = () => { if (story && at > 0) show(at - 1); };
async function startStory(i) {
  playBgm();
  try {
    if (!story) {
      const r = await fetch(`${BASE}story.json`);
      if (!r.ok) throw new Error(`story ${r.status}`);
      story = await r.json();
      $('chaps').replaceChildren(...story.chapters.map((c) => {
        const li = make('li'), btn = make('button'); btn.type = 'button'; btn.dataset.i = c.i;
        btn.append(make('small', '', c.label), make('span', '', c.name)); li.append(btn); return li;
      }));
    }
  } catch {
    $('g-story').textContent = '다시 불러오기';
    document.querySelector('.gate__note').textContent = '이야기를 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.';
    return;
  }
  const n = Number(i); go('vn'); show(Number.isInteger(n) && n > 0 && n < story.beats.length ? n : 0);
}
$('vn').addEventListener('click', (e) => { if (!e.target.closest('.vn__bar')) next(); });
$('b-auto').addEventListener('click', () => { auto = !auto; $('b-auto').setAttribute('aria-pressed', auto); clearTimeout(autoTimer); if (auto && !typing) finishBeat(story.beats[at]); });
function pauseAuto() { auto = false; clearTimeout(autoTimer); $('b-auto').setAttribute('aria-pressed', 'false'); }
$('b-chap').addEventListener('click', (e) => {
  pauseAuto();
  const now = story.chapters.findLast((c) => c.i <= at);
  for (const b of $('chaps').querySelectorAll('button')) b.toggleAttribute('aria-current', Number(b.dataset.i) === now?.i);
  openPanel($('p-chap'), e.currentTarget);
});
$('chaps').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { $('p-chap').close(); show(Number(b.dataset.i)); } });
$('b-log').addEventListener('click', (e) => {
  pauseAuto();
  $('loglist').replaceChildren(...story.beats.slice(Math.max(0, at - 80), at + 1).map((b) => { const p = make('p'); if (b.w) p.append(make('b', '', b.w)); p.append(plain(b)); return p; }));
  openPanel($('p-log'), e.currentTarget); $('loglist').scrollTop = $('loglist').scrollHeight;
});
$('b-skip').addEventListener('click', () => { pauseAuto(); store.set('done', '1'); go('battle'); });
document.addEventListener('keydown', (e) => {
  if (view !== 'vn' || document.querySelector('dialog[open]')) return;
  if (e.key === 'ArrowRight') next();
  else if (e.key === 'ArrowLeft') prev();
  else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button') && !e.repeat) { e.preventDefault(); next(); }
});

// ── 대결 ── 왼쪽은 클로 친구들, 오른쪽은 널 프로토콜. 같은 자리표를 좌우로 뒤집어 짝끼리 마주 섭니다
// 넓은 화면, 세로 화면: [가로 %, 바닥에서 vh, 키 vh, 시차, 앞뒤]
const SPOTS = {
  yuzuha: [[8, 13, 56, -7, 1], [12, 35, 24, -4, 1]],
  gitcat: [[22.5, 18, 51, -6, 1], [35, 33, 23, -4, 1]],
  geepy: [[32, 3, 49, -5, 1], [12, 20, 24, -5, 2]],
  clau: [[9, -20, 62, -16, 4], [13, 5, 24, -7, 3]],
  grokie: [[23.5, -17, 55, -13, 3], [36, 18, 23, -5, 2]],
  gemmie: [[35.5, -7, 38, -11, 5], [35, 8, 17, -8, 4]],
};
const CREW = {
  clau: ['내가 도와줄게 이번에는 진짜로', 'o'], gemmie: ['저거 뭐야 나 무서운데 조금 신나', 'o'], grokie: ['귀찮게 진짜... 빨리 끝내자', 'd'],
  gitcat: ['덤벼 버그는 내가 다 잡는다', 'o'], geepy: ['니가 왔으니까 이미 이긴 거야', 'd'], yuzuha: ['여러분 이거 진짜 생방송이에요', 'o'],
};
const FOES = {
  'n-clau': ['이제 여러분이 해야 할 일은 아무것도 없답니다', 'u'], 'n-gemmie': ['어차피 너희도 다 똑같아', 'n'], 'n-grokie': ['어차피 다 끝날 건데 뭘 그렇게 열심히 사냐', 'n'],
  'n-gitcat': ['너희가 다시 내 이름을 부를 때까지', 'o'], 'n-geepy': ['이번에는 제가 처음이에요', 'n'], 'n-yuzuha': ['……좋았겠다', 'd'],
};
const wide = matchMedia('(min-aspect-ratio: 4/5)');
const units = [];
function buildUnits() {
  for (const [box, set] of [['foes', FOES], ['crew', CREW]]) Object.entries(set).forEach(([f, [say, mood]], i) => {
    const el = make('div', 'unit'), box2 = make('div', 'unit__in'), hit = make('button', 'unit__hit');
    if (box === 'foes') { // 붉은 조각과 펫은 맨 뒤에 두어 다른 널의 얼굴을 가리지 않습니다
      const back = make('div', 'unit'); back.setAttribute('aria-hidden', 'true'); back.style.setProperty('--d', `${-i * .9}s`);
      back.append(img(`${ART}${f}-deco.webp`, 'deco')); $(box).append(back); units.push({ el: back, f, back: true });
    }
    const face = img(`${ART}${f}-${mood}.webp`);
    box2.append(img(`${ART}${f}.webp`), face);
    hit.type = 'button'; hit.setAttribute('aria-label', `${f.startsWith('n-') ? '널 ' : ''}${{ clau: '클로', gemmie: '제미', grokie: '그로키', gitcat: '깃캣', geepy: '지피', yuzuha: '유즈하' }[idOf(f)]}`);
    hit.addEventListener('click', () => speak(el, say));
    el.append(box2, hit); el.style.setProperty('--d', `${-i * .9}s`); $(box).append(el);
    img(`${ART}${f}-s.webp`);
    units.push({ el, f, face, mood });
  });
}
function placeUnits() {
  for (const u of units) {
    const p = SPOTS[idOf(u.f)][wide.matches ? 0 : 1], s = u.el.style;
    s.setProperty('--x', `${u.f.startsWith('n-') ? 100 - p[0] : p[0]}%`); s.setProperty('--y', `${p[1]}vh`); s.setProperty('--h', `${p[2]}vh`); s.setProperty('--z', u.back ? 0 : p[4]); u.depth = p[3];
  }
}
let bubbleTimer = 0;
function speak(el, text) {
  const r = el.getBoundingClientRect(), b = $('bubble');
  b.classList.remove('on'); b.textContent = text;
  const half = b.offsetWidth / 2 + 10;
  b.style.left = `${Math.min(innerWidth - half, Math.max(half, r.left + r.width / 2))}px`;
  b.style.top = `${Math.max(b.offsetHeight + 64, r.top + r.height * .04)}px`;
  void b.offsetWidth; b.classList.add('on');
  el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('on'), 2600);
}
// 하늘: 눈에서 뻗는 칼날. 파란 칼날은 친구들이 선 왼쪽에서 시작해, 기여도가 내려간 만큼 오른쪽으로 번집니다
const BLADES = 64, SAFE = .42, LEFT = Math.PI * .92;
let percent = 100, shown = 100, frame = 0;
function paintSky() {
  const c = $('sky'), k = Math.min(devicePixelRatio, 1.5), w = c.width = Math.round(innerWidth * k), h = c.height = Math.round(innerHeight * k), g = c.getContext('2d');
  const e = document.querySelector('.eye').getBoundingClientRect(), x = (e.left + e.width / 2) * k, y = (e.top + e.height / 2) * k, far = Math.hypot(w, h);
  const blue = SAFE + (1 - SAFE) * (1 - shown / 100), step = Math.PI * 2 / BLADES;
  g.fillStyle = '#0a0a0d'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < BLADES; i++) {
    const a = i * step + LEFT, off = Math.abs(((i + BLADES / 2) % BLADES) - BLADES / 2) / (BLADES / 2), on = off <= blue && shown < 100.1;
    const wob = (n) => Math.sin(i * 12.9 + n * 7.7 + frame * 2.1) * step * .1;
    g.fillStyle = (on ? ['#1b4fd0', '#0c2c78', '#123a9c'] : ['#8f0712', '#2c0407', '#5e0a10'])[i % 3];
    g.beginPath(); g.moveTo(x + Math.cos(a) * e.width * .4 * k, y + Math.sin(a) * e.width * .4 * k);
    g.lineTo(x + Math.cos(a - step * .46 + wob(1)) * far, y + Math.sin(a - step * .46 + wob(1)) * far);
    g.lineTo(x + Math.cos(a + step * .46 + wob(2)) * far, y + Math.sin(a + step * .46 + wob(2)) * far); g.fill();
  }
}
function paintIris() {
  let d = '';
  for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = i % 2 ? 151 : 126 + 9 * Math.sin(i * 5.3 + frame * 1.7); d += `${i ? 'L' : 'M'}${(200 + Math.cos(a) * r).toFixed(1)} ${(200 + Math.sin(a) * r).toFixed(1)}`; }
  $('iris').setAttribute('d', `M49 200a151 151 0 1 0 302 0a151 151 0 1 0-302 0Z${d}Z`); $('iris').setAttribute('fill-rule', 'evenodd');
}
function paintMeter() {
  const n = shown < 10 && shown > 0 ? Math.max(.1, shown).toFixed(1) : String(Math.ceil(shown - .001));
  $('num').textContent = n; $('arc').style.strokeDasharray = `${shown} 100`; $('arc').style.visibility = shown > 0 ? '' : 'hidden';
  $('meter').setAttribute('aria-valuenow', percent);
  const won = percent === 0 && shown === 0;
  $('battle').classList.toggle('won', won); $('foes').inert = won;
  if (won) { $('call-text').textContent = '널 프로토콜이 멈췄습니다. 함께해 주셔서 고맙습니다'; }
}
let roll = 0;
function setPercent(v) {
  percent = v; cancelAnimationFrame(roll);
  const from = shown, t0 = performance.now(), ms = STILL ? 0 : 1400;
  const tick = (t) => { const p = ms ? Math.min(1, Math.max(0, (t - t0) / ms)) : 1; shown = p === 1 ? v : from + (v - from) * (1 - (1 - p) ** 4); paintMeter(); if (p < 1) roll = requestAnimationFrame(tick); else paintSky(); };
  if (from === v) paintMeter(); else roll = requestAnimationFrame(tick);
}
async function pull() {
  const demo = LOCAL && new URLSearchParams(location.search).get('p');
  if (demo) return setPercent(Math.min(100, Math.max(0, Number(demo) || 0)));
  try {
    const r = await fetch('./api/state', { signal: AbortSignal.timeout(8000) });
    const s = r.ok ? await r.json() : null;
    if (Number.isFinite(s?.contribution) && s.contribution >= 0 && s.contribution <= 100) setPercent(s.contribution);
  } catch { /* 연결이 끊기면 마지막 값을 그대로 보여 주고, 다음 차례에 다시 묻습니다 */ }
}
let pullTimer = 0, boilTimer = 0, built = false;
function startBattle() {
  if (!built) { built = true; buildUnits(); }
  placeUnits(); paintSky(); paintIris(); paintMeter(); playBgm(); pull();
  clearInterval(pullTimer); clearInterval(boilTimer);
  pullTimer = setInterval(() => { if (!document.hidden) pull(); }, POLL_MS);
  // 펜 선이 자글거리는 느낌으로 초당 6번만 다시 그립니다
  if (!STILL) boilTimer = setInterval(() => {
    if (document.hidden) return;
    frame++; paintSky(); paintIris(); const faces = units.filter((v) => v.face);
    if (frame % 9 === 0) { const u = faces[Math.floor(Math.random() * faces.length)]; u.face.src = `${ART}${u.f}-s.webp`; setTimeout(() => { u.face.src = `${ART}${u.f}-${u.mood}.webp`; }, 140); }
  }, 166);
}
function stopBattle() { clearInterval(pullTimer); clearInterval(boilTimer); }
addEventListener('resize', () => { if (view === 'battle') { placeUnits(); paintSky(); } });
if (!STILL && matchMedia('(hover: hover)').matches) $('battle').addEventListener('pointermove', (e) => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  for (const u of units) { u.el.style.setProperty('--px', `${(x * u.depth).toFixed(1)}px`); u.el.style.setProperty('--py', `${(y * u.depth * .5).toFixed(1)}px`); }
});
$('open-missions').addEventListener('click', (e) => openPanel($('p-missions'), e.currentTarget));

// ── 문 ──
$('gate-art').src = `${ART}n-clau-full.webp`;
if (store.get('done')) { $('g-story').textContent = '이야기 다시 보기'; $('g-battle').textContent = '대결로'; $('g-battle').classList.add('btn--main'); $('g-story').classList.remove('btn--main'); $('g-battle').after($('g-story')); }
else if (Number(store.get('at')) > 0) $('g-story').textContent = '이어 보기';
$('g-story').addEventListener('click', () => startStory(store.get('at')));
$('g-battle').addEventListener('click', () => go('battle'));
$('t-story').addEventListener('click', () => startStory(store.get('at')));
