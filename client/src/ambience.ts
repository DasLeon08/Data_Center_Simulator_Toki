// Sounds to rest by, made of noise and a few oscillators: rain on the window, wind, crickets, a fire, the hum of the
// server room. Each one can be switched on by itself, and they mix.
export const AMBI = ['rain', 'wind', 'crickets', 'fire', 'hum'] as const;
export type AmbiId = (typeof AMBI)[number];

/** Two seconds of soft noise that can be looped without a click. */
export function softNoise(ctx: BaseAudioContext): AudioBuffer {
  const n = ctx.sampleRate * 3, fade = Math.floor(ctx.sampleRate / 4), b = ctx.createBuffer(1, n - fade, ctx.sampleRate), d = b.getChannelData(0), raw = new Float32Array(n); for (let i = 0; i < n; i++) raw[i] = Math.random() * 2 - 1;
  for (let i = 0; i < d.length; i++) d[i] = i < fade ? raw[i] * Math.sqrt(i / fade) + raw[n - fade + i] * Math.sqrt(1 - i / fade) : raw[i]; return b;
}
interface Voice { gain: GainNode; stop: () => void; /** Little sounds between `from` and `to` (seconds of the audio clock). */ tick?: (from: number, to: number) => void }
/** Builds one of them. The gain begins at 0; whoever wants to hear it turns it up. */
export function ambiVoice(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, id: AmbiId, rnd: () => number = Math.random): Voice {
  const gain = ctx.createGain(), made: AudioScheduledSourceNode[] = []; gain.gain.value = 0; gain.connect(out);
  const loop = (type: BiquadFilterType, f: number, q: number, vol: number, rate = 1) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = vol; s.connect(fl).connect(g).connect(gain); s.start(0, rnd() * 2); made.push(s); return { fl, g }; };
  const lfo = (p: AudioParam, hz: number, deep: number) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.value = deep; o.connect(g).connect(p); o.start(); made.push(o); };
  const blip = (at: number, f: number, to: number, len: number, vol: number, pan = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + len); p.pan.value = pan; o.connect(g).connect(p).connect(gain); o.start(at); o.stop(at + len + 0.01); };
  const puff = (at: number, f: number, len: number, vol: number, pan = 0) => { const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = noise; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 1.4; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len); p.pan.value = pan; s.connect(fl).connect(g).connect(p).connect(gain); s.start(at, rnd() * 2, len + 0.02); };
  /** Things that happen now and then, on average every `gap` seconds. */
  const often = (gap: number, f: (at: number) => void) => { let next = -1; return (from: number, to: number) => { if (next < from) next = from + rnd() * gap; while (next < to) { f(next); next += gap * (0.25 + rnd() * 1.5); } }; };
  let tick: Voice['tick'];
  if (id === 'rain') { loop('bandpass', 1500, 0.35, 0.16); const low = loop('lowpass', 420, 0.3, 0.12, 0.7); lfo(low.g.gain, 0.07, 0.04); tick = often(0.09, (at) => blip(at, 1500 + rnd() * 2200, 700 + rnd() * 500, 0.03 + rnd() * 0.03, 0.012 + rnd() * 0.02, rnd() * 1.6 - 0.8)); }
  else if (id === 'wind') { const a = loop('bandpass', 380, 0.9, 0.42, 0.6), b = loop('lowpass', 170, 0.5, 0.36, 0.5); lfo(a.fl.frequency, 0.05, 170); lfo(a.g.gain, 0.083, 0.24); lfo(b.g.gain, 0.031, 0.14); }
  else if (id === 'crickets') { const pans = [-0.7, 0.1, 0.65], tone = [4300, 4650, 3950], voices = pans.map((pan, i) => often(0.95 + i * 0.4, (at) => { for (let k = 0; k < 4; k++) blip(at + k * 0.045, tone[i], tone[i] * 0.985, 0.032, 0.05 - i * 0.01, pan); })); loop('lowpass', 260, 0.3, 0.05, 0.5); tick = (a, b) => { for (const v of voices) v(a, b); }; }
  else if (id === 'fire') { const l = loop('lowpass', 130, 0.4, 0.55, 0.6); lfo(l.g.gain, 0.4, 0.12); loop('bandpass', 700, 0.5, 0.035); const small = often(0.11, (at) => puff(at, 1100 + rnd() * 2600, 0.012 + rnd() * 0.02, 0.1 + rnd() * 0.22, rnd() * 0.8 - 0.4)), big = often(2.6, (at) => puff(at, 500 + rnd() * 500, 0.09, 0.5, rnd() * 0.6 - 0.3)); tick = (a, b) => { small(a, b); big(a, b); }; }
  else { loop('lowpass', 300, 0.4, 0.34, 0.8); loop('bandpass', 980, 5, 0.03); for (const [f, v] of [[100, 0.022], [200, 0.01], [149, 0.006]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g).connect(gain); o.start(); made.push(o); } }
  return { gain, tick, stop: () => { for (const x of made) try { x.stop(); } catch { /* not running */ } gain.disconnect(); } };
}
/** How loud each one is when it is on: measured, so that none covers the others. */
export const AMBI_LOUD: Record<AmbiId, number> = { rain: 0.8, wind: 0.65, crickets: 3, fire: 1, hum: 0.9 };

/** All of them at the game's own loudspeaker. */
export class Ambience {
  private voices = new Map<AmbiId, Voice>(); private noise: AudioBuffer; private till: number;
  constructor(private ctx: AudioContext, private out: AudioNode) { this.noise = softNoise(ctx); this.till = ctx.currentTime; }
  set(id: AmbiId, on: boolean) {
    let v = this.voices.get(id); if (!v) { if (!on) return; v = ambiVoice(this.ctx, this.out, this.noise, id); this.voices.set(id, v); }
    v.gain.gain.setTargetAtTime(on ? AMBI_LOUD[id] : 0, this.ctx.currentTime, 0.7);
  }
  /** Called often enough (also by a slow timer in a hidden tab): plans the little sounds of the next moments. */
  pump(ahead = 1.4) { const now = this.ctx.currentTime, from = Math.max(now + 0.02, this.till), to = now + ahead; if (to <= from) return; for (const v of this.voices.values()) if (v.gain.gain.value > 0.01) v.tick?.(from, to); this.till = to; }
  stop() { for (const v of this.voices.values()) { v.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25); setTimeout(() => v.stop(), 1500); } this.voices.clear(); }
}
/** Renders one into samples, to measure how loud it is. */
export async function renderAmbi(id: AmbiId, seconds = 12): Promise<Float32Array> { const c = new OfflineAudioContext(1, 44100 * seconds, 44100), v = ambiVoice(c, c.destination, softNoise(c), id); v.gain.gain.value = AMBI_LOUD[id]; v.tick?.(0, seconds); return (await c.startRendering()).getChannelData(0); }
