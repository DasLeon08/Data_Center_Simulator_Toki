// The composer of the background music: decides, bar by bar, which notes the voices play. Pure and without audio,
// so it can be tested; music.ts plays what it writes. The music is made while it plays, so it never repeats exactly.

/** 0 calm, 1 busy (a customer rush), 2 tense (an incident, a breach, a power cut). */
export type Mood = 0 | 1 | 2;
export type Voice = 'pad' | 'bass' | 'lead' | 'hat' | 'kick';
/** A note: its start within the bar in eighths (0..7), its MIDI pitch, its length in eighths and its loudness 0..1. */
export interface Note { at: number; midi: number; len: number; voice: Voice; vel: number }

/** A key per season: spring D major, summer F major, autumn A minor, winter E minor. */
export const KEYS: { root: number; minor: boolean }[] = [{ root: 62, minor: false }, { root: 65, minor: false }, { root: 57, minor: true }, { root: 64, minor: true }];
/** Pentatonic scales: no note clashes with another, whatever the random walk picks. */
export const MAJOR = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10];
/** Four bars of chords, as the chord's root over the key and whether it is minor: I vi IV V, and i VI III VII. */
const PROG_MAJOR: [number, boolean][] = [[0, false], [9, true], [5, false], [7, false]];
const PROG_MINOR: [number, boolean][] = [[0, true], [8, false], [3, false], [10, false]];
/** Beats per minute by mood: a little quicker when there is something to do. */
export const TEMPO: Record<Mood, number> = { 0: 84, 1: 92, 2: 100 };
/** How likely the lead plays on an eighth: on the beat, and between beats. */
const DENSITY: Record<Mood, [number, number]> = { 0: [0.42, 0.12], 1: [0.55, 0.25], 2: [0.6, 0.3] };

/** The scale of a season in a mood: tense music turns to the minor scale over the same root. */
export function scaleOf(season: number, mood: Mood): { root: number; steps: number[]; minor: boolean } {
  const k = KEYS[((season % 4) + 4) % 4];
  const minor = k.minor || mood === 2;
  return { root: k.root, steps: minor ? MINOR : MAJOR, minor };
}

/** What the composer remembers between bars: where the melody stands. */
export interface ComposerState { idx: number }

/** The notes of one bar. `bar` counts from the start; the chords repeat every four bars. */
export function composeBar(bar: number, season: number, mood: Mood, rnd: () => number, st: ComposerState): Note[] {
  const { root, steps, minor } = scaleOf(season, mood);
  const [deg, chordMinor] = (minor ? PROG_MINOR : PROG_MAJOR)[bar % 4];
  const chordRoot = root + deg;
  const out: Note[] = [];
  // Pad: the chord held through the bar, an octave below the melody.
  for (const iv of [0, chordMinor ? 3 : 4, 7]) out.push({ at: 0, midi: chordRoot - 12 + iv, len: 8, voice: 'pad', vel: 0.6 });
  // Bass: the chord's root on one and three; when tense, a quiet pulse on every eighth.
  const bass = chordRoot - 24;
  if (mood === 2) for (let i = 0; i < 8; i++) out.push({ at: i, midi: bass, len: 1, voice: 'bass', vel: i % 2 ? 0.5 : 0.8 });
  else { out.push({ at: 0, midi: bass, len: 3, voice: 'bass', vel: 0.9 }); out.push({ at: 4, midi: bass + (bar % 2 ? 7 : 0), len: 3, voice: 'bass', vel: 0.7 }); }
  // Lead: a random walk over two octaves of the scale; every fourth calm bar breathes in its second half.
  const pool: number[] = [];
  for (let o = 0; o < 2; o++) for (const s of steps) pool.push(root + o * 12 + s);
  const [onBeat, offBeat] = DENSITY[mood];
  for (let i = 0; i < 8; i++) {
    if (mood === 0 && bar % 4 === 3 && i >= 4) break;
    if (rnd() >= (i % 2 ? offBeat : onBeat)) continue;
    const move = Math.floor(rnd() * 5) - 2;
    st.idx = Math.max(0, Math.min(pool.length - 1, st.idx + move));
    // On the first beat a chord tone sounds best: the nearest one in the pool.
    if (i === 0) {
      const tones = [0, chordMinor ? 3 : 4, 7].map((x) => (chordRoot + x) % 12);
      let best = st.idx;
      for (let d = 0; d < pool.length; d++) {
        if (st.idx + d < pool.length && tones.includes(pool[st.idx + d] % 12)) { best = st.idx + d; break; }
        if (st.idx - d >= 0 && tones.includes(pool[st.idx - d] % 12)) { best = st.idx - d; break; }
      }
      st.idx = best;
    }
    const len = mood === 0 ? (rnd() < 0.5 ? 2 : 1) : 1;
    out.push({ at: i, midi: pool[st.idx], len, voice: 'lead', vel: 0.55 + rnd() * 0.35 });
  }
  // Rhythm only when something happens: soft ticks between the beats, and a quiet kick when tense.
  if (mood >= 1) for (const i of mood === 2 ? [1, 3, 5, 7] : [2, 6]) out.push({ at: i, midi: 0, len: 1, voice: 'hat', vel: 0.6 });
  if (mood === 2) for (const i of [0, 4]) out.push({ at: i, midi: 0, len: 1, voice: 'kick', vel: 0.7 });
  return out;
}

/**
 * A mood follows the game at once when things get worse, but calms down only after the game has wanted calmer music
 * for a while (`lowerFor` seconds), so a short incident does not toss it back and forth.
 */
export function nextMood(cur: Mood, want: Mood, lowerFor: number): Mood {
  if (want >= cur) return want;
  return lowerFor >= MOOD_HOLD ? want : cur;
}
/** Seconds the game must want calmer music before it calms down. */
export const MOOD_HOLD = 12;
