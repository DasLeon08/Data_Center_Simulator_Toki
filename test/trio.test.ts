// The contest of the day: one part of every kind, the same for everybody, the first result counts, and days in a row.
import { beforeEach, describe, expect, it } from 'vitest';
import { KNOTS, SHIFTS, makeKnot } from '@dcs/shared';
import { MEDALS, PARTS, boxes, clampPoints, medalOf, trioBegin, trioBook, trioDone, trioFull, trioOf, trioShare, trioSum } from '../client/src/trio';
const dates = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
const mem = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
beforeEach(() => mem.clear());
describe('the parts', () => {
  it('one for the head, one on duty, one at the machine; the same for everybody, another mix on most days', () => {
    const seen = new Map<string, number>(), mixes = new Set<string>(); for (const d of dates(400)) { const l = trioOf(d); expect(trioOf(d)).toEqual(l); for (const g of Object.values(PARTS)) expect(l.filter((x) => (g as readonly string[]).includes(x.id))).toHaveLength(1); for (const x of l) { seen.set(x.id, (seen.get(x.id) ?? 0) + 1); expect(x.seed).toBeGreaterThan(0); if (x.id === 'gate') { expect(x.lvl).toBeGreaterThanOrEqual(3); expect(x.lvl).toBeLessThanOrEqual(SHIFTS.length); } if (x.id === 'knot') expect(x.lvl).toBeGreaterThan(8); } mixes.add(l.map((x) => x.id).join()); }
    expect(seen.size).toBe(8); expect(Math.min(...seen.values())).toBeGreaterThan(90); expect(mixes.size).toBeGreaterThan(30); expect(KNOTS.length).toBeGreaterThan(0);
  });
  it('every tangle of two months can be built and solved', () => { for (const d of dates(60)) for (const x of trioOf(d)) if (x.id === 'knot') { const k = makeKnot(x.seed, x.lvl, x.lvl % 3); expect(k.n).toBe(x.lvl); expect(k.par[0]).toBeGreaterThan(0); } });
});
describe('the book', () => {
  it('the first result counts, leaving early does not end a part', () => { const d = '2027-03-01'; trioBegin(d, 0); trioBegin(d, 0); expect(trioBook(d).tries).toEqual([2, 0, 0]); trioDone(d, 0, 71.6); expect(trioDone(d, 0, 99).p[0]).toBe(72); trioBegin(d, 0); expect(trioBook(d).tries[0]).toBe(2); expect(trioFull(trioBook(d))).toBe(false); expect(trioBook('2027-03-02').p).toEqual([null, null, null]); });
  it('days in a row, medals and the best', () => {
    for (const [i, d] of dates(3).entries()) { for (const k of [0, 1, 2]) trioDone(d, k, 60 + i * 15); expect(trioBook(d).row).toBe(i + 1); } const b = trioBook('2027-01-03'); expect(b.best).toBe(270); expect(b.medals).toEqual([1, 1, 1]); expect(b.days).toBe(3); expect(trioBook('2027-01-04').row).toBe(3); expect(trioBook('2027-01-05').row).toBe(0); for (const k of [0, 1, 2]) trioDone('2027-01-09', k, 10); expect(trioBook('2027-01-09').row).toBe(1); expect(trioBook('2027-01-09').best).toBe(270); expect(trioSum(trioBook('2027-01-09'))).toBe(30);
  });
  it('nonsense in the store does no harm', () => { for (const x of ['', 'null', '7', '{"date":5,"p":"x","row":-4,"medals":3}', '{"date":"2027-01-01","p":[1e9,"a",null],"last":"2027-01-01","row":1e99}']) { mem.set('dcs.trio', x); const b = trioBook('2027-01-01'); expect(b.p).toHaveLength(3); expect(b.row).toBeGreaterThanOrEqual(0); expect(trioSum(b)).toBeLessThanOrEqual(300); } expect(clampPoints(NaN)).toBe(0); expect(clampPoints(130)).toBe(100); });
  it('medals, and a result that gives nothing away', () => {
    expect([149, 150, 210, 264, 265, 300].map(medalOf)).toEqual([0, 1, 2, 2, 3, 3]); expect(MEDALS).toHaveLength(3); expect(boxes(97)).toBe('🟩🟩🟩🟩🟩'); expect(boxes(62)).toBe('🟨🟨🟨⬛⬛'); expect(boxes(0)).toBe('⬛⬛⬛⬛⬛'); const d = '2027-03-01'; trioBegin(d, 1); trioBegin(d, 1); [95, 60, 20].forEach((p, i) => trioDone(d, i, p)); const s = trioShare(trioBook(d), { title: 'T', row: 'R', link: 'L' }).split('\n'); expect(s).toHaveLength(6); expect(s[0]).toBe('T'); expect(s[2]).toMatch(/ 60 \(2\)$/); expect(s[4]).toBe('🥉 175 / 300'); expect(s[5]).toBe('L');
  });
});
