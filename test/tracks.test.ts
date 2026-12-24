// The pieces with a style of their own: in key, in time, with a tune that comes back, fuller when more is going on, and
// all of them different.
import { describe, expect, it } from 'vitest';
import { TRACKS, newTrackState, trackBar, type TNote, type TrackId } from '../client/src/tracks';

const seeded = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31), IDS = Object.keys(TRACKS) as TrackId[], DRUMS = ['kick', 'snare', 'clap', 'hat', 'brush', 'ride'];
const bars = (id: TrackId, n: number, heat: number, seed = 5) => { const st = newTrackState(), rnd = seeded(seed); return Array.from({ length: n }, (_, b) => trackBar(id, b, heat, rnd, st)); };

describe('pieces', () => {
  it('one for every chapter, the firewall, the auction, the arcade, the credits and the quiet mode; at a tempo one can work to', () => { expect(IDS.sort()).toEqual(['arcade', 'auction', 'credits', 'gate', 'rest', 'y1970', 'y1986', 'y1999', 'y2007', 'y2040']); for (const id of IDS) { expect(TRACKS[id].bpm).toBeGreaterThan(id === 'credits' || id === 'rest' ? 70 : 90); expect(TRACKS[id].bpm).toBeLessThan(160); expect(TRACKS[id].loud).toBeGreaterThan(0.2); } expect(new Set(IDS.map((i) => TRACKS[i].bpm)).size).toBe(IDS.length); });
  it('every note fits into its bar, can be heard, and every bar has a bass', () => {
    for (const id of IDS) for (const heat of [0, 0.5, 1]) for (const b of bars(id, 32, heat)) { for (const n of b) { expect(n.at >= 0 && n.at < 8 && n.at * 2 === Math.floor(n.at * 2), id + n.at).toBe(true); expect(n.vel > 0 && n.vel <= 1, id).toBe(true); expect(n.len).toBeGreaterThan(0); if (!DRUMS.includes(n.tone)) { expect(n.midi, id + n.tone).toBeGreaterThan(24); expect(n.midi, id + n.tone).toBeLessThan(108); } } expect(b.some((n) => ['bass', 'synthbass', 'pizz'].includes(n.tone) && n.at < 2), id).toBe(true); expect(b.length).toBeLessThan(75); }
  });
  it('the tune stays in the scale or on the chord, and comes back', () => {
    for (const id of IDS) {
      const t = TRACKS[id], all = bars(id, 34, 0.5), tune = (b: TNote[]) => b.filter((n) => n.tone === t.lead && n.vel >= 0.6).map((n) => n.at).join(); let off = 0, n = 0;
      all.forEach((b, i) => { const [deg, kind] = t.prog[i % t.prog.length], ch = ({ maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], dom: [0, 4, 7, 10] } as Record<string, number[]>)[kind].map((x) => (deg + x) % 12); for (const x of b.filter((q) => q.tone === t.lead)) { n++; const p = (((x.midi - t.root) % 12) + 12) % 12; if (!t.scale.includes(p) && !ch.includes(p)) off++; } }); expect(n, id).toBeGreaterThan(30); expect(off, id).toBe(0);
      // Bars 5 and 6 share their rhythm (the hook, twice), bar 7 has the other one; after sixteen bars there is a new tune.
      expect(tune(all[5]), id).toBe(tune(all[9])); if (id !== 'auction') expect(tune(all[4])).toBe(tune(all[5]));
    }
  });
  it('more going on, more to hear', () => { const count = (id: TrackId, h: number) => bars(id, 32, h).reduce((a, b) => a + b.length, 0); for (const id of ['y1999', 'y2007', 'gate', 'auction'] as const) expect(count(id, 1), id).toBeGreaterThan(count(id, 0)); });
});
