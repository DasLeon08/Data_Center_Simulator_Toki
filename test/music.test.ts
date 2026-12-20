// The background music's composer: keys by season, notes that fit, more going on when the game is tense.
import { describe, expect, it } from 'vitest';
import { KEYS, MAJOR, MINOR, MOOD_HOLD, composeBar, nextMood, scaleOf, type Mood } from '../client/src/musicgen';

/** A repeatable random source for the tests. */
const seeded = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);

describe('music', () => {
  it('plays in a key per season and turns minor when tense', () => {
    expect(scaleOf(0, 0)).toEqual({ root: KEYS[0].root, steps: MAJOR, minor: false });
    expect(scaleOf(2, 0).minor).toBe(true);
    expect(scaleOf(0, 2)).toEqual({ root: KEYS[0].root, steps: MINOR, minor: true });
    expect(scaleOf(5, 0)).toEqual(scaleOf(1, 0));
  });

  it('writes only notes of the scale for the melody, a chord for the pad, the root for the bass', () => {
    for (const season of [0, 1, 2, 3]) for (const mood of [0, 1, 2] as Mood[]) {
      const rnd = seeded(season * 10 + mood + 1), st = { idx: 4 };
      const { root, steps } = scaleOf(season, mood);
      for (let bar = 0; bar < 16; bar++) {
        const notes = composeBar(bar, season, mood, rnd, st);
        for (const n of notes) {
          expect(n.at).toBeGreaterThanOrEqual(0); expect(n.at).toBeLessThan(8);
          if (n.voice === 'lead') expect(steps).toContain((((n.midi - root) % 12) + 12) % 12);
        }
        expect(notes.filter((n) => n.voice === 'pad')).toHaveLength(3);
        expect(notes.filter((n) => n.voice === 'bass').length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps calm music sparse and adds rhythm when busy or tense', () => {
    const count = (mood: Mood, voice: string) => {
      const rnd = seeded(7), st = { idx: 4 };
      let n = 0;
      for (let bar = 0; bar < 64; bar++) n += composeBar(bar, 0, mood, rnd, st).filter((x) => x.voice === voice).length;
      return n;
    };
    expect(count(0, 'hat') + count(0, 'kick')).toBe(0);
    expect(count(1, 'hat')).toBeGreaterThan(0);
    expect(count(2, 'kick')).toBeGreaterThan(0);
    expect(count(2, 'lead')).toBeGreaterThan(count(0, 'lead'));
    // Every fourth calm bar breathes: no melody in its second half.
    const st = { idx: 4 }, rnd = seeded(3);
    for (let bar = 0; bar < 32; bar++) {
      const late = composeBar(bar, 0, 0, rnd, st).filter((x) => x.voice === 'lead' && x.at >= 4);
      if (bar % 4 === 3) expect(late).toHaveLength(0);
    }
  });

  it('gets tense at once but calms down only after a while', () => {
    expect(nextMood(0, 2, 0)).toBe(2);
    expect(nextMood(2, 0, 3)).toBe(2);
    expect(nextMood(2, 0, MOOD_HOLD)).toBe(0);
    expect(nextMood(2, 1, MOOD_HOLD + 1)).toBe(1);
  });
});
