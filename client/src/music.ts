// Plays the background music the composer (musicgen.ts) writes: soft synthesised voices through a little echo.
// Notes are scheduled a moment ahead on the audio clock, so they keep time even when a frame is late.
import { TEMPO, composeBar, nextMood, type ComposerState, type Mood, type Note } from './musicgen';
import { TRACKS, newTrackState, trackBar, type TNote, type TrackId, type TrackState } from './tracks';

/** How far ahead notes are scheduled, and how often the scheduler looks (seconds). */
const AHEAD = 0.4, LOOK = 0.1;
const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export class Music {
  private ctx: AudioContext | null = null;
  private ac: BaseAudioContext | null = null;
  private out: AudioNode | null = null;
  private echo: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer = 0;
  private bar = 0;
  private barAt = 0;
  private st: ComposerState = { idx: 4 };
  private want: Mood = 0;
  /** Since when the game wants calmer music than plays (audio clock), or 0. */
  private downSince = 0;
  /** Off (music or all sound switched off): nothing is scheduled, so nothing is built for silence. */
  on = true;
  /** What plays now: for the settings and the browser checks. */
  readonly stats = { notes: 0, bars: 0, mood: 0 as Mood, season: 0, track: null as TrackId | null };
  /** The piece of the screen that is open, how much is going on there, and what it remembers. */
  private track: TrackId | null = null; private heat = 0; private trackBarNo = 0; private ts: TrackState = newTrackState();

  /** Starts the music on an audio context, into the given output. */
  start(ctx: AudioContext, out: GainNode) {
    if (this.ctx) return;
    this.ctx = ctx; this.attach(ctx, out);
    this.barAt = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), LOOK * 1000);
  }
  get echoNode() { return this.echo!; }
  get noiseBuffer() { return this.noise!; }
  /** A bar of the background music at a given time (for the loudness check). */
  bars(at: number, bar: number, step: number) { for (const n of composeBar(bar, 0, 0, Math.random, this.st)) this.note(n, at + n.at * step, n.len * step); }
  /** Builds the echo, the filter and the noise the voices share. */
  attach(ctx: BaseAudioContext, out: AudioNode) {
    this.ac = ctx; this.out = out;
    // A short echo for the lead: makes the few notes feel like a room.
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.36;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const damp = ctx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 1800;
    this.echo = ctx.createGain(); this.echo.gain.value = 0.35;
    this.echo.connect(delay); delay.connect(damp).connect(fb).connect(delay); damp.connect(out);
    this.padFilter = ctx.createBiquadFilter(); this.padFilter.type = 'lowpass'; this.padFilter.frequency.value = 1100;
    this.padFilter.connect(out);
    const len = Math.floor(ctx.sampleRate * 0.05);
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  /** What the game wants the music to say, and the season that picks the key. Called a few times a second. */
  setMood(want: Mood, season: number) {
    this.want = want;
    this.stats.season = season;
  }

  /** A piece with a style of its own for as long as a screen is open; null: back to the background music. */
  play(id: TrackId | null) {
    if (this.track === id) return;
    this.track = this.stats.track = id; this.heat = 0; this.trackBarNo = 0; this.ts = newTrackState();
    // The new piece begins at once instead of after the bar under way.
    if (this.ctx) this.barAt = Math.min(this.barAt, this.ctx.currentTime + 0.12);
  }
  /** How much is going on, 0 to 1: the pieces get fuller. */
  setHeat(h: number) { this.heat = Math.max(0, Math.min(1, h)); }

  private schedule() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.on) return;
    // Back from a pause (a hidden tab): skip what was missed instead of playing it all at once.
    if (this.barAt < c.currentTime - 0.2) this.barAt = c.currentTime + 0.05;
    while (this.barAt < c.currentTime + AHEAD) {
      if (this.track) {
        const t = TRACKS[this.track], step = 60 / t.bpm / 2;
        for (const n of trackBar(this.track, this.trackBarNo++, this.heat, Math.random, this.ts)) playTone(c, this.out!, this.echo!, this.noise!, n, this.barAt + n.at * step, n.len * step, t.loud);
        this.barAt += step * 8; this.stats.bars++; this.stats.notes++;
        continue;
      }
      if (this.want >= this.stats.mood) this.downSince = 0;
      else if (!this.downSince) this.downSince = c.currentTime;
      const mood = nextMood(this.stats.mood, this.want, this.downSince ? c.currentTime - this.downSince : 0);
      if (mood !== this.stats.mood) this.downSince = 0;
      this.stats.mood = mood;
      const step = 60 / TEMPO[mood] / 2;
      for (const n of composeBar(this.bar, this.stats.season, mood, Math.random, this.st)) this.note(n, this.barAt + n.at * step, n.len * step);
      this.barAt += step * 8;
      this.bar++;
      this.stats.bars++;
    }
  }

  private note(n: Note, t: number, dur: number) {
    const c = this.ac!, out = this.out!;
    this.stats.notes++;
    if (n.voice === 'hat' || n.voice === 'kick') {
      if (n.voice === 'hat') {
        const src = c.createBufferSource(); src.buffer = this.noise;
        const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6500;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03 * n.vel, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
        src.connect(hp).connect(g).connect(out);
        src.start(t); src.stop(t + 0.06);
      } else {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * n.vel, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g).connect(out);
        o.start(t); o.stop(t + 0.2);
      }
      return;
    }
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(freq(n.midi), t);
    if (n.voice === 'pad') {
      // A slow swell that fades out with the bar.
      o.type = 'triangle';
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035 * n.vel, t + Math.min(0.8, dur * 0.3));
      g.gain.setValueAtTime(0.035 * n.vel, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3);
      o.connect(g).connect(this.padFilter!);
      o.start(t); o.stop(t + dur + 0.35);
      return;
    }
    if (n.voice === 'bass') {
      o.type = 'triangle';
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.11 * n.vel, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + dur);
      return;
    }
    // Lead: a soft square, mostly plucked, with some of it into the echo.
    o.type = this.stats.mood === 0 ? 'triangle' : 'square';
    const peak = (this.stats.mood === 0 ? 0.07 : 0.035) * n.vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.9 + 0.05);
    o.connect(g); g.connect(out); g.connect(this.echo!);
    o.start(t); o.stop(t + dur + 0.08);
  }
}

