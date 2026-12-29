// 소리: 스토리 음악(이음새 없이 도는 버퍼), 대결 음악(길어서 스트리밍), 효과음, 캐릭터마다 다른 말소리
const VOICE = { // 파형, 높이(Hz), 길이(초), 끝에서 휘는 정도, 몇 글자마다
  clau: ['triangle', 540, .07, 1.06, 2], geepy: ['square', 610, .055, 1.3, 2], gemmie: ['triangle', 900, .04, 1.2, 1], grokie: ['triangle', 215, .08, .9, 2],
  gitcat: ['square', 430, .05, 1.55, 2], yuzuha: ['triangle', 730, .06, 1.42, 1], null: ['sine', 380, .1, .8, 1], crowd: ['sawtooth', 165, .06, .95, 2],
};
const HUSH = { heart: 1.15, heartfast: 1.25, static: .2, hum: .16, room: .5, ring: .13, rain: .3, sea: .34, wind: .4, crowd: .2, murmur: .3, clock: .45, drip: .55, birds: .16, laugh: .62, laughin: .72, kids: .55, breath: .7, behind: .85, steps: .6, flies: .42, typing: .42, applause: .5, musicbox: .5, war: .5 };
const LOUD = { battle: .5, day: .5, memory: .55, sad: .6, uneasy: .5, dark: .5, null: .55, home: .6 };
export function makeSound(base) {
  let ctx = null, master = null, musicBus = null, wanted = 'none', room2 = null, on = true, hidden = false;
  const files = new Map(), battle = new Audio(); battle.loop = true; battle.preload = 'none'; battle.crossOrigin = 'anonymous'; battle.src = `${base}assets/bgm.mp3`;
  const raw = new Map(); // 내려받기는 첫 누름 전에도 할 수 있습니다. 미리 받아 두면 누르는 순간 바로 들립니다
  const grab = (name) => { if (!raw.has(name)) raw.set(name, fetch(`${base}assets/audio/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.arrayBuffer(); })); const p = raw.get(name); p.catch(() => raw.delete(name)); return p; };
  const load = (name) => {
    if (name === 'battle' || name === 'none') return Promise.resolve(null);
    if (!files.has(name)) files.set(name, grab(name).then((b) => { raw.delete(name); return ctx.decodeAudioData(b); }).catch(() => { files.delete(name); return null; }));
    return files.get(name);
  };
  const fade = (g, v, sec) => { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + sec); };
  let world = null, under = null, room = null, wow = null, grim = 0, ducked = 0;
  /** 음악과 환경음은 world를 지나갑니다. 충격을 받으면 여기를 닫아 귀가 먹먹해집니다. room은 어두울수록 깊어지는 울림입니다 */
  function wire() {
    under = ctx.createBiquadFilter(); under.type = 'lowpass'; under.frequency.value = 19000; world = ctx.createGain(); musicBus.connect(world); world.connect(under).connect(master);
    const n = Math.floor(ctx.sampleRate * 2.6), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    const conv = ctx.createConvolver(); conv.buffer = b; room = ctx.createGain(); room.gain.value = grim * .3; room.connect(conv).connect(master); room2 = ctx.createGain(); room2.connect(conv); 
    const lfo = ctx.createOscillator(); lfo.frequency.value = .23; wow = ctx.createGain(); wow.gain.value = 0; lfo.connect(wow); lfo.start();
    const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; master.connect(squash).connect(ctx.destination);
  }
  const send = (node, pan = 0) => { let end = node; if (pan && ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(end); } end.connect(master); end.connect(room); };
  const layers = new Map(); let ambs = [], turn = 0, battleGain = null;
  /** 음악 바꾸기. 두 곡을 겹치면 박자와 화음이 부딪혀 어색합니다. 앞 곡이 울림만 남기고 사라진 뒤에 다음 곡이 처음부터 조용히 들어옵니다.
      같은 곡으로 금방 돌아오면 끊지 않고 그대로 다시 키웁니다 */
  const OUT = 2.6, GAP = 1.7, IN = 3.4;
  let current = null, pending = 0, waiting = ''; const voices = new Set(); // 울리고 있는 곡들. 물러나는 중인 곡도 여기에 남습니다
  const glide = (param, v, sec) => { const t = ctx.currentTime; param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.setTargetAtTime(v, t, sec / 3.6); };
  function retire(v) { glide(v.gain.gain, 0, OUT); glide(v.cut.frequency, 420, OUT); glide(v.tail.gain, .5, .4); clearTimeout(v.end); v.end = setTimeout(() => { voices.delete(v); try { v.src?.stop(); } catch { /* 이미 멈춘 곡 */ } if (v.name === 'battle') battle.pause(); v.gain.disconnect(); v.tail.disconnect(); }, OUT * 1000 + 1800); }
  function revive(v) { clearTimeout(v.end); if (v.name === 'battle') battle.play().catch(() => { /* 다음 누름에서 다시 시도합니다 */ }); glide(v.gain.gain, LOUD[v.name] ?? .5, 1.8); glide(v.cut.frequency, 18000, 1.8); glide(v.tail.gain, 0, 1.8); }
  function chain(name) { const v = { name, gain: ctx.createGain(), cut: ctx.createBiquadFilter(), tail: ctx.createGain() }; v.gain.gain.value = 0; v.tail.gain.value = 0; v.cut.type = 'lowpass'; v.cut.frequency.value = 1400; v.cut.connect(v.gain).connect(musicBus); v.gain.connect(v.tail).connect(room2); voices.add(v); return v; }
  async function apply() {
    if (!ctx) return;
    if (hidden || !on) battle.pause(); else if (current?.name === 'battle') battle.play().catch(() => { /* 다음 누름에서 다시 시도합니다 */ });
    ambience();
    if ((current?.name ?? 'none') === wanted || (waiting === wanted && wanted !== 'none')) return; // 이미 시작을 기다리는 곡이면 건드리지 않습니다
    waiting = wanted; const mine = ++turn, name = wanted, had = [...voices].some((v) => v.name !== name); clearTimeout(pending);
    if (current) { retire(current); current = null; }
    if (name === 'none') return;
    const back = [...voices].find((v) => v.name === name); if (back) { waiting = ''; current = back; revive(back); return; }
    const buf = await load(name); if (mine !== turn) return;
    pending = setTimeout(() => {
      if (mine !== turn) return; waiting = ''; const v = chain(name); current = v;
      if (name === 'battle') { if (!battleGain) { battleGain = ctx.createMediaElementSource(battle); } battleGain.disconnect(); battleGain.connect(v.cut); battle.currentTime = 0; battle.play().catch(() => { /* 다음 누름에서 다시 시도합니다 */ }); }
      else { if (!buf) { voices.delete(v); current = null; return; } v.src = ctx.createBufferSource(); v.src.buffer = buf; v.src.loop = true; v.src.playbackRate.value = 1 - grim * .07; wow.connect(v.src.playbackRate); v.src.connect(v.cut); v.src.start(); }
      glide(v.gain.gain, LOUD[name] ?? .5, name === 'battle' ? 1.6 : IN); glide(v.cut.frequency, 18000, name === 'battle' ? 1.2 : IN);
    }, had ? GAP * 1000 : 250); // 빨리 넘기는 동안에는 곡이 시작되지 않고, 멈춘 장면의 곡만 들립니다
  }
  async function ambience() {
    const now = ambs;
    for (const [n, l] of layers) if (!now.includes(n)) { layers.delete(n); if (l.src.buffer) { glide(l.gain.gain, 0, 2.2); l.src.stop(ctx.currentTime + 3.2); } }
    for (const n of now) {
      if (layers.has(n)) continue;
      const l = { gain: ctx.createGain(), src: ctx.createBufferSource() }; layers.set(n, l);
      const buf = await load(`a-${n}`); if (!buf || layers.get(n) !== l) { if (layers.get(n) === l) layers.delete(n); continue; }
      l.src.buffer = buf; l.src.loop = true; l.gain.gain.value = 0; l.src.connect(l.gain).connect(world); l.src.start(0, Math.random() * buf.duration); glide(l.gain.gain, HUSH[n] ?? .3, 2.2);
    }
  }
  return {
    get on() { return on; },
    /** 브라우저는 첫 누름 전까지 소리를 막습니다. 누를 때마다 불러도 됩니다 */
    wake() {
      if (!ctx) { const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; musicBus = ctx.createGain(); wire(); for (const n of ['scrawl', 'boom', 'word', 'noise', 'tick', 'tinnitus', 'drone', 'stab', 'gasp', 'hit', 'page', 'msg', 'vib', 'bell', 'impact', 'heart', 'type', 'thud', 'button', 'close', 'send', 'recv', 'key', 'erase', 'whoosh']) load(`s-${n}`); }
      if (ctx.state !== 'running' && !hidden) ctx.resume(); apply();
    },
    toggle() { on = !on; if (ctx) { fade(master, on ? 1 : 0, .1); apply(); } },
    pause(v) { hidden = v; if (ctx) { if (v) ctx.suspend(); else ctx.resume(); apply(); } },
    music(name) { if (name !== wanted) { wanted = name; apply(); } },
    amb(names) { const next = names ? names.split(' ') : []; if (next.join() !== ambs.join()) { ambs = next; if (ctx) ambience(); } },
    /** 시험용: 지금 울리는 곡과 크기 */
    probe() { return [...voices].map((v) => `${v.name} ${v.gain.gain.value.toFixed(2)}`).concat([...layers].map(([n, l]) => `~${n} ${l.gain.gain.value.toFixed(2)}`)); },
    load(name) { if (ctx) load(name); },
    prefetch(names) { for (const n of names) grab(n).catch(() => { /* 필요할 때 다시 받습니다 */ }); battle.load(); },
    /** 무너진 정도 0~1. 음악이 늘어진 테이프처럼 느려지고 음이 흔들리며, 말소리와 효과음이 빈방처럼 울립니다 */
    mood(v) { grim = v; if (!ctx) return; const t = ctx.currentTime; room.gain.setTargetAtTime(v * .3, t, .8); wow.gain.setTargetAtTime(v * .022, t, 1.5); current?.src?.playbackRate.setTargetAtTime(1 - v * .07, t, 2); },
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
