// 소리: 스토리 음악(이음새 없이 도는 버퍼), 대결 음악(길어서 스트리밍), 효과음, 캐릭터마다 다른 말소리
const VOICE = { // 파형, 높이(Hz), 길이(초), 끝에서 휘는 정도, 몇 글자마다
  clau: ['triangle', 540, .07, 1.06, 2], geepy: ['square', 610, .055, 1.3, 2], gemmie: ['triangle', 900, .04, 1.2, 1], grokie: ['triangle', 215, .08, .9, 2],
  gitcat: ['square', 430, .05, 1.55, 2], yuzuha: ['triangle', 730, .06, 1.42, 1], null: ['sine', 380, .1, .8, 1], crowd: ['sawtooth', 165, .06, .95, 2],
};
const HUSH = { heart: .5, heartfast: .6, static: .2, hum: .16, room: .5, ring: .13, rain: .3, sea: .34, wind: .4, crowd: .2, murmur: .22, clock: .4, drip: .5, birds: .16 };
const LOUD = { battle: .5, day: .5, memory: .55, sad: .6, uneasy: .5, dark: .5, null: .55, home: .6 };
export function makeSound(base) {
  let ctx = null, master = null, musicBus = null, wanted = 'none', playing = null, on = true, hidden = false;
  const files = new Map(), battle = new Audio(); battle.loop = true; battle.preload = 'none'; battle.src = `${base}assets/bgm.mp3`; battle.volume = 0;
  const load = (name) => {
    if (name === 'battle' || name === 'none') return Promise.resolve(null);
    if (!files.has(name)) files.set(name, fetch(`${base}assets/audio/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch(() => { files.delete(name); return null; }));
    return files.get(name);
  };
  const fade = (g, v, sec) => { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + sec); };
  let world = null, under = null, room = null, wow = null, grim = 0, ducked = 0;
  /** 음악과 환경음은 world를 지나갑니다. 충격을 받으면 여기를 닫아 귀가 먹먹해집니다. room은 어두울수록 깊어지는 울림입니다 */
  function wire() {
    under = ctx.createBiquadFilter(); under.type = 'lowpass'; under.frequency.value = 19000; world = ctx.createGain(); musicBus.connect(world); world.connect(under).connect(master);
    const n = Math.floor(ctx.sampleRate * 2.6), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    const conv = ctx.createConvolver(); conv.buffer = b; room = ctx.createGain(); room.gain.value = grim * .3; room.connect(conv).connect(master);
    const lfo = ctx.createOscillator(); lfo.frequency.value = .23; wow = ctx.createGain(); wow.gain.value = 0; lfo.connect(wow); lfo.start();
    const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; master.connect(squash).connect(ctx.destination);
  }
  const send = (node, pan = 0) => { let end = node; if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(end); } end.connect(master); end.connect(room); };
  const spots = new Map(), layers = new Map(); let ambs = [], swell = 0, turn = 0;
  function swellBattle(up) { // <audio> 는 직접 조금씩 올리고 내립니다
    clearInterval(swell); if (up) battle.play().catch(() => { /* 다음 누름에서 다시 시도합니다 */ });
    swell = setInterval(() => { const v = battle.volume + (up ? .02 : -.025); battle.volume = Math.min(LOUD.battle, Math.max(0, v)); if (up ? v >= LOUD.battle : v <= 0) { clearInterval(swell); if (!up) battle.pause(); } }, 60);
  }
  async function apply() {
    if (!ctx) return;
    const loud = on && !hidden && wanted === 'battle'; if (loud === battle.paused) { if (hidden || !on) { clearInterval(swell); battle.pause(); } else swellBattle(loud); }
    ambience();
    if (playing?.name === wanted) return;
    const mine = ++turn, name = wanted, buf = await load(name);
    if (mine !== turn) return;
    if (playing) { // 물에 잠기듯 먹먹해지면서 물러납니다. 어디까지 들었는지 기억해 두고 다음에 이어서 틉니다
      const o = playing, t = ctx.currentTime; playing = null; spots.set(o.name, (o.from + t - o.at) % o.src.buffer.duration);
      o.cut.frequency.setValueAtTime(o.cut.frequency.value, t); o.cut.frequency.exponentialRampToValueAtTime(260, t + 2.6); fade(o.gain, 0, 3); o.src.stop(t + 3.1);
    }
    if (!buf) return;
    const src = ctx.createBufferSource(), gain = ctx.createGain(), cut = ctx.createBiquadFilter(), t = ctx.currentTime, from = spots.get(name) ?? 0;
    src.buffer = buf; src.loop = true; cut.type = 'lowpass'; cut.frequency.setValueAtTime(500, t); cut.frequency.exponentialRampToValueAtTime(18000, t + 3.2); gain.gain.value = 0; src.connect(cut).connect(gain).connect(musicBus); src.playbackRate.value = 1 - grim * .07; wow.connect(src.playbackRate); src.start(t, from); fade(gain, LOUD[name] ?? .5, 3.2);
    playing = { name, src, gain, cut, at: t, from };
  }
  async function ambience() {
    const now = wanted === 'battle' ? [] : ambs;
    for (const [n, l] of layers) if (!now.includes(n)) { layers.delete(n); if (l.src.buffer) { fade(l.gain, 0, 1.6); l.src.stop(ctx.currentTime + 1.7); } }
    for (const n of now) {
      if (layers.has(n)) continue;
      const l = { gain: ctx.createGain(), src: ctx.createBufferSource() }; layers.set(n, l);
      const buf = await load(`a-${n}`); if (!buf || layers.get(n) !== l) { if (layers.get(n) === l) layers.delete(n); continue; }
      l.src.buffer = buf; l.src.loop = true; l.gain.gain.value = 0; l.src.connect(l.gain).connect(world); l.src.start(0, Math.random() * buf.duration); fade(l.gain, HUSH[n] ?? .3, 1.8);
    }
  }
  return {
    get on() { return on; },
    /** 브라우저는 첫 누름 전까지 소리를 막습니다. 누를 때마다 불러도 됩니다 */
    wake() {
      if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; musicBus = ctx.createGain(); wire(); for (const n of ['scrawl', 'boom', 'word', 'noise', 'tick', 'tinnitus', 'drone', 'stab', 'gasp', 'page', 'msg', 'vib', 'bell', 'impact', 'heart', 'type', 'thud', 'button', 'close', 'send', 'recv', 'key', 'erase', 'whoosh']) load(`s-${n}`); }
      if (ctx.state === 'suspended' && !hidden) ctx.resume(); apply();
    },
    toggle() { on = !on; if (ctx) { fade(master, on ? 1 : 0, .1); apply(); } },
    pause(v) { hidden = v; if (ctx) { if (v) ctx.suspend(); else ctx.resume(); apply(); } },
    music(name) { if (name !== wanted) { wanted = name; apply(); } },
    amb(names) { const next = names ? names.split(' ') : []; if (next.join() !== ambs.join()) { ambs = next; if (ctx) ambience(); } },
    load(name) { if (ctx) load(name); },
    /** 무너진 정도 0~1. 음악이 늘어진 테이프처럼 느려지고 음이 흔들리며, 말소리와 효과음이 빈방처럼 울립니다 */
    mood(v) { grim = v; if (!ctx) return; const t = ctx.currentTime; room.gain.setTargetAtTime(v * .3, t, .8); wow.gain.setTargetAtTime(v * .022, t, 1.5); playing?.src.playbackRate.setTargetAtTime(1 - v * .07, t, 2); },
    /** 귀가 먹먹해집니다. sec초에 걸쳐 돌아옵니다 */
    duck(sec = 3, deep = 1) { if (!ctx || hidden) return; const t = ctx.currentTime; if (t < ducked) return; ducked = t + sec * .5; const f = under.frequency, g = world.gain; f.cancelScheduledValues(t); g.cancelScheduledValues(t); f.setValueAtTime(f.value, t); f.exponentialRampToValueAtTime(19000 - 18700 * deep, t + .05); f.setValueAtTime(19000 - 18700 * deep, t + sec * .45); f.exponentialRampToValueAtTime(19000, t + sec); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(1 - deep * .55, t + .05); g.setValueAtTime(1 - deep * .55, t + sec * .45); g.linearRampToValueAtTime(1, t + sec); },
    async fx(name, volume = .8, { pan = 0, rate = 1 } = {}) {
      if (!ctx || !on || hidden) return;
      const t = performance.now(), buf = await load(`s-${name}`);
      if (!buf || performance.now() - t > 900) return; // 늦게 받은 소리는 장면이 지나갔으므로 버립니다
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = volume; s.playbackRate.value = rate; s.connect(g); send(g, pan); s.start();
    },
    /** 글자마다 나는 짧은 말소리. 무너진 뒤에는 낮고 거칠어집니다 */
    blip(who, fallen, n, pan = 0) {
      if (!ctx || !on || hidden || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      if (who === 'note') { // 지문은 연필 소리
        if (n % 3) return; const len = Math.floor(ctx.sampleRate * .022), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 1200; g.gain.value = .07; s.connect(f).connect(g).connect(master); s.start(); return;
      }
      const [wave, hz, len, bend, every] = VOICE[who] ?? VOICE.crowd; if (n % every) return;
      const f0 = hz * (fallen ? .52 : 1) * (1 + (Math.random() - .5) * .22), o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), L = len * (fallen ? 1.35 : 1);
      o.type = fallen ? 'sawtooth' : wave; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (fallen ? .84 : bend), t + L); f.type = 'lowpass'; f.frequency.value = fallen ? 900 : 2800;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(wave === 'square' && !fallen ? .055 : .11, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + L); o.connect(f).connect(g); send(g, pan); o.start(t); o.stop(t + L + .02);
    },
  };
}
