// The cable tangles: every one can be solved, none is solved already, plugs that are screwed down stay put, and tips
// always lead out.
import { describe, expect, it } from 'vitest';
import { KNOTS, KNOT_H, KNOT_W, KnotGame, dayKnot, fixedKnot, gap, makeKnot, tangled, todayKey, untangled, type Tangle } from '../src/index';
const check = (k: Tangle, n: number, screws: number) => {
  expect(k.plan).toHaveLength(n); expect(k.start).toHaveLength(n); expect(untangled(k.plan, k.cables), k.id).toBe(true); expect(tangled(k.start, k.cables).n, k.id).toBeGreaterThanOrEqual(3); expect(k.fixed.filter(Boolean)).toHaveLength(screws); k.fixed.forEach((f, i) => { if (f) expect(k.start[i]).toEqual(k.plan[i]); });
  for (const l of [k.plan, k.start]) for (const p of l) expect(p.x >= 12 && p.x <= KNOT_W - 12 && p.y >= 12 && p.y <= KNOT_H - 12, k.id).toBe(true); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { expect(Math.hypot(k.plan[i].x - k.plan[j].x, k.plan[i].y - k.plan[j].y), k.id).toBeGreaterThan(20); expect(Math.hypot(k.start[i].x - k.start[j].x, k.start[i].y - k.start[j].y), k.id).toBeGreaterThan(8); }
  expect(new Set(k.cables.map(([a, b]) => Math.min(a, b) + '-' + Math.max(a, b))).size).toBe(k.cables.length); expect(new Set(k.cables.flat()).size).toBe(n); expect(k.cables.length).toBeGreaterThan(n); expect(k.par[0]).toBeLessThan(k.par[1]);
};
describe('cable tangles', () => {
  it('twenty-four fixed ones, larger and larger, all with a way out', () => { expect(KNOTS).toHaveLength(24); KNOTS.forEach(([n, f], i) => { if (i) expect(n).toBeGreaterThanOrEqual(KNOTS[i - 1][0]); check(fixedKnot(i + 1), n, f); expect(fixedKnot(i + 1)).toEqual(fixedKnot(i + 1)); }); });
  it('one for every day, another one tomorrow', () => { const l = Array.from({ length: 120 }, (_, i) => dayKnot(todayKey(Date.parse('2026-12-24T00:00:00Z') + i * 86_400_000))); for (const k of l) check(k, k.n, k.fixed.filter(Boolean).length); expect(new Set(l.map((k) => JSON.stringify(k.cables))).size).toBe(120); });
  it('sees crossings, cables that lie on a foreign plug, and nothing where cables only share a plug', () => {
    const sq = [{ x: 50, y: 50 }, { x: 150, y: 50 }, { x: 150, y: 150 }, { x: 50, y: 150 }]; expect(tangled(sq, [[0, 2], [1, 3]])).toMatchObject({ n: 1, bad: [true, true], spots: [{ x: 100, y: 100 }] }); expect(untangled(sq, [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]])).toBe(true); expect(tangled([{ x: 20, y: 20 }, { x: 120, y: 20 }, { x: 70, y: 21 }], [[0, 1]]).n).toBe(1); expect(gap({ x: 0, y: 5 }, { x: 10, y: 5 }, { x: 20, y: 5 })).toBe(10);
  });
  it('a game: moves count, screws hold, tips solve everything in the end but cost the third star', () => {
    for (const lvl of [1, 8, 17, 24]) {
      const k = fixedKnot(lvl), g = new KnotGame(k); k.plan.forEach((p, i) => { if (k.fixed[i]) { g.drag(i, { x: 5, y: 5 }); expect(g.at[i]).toEqual(p); return; } if (g.done) return; const from = { ...g.at[i] }; g.drag(i, { x: 100, y: 90 }); g.drag(i, p); g.drop(i, from); }); expect(g.done).toBe(true); expect(g.moves).toBeLessThanOrEqual(k.par[0]); expect(g.stars()).toBe(3); g.drag(0, { x: 30, y: 30 }); expect(g.done).toBe(true);
      const h = new KnotGame(k); let n = 0; while (!h.done && n++ < 60) expect(h.tip()).toBeGreaterThanOrEqual(0); expect(h.done).toBe(true); expect(h.stars()).toBeLessThan(3); expect(h.tip()).toBe(-1);
    }
    const g = new KnotGame(fixedKnot(3)), from = { ...g.at[0] }; g.drag(0, { x: from.x + 1, y: from.y }); g.drop(0, from); expect(g.moves).toBe(0); g.drag(0, { x: 160, y: 88 }); g.drop(0, from); g.drag(0, { x: 140, y: 80 }); g.drop(0, { x: 160, y: 88 }); expect(g.moves).toBe(1); expect(g.find({ x: 142, y: 82 })).toBe(0); g.drag(0, { x: -90, y: 999 }); expect(g.at[0]).toEqual({ x: 16, y: KNOT_H - 16 }); expect(g.stars()).toBe(0);
  });
  it('any seed gives one, quickly', () => { const t = Date.now(); for (let i = 0; i < 300; i++) check(makeKnot(i * 7 + 1, 6 + (i % 23), i % 4), 6 + (i % 23), i % 4); expect(Date.now() - t).toBeLessThan(6000); });
});
