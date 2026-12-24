// Fifty hertz: the frequency follows what is given and needed, plant and battery keep to their limits, the days get
// harder, and a round goes the same way every time.
import { describe, expect, it } from 'vitest';
import { BATT, GRID_DAYS, GRID_LEN, Grid, GridBot, HOLD_AGAIN, HYDRO, type GridNews } from '../src/index';
const play = (day: number, seed: number, lag: number, eye: number, plan: boolean) => { const g = new Grid(day, seed), b = new GridBot(g, lag, eye, plan, seed); for (let t = 0; t < GRID_LEN + 1; t += 1 / 30) { b.step(); g.to(t); } return g; };
describe('the power grid', () => {
  it('too little and the frequency falls, too much and it rises', () => { const a = new Grid(0, 1), b = new Grid(0, 1), c = new Grid(0, 1); a.setHydro(0); b.setHydro(90); a.to(4); b.to(4); c.to(4); expect(a.f).toBeLessThan(49.8); expect(b.f).toBeGreaterThan(50.2); expect(Math.abs(c.f - 50)).toBeLessThan(0.1); });
  it('the plant is slow, the battery quick and soon empty, the lake finite, and pumping fills it', () => {
    const g = new Grid(1, 3), h0 = g.hydro; g.setHydro(999); expect(g.want).toBe(HYDRO[1]); g.setBatt(-999); expect(g.ask).toBe(-BATT); g.setBatt(999); g.to(1); expect(g.hydro - h0).toBeLessThan(16); expect(g.batt).toBe(BATT); const seen: GridNews[] = []; for (let t = 1; t < 14; t += 0.1) { g.to(t); seen.push(...g.news.splice(0)); } expect(g.charge).toBe(0); expect(g.batt).toBe(0); expect(seen.some((n) => n.k === 'batt')).toBe(true); g.setBatt(-BATT); g.to(20); expect(g.charge).toBeGreaterThan(0.2);
    const l = new Grid(2, 3); l.lake = 0.001; l.setHydro(60); l.to(6); expect(l.lake).toBe(0); expect(l.news.some((n) => n.k === 'lake')).toBe(true); l.setHydro(-30); l.to(20); expect(l.lake).toBeGreaterThan(0.01); g.setHydro(NaN); g.setBatt(NaN); expect(Number.isFinite(g.want + g.ask)).toBe(true); const n = new Grid(0, 1); n.setBatt(20); expect(n.ask).toBe(0);
  });
  it('districts go dark one by one and come back when it is calm; too much switches sun and wind off', () => {
    const g = new Grid(0, 1); g.setHydro(-30); g.to(12); expect(g.dark).toBeGreaterThan(0); expect(g.falls).toBeGreaterThan(0); expect(g.need(g.t)).toBeLessThan(g.loadAt(g.t)); const was = g.dark; for (let t = 12; t < 40; t += 0.2) { g.setHydro(g.need(t) + (50 - g.f) * 14); g.to(t); } expect(g.dark).toBeLessThan(was); expect(g.f).toBeGreaterThan(49);
    const w = new Grid(2, 1); w.to(55); const n0 = w.need(w.t); w.setHydro(90); w.to(62); expect(w.off).toBeGreaterThan(0); expect(w.news.some((n) => n.k === 'high')).toBe(true); expect(w.f).toBeLessThanOrEqual(51.1); expect(Number.isFinite(n0)).toBe(true);
  });
  it('the data center helps for a while and catches up; not twice in a row', () => { const g = new Grid(3, 1); expect(new Grid(0, 1).hold()).toBe(false); g.to(5); expect(g.hold()).toBe(true); expect(g.hold()).toBe(false); expect(g.heldAt(g.t + 5)).toBeLessThan(-12); expect(g.heldAt(g.t + 16)).toBeGreaterThan(4); expect(g.heldAt(g.t + 60)).toBe(0); g.to(5 + HOLD_AGAIN + 0.1); expect(g.canHold).toBe(true); });
  it('the same round every time, and however the frames fall', () => { const run = (dt: number) => { const g = new Grid(4, 77); let next = 0; for (let t = 0; t <= GRID_LEN + 1; t += dt) { while (next <= t) { g.to(next); g.setHydro(g.need(g.t)); next += 0.5; } g.to(t); } return [g.share, g.f, g.lake, g.over]; }; expect(run(1 / 60)).toEqual(run(1 / 7)); expect(run(1 / 60)[3]).toBe(true); });
  it('slow hands get through the first day, good ones get three stars everywhere, doing nothing gets none', () => {
    for (let d = 0; d <= GRID_DAYS.length; d++) for (const s of [3, 44, 505]) { expect(play(d, s, 9e9, 0, false).stars(), 'none ' + d).toBe(0); expect(play(d, s, 0.4, 2.5, true).stars(), 'good ' + d + '.' + s).toBe(3); if (d !== 5) expect(play(d, s, 1.6, 9, false).stars(), 'slow ' + d).toBeGreaterThanOrEqual(1); }
    const mean = (d: number) => { let n = 0; for (let s = 1; s <= 6; s++) n += play(d, s * 31, 1.6, 9, false).share / 6; return n; }; expect(mean(0)).toBeGreaterThan(mean(1)); expect(mean(1)).toBeGreaterThan(mean(2)); expect(mean(3)).toBeGreaterThan(mean(5));
  });
  it('a hundred free shifts can all be held', () => { let worst = 1; for (let s = 1; s <= 100; s++) { const g = play(GRID_DAYS.length, s * 7919, 0.5, 3, true); worst = Math.min(worst, g.share); expect(g.falls, String(s)).toBe(0); expect(g.lake, String(s)).toBeGreaterThan(0); } expect(worst).toBeGreaterThan(0.9); });
});
