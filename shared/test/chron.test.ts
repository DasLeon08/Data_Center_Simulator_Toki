// The chronicle: every milestone once and with its date, an older company begins with what it had already, and every season gets a page.
import { describe, expect, it } from 'vitest';
import { C, CHRON_MAX, SAVE_VERSION, SEASON_MIN, chronSeason, migrate, reached, stepChron, type SimState } from '../src/index';
import { setup } from './helpers';
const keys = (s: SimState) => s.chron!.l.map((e) => e.k + (e.n ?? '') + (e.x ?? ''));
describe('the chronicle', () => {
  it('writes every milestone down once, with the hour it was reached', () => {
    const { s, build, run } = setup({ capital: 50_000 }); run(20); expect(keys(s)).toEqual(['start']); build(); s.stats.built = 1; run(40); expect(keys(s)).toEqual(['start', 'built1']); expect(s.chron!.l[1].t).toBeGreaterThan(s.chron!.l[0].t); run(60); expect(keys(s)).toHaveLength(2);
    s.money = 1_200_000; s.rooms.dc2.owned = true; s.rep = 80; s.time = Math.ceil(s.time / 15) * 15; stepChron(s); expect(keys(s)).toEqual(expect.arrayContaining(['money100000', 'money1000000', 'rep50', 'rep75', 'sitedc2'])); const n = s.chron!.l.length; s.money = 0; s.rep = 10; stepChron(s); expect(s.chron!.l).toHaveLength(n); s.money = 2_000_000; stepChron(s); expect(s.chron!.l).toHaveLength(n);
  });
  it('an older company: what it had already has no date, and nothing is announced', () => { const { s } = setup(); s.time = 9 * C.DAY; s.stats.built = 60; s.stats.accepted = 4; s.staff.tech = true; expect(stepChron(s)).toEqual([]); expect(s.chron!.l[0]).toMatchObject({ k: 'begin', t: 9 * C.DAY }); expect(s.chron!.l.slice(1).every((e) => e.t === -1)).toBe(true); expect(keys(s)).toEqual(expect.arrayContaining(['built10', 'built50', 'cust1', 'stafftech'])); s.stats.built = 100; expect(stepChron(s).map((e) => e.n)).toEqual([100]); expect(s.chron!.l.at(-1)!.t).toBe(9 * C.DAY); });
  it('every season that is over gets a page with its figures', () => {
    const t = setup({ capital: 500_000 }), s = t.s; s.nextInc = 1e9; t.run(30); expect(s.chron!.s).toHaveLength(0); for (let d = 0; d < 13; d++) { s.time = Math.floor(s.time / C.DAY) * C.DAY + C.DAY - 2; s.ledger.inc = 1000 * (d + 1); s.stats.lost = 0; t.run(20); }
    const p = s.chron!.s; expect(p.map((x) => x.i)).toEqual([0, 1]); expect(p[0].inc).toBeGreaterThanOrEqual(21_000); expect(p[0].inc).toBeLessThan(23_000); expect(p[1].inc).toBeGreaterThanOrEqual(57_000); expect(p[1].bestDay).toBe(11); expect(p[1].best).toBeLessThanOrEqual(12_000); expect(chronSeason(SEASON_MIN - 1)).toBe(0); expect(chronSeason(SEASON_MIN)).toBe(1);
  });
  it('is kept, thrown away when it makes no sense, never grows without end, and stays out of puzzles and calls', () => {
    const { s, run } = setup(); run(20); const copy = () => migrate(JSON.parse(JSON.stringify({ v: SAVE_VERSION, meta: {}, state: s }))).state; expect(copy().chron).toEqual(s.chron); const good = s.chron; for (const x of [1, null, {}, { i: 0, l: [], s: [] }, { i: 0, l: [{ t: 'x', k: 'a' }], s: [] }, { i: 0, l: [{ t: 1, k: 'start' }], s: [{ i: 1 }] }]) { (s as { chron: unknown }).chron = x; expect(copy().chron).toBeUndefined(); }
    s.chron = good; for (let i = 0; i < CHRON_MAX + 50; i++) { s.subs.push({ name: 'R' + i, pay: 1 }); stepChron(s); } expect(s.chron!.l.length).toBeLessThanOrEqual(CHRON_MAX); expect(copy().chron!.l).toHaveLength(s.chron!.l.length); const t = setup({ mode: 'tutorial' }); t.run(40); expect(t.s.chron).toBeUndefined(); expect(new Set(reached(s).map((e) => e.k)).size).toBeGreaterThan(0);
  });
});
