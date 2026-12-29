// 널 테마의 손그림: 펜으로 그은 틀(Ink), 화면을 뒤덮는 낙서와 잡음(Scrawl), 크레용으로 칠한 면(crayon). 그림 파일 없이 그 자리에서 그립니다
export const seeded = (n) => () => (n = n * 16807 % 2147483647) / 2147483647;
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAD = 26; // 선이 상자 밖으로 삐져나갈 자리
const frames = new Set();
let serial = 0;

/** 상자 뒤에 까는 손그림 틀. look은 { fill, line, weight, rough, hatch } 또는 그것을 돌려주는 함수 */
export class Ink {
  constructor(el, look) {
    this.host = el; this.look = look; this.seed = 97 + serial++ * 131; this.tail = null;
    this.el = document.createElement('canvas'); this.el.className = 'ink'; this.el.setAttribute('aria-hidden', 'true'); this.art = [0, 1, 2].map(() => document.createElement('canvas'));
    el.classList.add('inked'); el.prepend(this.el); frames.add(this);
    this.ro = new ResizeObserver(() => { if (el.offsetWidth !== this.w || el.offsetHeight !== this.h) this.bake(); }); this.ro.observe(el);
  }
  bake() {
    if (!this.el.isConnected) this.host.prepend(this.el);
    const w = this.host.offsetWidth, h = this.host.offsetHeight; this.w = w; this.h = h; if (!w || !h) return;
    const o = { fill: '#0a0a0d', line: '#f4f2ed', weight: 2.6, rough: 5, hatch: .05, passes: 3, ...(typeof this.look === 'function' ? this.look() : this.look) }, k = Math.min(devicePixelRatio || 1, 2);
    const corner = [[0, 0], [w, 0], [w, h], [0, h]], r0 = seeded(this.seed);
    const lean = corner.map(() => [(r0() - .5) * o.rough * 1.4, (r0() - .5) * o.rough * 1.4]), C = corner.map(([x, y], i) => [x + lean[i][0], y + lean[i][1]]);
    this.art.forEach((c, f) => {
      c.width = (w + PAD * 2) * k; c.height = (h + PAD * 2) * k; const g = c.getContext('2d'), r = seeded(this.seed + 7), j = seeded(this.seed + 1000 + f * 77); g.scale(k, k); g.translate(PAD, PAD); g.lineCap = g.lineJoin = 'round';
      const side = (a, b, rough, over = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(2, Math.round(L / 19)), out = [], ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L; for (let t = 0; t <= n; t++) { const d = -over + (L + over * 2) * t / n, m = (r() - .5) * rough + (j() - .5) * 1.5; out.push([a[0] + ux * d - uy * m, a[1] + uy * d + ux * m]); } return out; };
      const trace = (pts, z, a = 1) => { g.globalAlpha = a; g.lineWidth = z; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); g.globalAlpha = 1; };
      const edge = [0, 1, 2, 3].flatMap((i) => side(C[i], C[(i + 1) % 4], o.rough));
      if (o.fill) { g.fillStyle = o.fill; g.beginPath(); for (const p of edge) g.lineTo(p[0], p[1]); g.fill(); }
      if (o.hatch) { // 빗금. 귀퉁이에는 더 세게 눌러 그은 자국이 몰립니다
        g.save(); g.beginPath(); for (const p of edge) g.lineTo(p[0], p[1]); g.clip(); g.strokeStyle = o.hatchLine ?? o.line ?? '#fff';
        for (let x = -h * .55; x < w; x += 7 + r() * 4) trace([[x + h * .55, (r() - .3) * h * .25], [x + h * .27 + (j() - .5) * 2, h * .5], [x, h * (.75 + r() * .3)]], 1, o.hatch * (.4 + r()));
        for (const [i, [x, y]] of C.entries()) if (r() < .85) { const z = Math.min(46, h * .5), p = []; for (let t = 0; t < 11; t++) p.push([x + (i === 0 || i === 3 ? 1 : -1) * (t % 2 ? 3 : z * (1 - t * .05)) + (j() - .5) * 2, y + (i < 2 ? 1 : -1) * t * z * .075]); trace(p, 1.5, o.hatch * 3.4); }
        g.restore();
      }
      if (o.line) { g.strokeStyle = o.line; for (let p = 0; p < o.passes; p++) for (let i = 0; i < 4; i++) trace(side(C[i], C[(i + 1) % 4], o.rough * (.7 + p * .35), 2 + r() * (p ? 13 : 5)), o.weight * (p ? .35 + r() * .45 : 1), p ? .55 + r() * .4 : 1); }
      if (this.tail !== null && o.line) { const x = Math.max(44, Math.min(w - 50, this.tail)); g.fillStyle = o.fill; g.beginPath(); g.moveTo(x - 17, 7); g.lineTo(x + 5 + (j() - .5) * 2, -21); g.lineTo(x + 17, 7); g.fill(); g.strokeStyle = o.line; trace([[x - 19, 3], [x - 7 + (j() - .5) * 2, -9], [x + 7, -23]], o.weight); trace([[x + 4, -23], [x + 9 + (j() - .5) * 2, -10], [x + 18, 3]], o.weight * .8); }
    });
    this.draw(0);
  }
  draw(turn) { const s = this.art[turn]; if (!s.width) return; if (this.el.width !== s.width || this.el.height !== s.height) { this.el.width = s.width; this.el.height = s.height; } const g = this.el.getContext('2d'); g.clearRect(0, 0, s.width, s.height); g.drawImage(s, 0, 0); }
  end() { this.ro.disconnect(); frames.delete(this); this.el.remove(); }
}
let turn = 0;
/** 틀의 선이 숨 쉬듯 다시 그려집니다 */
export function boilInk() { turn = (turn + 1) % 3; for (const f of frames) if (!f.host.isConnected) f.end(); else if (f.host.offsetParent !== null || f.host.open) f.draw(turn); }

