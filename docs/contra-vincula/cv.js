// Contra Vincula 소개 페이지: 레이어 시차, 출시 카운트다운, 스크롤 등장
// 새로고침하면 항상 맨 위에서 시작합니다(브라우저의 스크롤 위치 복원 끔, 주소의 #위치도 지움)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
scrollTo(0, 0);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const layers = [...document.querySelectorAll('[data-stage] .ly')];

// 초기 로딩: 첫 화면 레이어·파편·로고·인물 그림을 미리 받으며 진행률을 보여 주고, 다 받으면 사슬이 끊기듯 화면이 갈라지며 열립니다
const loader = document.querySelector('[data-loader]'), ldFill = document.querySelector('[data-ld-fill]'), ldPct = document.querySelector('[data-ld-pct]');
const imgs = [...document.querySelectorAll('[data-stage] img')]; // 몸 묶음 안의 그림까지 모두
const extra = ['./assets/shard.png', document.querySelector('.logo')?.src, ...[...document.querySelectorAll('.portrait')].map((i) => i.src)].filter(Boolean);
const total = imgs.length + extra.length; let loaded = 0, shown = 0, opened = false;
const reveal = () => { layers.forEach((l) => l.classList.add('is-in')); document.body.classList.add('is-ready'); };
const open = () => {
  if (opened) return; opened = true; scrollTo(0, 0);
  if (!loader) { reveal(); return; }
  loader.classList.add('is-done'); document.body.classList.remove('is-loading');
  setTimeout(reveal, 350); setTimeout(() => loader.remove(), 1600);
};
const bump = () => { loaded = Math.min(total, loaded + 1); };
imgs.forEach((l) => { if (l.complete) bump(); else { l.addEventListener('load', bump, { once: true }); l.addEventListener('error', bump, { once: true }); } });
extra.forEach((src) => { const i = new Image(); i.onload = i.onerror = bump; i.src = src; });
// 숫자가 튀지 않게 표시값이 실제 진행률을 부드럽게 따라갑니다
const tickLoad = () => {
  const target = loaded / total * 100; shown = Math.min(target, shown + Math.max(.8, (target - shown) * .15));
  if (ldFill) ldFill.style.clipPath = `inset(0 ${100 - shown}% 0 0)`; if (ldPct) ldPct.textContent = Math.floor(shown);
  if (shown >= 100) setTimeout(open, 250); else setTimeout(tickLoad, 16);
};
requestAnimationFrame(tickLoad);
setTimeout(() => { loaded = total; }, 12000); // 아주 느린 연결이면 12초 뒤에는 열어 줍니다

