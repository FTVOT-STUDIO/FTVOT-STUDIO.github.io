// 로비의 전투: 전선에서 뻗어 내려오는 잉크 발톱, 밀어 올리는 색 불꽃, 서로 들이받는 힘겨루기. 모두 손그림 획입니다
import { seeded } from './ink.js?v=12';
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HUE = { clau: '#f0774f', geepy: '#2fc9bb', gemmie: '#6d86ff', grokie: '#d6d6e2', gitcat: '#34c973', yuzuha: '#ff4a97' };
export class War {
  /** ground: 전선 그림(인물 뒤). ask()는 { units, front:[왼쪽 vh, 오른쪽 vh], p:0~1 }, say()는 부딪힐 때마다 불립니다 */
  constructor(ground, ask, say) { this.g = ground; this.ask = ask; this.say = say; this.n = 0; this.on = false; this.next = 0; }
  start() { if (STILL || this.on) return; this.on = true; this.next = performance.now() + 2600; this.line(); }
  stop() { this.on = false; this.g.width = this.g.height = 1; }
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
  tick(now) { if (this.on && now > this.next && !document.querySelector('dialog[open]')) { this.next = now + 1100 + Math.random() * 1700; this.clash(); } }
  /** 한 명이 전선을 들이받으면 가장 가까운 상대가 밀려납니다 */
  clash() {
    const { units, p } = this.ask(); if (p <= 0) return; const foe = Math.random() < .28 + p * .4, A = units.filter((u) => !u.back && u.foe === foe), a = A[Math.floor(Math.random() * A.length)], b = units.find((u) => !u.back && u.foe !== foe && u.id === a?.id); if (!a || !b) return;
    const q = a.el.getBoundingClientRect(), pan = ((q.left + q.width / 2) / innerWidth - .5) * 1.6; this.say('fire', foe, a, pan); setTimeout(() => { if (this.on) this.say('hit', foe, b, pan, Math.random() < .3); }, 190);
  }
}
