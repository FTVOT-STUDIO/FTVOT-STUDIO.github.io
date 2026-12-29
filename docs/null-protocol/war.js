// 로비의 전투: 전선에서 뻗어 내려오는 잉크 발톱, 밀어 올리는 색 불꽃, 서로에게 꽂히는 공격. 모두 손그림 획입니다
import { seeded } from './ink.js?v=11';
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const HUE = { clau: '#f0774f', geepy: '#2fc9bb', gemmie: '#6d86ff', grokie: '#d6d6e2', gitcat: '#34c973', yuzuha: '#ff4a97' };
export class War {
  /** ground: 전선 그림(인물 뒤), sky: 공격 그림(인물 앞). ask()는 { units, front:[왼쪽 vh, 오른쪽 vh], p:0~1 } */
  constructor(ground, sky, ask, say) { this.g = ground; this.s = sky; this.ask = ask; this.say = say; this.acts = []; this.n = 0; this.on = false; this.run = false; this.next = 0; }
  start() { if (STILL || this.on) return; this.on = true; this.next = performance.now() + 2600; this.line(); }
  stop() { this.on = false; this.acts = []; for (const c of [this.g, this.s]) c.width = c.height = 1; }
  fit(c) { if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; } const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.lineCap = x.lineJoin = 'round'; return x; }
  /** 전선. 자글자글 박자에 맞춰 불러 줍니다 */
  line() {
    if (!this.on) return; this.n++;
    const { front: [l, r], p } = this.ask(), g = this.fit(this.g), w = innerWidth, h = innerHeight, at = (x) => (l + (r - l) * x / w) / 100 * h, j = seeded(31 + this.n % 3 * 17), t = this.n * .13; if (p <= 0) return;
    const wide = w > h * .8, N = wide ? 17 : 10;
    for (let i = 0; i < N; i++) { // 널: 땅을 긁으며 내려오는 검은 발톱
      const q = seeded(900 + i * 7), x = (i + .2 + q() * .6) / N * w, len = h * (.035 + p * .13) * (.55 + q() * .7) * (.8 + .28 * Math.sin(t + i * 1.9)), base = w / N * (.18 + q() * .2), bend = (q() - .5) * base * 2.4 + Math.sin(t * .8 + i) * base * .3, y = at(x) + h * .012;
      const claw = (grow) => { g.beginPath(); g.moveTo(x - base - grow, y - 6); g.quadraticCurveTo(x - base * .3 - grow + (j() - .5) * 5, y + len * .5, x + bend + (j() - .5) * 3, y + len + grow * 1.6); g.quadraticCurveTo(x + base * .5 + grow + (j() - .5) * 5, y + len * .42, x + base + grow, y - 6); g.fill(); };
      g.fillStyle = i % 3 === 0 ? '#d3121f' : '#ece9e1'; claw(3); g.fillStyle = '#050506'; claw(0);
    }
    const team = Object.values(HUE), M = wide ? 46 : 24;
    for (let i = 0; i < M; i++) { // 클로 친구들: 전선을 밀어 올리는 색색의 불꽃 획
      const q = seeded(300 + i * 11), x = (i + q()) / M * w, len = h * (.02 + (1 - p) * .15) * (.4 + q()) * (.7 + .4 * Math.sin(t * 1.6 + i * 2.3)), y = at(x) - h * .008; g.strokeStyle = team[i % 6]; g.globalAlpha = .9; g.lineWidth = 3 + q() * 6;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (j() - .5) * 13, y - len * .5); g.lineTo(x + (q() - .5) * 26 + (j() - .5) * 8, y - len); g.stroke();
    } g.globalAlpha = 1;
  }
  tick(now) { if (this.on && now > this.next && !document.querySelector('dialog[open]')) { this.next = now + 750 + Math.random() * 1500; this.strike(); } }
  strike(force) {
    const { units, p } = this.ask(); if (p <= 0) return; const foe = force ?? Math.random() < .28 + p * .4, A = units.filter((u) => !u.back && u.foe === foe), B = units.filter((u) => !u.back && u.foe !== foe); if (!A.length || !B.length) return;
    const a = A[Math.floor(Math.random() * A.length)], b = B[Math.floor(Math.random() * B.length)], mid = (u, k) => { const q = u.el.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height * k]; }; let [x0, y0] = mid(a, foe ? .6 : .3), [x1, y1] = mid(b, foe ? .3 : .55); y0 = Math.max(10, Math.min(innerHeight - 10, y0)); y1 = Math.max(10, Math.min(innerHeight - 10, y1));
    this.acts.push({ t0: performance.now(), x0, y0, x1, y1, foe, col: foe ? '#d3121f' : HUE[a.id], seed: 1 + Math.floor(Math.random() * 9e4), b, big: Math.random() < .3 }); this.say('fire', foe, a, (x0 / innerWidth - .5) * 1.6);
    if (!this.run) { this.run = true; requestAnimationFrame((t) => this.loop(t)); }
  }
  loop() {
    const now = performance.now(), g = this.fit(this.s); this.acts = this.acts.filter((a) => now - a.t0 < 760);
    for (const a of this.acts) {
      const q = (now - a.t0) / 190, r = seeded(a.seed), beat = seeded(a.seed + Math.floor((now - a.t0) / 55)), n = 11, dx = a.x1 - a.x0, dy = a.y1 - a.y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, head = Math.min(1, q), tail = Math.max(0, (q - 1) * .8), pts = [];
      for (let i = 0; i <= n; i++) { const u = i / n, m = i === 0 || i === n ? 0 : (r() - .5) * L * (a.foe ? .13 : .05) + (beat() - .5) * 12; pts.push([a.x0 + dx * u + nx * m, a.y0 + dy * u + ny * m, u]); }
      const seg = pts.filter((c) => c[2] <= head + .001 && c[2] >= tail - .1); if (seg.length > 1 && tail < 1) for (const [col, z] of a.foe ? [['#ece9e1', 17], ['#050506', 12], [a.col, 4]] : [['#050506', 19], [a.col, 13], ['#fff', 4]]) { g.strokeStyle = col; g.lineWidth = z * (a.big ? 1.5 : 1); g.beginPath(); for (const c of seg) g.lineTo(c[0], c[1]); g.stroke(); }
      if (q >= 1) { // 꽂힌 자리: 삐죽한 폭발과 튀는 잉크
        if (!a.hit) { a.hit = true; this.say('hit', a.foe, a.b, (a.x1 / innerWidth - .5) * 1.6, a.big); }
        const e = Math.min(1, (q - 1) / 2.6), R = (a.big ? 130 : 84) * (.5 + e * .7), k = 1 - e; if (k > .05) { for (const [col, m] of a.foe ? [['#ece9e1', 1.14], ['#d3121f', 1], ['#050506', .55]] : [['#050506', 1.16], [a.col, 1], ['#fff', .5]]) { const s = seeded(a.seed + 5 + Math.floor(e * 5)); g.fillStyle = col; g.beginPath(); for (let i = 0; i < 22; i++) { const v = i / 22 * Math.PI * 2, d = R * m * k ** .4 * (i % 2 ? .42 + s() * .16 : .8 + s() * .5); g.lineTo(a.x1 + Math.cos(v) * d, a.y1 + Math.sin(v) * d); } g.fill(); }
          g.fillStyle = a.foe ? '#050506' : a.col; for (let i = 0; i < 12; i++) { const v = r() * 7, d = R * (.7 + r() * 1.7) * (.4 + e), z = (4 + r() * 11) * k; g.fillRect(a.x1 + Math.cos(v) * d, a.y1 + Math.sin(v) * d + e * e * 60, z, z); } }
      }
    }
    if (this.acts.length) requestAnimationFrame((t) => this.loop(t)); else { this.run = false; this.fit(this.s); }
  }
}