// 시차: 마우스(데스크톱)와 스크롤 양쪽을 부드럽게 따라갑니다
if (!reduce) {
  let mx = 0, my = 0, cx = 0, cy = 0, sy = 0, px = 0, py = 0, lastPX = 0, lastPY = 0, hasMouse = false;
  const pupil = document.querySelector('[data-pupil]');
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; hasMouse = true; mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const depth = layers.map((l) => Number(l.dataset.depth) || 0);
  const isBody = layers.map((l) => l.classList.contains('body'));
  const tick = () => {
    cx += (mx - cx) * .06; cy += (my - cy) * .06; sy = Math.min(scrollY, innerHeight);
    // 숨쉬기: 몸 레이어만 약 4.2초 주기로 아주 살짝 위아래로 늘었다 줄어듭니다 (엉덩이 쪽을 기준점으로)
    const breath = (Math.sin(performance.now() / 4200 * Math.PI * 2) + 1) / 2;
    // 눈동자: 마우스를 따라 눈 안에서만 움직입니다(눈 모양 마스크로 잘라 눈꺼풀 밖으로 나가지 않음). 마우스가 없으면 천천히 두리번거립니다
    const now = performance.now() / 1000;
    const lookX = hasMouse ? mx : Math.sin(now * .35) * .35, lookY = hasMouse ? my : Math.sin(now * .23) * .2;
    px += (lookX - px) * .05; py += (lookY - py) * .05;
    // 떨림 방지: 0.05px 미만 변화는 건너뛰고, 값은 0.01% 단위로 고정해 매 프레임 미세하게 흔들리지 않게
    const ppx = Math.round(px * 80) / 100, ppy = Math.round(py * 50) / 100;
    if (pupil && (ppx !== lastPX || ppy !== lastPY)) { pupil.style.transform = `translate3d(${ppx}%, ${ppy}%, 0)`; lastPX = ppx; lastPY = ppy; }
    layers.forEach((l, i) => { const d = depth[i]; const b = isBody[i] ? breath : 0; l.style.transform = `translate3d(${-cx * d * 260}px, ${-cy * d * 160 + sy * d * 1.4 - b * 3}px, 0) scale(${1 + d * .2}, ${1 + d * .2 + b * .008})`; });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// 출시 카운트다운: 2029년 12월 1일 0시(한국 시간)까지 일·시·분·초를 크게 보여 줍니다. 바뀐 칸만 살짝 뒤집히듯 갱신
const dday = document.querySelector('[data-dday]');
if (dday) {
  const target = new Date('2029-12-01T00:00:00+09:00').getTime();
  const cells = { d: dday.querySelector('[data-cd="d"]'), h: dday.querySelector('[data-cd="h"]'), m: dday.querySelector('[data-cd="m"]'), s: dday.querySelector('[data-cd="s"]') };
  const pad = (n) => String(n).padStart(2, '0');
  const put = (el, v) => { if (el.textContent === v) return; el.textContent = v; el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); };
  const tick = () => {
    const left = Math.max(0, target - Date.now()), t = Math.floor(left / 1000);
    put(cells.d, Math.floor(t / 86400).toLocaleString('ko-KR')); put(cells.h, pad(Math.floor(t % 86400 / 3600))); put(cells.m, pad(Math.floor(t % 3600 / 60))); put(cells.s, pad(t % 60));
    if (left) setTimeout(tick, 1000 - (Date.now() % 1000));
  };
  tick();
}

// 본문 등장
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .15 });
document.querySelectorAll('main section').forEach((s) => { s.classList.add('reveal'); io.observe(s); });

// 배경음: 브라우저 정책상 자동 재생이 막혀 있어 첫 클릭·터치·키 입력 때 켭니다. 끈 상태는 기억합니다
const bgmBtn = document.querySelector('[data-bgm]'), bgm = document.querySelector('[data-bgm-audio]'), bgmLabel = document.querySelector('[data-bgm-label]');
if (bgmBtn && bgm) {
  const windAudio = document.querySelector('[data-wind-audio]');
  const status = document.querySelector('[data-bgm-status]');
  const labels = {
    ko: ['배경음 켜기', '배경음 끄기', '배경음 불러오는 중', '배경음을 재생하지 못했습니다. 다시 눌러 주세요.'],
    en: ['Play background music', 'Stop background music', 'Loading background music', 'Could not play background music. Press to retry.'],
    ja: ['BGMを再生', 'BGMを停止', 'BGMを読み込み中', 'BGMを再生できませんでした。もう一度押してください。'],
  };
  let state = 'off';
  let playbackId = 0;
  let off = false;
  try { off = localStorage.getItem('cv-bgm') === 'off'; } catch {}
  const render = () => {
    const [play, stop, loading, error] = labels[document.documentElement.lang] || labels.ko;
    const label = { off: play, playing: stop, loading, error }[state];
    bgmBtn.setAttribute('aria-pressed', String(state === 'playing'));
    bgmBtn.setAttribute('aria-busy', String(state === 'loading'));
    bgmBtn.title = label;
    if (bgmLabel) bgmLabel.textContent = label;
    if (status) status.textContent = state === 'loading' || state === 'error' ? label : '';
  };
  const setState = (value) => { state = value; render(); };
  const play = async () => {
    const request = ++playbackId;
    setState('loading');
    bgm.volume = .45;
    // 같은 사용자 입력 안에서 두 음원을 요청하되 BGM부터 시작합니다.
    const music = bgm.play();
    if (windAudio) {
      windAudio.volume = .14;
      windAudio.play().catch(() => {});
    }
    try {
      await music;
      if (request === playbackId) setState('playing');
    } catch {
      if (request !== playbackId) return;
      windAudio?.pause();
      setState('error');
    }
  };
  const stop = () => {
    playbackId += 1;
    bgm.pause();
    windAudio?.pause();
    setState('off');
  };
  const events = ['click', 'touchend', 'keydown'];
  const first = (event) => {
    if (event.target instanceof Element && event.target.closest('[data-bgm]')) return;
    clearFirst();
    if (!off && state === 'off') play();
  };
  const clearFirst = () => events.forEach((type) => removeEventListener(type, first, true));
  events.forEach((type) => addEventListener(type, first, true));
  bgmBtn.addEventListener('click', () => {
    clearFirst();
    off = state === 'playing' || state === 'loading';
    try { if (off) localStorage.setItem('cv-bgm', 'off'); else localStorage.removeItem('cv-bgm'); } catch {}
    if (off) stop(); else play();
  });
  bgm.addEventListener('error', () => {
    if (state !== 'playing') return;
    windAudio?.pause();
    setState('error');
  });
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  render();
}