/** 한 면을 크레용으로 빈틈 있게 칠합니다. ms 동안 손이 움직이는 순서대로 드러납니다 */
export function crayon(c, color, { ms = 620, seed = 5, gap = .5, steep = .2, layers = 3 } = {}) {
  const w = c.width = Math.round(c.clientWidth || innerWidth), h = c.height = Math.round(c.clientHeight || innerHeight), g = c.getContext('2d'), r = seeded(seed), z = Math.max(16, w / 46), pts = []; g.lineCap = g.lineJoin = 'round';
  for (let p = 0; p < layers; p++) { const one = []; let up = p % 2 === 0; for (let x = -h * steep; x < w + h * steep + z; x += z * gap * (.8 + r() * .5)) { one.push([x + (up ? h * steep : 0) + (r() - .5) * z, up ? -z + r() * h * .07 : h + z - r() * h * .07]); up = !up; } pts.push(p % 2 ? one.reverse() : one); }
  const stroke = (p, i) => { const [a, b] = [pts[p][i - 1], pts[p][i]]; g.strokeStyle = color; g.globalAlpha = [.92, .6, .75][p]; g.lineWidth = z * [.62, .5, .34][p] * (.7 + (i * 7 % 10) / 18); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + ((i * 13) % 9 - 4) * 2, (a[1] + b[1]) / 2, b[0], b[1]); g.stroke(); };
  if (STILL || !ms) { pts.forEach((one, p) => { for (let i = 1; i < one.length; i++) stroke(p, i); }); return; }
  const t0 = performance.now(), done = pts.map(() => 1);
  const step = (t) => { if (!c.isConnected) return; let busy = false; pts.forEach((one, p) => { const q = Math.min(1, Math.max(0, (t - t0 - p * ms * .28) / (ms * .6))), to = Math.floor(q * (one.length - 1)); while (done[p] <= to) stroke(p, done[p]++); if (q < 1) busy = true; }); if (busy) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const GRAIN = Array.from({ length: 4 }, (_, f) => { const c = document.createElement('canvas'), n = 200; c.width = n; c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), r = seeded(33 + f); for (let i = 0; i < n * n; i++) { const v = r() < .5 ? 8 : 60 + r() * 190; d.data.set([v, v, v, r() < .8 ? 255 : 0], i * 4); } g.putImageData(d, 0, 0); return c; });
