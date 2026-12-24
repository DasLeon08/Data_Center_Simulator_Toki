// Pieces with a style of their own: one for every chapter of the time travel, for the firewall, the auction room and the
// arcade machine. Like the background music they are written while they play, but they have hooks: a short tune that
// comes back, changes a little, and makes way for a new one after a while. Pure, so it can be tested; music.ts plays it.

export type TrackId = 'y1970' | 'y1986' | 'y1999' | 'y2007' | 'y2040' | 'gate' | 'auction' | 'arcade' | 'credits' | 'rest';
/** The instruments music.ts knows how to build. */
export type Tone = 'organ' | 'vibes' | 'square' | 'pulse' | 'saw' | 'pluck' | 'glock' | 'harpsi' | 'bass' | 'synthbass' | 'pizz' | 'pad' | 'kick' | 'snare' | 'clap' | 'hat' | 'brush' | 'ride';
/** A note: its start in the bar in eighths (halves are sixteenths), MIDI pitch, length in eighths, loudness 0 to 1. */
export interface TNote { at: number; midi: number; len: number; tone: Tone; vel: number }

const CH: Record<string, number[]> = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], dom: [0, 4, 7, 10] };
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], PMAJ = [0, 2, 4, 7, 9], PMIN = [0, 3, 5, 7, 10];
type Chord = [deg: number, kind: keyof typeof CH];
export interface Track { bpm: number; root: number; prog: Chord[]; scale: number[]; /** How often the hook sounds a note on the beat and between. */ hook: [number, number]; lead: Tone; /** Where the tune lies above the key. */ high: number; loud: number; swing?: number; minor?: boolean }
export const TRACKS: Record<TrackId, Track> = {
  // An electric organ and a vibraphone over a soft bossa.
  y1970: { bpm: 116, root: 53, prog: [[0, 'maj7'], [9, 'min7'], [2, 'min7'], [7, 'dom'], [0, 'maj7'], [5, 'maj7'], [2, 'min7'], [7, 'dom']], scale: PMAJ, hook: [0.5, 0.42], lead: 'vibes', high: 12, loud: 0.55 },
  // Three square waves and a drum machine.
  y1986: { bpm: 126, root: 57, prog: [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj']], scale: PMIN, hook: [0.62, 0.4], lead: 'pulse', high: 12, loud: 0.74, minor: true },
  // A party that is only waiting for midnight.
  y1999: { bpm: 138, root: 57, prog: [[0, 'min'], [8, 'maj'], [3, 'maj'], [10, 'maj'], [0, 'min'], [8, 'maj'], [5, 'min'], [7, 'maj']], scale: PMIN, hook: [0.55, 0.62], lead: 'saw', high: 12, loud: 0.58, minor: true },
  // Plucked strings, hand claps and a glockenspiel.
  y2007: { bpm: 122, root: 55, prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']], scale: PMAJ, hook: [0.6, 0.3], lead: 'glock', high: 24, loud: 0.54 },
  // Glass, wood and a little electricity: a morning that has been tidied up.
  y2040: { bpm: 112, root: 50, prog: [[0, 'maj7'], [5, 'maj7'], [9, 'min7'], [4, 'min7'], [5, 'maj7'], [7, 'dom']], scale: PMAJ, hook: [0.5, 0.45], lead: 'glock', high: 12, loud: 0.8 },
  // Night duty: a bass that walks on tiptoe.
  gate: { bpm: 104, root: 52, prog: [[0, 'min'], [0, 'min'], [8, 'maj'], [7, 'maj']], scale: PMIN, hook: [0.3, 0.22], lead: 'vibes', high: 12, loud: 1, minor: true },
  // A harpsichord for ladies and gentlemen with paddles.
  auction: { bpm: 100, root: 50, prog: [[0, 'maj'], [7, 'maj'], [9, 'min'], [4, 'min'], [5, 'maj'], [0, 'maj'], [5, 'maj'], [7, 'maj']], scale: MAJOR, hook: [0.7, 0.45], lead: 'harpsi', high: 12, loud: 1.05 },
  // The lights go on again: slow, warm, and once in eight bars a little sad.
  credits: { bpm: 84, root: 53, prog: [[0, 'maj7'], [9, 'min7'], [5, 'maj7'], [7, 'maj'], [0, 'maj7'], [4, 'min7'], [5, 'maj'], [5, 'min']], scale: PMAJ, hook: [0.55, 0.28], lead: 'vibes', high: 12, loud: 0.8 },
  // For evenings: few notes, a brush, and time between them.
  rest: { bpm: 72, root: 50, prog: [[0, 'maj7'], [5, 'maj7'], [2, 'min7'], [7, 'dom'], [9, 'min7'], [5, 'maj7'], [4, 'min7'], [2, 'min7']], scale: PMAJ, hook: [0.4, 0.16], lead: 'vibes', high: 12, loud: 0.75 },
  // Coins, coins, coins.
  arcade: { bpm: 150, root: 60, prog: [[0, 'maj'], [5, 'maj'], [9, 'min'], [7, 'maj']], scale: PMAJ, hook: [0.75, 0.5], lead: 'square', high: 12, loud: 0.85 },
};

interface Hook { at: number; step: number; len: number }
/** What a piece remembers: its two hooks, and for how many more bars they stay. */
export interface TrackState { a: Hook[]; b: Hook[]; left: number }
export const newTrackState = (): TrackState => ({ a: [], b: [], left: 0 });
function makeHook(t: Track, rnd: () => number, from: number): Hook[] {
  const out: Hook[] = []; let step = from;
  for (let i = 0; i < 8; i++) { if (rnd() >= t.hook[i % 2] && !(i === 0)) continue; out.push({ at: i, step, len: rnd() < 0.3 ? 2 : 1 }); step = Math.max(0, Math.min(t.scale.length * 2 - 1, step + Math.floor(rnd() * 5) - 2)); }
  return out;
}
/** The pitch of a step of the scale; on strong beats the nearest tone of the chord. */
function pitch(t: Track, step: number, chord: number[], strong: boolean): number {
  const n = t.scale.length, base = t.root + t.high, p = base + 12 * Math.floor(step / n) + t.scale[step % n]; if (!strong) return p;
  for (let d = 0; d < 7; d++) for (const s of [d, -d]) if (chord.includes((((p + s - t.root) % 12) + 12) % 12)) return p + s;
  return p;
}

/** One bar. `heat` (0 to 1): how much is going on; the piece gets fuller with it. */
export function trackBar(id: TrackId, bar: number, heat: number, rnd: () => number, st: TrackState): TNote[] {
  const t = TRACKS[id], [deg, kind] = t.prog[bar % t.prog.length], iv = CH[kind], root = t.root + deg, tones = iv.map((x) => (deg + x) % 12), out: TNote[] = [], add = (tone: Tone, at: number, midi: number, len: number, vel: number) => { out.push({ tone, at, midi, len, vel }); }, low = root > t.root + 6 ? root - 12 : root;
  if (st.left <= 0) { const mid = Math.floor(t.scale.length * 0.8); st.a = makeHook(t, rnd, mid); st.b = makeHook(t, rnd, mid + 1); st.left = 16; } st.left--;
  // The first bars introduce themselves: the rhythm first, then the tune.
  const intro = bar < 2;

  if (id === 'y1970') { for (const x of iv) { add('organ', 0, low + 12 + x, 3, 0.55); add('organ', 3.5, low + 12 + x, 1.5, 0.5); add('organ', 6, low + 12 + x, 1.5, 0.4); } for (const [at, x] of [[0, 0], [1.5, 7], [2, 7], [4, 0], [5.5, 7], [6, 7]]) add('bass', at, low - 12 + x, at % 1 ? 0.5 : 1.4, at % 4 ? 0.6 : 0.85); for (let i = 0; i < 8; i++) add('brush', i, 0, 1, i % 2 ? 0.35 : 0.6); add('ride', 2, 0, 1, 0.3); add('ride', 5, 0, 1, 0.3); }
  else if (id === 'y1986') { for (let i = 0; i < 16; i++) add('square', i / 2, low + 12 + iv[i % iv.length] + (i % 8 > 4 ? 12 : 0), 0.45, i % 4 ? 0.4 : 0.6); for (let i = 0; i < 8; i++) add('synthbass', i, low - 12 + (i % 2 ? 12 : 0), 0.8, i % 2 ? 0.6 : 0.9); for (const i of [0, 4]) add('kick', i, 0, 1, 0.9); if (bar % 2) add('kick', 5.5, 0, 1, 0.6); for (const i of [2, 6]) add('snare', i, 0, 1, 0.8); for (let i = 0; i < 8; i++) add('hat', i, 0, 1, i % 2 ? 0.7 : 0.35); }
  else if (id === 'y1999') { for (let i = 0; i < 8; i += 2) { add('kick', i, 0, 1, 1); add('hat', i + 1, 0, 1, 0.8); add('synthbass', i + 1, low - 12, 0.8, 0.9); if (heat > 0.5) add('synthbass', i + 1.5, low - 12, 0.4, 0.6); } for (const i of [2, 6]) add('clap', i, 0, 1, 0.8); if (!intro) for (const at of [0, 1.5, 3, 4.5, 6]) for (const x of iv) add('saw', at, low + 12 + x, 0.9, 0.42); if (heat > 0.6 && bar % 4 === 3) for (let i = 0; i < 8; i++) add('snare', 4 + i / 2, 0, 0.5, 0.2 + i * 0.08); }
  else if (id === 'y2007') { const s = [0, 1, 2, 1, 0, 2, 1, 2]; for (let i = 0; i < 8; i++) add('pluck', i, low + 12 + iv[s[i] % iv.length], 1.6, i % 4 === 0 ? 0.8 : 0.5); add('bass', 0, low - 12, 2.8, 0.8); add('bass', 3, low - 12, 0.9, 0.6); add('bass', 4, low - 12, 2.8, 0.75); for (const i of [2, 6]) add('clap', i, 0, 1, 0.5); add('kick', 0, 0, 1, 0.7); add('kick', 3, 0, 1, 0.5); add('kick', 4, 0, 1, 0.7); if (heat > 0.3) for (let i = 1; i < 8; i += 2) add('hat', i, 0, 1, 0.4); }
  else if (id === 'y2040') { const s = [0, 2, 1, 3, 2, 1, 3, 2]; for (let i = 0; i < 8; i++) if (i % 2 === 0 || heat > 0.2) add('vibes', i, low + 12 + iv[s[i] % iv.length], 1.4, i % 4 ? 0.36 : 0.55); for (const x of iv) add('pad', 0, low + 12 + x, 8, 0.3); add('synthbass', 0, low - 12, 1.8, 0.7); add('synthbass', 2.5, low - 12, 0.8, 0.5); add('synthbass', 4, low - 12 + 7, 1.8, 0.55); if (heat > 0.35) for (const i of [0, 4]) add('kick', i, 0, 1, 0.6); if (heat > 0.6) for (let i = 1; i < 8; i += 2) add('hat', i, 0, 1, 0.35); add('brush', 2, 0, 1, 0.3); add('brush', 6, 0, 1, 0.3); }
  else if (id === 'gate') { const w = [[0, 0], [1, 0], [2.5, 3], [3, 5], [4, 7], [5.5, 5], [6, 3], [7, -2]]; for (const [at, x] of w) if (at % 2 === 0 || heat > 0.15 || bar % 2) add('pizz', at, low - 12 + (t.scale.includes((((deg + x) % 12) + 12) % 12) ? x : 0), 0.7, at % 4 ? 0.6 : 0.9); for (const x of iv) add('pad', 0, low + 12 + x, 8, 0.4); for (let i = 0; i < 8; i += heat > 0.45 ? 1 : 2) add('ride', i, 0, 1, i % 4 === 2 ? 0.5 : 0.28); if (heat > 0.3) for (const i of [0, 4]) add('kick', i, 0, 1, 0.6); if (heat > 0.65) for (const i of [2, 6]) add('snare', i, 0, 1, 0.45); }
  else if (id === 'rest') { for (const x of iv) { add('organ', 0.5, low + 12 + x, 2.6, 0.26); add('organ', 4.5, low + 12 + x, 2.4, 0.2); } add('bass', 0, low - 12, 3.2, 0.62); add('bass', 4, low - 12 + (bar % 2 ? 7 : 12), 2.8, 0.42); for (const i of [2, 6]) add('brush', i, 0, 1, 0.42); if (bar % 2) add('brush', 5.5, 0, 0.5, 0.24); if (bar % 8 === 7) add('glock', 5, low + 31, 2, 0.24); }
  else if (id === 'credits') { const s = [0, 1, 2, 1, 2, 1, 2, 1]; for (let i = 0; i < 8; i++) add('pluck', i, low + 12 + iv[s[i] % iv.length] + (i === 4 ? 12 : 0), 2, i % 4 ? 0.4 : 0.62); for (const x of iv) add('pad', 0, low + 12 + x, 8, 0.34); add('bass', 0, low - 12, 3.6, 0.75); add('bass', 4, low - 12 + 7, 3.2, 0.5); if (!intro) for (const i of [2, 6]) add('brush', i, 0, 1, 0.4); if (bar % 4 === 3) add('glock', 6, low + 36, 2, 0.35); }
  else if (id === 'auction') { const s = [0, 1, 2, 1, 0, 1, 2, 1]; for (let i = 0; i < 8; i++) add('harpsi', i, low + iv[s[i]] + (i > 3 ? 12 : 0), 1, 0.42); add('pizz', 0, low - 12, 1.8, 0.7); add('pizz', 4, low - 12 + 7, 1.8, 0.5); if (heat > 0.5) for (let i = 0; i < 16; i++) add('brush', i / 2, 0, 0.5, i % 4 ? 0.3 : 0.6); }
  else { for (let i = 0; i < 8; i++) add('synthbass', i, low - 12 + [0, 12, 7, 12][i % 4], 0.7, 0.75); for (let i = 0; i < 16; i += 2) add('pulse', i / 2 + 0.5, low + 12 + iv[(i / 2) % iv.length], 0.4, 0.35); for (const i of [0, 4]) add('kick', i, 0, 1, 0.8); for (const i of [2, 6]) add('snare', i, 0, 1, 0.6); }

  // The tune: the hook, the same again, the other one, and the first with a rest at the end.
  if (!intro) {
    const part = bar % 4, h = part === 2 ? st.b : st.a, pause = part === 3 && id !== 'arcade';
    for (const n of h) { if (pause && n.at >= 5) continue; const p = pitch(t, n.step, tones, n.at % 4 === 0); add(t.lead, n.at, p, n.len, n.at % 4 === 0 ? 0.9 : 0.68); if (id === 'y1970' && n.at % 4 === 0) add(t.lead, n.at, p - 12, n.len, 0.35); if (id === 'y1999' && heat > 0.3) add(t.lead, n.at, p + 12, n.len, 0.35); }
  }
  return out;
}