// 바람 이펙트: 붉은 테두리 파편이 오른쪽에서 왼쪽으로 바람에 휘날립니다
const wind = document.querySelector('[data-wind]');
if (wind && !reduce) {
  const ctx = wind.getContext('2d'), shard = new Image(); shard.src = './assets/shard.png';
  let W = 0, H = 0, dpr = 1, parts = [], last = performance.now(), gust = 0, visible = true;
  const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = wind.clientWidth; H = wind.clientHeight; wind.width = W * dpr; wind.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const COUNT = () => Math.round(Math.min(34, Math.max(14, W / 50)));
  const spawn = (anywhere) => { const z = Math.random(); return { x: anywhere ? Math.random() * W : W + 40 + Math.random() * 200, y: Math.random() * H * 1.1 - H * .05, z, size: 8 + z * 30, vx: -(70 + z * 260), phase: Math.random() * 6.28, spin: (Math.random() - .5) * 3, rot: Math.random() * 6.28, flip: Math.random() * 6.28, flipV: 1.5 + Math.random() * 3 }; };
  const init = () => { fit(); parts = Array.from({ length: COUNT() }, () => spawn(true)).sort((a, b) => a.z - b.z); };
  addEventListener('resize', init);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(wind);
  const frame = (t) => {
    const dt = Math.min((t - last) / 1000, .05); last = t;
    if (visible && shard.complete && shard.naturalWidth) {
      gust = Math.sin(t / 2300) * .5 + Math.sin(t / 900) * .2; // 바람 세기가 주기적으로 오르내림
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        const speed = 1 + Math.max(0, gust) * .9;
        p.x += p.vx * speed * dt; p.phase += dt * (1.2 + p.z);
        p.y += (Math.sin(p.phase) * 40 * (1 - p.z * .4) - gust * 30) * dt;
        p.rot += p.spin * speed * dt; p.flip += p.flipV * speed * dt;
        if (p.x < -60 || p.y < -80 || p.y > H + 80) Object.assign(p, spawn(false));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(p.flip), 1); // 뒤집히며 펄럭이는 느낌
        ctx.globalAlpha = .45 + p.z * .55; ctx.filter = p.z < .35 ? 'blur(1.5px)' : 'none'; // 먼 파편은 흐리게
        ctx.drawImage(shard, -p.size / 2, -p.size / 2, p.size, p.size); ctx.restore();
      }
    }
    requestAnimationFrame(frame);
  };
  init(); requestAnimationFrame(frame);
}

// 7일: 고른 날까지 사슬이 차오르고 남은 날을 알려 줍니다
(() => {
  const btns = [...document.querySelectorAll('[data-day]')], fill = document.querySelector('[data-tl-fill]'), cap = document.querySelector('[data-day-cap]');
  if (!btns.length) return;
  const TXT = { ko: (n) => `<b>DIES ${['I','II','III','IV','V','VI','VII'][n - 1]}</b> · 안개가 걷히기까지 ${7 - n}일`, en: (n) => `<b>DIES ${['I','II','III','IV','V','VI','VII'][n - 1]}</b> · ${7 - n} day${7 - n === 1 ? '' : 's'} until the mist lifts`, ja: (n) => `<b>DIES ${['I','II','III','IV','V','VI','VII'][n - 1]}</b> · 霧が晴れるまで${7 - n}日` };
  let cur = 1;
  const set = (n) => {
    cur = n;
    btns.forEach((button, index) => {
      const day = index + 1;
      button.classList.toggle('is-past', day < n);
      button.classList.toggle('is-now', day === n);
      button.setAttribute('aria-pressed', String(day === n));
      button.style.setProperty('--p', day <= n ? '1' : '0');
    });
    if (fill) fill.style.strokeDashoffset = String(1 - (n - 1) / (btns.length - 1));
    const label = TXT[document.documentElement.lang] || TXT.ko;
    if (cap) cap.innerHTML = label(n);
  };
  btns.forEach((button) => {
    const select = () => set(Number(button.dataset.day));
    button.addEventListener('focus', select);
    button.addEventListener('click', select);
  });
  // 마우스의 가로 위치를 7일에 대응시킵니다. 터치에서는 날짜 버튼을 사용합니다.
  document.getElementById('story')?.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const button = event.target.closest('[data-day]');
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const day = button ? Number(button.dataset.day) : Math.max(1, Math.min(btns.length, Math.floor((event.clientX - left) / width * btns.length) + 1));
    if (day !== cur) set(day);
  });
  new MutationObserver(() => set(cur)).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  set(1);
})();

