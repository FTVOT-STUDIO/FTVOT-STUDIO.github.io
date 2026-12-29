// 소리: 스토리 음악(이음새 없이 도는 버퍼), 대결 음악(길어서 스트리밍), 효과음, 캐릭터마다 다른 말소리
const VOICE = { // 파형, 높이(Hz), 길이(초), 끝에서 휘는 정도, 몇 글자마다
  clau: ['triangle', 540, .07, 1.06, 2], geepy: ['square', 610, .055, 1.3, 2], gemmie: ['triangle', 900, .04, 1.2, 1], grokie: ['triangle', 215, .08, .9, 2],
  gitcat: ['square', 430, .05, 1.55, 2], yuzuha: ['triangle', 730, .06, 1.42, 1], null: ['sine', 380, .1, .8, 1], crowd: ['sawtooth', 165, .06, .95, 2],
};
const LOUD = { battle: .5, day: .5, memory: .55, sad: .6, uneasy: .5, dark: .5, null: .55 };
export function makeSound(base) {
  let ctx = null, master = null, musicBus = null, wanted = 'none', playing = null, on = true, hidden = false;
  const files = new Map(), battle = new Audio(); battle.loop = true; battle.preload = 'none'; battle.src = `${base}assets/bgm.mp3`; battle.volume = LOUD.battle;
  const load = (name) => {
    if (name === 'battle' || name === 'none') return Promise.resolve(null);
    if (!files.has(name)) files.set(name, fetch(`${base}assets/audio/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch(() => { files.delete(name); return null; }));
    return files.get(name);
  };
  const fade = (g, v, s) => { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(v, ctx.currentTime, s / 3); };
  async function apply() {
    if (!ctx) return;
    if (on && !hidden && wanted === 'battle') battle.play().catch(() => { /* 다음 누름에서 다시 시도합니다 */ }); else battle.pause();
    if (playing?.name === wanted) return;
    if (playing) { const p = playing; fade(p.gain, 0, 1.1); p.src.stop(ctx.currentTime + 1.6); playing = null; }
    if (wanted === 'none' || wanted === 'battle') return;
    const name = wanted, buf = await load(name);
    if (!buf || wanted !== name || playing) return;
    const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = buf; src.loop = true; gain.gain.value = 0; src.connect(gain).connect(musicBus); src.start(); fade(gain, LOUD[name] ?? .5, 1.4); playing = { name, src, gain };
  }
  return {
    get on() { return on; },
    /** 브라우저는 첫 누름 전까지 소리를 막습니다. 누를 때마다 불러도 됩니다 */
    wake() {
      if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; musicBus = ctx.createGain(); musicBus.connect(master); master.connect(ctx.destination); for (const n of ['page', 'msg', 'vib', 'bell', 'impact', 'heart', 'type', 'thud', 'button', 'close']) load(`s-${n}`); }
      if (ctx.state === 'suspended' && !hidden) ctx.resume(); apply();
    },
    toggle() { on = !on; if (ctx) { fade(master, on ? 1 : 0, .1); apply(); } },
    pause(v) { hidden = v; if (ctx) { if (v) ctx.suspend(); else ctx.resume(); apply(); } },
    music(name) { if (name !== wanted) { wanted = name; apply(); } },
    load(name) { if (ctx) load(name); },
    async fx(name, volume = .8) {
      if (!ctx || !on || hidden) return;
      const t = performance.now(), buf = await load(`s-${name}`);
      if (!buf || performance.now() - t > 900) return; // 늦게 받은 소리는 장면이 지나갔으므로 버립니다
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = volume; s.connect(g).connect(master); s.start();
    },
    /** 글자마다 나는 짧은 말소리. 무너진 뒤에는 낮고 거칠어집니다 */
    blip(who, fallen, n) {
      if (!ctx || !on || hidden || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (who === 'note') { // 지문은 연필 소리
        if (n % 3) return; const len = Math.floor(ctx.sampleRate * .022), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 1200; g.gain.value = .07; s.connect(f).connect(g).connect(master); s.start(); return;
      }
      const [wave, hz, len, bend, every] = VOICE[who] ?? VOICE.crowd; if (n % every) return;
      const f0 = hz * (fallen ? .52 : 1) * (1 + (Math.random() - .5) * .22), o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), L = len * (fallen ? 1.35 : 1);
      o.type = fallen ? 'sawtooth' : wave; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (fallen ? .84 : bend), t + L); f.type = 'lowpass'; f.frequency.value = fallen ? 900 : 2800;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(wave === 'square' && !fallen ? .055 : .11, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + L); o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + L + .02);
    },
  };
}
