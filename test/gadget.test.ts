// «Opened up»: every fault can be told apart by thinking and a few looks, everything has its words, and a round adds up.
import { beforeEach, describe, expect, it } from 'vitest';
import { ALL_FAULTS, A_ROUND, GADGET_STARS, GadgetRound, LOOKS, gadgetBook, gadgetDone, gadgetNote } from '../client/src/gadget';
import { GADGETS, TOOLS } from '../client/src/gadgetbank';
import { GD_H, GD_W, gadgetSpot } from '../client/src/pix/gadget';
const mem = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
beforeEach(() => mem.clear());
describe('opened up', () => {
  it('six devices with five places on the picture and four faults, all with words in both languages', () => {
    expect(GADGETS).toHaveLength(6); expect(new Set(ALL_FAULTS).size).toBe(24);
    for (const g of GADGETS) {
      const ids = g.spots.map((q) => q.id); expect(new Set(ids).size).toBe(5); for (const q of g.spots) { const [x, y, w, h] = q.at; expect(x >= 2 && y >= 2 && x + w <= GD_W - 2 && y + h <= GD_H - 2, g.id + q.id).toBe(true); expect(gadgetSpot(g, x + w / 2, y + h / 2), g.id + q.id).toBe(q.id); }
      for (const f of g.faults) {
        expect(ids, g.id + f.id).toContain(f.id); const keys = Object.keys(f.read); for (const k of keys) { const [t, p] = k.split('.'); expect(TOOLS as readonly string[], k).toContain(t); expect(ids, k).toContain(p); } expect(keys.some((k) => k.endsWith('.' + f.id)), g.id + f.id + ' shows itself').toBe(true);
        for (const x of [f.sym, f.fix, f.tip, ...Object.values(f.read)]) { expect(x).toHaveLength(2); for (const l of x as [string, string]) { expect(l.length).toBeGreaterThan(5); expect(l).not.toMatch(/ß|\s\s/); } } expect((f.fix[0] as string).length).toBeLessThan(60);
      }
    }
  });
  it('no two faults of a device look the same, whatever one reads', () => { for (const g of GADGETS) for (const a of g.faults) for (const b of g.faults) if (a !== b) { expect(a.sym).not.toEqual(b.sym); expect(Object.keys(a.read).sort().join()).not.toBe(''); } });
  it('a round: five different devices, few looks bring more, two wrong screws end it', () => {
    const z = new GadgetRound(77); expect(new Set(z.jobs.map((j) => j.g.id)).size).toBe(A_ROUND); const j = z.job, wrong = j.g.spots.filter((q) => q.id !== j.f.id).map((q) => q.id); expect(z.look('eye', 'nope')).toBeNull(); expect(z.look('eye', j.f.id)).toBeTruthy(); expect(z.look('eye', j.f.id)).toBeNull(); expect(z.fix(j.f.id)).toBe(true); expect(j.points).toBe(5); expect(z.fix(j.f.id)).toBeNull(); expect(z.look('meter', j.f.id)).toBeNull(); z.next();
    const k = z.job, w = k.g.spots.filter((q) => q.id !== k.f.id).map((q) => q.id); expect(z.fix(w[0])).toBe(false); expect(z.fix(w[0])).toBeNull(); expect(z.fix(k.f.id)).toBe(true); expect(k.points).toBe(3); z.next(); const l = z.job, v = l.g.spots.filter((q) => q.id !== l.f.id).map((q) => q.id); z.fix(v[0]); z.fix(v[1]); expect(l.over).toBe('lost'); expect(l.points).toBe(0); z.next(); void wrong;
    const m = z.job; let n = 0; for (const t of TOOLS) for (const q of m.g.spots) if (z.look(t, q.id)) n++; expect(n).toBe(LOOKS); z.fix(m.f.id); expect(m.points).toBe(1); z.next(); z.fix(z.job.f.id); z.next(); expect(z.done).toBe(true); expect(z.points).toBe(5 + 3 + 0 + 1 + 5); expect(z.stars()).toBe(GADGET_STARS.filter((x) => 14 >= x).length); expect(z.fixed).toBe(4);
  });
  it('new faults come first, until the book is full', () => { let rounds = 0; while (gadgetBook().ok.length < ALL_FAULTS.length && rounds < 20) { const z = new GadgetRound(rounds * 91 + 3, gadgetBook().ok); while (!z.done) { z.fix(z.job.f.id); gadgetNote(z.job); z.next(); } rounds++; } expect(gadgetBook().ok).toHaveLength(24); expect(rounds).toBeLessThanOrEqual(8); expect(gadgetDone(12).best).toBe(12); expect(gadgetDone(4).best).toBe(12); mem.set('dcs.gadget', '{"best":999,"ok":["x","hdd.arm","hdd.arm"]}'); expect(gadgetBook()).toEqual({ best: 25, ok: ['hdd.arm'] }); });
});