// 사이트 간 균열 전환: 메인 사이트에서 들어올 때는 마법진이 오므라들며 로딩 화면으로 이어지고, 돌아갈 때는 누른 자리에서 균열이 열립니다
(() => {
  const build = () => { const el = document.createElement('div'); el.className = 'gate'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="gate-bg"></div><div class="gate-sigil"><img class="ps-echo" src="./assets/sigil-outer.svg" alt=""><img class="ps-o" src="./assets/sigil-outer.svg" alt=""><img class="ps-m" src="./assets/sigil-mid.svg" alt=""><img class="ps-c" src="./assets/sigil-core.svg" alt=""></div>'; document.body.append(el); return el; };
  const q = new URLSearchParams(location.search);
  if (q.get('portal') === '1') {
    history.replaceState(null, '', location.pathname);
    if (!reduce) { const el = build(); const r = Math.hypot(innerWidth, innerHeight) / 2 + 40;
      el.animate([{ clipPath: `circle(${r}px at 50% 50%)` }, { clipPath: 'circle(0px at 50% 50%)' }], { duration: 900, delay: 200, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
      el.querySelector('.gate-sigil').animate([{ transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(.15) rotate(120deg)', opacity: 0 }], { duration: 900, delay: 200, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' }); }
  }
  document.querySelectorAll('[data-gate]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || reduce) return;
    e.preventDefault(); try { const sw = new Audio('./assets/swoosh.mp3?v=2'); sw.volume = .5; sw.play().catch(() => {}); } catch { /* 재생 불가 */ } /* 사이트 전환 효과음 */
    const x = e.clientX, y = e.clientY, el = build(); el.dataset.leaving = "1"; const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    el.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 650, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
    el.querySelector('.gate-sigil').animate([{ transform: 'translate(-50%,-50%) scale(.2) rotate(-90deg)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    if (bgm && !bgm.paused) { const w = document.querySelector('[data-wind-audio]'), w0 = w ? w.volume : 0; const v0 = bgm.volume; const t0 = performance.now(); const f = (t) => { const k = Math.min((t - t0) / 600, 1); bgm.volume = v0 * (1 - k); if (w) w.volume = w0 * (1 - k); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    setTimeout(() => { location.href = a.href; }, 700);
  }));
})();

// 목차: 지금 보고 있는 장을 밑줄이 미끄러지며 따라갑니다
(() => {
  const toc = document.querySelector('.toc'); if (!toc) return;
  const links = [...toc.querySelectorAll('a')], bar = document.createElement('span'); bar.className = 'toc-bar'; toc.append(bar);
  const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
  let cur = -1;
  const move = (i) => { if (i === cur) return; cur = i; links.forEach((a, j) => a.classList.toggle('is-on', j === i));
    if (i < 0) { bar.style.opacity = '0'; return; } const a = links[i], r = a.getBoundingClientRect(), t = toc.getBoundingClientRect();
    bar.style.opacity = '1'; bar.style.transform = `translateX(${r.left - t.left + toc.scrollLeft}px)`; bar.style.width = `${r.width}px`; };
  const sync = () => { let i = -1; secs.forEach((s, j) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) i = j; }); move(i); };
  addEventListener('scroll', sync, { passive: true }); addEventListener('resize', () => { cur = -2; sync(); }); sync();
})();

// 본문 안의 요소들이 차례로 떠오르고, 기록화는 스크롤에 따라 천천히 확대됩니다
(() => {
  if (reduce) return;
  document.querySelectorAll('main section').forEach((sec) => [...sec.querySelectorAll('.lead, .facts > div, .cast article, .gp-cycle, .gp-list > li, .quote, .timeline')].forEach((el, i) => { el.classList.add('rise'); el.style.transitionDelay = `${Math.min(i, 8) * 70}ms`; }));
  const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-up'); io2.unobserve(e.target); } }), { threshold: .2 });
  document.querySelectorAll('.rise').forEach((el) => io2.observe(el));
  const art = document.querySelector('.keyart img');
  if (art) addEventListener('scroll', () => { const r = art.parentElement.getBoundingClientRect(); const k = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight)); art.style.transform = `scale(${1.08 - Math.abs(k) * .05}) translateY(${k * 24}px)`; }, { passive: true });
})();

// 눈 깜빡임(애프터 이펙트식): 눈 부분만 눈 높이를 기준으로 위아래로 부드럽게 눌렀다가(ease-in) 감은 눈꺼풀로 넘어가고,
// 뜰 때는 살짝 지나쳤다 돌아오는 오버슈트로 탄력 있게. 눈동자도 같은 묶음이라 함께 눌립니다
(() => {
  const set = document.querySelector('[data-eyeset]'), lids = document.querySelector('[data-lids]'), box = document.querySelector('.ly.body');
  if (!set || !lids || reduce) return;
  const EYE = { x: 1264 / 3500, y: 790 / 2100 }, RATIO = 3500 / 2100;
  const origin = () => { // object-fit: cover로 잘린 그림 좌표를 화면 좌표로 바꿔 눈 중심을 기준점으로
    const W = box.clientWidth, H = box.clientHeight, posX = innerWidth <= 700 ? .3 : .38;
    const iw = Math.max(W, H * RATIO), ih = iw / RATIO, ox = (W - iw) * posX, oy = (H - ih) * .5;
    set.style.transformOrigin = `${ox + EYE.x * iw}px ${oy + EYE.y * ih}px`;
  };
  origin(); addEventListener('resize', origin);
  const D = 320;
  const blink = () => {
    set.animate([
      { transform: 'scaleY(1)', easing: 'cubic-bezier(.55,0,.85,.35)' },
      { transform: 'scaleY(.08)', offset: .26 },
      { transform: 'scaleY(.08)', offset: .42, easing: 'cubic-bezier(.2,.9,.3,1.25)' },
      { transform: 'scaleY(1)', offset: 1 }
    ], { duration: D });
    lids.animate([{ opacity: 0 }, { opacity: 0, offset: .18 }, { opacity: 1, offset: .26 }, { opacity: 1, offset: .42 }, { opacity: 0, offset: .54 }, { opacity: 0 }], { duration: D });
    set.animate([{ opacity: 1 }, { opacity: 1, offset: .2 }, { opacity: 0, offset: .27 }, { opacity: 0, offset: .41 }, { opacity: 1, offset: .5 }, { opacity: 1 }], { duration: D });
  };
  const loop = () => setTimeout(() => { if (!document.hidden) { blink(); if (Math.random() < .22) setTimeout(blink, D + 120); } loop(); }, 2600 + Math.random() * 3400);
  loop();
})();

// 소리·언어 버튼을 포인터로 누른 뒤 남은 포커스 때문에 스페이스바가 버튼을 다시 누르던 문제 방지
document.querySelectorAll('[data-bgm], [data-lang]').forEach((b) => b.addEventListener('click', (e) => { if (e.detail > 0) b.blur(); }));

// 뒤로가기로 돌아왔을 때 떠날 때 덮어 둔 균열 화면이 남지 않게(bfcache 복원)
const clearGate = () => { document.querySelectorAll('.gate').forEach((n) => n.remove()); const b = document.querySelector('[data-bgm-audio]'), w = document.querySelector('[data-wind-audio]'); if (b && !b.paused) { b.volume = .45; if (w) w.volume = .22; } };
addEventListener('pageshow', (e) => { if (e.persisted) { clearGate(); document.body.classList.remove('is-loading'); document.querySelector('[data-loader]')?.remove(); } });
/* 일부 브라우저는 bfcache 표시 없이 되살리기도 해서, 화면이 다시 보일 때 오래된 균열 화면이 남아 있으면 걷어 냄 */
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(() => { if (document.querySelector('.gate[data-leaving]')) clearGate(); }, 50); });
addEventListener('focus', () => { if (document.querySelector('.gate[data-leaving]')) clearGate(); });
