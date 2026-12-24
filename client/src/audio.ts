// Sound effects are synthesised with WebAudio: no audio files, nothing to download.
import { music } from './music';
import { settings } from './settings';

type Wave = OscillatorType;
/** The music sits below the sounds of the game: at full music volume it is this loud next to them. */
const MUSIC_LEVEL = 0.6;

class AudioSys {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private fan: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private fanLevel = 0;
  private noise: AudioBuffer | null = null;

  /** Browsers only allow audio after a user gesture, so this is called from the first click or tap. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.applyVolume();
      music.start(this.ctx, this.musicBus);
      // Nothing plays in a hidden tab; the music skips what it missed when the tab comes back.
      document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) { if (!this.keep) void this.ctx.suspend(); } else void this.ctx.resume(); });
      // Fan hum: looped noise through a low-pass filter.
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = last * 6; }
      const src = this.ctx.createBufferSource();
      src.buffer = buf; src.loop = true; this.noise = buf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 520;
      this.fan = this.ctx.createGain();
      this.fan.gain.value = 0;
      src.connect(lp).connect(this.fan).connect(this.master);
      src.start();
    } catch { this.ctx = null; }
  }

  /** While this is set, the sound goes on in a hidden tab as well (the quiet mode is there to be heard). */
  keep = false;
  /** Something that makes its own sounds at the game's loudspeaker; null where there is none. */
  ambience<T>(f: (ctx: AudioContext, out: AudioNode) => T): T | null { this.unlock(); return this.ctx && this.master ? f(this.ctx, this.master) : null; }

  applyVolume() {
    if (this.master) this.master.gain.value = settings.sound ? settings.volume : 0;
    if (this.musicBus) this.musicBus.gain.value = settings.music ? settings.musicVol * MUSIC_LEVEL : 0;
    music.on = settings.music && settings.sound && settings.musicVol > 0;
  }

  /** Fan noise level 0..1, from the running servers around the player. */
  setFan(level: number) {
    if (!this.ctx || !this.fan || Math.abs(level - this.fanLevel) < 0.02) return;
    this.fanLevel = level;
    this.fan.gain.setTargetAtTime(0.02 + level * 0.16, this.ctx.currentTime, 0.4);
  }

  private tone(freq: number, dur: number, type: Wave = 'sine', vol = 0.2, to?: number, delay = 0) {
    const c = this.ctx;
    if (!c || !this.master || !settings.sound) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  /** A rumble out of the noise: `cut` is how dark it is, and it fades away over `dur` seconds. */
  private rumble(dur: number, cut: number, vol: number, delay = 0) {
    const c = this.ctx;
    if (!c || !this.master || !this.noise || !settings.sound) return;
    const t0 = c.currentTime + delay, src = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noise; src.loop = true; lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cut, t0); lp.frequency.exponentialRampToValueAtTime(60, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(lp).connect(g).connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  play(id: string, vol = 1) {
    if (!this.ctx || vol <= 0.02) return;
    const v = (x: number) => x * vol;
    switch (id) {
      case 'click': this.tone(1400, 0.04, 'square', v(0.06)); break;
      case 'ui': this.tone(900, 0.03, 'square', v(0.04)); break;
      case 'grab': this.tone(300, 0.07, 'triangle', v(0.15), 480); break;
      case 'drop': this.tone(180, 0.1, 'triangle', v(0.2), 90); break;
      case 'plug': this.tone(1100, 0.03, 'square', v(0.08)); this.tone(700, 0.04, 'square', v(0.07), undefined, 0.04); break;
      case 'rack': this.tone(140, 0.16, 'sawtooth', v(0.12), 70); this.tone(900, 0.03, 'square', v(0.06), undefined, 0.15); break;
      case 'unpack': this.tone(500, 0.05, 'triangle', v(0.1), 250); this.tone(350, 0.07, 'triangle', v(0.1), 200, 0.06); break;
      case 'cash': this.tone(1320, 0.07, 'sine', v(0.14)); this.tone(1760, 0.14, 'sine', v(0.14), undefined, 0.07); break;
      case 'beep': this.tone(1000, 0.09, 'square', v(0.07)); break;
      case 'good': this.tone(660, 0.1, 'sine', v(0.15)); this.tone(880, 0.1, 'sine', v(0.15), undefined, 0.1); this.tone(1320, 0.2, 'sine', v(0.15), undefined, 0.2); break;
      case 'error': this.tone(220, 0.18, 'sawtooth', v(0.12), 140); this.tone(180, 0.2, 'sawtooth', v(0.12), 110, 0.2); break;
      case 'warn': this.tone(880, 0.12, 'triangle', v(0.14)); this.tone(880, 0.12, 'triangle', v(0.14), undefined, 0.2); break;
      case 'alarm': for (let i = 0; i < 3; i++) { this.tone(760, 0.16, 'square', v(0.09), undefined, i * 0.36); this.tone(560, 0.16, 'square', v(0.09), undefined, i * 0.36 + 0.18); } break;
      case 'trip': this.tone(90, 0.3, 'sawtooth', v(0.25), 40); break;
      case 'delivery': this.tone(520, 0.12, 'sine', v(0.14)); this.tone(390, 0.2, 'sine', v(0.14), undefined, 0.14); break;
      case 'phone': for (const at of [0, 0.7]) for (let i = 0; i < 6; i++) this.tone(i % 2 ? 1180 : 980, 0.05, 'square', v(0.05), undefined, at + i * 0.055); break;
      case 'horn': this.tone(98, 1.1, 'sawtooth', v(0.12)); this.tone(147, 1.1, 'triangle', v(0.12)); this.tone(98, 1.4, 'sawtooth', v(0.1), 92, 1.3); break;
      case 'thunder': this.rumble(0.5, 1800, v(0.5)); this.rumble(2.6, 320, v(0.9), 0.12); break;
      case 'launch': this.rumble(2.2, 700, v(0.5)); this.tone(70, 1.4, 'sawtooth', v(0.16), 160); this.tone(110, 1.6, 'triangle', v(0.14), 420, 0.1); break;
      case 'purr': for (let i = 0; i < 26; i++) this.tone(i % 13 < 7 ? 62 : 54, 0.05, 'triangle', v(0.16 * Math.sin(((i % 13) + 1) / 14 * Math.PI)), 48, i * 0.055); break;
      case 'meow': this.tone(520, 0.16, 'sawtooth', v(0.05), 880); this.tone(870, 0.34, 'sawtooth', v(0.05), 430, 0.15); break;
      case 'gong': this.tone(110, 2.4, 'sine', v(0.3), 104); this.tone(221, 1.8, 'sine', v(0.16), 215); this.tone(347, 1.1, 'triangle', v(0.07), 338); this.tone(590, 0.5, 'sine', v(0.05)); break;
      case 'offer': this.tone(990, 0.08, 'sine', v(0.1)); break;
      case 'ping': this.tone(1500, 0.12, 'sine', v(0.16), 1900); break;
    }
  }
}

export const audio = new AudioSys();
