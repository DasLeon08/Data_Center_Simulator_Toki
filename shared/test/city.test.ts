// The town: a house for every customer, one wave after the other, small thanks, and nothing that touches the chance of
// the rest of the game.
import { describe, expect, it } from 'vitest';
import { FURN_BY_ID, SAVE_VERSION, WAVE_GAP, WAVE_GIFTS, WAVE_REP, houseOf, migrate, stepCity, townOf, waveTip, type Contract, type SimState } from '../src/index';
import { setup } from './helpers';
const add = (s: SimState, id: string, o: Partial<Contract> = {}) => { s.contracts[id] = { id, cust: 'Alpen Shop ' + id, req: { svc: 'web', cores: 4, ram: 8, tol: 1 }, sla: 0.99, pay: 100, days: 5, traffic: 15, tier: 1, start: s.time - 600, end: s.time + 9000, server: 'x', server2: null, grace: 0, D: 0, breach: false, earned: 0, ddos: 1, up: true, warned: false, ...o } as unknown as Contract; };
const ready = (n = 3) => { const t = setup(), s = t.s; s.time = 5000; for (let i = 0; i < n; i++) add(s, 'c' + i); s.city = { next: 0, who: null, k: 'word', n: 0 }; return t; };
describe('the town', () => {
  it('how a customer is doing', () => { const { s } = ready(0); add(s, 'a'); add(s, 'b', { drain: 0.4 }); add(s, 'c', { up: false }); add(s, 'd', { up: false, grace: 9e9 }); add(s, 'e', { colony: true }); expect(['a', 'b', 'c', 'd'].map((x) => houseOf(s, s.contracts[x]))).toEqual(['ok', 'slow', 'down', 'new']); expect(townOf(s).map((c) => c.id)).toEqual(['a', 'b', 'c', 'd']); });
  it('one at a time waves, only happy ones who have been there a while, and not in an empty town', () => {
    const { s } = ready(1); stepCity(s); expect(s.city!.who).toBeNull(); add(s, 'new', { start: s.time }); stepCity(s); expect(s.city!.who).toBeNull(); add(s, 'bad', { up: false }); stepCity(s); expect(s.city!.who).toBeNull(); add(s, 'good'); const r = s.rng; stepCity(s); expect(['c0', 'good']).toContain(s.city!.who); expect(s.rng).toBe(r);
    const who = s.city!.who; s.time += 5000; stepCity(s); expect(s.city!.who).toBe(who); delete s.contracts[who!]; stepCity(s); expect(s.city!.who).toBeNull();
  });
  it('a visit brings one of four small things, once, and then it takes about a day', () => {
    const seen = new Set<string>();
    for (const k of ['cake', 'tip', 'word', 'gift'] as const) for (const team of [false, true]) {
      const t = ready(), s = t.s; if (team) { s.rooms.office.owned = true; s.staff.tech = { since: 0 } as never; } stepCity(s); const id = s.city!.who!; s.city!.k = k; const money = s.money, rep = s.rep, mood = s.crew.m.tech.mood; expect(t.cmd({ c: 'city', id: 'nobody' })).toBe(false); expect(t.cmd({ c: 'city', id })).toBe(true); expect(t.cmd({ c: 'city', id })).toBe(false);
      const e = t.events.find((x) => x.e === 'city') as { k: string; n: number; furn?: string; visits: number }; seen.add(e.k); expect(e.visits).toBe(1);
      if (k === 'tip') { expect(s.money - money).toBe(waveTip(s.contracts[id])); expect(e.n).toBe(400); } else if (k === 'gift') { expect(WAVE_GIFTS).toContain(e.furn); expect(s.auction.free[e.furn!]).toBe(1); } else if (k === 'cake' && team) expect(s.crew.m.tech.mood).toBeGreaterThan(mood); else expect(s.rep - rep).toBeCloseTo(WAVE_REP);
      const gap = s.city!.next - s.time; expect(gap).toBeGreaterThanOrEqual(WAVE_GAP[0]); expect(gap).toBeLessThan(WAVE_GAP[1]); expect(s.city!.who).toBeNull();
    }
    expect(seen.size).toBe(4); for (const g of WAVE_GIFTS) { expect(FURN_BY_ID[g], g).toBeTruthy(); expect(FURN_BY_ID[g].price).toBeLessThan(400); }
  });
  it('is kept in a save, begins anew when it makes no sense, and does not exist in a call', () => {
    const { s } = ready(); stepCity(s); const copy = () => migrate(JSON.parse(JSON.stringify({ v: SAVE_VERSION, meta: {}, state: s }))).state; expect(copy().city).toEqual(s.city); for (const x of [5, null, {}, { next: 'a', who: null, k: 'word', n: 0 }, { next: 1, who: null, k: 'nope', n: 0 }]) { (s as { city: unknown }).city = x; expect(copy().city).toBeUndefined(); }
    const t = setup({ mode: 'tutorial' }); stepCity(t.s); expect(t.s.city).toBeUndefined(); expect(t.cmd({ c: 'city', id: 'c1' })).toBe(false);
  });
  it('in a game that runs, waves come about once a day', () => { const t = ready(4), s = t.s; let n = 0; for (let m = 0; m < 1440 * 12; m++) { s.time++; stepCity(s); if (s.city!.who) { n++; s.city!.who = null; s.city!.n++; s.city!.next = s.time + WAVE_GAP[0]; } } expect(n).toBeGreaterThan(12); expect(n).toBeLessThan(18); });
});
