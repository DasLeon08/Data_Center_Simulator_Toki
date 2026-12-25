// The cookbook of mishaps: every case can be won and lost, what one decided before counts later, and all texts are there.
import { beforeEach, describe, expect, it } from 'vitest';
import { PANNEN } from '../client/src/pannenbank';
import { GOLD_TRUST, PANNE_MAX, Shift, WAYS, bestOf, panneBook, panneDone, panneStars, starsOf, walk } from '../client/src/pannen';
const mem = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
beforeEach(() => mem.clear());
describe('the cookbook of mishaps', () => {
  it('every case has a few golden ways, some silver ones, and ways that go wrong', () => {
    expect(PANNEN).toHaveLength(10); expect(PANNEN.map((p) => p.year)).toEqual([...PANNEN.map((p) => p.year)].sort((a, b) => a - b));
    for (const p of PANNEN) { const s = WAYS.map((w) => starsOf(p, w)), n = (k: number) => s.filter((x) => x === k).length; expect(n(3), p.id + ' gold').toBeGreaterThanOrEqual(1); expect(n(3), p.id + ' gold').toBeLessThanOrEqual(5); expect(n(2), p.id + ' silver').toBeGreaterThanOrEqual(3); expect(n(1), p.id + ' bronze').toBeGreaterThanOrEqual(10); expect(bestOf(p), p.id).toBeLessThan(p.par); if (typeof p.real === 'number') expect(p.par, p.id).toBeLessThanOrEqual(p.real); }
  });
  it('no place is the right one: the choices are shuffled anew every time', () => { const n = [0, 0, 0]; for (let seed = 1; seed <= 300; seed++) for (const o of new Shift(PANNEN[seed % 10], seed * 7919).order) { expect([...o].sort()).toEqual([0, 1, 2]); n[o.indexOf(1)]++; } for (const x of n) expect(x).toBeGreaterThan(240); });
  it('what is remembered is used, and everything said is there in both languages', () => {
    for (const p of PANNEN) {
      const sets = new Map<string, number>(); p.steps.forEach((s, i) => s.opts.forEach((o) => { if (o.set) sets.set(o.set, i); })); const uses = p.steps.flatMap((s, i) => s.opts.filter((o) => o.alt).map((o) => [o.alt!.if, i] as const)); for (const [k, i] of uses) expect(sets.get(k)!, p.id + ' ' + k).toBeLessThan(i); if (p.late) expect(sets.has(p.late.if)).toBe(true);
      const all = [p.date, p.title, p.intro, p.truth, p.lesson, ...(typeof p.real === 'number' ? [] : [p.real]), ...(p.late ? [p.late.out] : []), ...p.steps.flatMap((s) => [s.text, ...s.opts.flatMap((o) => [o.say, o.out, ...(o.alt ? [o.alt.out] : [])])])]; for (const x of all) { expect(Array.isArray(x), p.id).toBe(true); for (const l of [0, 1] as const) { expect(x[l].length).toBeGreaterThan(3); expect(x[l]).not.toMatch(/ß|\s\s|["']/); } expect(x[0]).not.toMatch(/ – | — /); }
      for (const s of p.steps) for (const o of s.opts) expect(o.say[0].length, p.id).toBeLessThan(75);
    }
  });
  it('a case is walked through, and an aftermath waits for whoever skipped something', () => {
    const t = PANNEN.find((p) => p.id === 'typo')!, z = new Shift(t); expect(z.pick(3)).toBe(false); expect(z.pick(2)).toBe(true); expect(z.pick(0)).toBe(false); expect(z.now).toMatchObject({ min: 50, tr: 70, late: false }); z.next(); z.pick(1); z.next(); z.pick(0); expect(z.done).toBe(false); z.next(); expect(z.done).toBe(true); expect(z.now).toMatchObject({ min: 280, late: true }); expect(z.now.fx).toHaveLength(4); expect(starsOf(t, z.way)).toBe(1); expect(walk(t, [1, 1, 0]).late).toBe(false); expect(starsOf(t, [1, 1, 0])).toBe(3); expect(walk(t, [1, 1, 0]).tr).toBeGreaterThanOrEqual(GOLD_TRUST);
  });
  it('the book keeps the best stars and believes no nonsense', () => { panneDone('typo', 2); panneDone('typo', 1); panneDone('arpa', 3); expect(panneBook()).toEqual({ typo: 2, arpa: 3 }); expect(panneStars()).toBe(5); expect(PANNE_MAX).toBe(30); mem.set('dcs.pannen', '{"typo":9,"nope":3,"constructor":3,"fire":1}'); expect(panneBook()).toEqual({ fire: 1 }); mem.set('dcs.pannen', 'x'); expect(panneBook()).toEqual({}); });
});
