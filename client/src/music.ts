// Plays the background music the composer (musicgen.ts) writes: soft synthesised voices through a little echo.
// Notes are scheduled a moment ahead on the audio clock, so they keep time even when a frame is late.
import { TEMPO, composeBar, nextMood, type ComposerState, type Mood, type Note } from './musicgen';

/** How far ahead notes are scheduled, and how often the scheduler looks (seconds). */
const AHEAD = 0.4, LOOK = 0.1;
const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export class Music {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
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
  readonly stats = { notes: 0, bars: 0, mood: 0 as Mood, season: 0 };

  /** Starts the music on an audio context, into the given output. */
  start(ctx: AudioContext, out: GainNode) {
    if (this.ctx) return;
    this.ctx = ctx; this.out = out;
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
    this.barAt = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), LOOK * 1000);
  }

  /** What the game wants the music to say, and the season that picks the key. Called a few times a second. */
  setMood(want: Mood, season: number) {
    this.want = want;
    this.stats.season = season;
  }

  private schedule() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.on) return;
    // Back from a pause (a hidden tab): skip what was missed instead of playing it all at once.
    if (this.barAt < c.currentTime - 0.2) this.barAt = c.currentTime + 0.05;
    while (this.barAt < c.currentTime + AHEAD) {
      if (this.want >= this.stats.mood) this.downSince = 0;
      else if (!this.downSince) this.downSince = c.currentTime;
      const mood = nextMood(this.stats.mood, this.want, this.downSince ? c.currentTime - this.downSince : 0);
      if (mood !== this.stats.mood) this.downSince = 0;
      this.stats.mood = mood;
      const step = 60 / TEMPO[mood] / 2;
      for (const n of composeBar(this.bar, this.stats.season, mood, Math.random, this.st)) this.play(n, this.barAt + n.at * step, n.len * step);
      this.barAt += step * 8;
      this.bar++;
      this.stats.bars++;
    }
  }

  private play(n: Note, t: number, dur: number) {
    const c = this.ctx!, out = this.out!;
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

export const music = new Music();