/** How each instrument sounds: the shapes of its waves (with pitch and share), how fast it comes and goes, a filter, and how much echo. */
const TONES: Record<Exclude<TNote['tone'], 'kick' | 'snare' | 'clap' | 'hat' | 'brush' | 'ride'>, { w: [OscillatorType, number, number][]; a: number; /** Dies away within this many seconds; 0: held as long as the note. */ d: number; g: number; lp?: number; echo?: number }> = {
  organ: { w: [['sine', 1, 0.6], ['sine', 2, 0.35], ['sine', 3, 0.18]], a: 0.02, d: 0, g: 0.05 },
  vibes: { w: [['sine', 1, 0.8], ['sine', 4, 0.12]], a: 0.004, d: 0.9, g: 0.11, echo: 0.6 },
  square: { w: [['square', 1, 0.5]], a: 0.002, d: 0.12, g: 0.05 },
  pulse: { w: [['square', 1, 0.5], ['square', 1.005, 0.4]], a: 0.004, d: 0, g: 0.055, lp: 3600, echo: 0.5 },
  saw: { w: [['sawtooth', 1, 0.4], ['sawtooth', 1.008, 0.35], ['sawtooth', 0.993, 0.35]], a: 0.006, d: 0.3, g: 0.06, lp: 3000, echo: 0.35 },
  pluck: { w: [['triangle', 1, 0.7], ['sawtooth', 1, 0.16]], a: 0.002, d: 0.45, g: 0.09, lp: 2600, echo: 0.2 },
  glock: { w: [['sine', 1, 0.6], ['sine', 2.76, 0.2]], a: 0.002, d: 0.7, g: 0.06, echo: 0.6 },
  harpsi: { w: [['sawtooth', 1, 0.35], ['square', 2, 0.12]], a: 0.002, d: 0.42, g: 0.2, lp: 4200, echo: 0.2 },
  bass: { w: [['triangle', 1, 0.9]], a: 0.008, d: 0, g: 0.14 },
  synthbass: { w: [['sawtooth', 1, 0.45], ['square', 0.5, 0.3]], a: 0.004, d: 0.22, g: 0.13, lp: 700 },
  pizz: { w: [['triangle', 1, 0.8], ['sine', 2, 0.2]], a: 0.003, d: 0.26, g: 0.17 },
  pad: { w: [['triangle', 1, 0.5], ['triangle', 1.004, 0.4]], a: 0.5, d: 0, g: 0.035, lp: 900 },
};
function playTone(c: BaseAudioContext, out: AudioNode, echo: AudioNode, noise: AudioBuffer, n: TNote, t: number, dur: number, loud: number) {
  const g = c.createGain(), v = n.vel * loud, env = (peak: number, a: number, end: number) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + end); };
  if (n.tone === 'kick') { const o = c.createOscillator(); o.frequency.setValueAtTime(135, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); env(0.34 * v, 0.004, 0.2); o.connect(g).connect(out); o.start(t); o.stop(t + 0.22); return; }
  if (n.tone === 'snare' || n.tone === 'clap' || n.tone === 'hat' || n.tone === 'brush' || n.tone === 'ride') {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), [type, hz, q, peak, end] = ({ snare: ['bandpass', 1900, 0.7, 0.3, 0.13], clap: ['bandpass', 1300, 1.6, 0.42, 0.12], hat: ['highpass', 7500, 0.7, 0.07, 0.045], brush: ['bandpass', 5200, 0.5, 0.07, 0.09], ride: ['highpass', 8800, 0.9, 0.045, 0.16] } as const)[n.tone];
    s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; env(peak * v, n.tone === 'brush' ? 0.02 : 0.003, end); s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + end + 0.02); return;
  }
  const k = TONES[n.tone], held = k.d === 0, len = held ? dur : Math.max(k.d, 0.1), peak = k.g * v, base = freq(n.midi); let to: AudioNode = g;
  if (k.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = k.lp; f.connect(g); to = f; }
  if (held) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + Math.min(k.a, dur * 0.4)); g.gain.setValueAtTime(peak, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06); } else env(peak, k.a, len);
  for (const [type, ratio, share] of k.w) { const o = c.createOscillator(), m = c.createGain(); o.type = type; o.frequency.setValueAtTime(base * ratio, t); m.gain.value = share; o.connect(m).connect(to); o.start(t); o.stop(t + len + 0.08); }
  g.connect(out); if (k.echo) { const e = c.createGain(); e.gain.value = k.echo; g.connect(e).connect(echo); }
}
/** Renders some bars of a piece without playing them (for the loudness check). */
export async function renderTrack(id: TrackId | null, bars: number, heat = 0.5): Promise<Float32Array> {
  const bpm = id ? TRACKS[id].bpm : TEMPO[0], step = 60 / bpm / 2, c = new OfflineAudioContext(1, Math.ceil((bars * step * 8 + 1) * 22050), 22050), m = new Music(); m.attach(c, c.destination); const ts = newTrackState();
  for (let b = 0; b < bars; b++) if (id) for (const n of trackBar(id, b, heat, Math.random, ts)) playTone(c, c.destination, m.echoNode, m.noiseBuffer, n, b * step * 8 + n.at * step + 0.01, n.len * step, TRACKS[id].loud); else m.bars(b * step * 8 + 0.01, b, step);
  return (await c.startRendering()).getChannelData(0);
}

export const music = new Music();