/** 화면 위에 덧그리는 층. 가장자리를 먹어 드는 낙서는 늘 남고, 나머지는 잠깐 터졌다 사라집니다 */
export class Scrawl {
  constructor(el) { this.el = el; this.level = 0; this.pale = false; this.rim = []; this.acts = []; this.run = false; this.turn = 0; }
  /** 가장자리 낙서의 세기 0~1. 스토리가 어두워질수록 화면이 좁아집니다 */
  edge(level, pale = false) { level = Math.round(level * 8) / 8; if (level === this.level && pale === this.pale && this.size === innerWidth * 1e4 + innerHeight) return; this.level = level; this.pale = pale; this.bake(); this.paint(performance.now()); }
  bake() {
    const w = innerWidth, h = innerHeight; this.size = w * 1e4 + h; this.rim = this.level ? [0, 1, 2].map(() => document.createElement('canvas')) : [];
    this.rim.forEach((c, f) => {
      c.width = w; c.height = h; const g = c.getContext('2d'), r = seeded(211), j = seeded(700 + f), deep = Math.min(w, h) * (.05 + this.level * .23); g.lineCap = g.lineJoin = 'round';
      for (let i = 0; i < 90 + this.level * 260; i++) {
        const u = r() * (w + h) * 2, d = deep * r() ** 1.7, z = 24 + r() * 90, [x, y] = u < w ? [u, d] : u < w + h ? [w - d, u - w] : u < w * 2 + h ? [u - w - h, h - d] : [d, u - w * 2 - h], thin = i % 9 === 0;
        g.strokeStyle = thin ? `rgb(236 236 242 / ${.08 + this.level * .2})` : `rgb(4 4 6 / ${.5 + r() * .45})`; g.lineWidth = thin ? 1.2 : 3 + r() * 10; g.beginPath();
        for (let t = 0; t < 7; t++) g.lineTo(x + (r() - .5) * z * 1.7 + (j() - .5) * 4, y + (r() - .5) * z + (j() - .5) * 4); g.stroke();
      }
    });
  }
  add(act) { if (STILL) return; act.t0 = performance.now(); this.acts.push(act); if (!this.run) { this.run = true; const loop = (t) => { this.acts = this.acts.filter((a) => t - a.t0 < a.ms); this.paint(t); if (this.acts.length) requestAnimationFrame(loop); else { this.run = false; this.paint(t); } }; loop(performance.now()); } }
  /** 새까맣게 칠해졌다가 긁혀 나가며 다음 장면이 드러납니다 */
  wipe(ms = 850) { this.add({ kind: 'wipe', ms, seed: 1 + Math.floor(Math.random() * 9e4) }); }
  /** 한 점에서 터지는 집중선 */
  burst(x, y, color = '#f4f2ed', ms = 380, power = 1) { this.add({ kind: 'burst', ms, x, y, color, power }); }
  noise(ms = 260, a = .8) { this.add({ kind: 'noise', ms, a }); }
  /** 화면을 가르는 펜 자국 */
  slash(color = '#d3121f', ms = 620, n = 2) { this.add({ kind: 'slash', ms, color, n, seed: 1 + Math.floor(Math.random() * 9e4) }); }
  boil() { if (!this.run && this.rim.length) { this.turn = (this.turn + 1) % 3; this.paint(performance.now()); } }
  paint(t) {
    const w = innerWidth, h = innerHeight, c = this.el; if (!this.rim.length && !this.acts.length) { if (c.width > 1) c.width = c.height = 1; return; }
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.clearRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
    if (this.rim.length) g.drawImage(this.rim[this.turn], 0, 0);
    for (const a of this.acts) {
      const q = Math.max(0, (t - a.t0) / a.ms), beat = Math.max(0, Math.floor((t - a.t0) / 60));
      if (a.kind === 'wipe') {
        const r = seeded(a.seed), z = Math.max(w, h) / 15, n = 34, gone = Math.max(0, (q - .16) / .84) ** 1.5 * (n + 3); g.strokeStyle = '#050506';
        if (q < .16) { g.fillStyle = '#050506'; g.fillRect(0, 0, w, h); }
        for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 1.3 - .15) * w, m = [r(), r(), r()], left = Math.min(1, Math.max(0, i + 3 - gone) / 3); if (!left) continue; g.lineWidth = z * (.75 + m[0] * .5) * (.35 + left * .65); g.beginPath(); g.moveTo(x + h * .16 + (m[1] - .5) * z, -z); g.quadraticCurveTo(x + (m[2] - .5) * z * 2, h * .5, x - h * .16 + (m[0] - .5) * z, -z + (h + z * 2) * left); g.stroke(); }
        g.strokeStyle = 'rgb(236 236 242 / .5)'; for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h; g.lineWidth = 1 + r() * 1.6; if (x / w * n < gone) continue; g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(x + (r() - .5) * 130, y + (r() - .5) * 210); g.stroke(); }
      } else if (a.kind === 'burst') {
        const r = seeded(17 + beat * 31), R = Math.hypot(w, h); g.fillStyle = a.color; g.globalAlpha = (1 - q) ** .6;
        for (let i = 0; i < 64 * a.power; i++) { const v = r() * Math.PI * 2, s = (.17 + r() * .3 + q * .12) * Math.min(w, h) * 1.25, d = .004 + r() * .017, e = [Math.cos(v), Math.sin(v)]; g.beginPath(); g.moveTo(a.x + e[0] * s, a.y + e[1] * s); g.lineTo(a.x + Math.cos(v - d) * R, a.y + Math.sin(v - d) * R); g.lineTo(a.x + Math.cos(v + d) * R, a.y + Math.sin(v + d) * R); g.fill(); } g.globalAlpha = 1;
      } else if (a.kind === 'noise') {
        const k = a.a * (1 - q * .7), r = seeded(5 + beat * 13), tile = GRAIN[beat % 4], z = 420; g.imageSmoothingEnabled = false; g.globalAlpha = k * .5; for (let y = -r() * z; y < h; y += z) for (let x = -r() * z; x < w; x += z) g.drawImage(tile, x, y, z, z);
        for (let i = 0; i < 7; i++) { const y = r() * h, m = 4 + r() ** 3 * h * .13; g.globalAlpha = k; g.drawImage(tile, 0, r() * 150, 200, 14, 0, y, w, m); } g.globalAlpha = 1; g.imageSmoothingEnabled = true;
      } else if (a.kind === 'slash') {
        const r = seeded(a.seed); g.strokeStyle = a.color; g.globalAlpha = q > .6 ? (1 - q) / .4 : 1;
        for (let i = 0; i < a.n; i++) { const p = Math.min(1, Math.max(0, q * 5 - i * .6)), flip = i % 2, y0 = h * (.12 + r() * .25), y1 = h * (.62 + r() * .3), n = 14; if (!p) { r(); continue; } for (let s = 0; s < 3; s++) { g.lineWidth = [15, 7, 3][s] * Math.max(.7, w / 1400); g.beginPath(); for (let k = 0; k <= n * p; k++) { const u = k / n, x = (flip ? 1.06 - u * 1.12 : -.06 + u * 1.12) * w; g.lineTo(x + (s - 1) * 13, y0 + (y1 - y0) * u + (r() - .5) * 20); } g.stroke(); } } g.globalAlpha = 1;
      }
    }
  }
}
