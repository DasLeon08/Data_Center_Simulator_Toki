// The weather station: what it foretells for tomorrow really comes, further ahead it is vaguer, and its hints fit.
import { describe, expect, it } from 'vitest';
import { C, CAST_DAYS, SOLAR_LEVELS, castTips, forecast, outsideTemp, skyOf, sunFactor, windNow, windOf } from '../src/index';
import { setup } from './helpers';

const at = (t: ReturnType<typeof setup>, day: number, h = 12) => { t.s.time = day * C.DAY + h * 60; t.s.nextInc = t.s.nextDecision = 1e9; };
describe('the weather station', () => {
  it('sun and wind of a day come from its number, in all shades', () => {
    const l = Array.from({ length: 400 }, (_, d) => skyOf(d)); expect(Math.min(...l)).toBeGreaterThanOrEqual(0.3); expect(Math.max(...l)).toBeLessThanOrEqual(1); const m = l.reduce((a, b) => a + b) / l.length; expect(m).toBeGreaterThan(0.6); expect(m).toBeLessThan(0.7); expect(l.filter((x) => x < 0.48).length).toBeGreaterThan(60); expect(l.filter((x) => x > 0.72).length).toBeGreaterThan(100);
    for (const d of [3, 77, 200]) { let w = 0; for (let i = 0; i < 1440; i++) w += windNow(d * C.DAY + i); expect(windOf(d)).toBeCloseTo(w / 1440, 1); }
  });
  it('tomorrow comes as foretold', () => {
    const t = setup({}); at(t, 9, 23); const f = forecast(t.s); expect(f).toHaveLength(CAST_DAYS); expect(f.map((c) => c.off)).toEqual([0, 1, 2, 3]); expect(f[0].sky).toBe(t.s.energy.clouds); t.run(70, 1); expect(Math.floor(t.s.time / C.DAY)).toBe(10); expect(t.s.energy.clouds).toBe(f[1].sky); expect(windOf(10)).toBe(f[1].wind);
    let hi = -99, lo = 99; for (let i = 0; i < 1440; i += 10) { const x = outsideTemp({ ...t.s, time: 10 * C.DAY + i }); hi = Math.max(hi, x); lo = Math.min(lo, x); } expect(f[1].hi).toBeCloseTo(hi, 0); expect(f[1].lo).toBeCloseTo(lo, 0);
  });
  it('is vaguer the further it looks, and never far off', () => {
    const off = [0, 0, 0, 0]; const t = setup({}); for (let d = 1; d <= 200; d++) { at(t, d); const f = forecast(t.s); for (let i = 1; i < 4; i++) { off[i] += Math.abs(f[i].sky - skyOf(d + i)); expect(Math.abs(f[i].sky - skyOf(d + i))).toBeLessThanOrEqual(0.15); expect(f[i].sure).toBeLessThan(f[i - 1].sure); } } expect(off[1]).toBe(0); expect(off[2]).toBeGreaterThan(0); expect(off[3]).toBeGreaterThan(off[2]);
  });
  it('what panels and wind shares should yield is right', () => {
    const t = setup({}); at(t, 7); t.s.power.hq.solar = 2; t.s.plant.wind = 1; const f = forecast(t.s)[1]; let sun = 0; for (let i = 0; i < 1440; i++) sun += (SOLAR_LEVELS[2].kw * sunFactor({ ...t.s, time: 8 * C.DAY + i, energy: { ...t.s.energy, clouds: skyOf(8) } })) / 60; expect(f.sunKwh / sun).toBeGreaterThan(0.97); expect(f.sunKwh / sun).toBeLessThan(1.03); expect(f.windKwh).toBeCloseTo(300 * 24 * windOf(8), -2);
  });
  it('gives a hint where there is something to do, three at most, else says that all is well', () => {
    const t = setup({}), s = t.s; at(t, 13); expect(castTips(s)).toEqual([{ k: 'fine' }]); at(t, 7); s.energy.heat = true; s.rooms.closet.cool = 1; s.rooms.closet.heat = 2100; const tip = castTips(s)[0]; expect(tip).toMatchObject({ k: 'cool', off: 0, room: 'closet' }); s.energy.heat = false; expect(castTips(s).some((x) => x.k === 'cool')).toBe(false);
    at(t, 4); expect(castTips(s)).toContainEqual({ k: 'season', off: 2, season: 1 }); s.plant.wind = 3; s.power.hq.solar = 1; const kinds = new Set<string>(); for (let d = 1; d < 90; d++) { at(t, d); const l = castTips(s); expect(l.length).toBeGreaterThan(0); expect(l.length).toBeLessThanOrEqual(3); for (const x of l) { kinds.add(x.k); if ('n' in x) expect(Number.isFinite(x.n)).toBe(true); } } for (const k of ['season', 'gale', 'lull', 'dull', 'bright']) expect(kinds.has(k), k).toBe(true);
  });
  it('a heat wave that is under way or announced is in it', () => {
    const t = setup({}), s = t.s; at(t, 8, 10); s.incidents.h = { id: 'h', k: 'heat', target: 'hq', n: 0, at: s.time + 60, until: s.time + 60 + C.DAY, ph: 0, scrub: false, hurt: false } as never; const f = forecast(s); expect(f.map((c) => c.heat)).toEqual([true, true, false, false]); expect(f[0].hi).toBe(f[2].hi + 12);
  });
});
