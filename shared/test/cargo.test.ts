// The container: a good price for a lot of parts, three real lanes, troubles that wait for an answer, and never more than was ordered.
import { describe, expect, it } from 'vitest';
import { C, CARGO_EVENTS, CARGO_MIN, CARGO_OFF, CARGO_ROUTES, PARTS, SAVE_VERSION, cargoAt, cargoOpen, cargoPath, cargoPlace, cargoPlan, cargoPrice, cargoSum, cargoTime, migrate, type SimState } from '../src/index';
import { setup } from './helpers';

const start = () => { const t = setup({ diff: 0, capital: 400_000 }); t.s.stats.built = 12; t.s.nextInc = t.s.nextDecision = t.s.finds.next = t.s.paper.next = t.s.auction.next = 1e12; return t; };
const go = (t: ReturnType<typeof start>, route = 'suez', parts: Record<string, number> = { hdd2: 90 }) => t.cmd({ c: 'cargo', a: 'go', parts, route });
describe('the container', () => {
  it('three lanes of a believable length, the dear one is the quickest', () => {
    const l = CARGO_ROUTES.map((r) => ({ id: r.id, km: cargoPath(r.id).km, days: cargoTime(r.id) / C.DAY, f: r.freight })); expect(l[0].km).toBeGreaterThan(19_000); expect(l[0].km).toBeLessThan(22_500); expect(l[1].km).toBeGreaterThan(25_000); expect(l[1].km).toBeLessThan(29_000); for (const x of l) { expect(x.days).toBeGreaterThan(2.5); expect(x.days).toBeLessThan(5); } expect(l[0].days).toBeLessThan(l[1].days); expect(l[0].f).toBeGreaterThan(l[1].f);
    for (const r of CARGO_ROUTES) { expect(cargoPlace(r.id, 0)[1]).toBeGreaterThan(120); expect(cargoPlace(r.id, 1)[0]).toBeGreaterThan(50); for (let f = 0; f <= 1; f += 0.05) for (const v of cargoPlace(r.id, f)) expect(Number.isFinite(v)).toBe(true); }
  });
  it('only for a company that has grown, and only sensible sums', () => {
    const t = start(), s = t.s; s.stats.built = 2; expect(cargoOpen(s)).toBe(false); expect(go(t)).toBe(false); s.stats.built = 12; expect(cargoSum(s, { hdd2: 1 })).toBe('cargo_little'); for (const p of [null, [], {}, { nope: 5 }, { hdd2: -4 }, { hdd2: 2.5 }, { hdd2: 201 }, { constructor: 3 }]) expect(typeof cargoSum(s, p), JSON.stringify(p)).toBe('string'); expect(cargoSum(s, { hdd24: 20 })).toBe('need_research');
    const q = cargoSum(s, { hdd2: 90 }); expect(q).toMatchObject({ n: 90 }); if (typeof q !== 'string') { expect(q.list).toBeGreaterThanOrEqual(CARGO_MIN); expect(q.price / q.list).toBeCloseTo(1 - CARGO_OFF, 1); }
    // Selling them again on the used market must not pay.
    for (const p of Object.values(PARTS)) expect(cargoPrice(p.id), p.id).toBeGreaterThanOrEqual(Math.floor(p.price * (C.MARKET_SHARE + 0.09)));
  });
  it('sails, asks twice at most, and brings what was ordered', () => {
    for (const r of CARGO_ROUTES) {
      const t = start(), s = t.s, m = s.money, had = s.inv.hdd2 ?? 0; expect(go(t, r.id)).toBe(true); expect(s.money).toBe(m - s.cargo!.cur!.paid); expect(go(t, r.id)).toBe(false); let calls = 0, last = 0; for (let i = 0; i < 9 * C.DAY && s.cargo!.cur; i++) { t.run(1, 1); const c = s.cargo!.cur; if (c) { const f = cargoAt(c, s.time); expect(f).toBeGreaterThanOrEqual(last - 1e-9); last = f; if (c.ev && !c.log.some((x) => x[0] === c.ev!.id)) { calls++; expect(t.cmd({ c: 'cargo', a: 'pick', opt: 5 })).toBe(false); expect(t.cmd({ c: 'cargo', a: 'pick', opt: 0 })).toBe(true); expect(t.cmd({ c: 'cargo', a: 'pick', opt: 0 })).toBe(false); } } }
      expect(s.cargo!.cur).toBeNull(); expect(calls).toBeLessThanOrEqual(2); const lost = s.cargo!.last!.log.reduce((a, x) => a + x[2], 0); expect(s.inv.hdd2).toBe(had + 90 - lost); expect(lost).toBe(0); expect(s.cargo!.n).toBe(1); expect(t.events.filter((e) => e.e === 'cargo' && (e as { k: string }).k === 'in')).toHaveLength(1);
    }
  });
  it('whoever does not answer gets the patient choice', () => { const t = start(), s = t.s; go(t, 'panama'); for (let i = 0; i < 12 * C.DAY && s.cargo!.cur; i += 2) t.run(2, 2); expect(s.cargo!.cur).toBeNull(); expect(s.cargo!.last!.log.every((x) => x[1] === 0)).toBe(true); expect(s.cargo!.last!.log.length).toBe(2); });
  it('a delay holds the ship back without moving it, a risk can cost some of the goods but never more', () => {
    let lost = 0, safe = 0; for (let k = 0; k < 30; k++) { const t = start(), s = t.s; go(t, 'cape'); const c = s.cargo!.cur!; c.seed = k * 37 + 1; c.f = 0.3; c.at = s.time; c.ev = { id: 'storm', until: s.time + 100 }; const eta = c.eta; t.cmd({ c: 'cargo', a: 'pick', opt: 1 }); expect(cargoAt(c, s.time)).toBeCloseTo(0.3, 2); expect(c.eta).toBe(eta); if (c.log[0][2]) { lost++; expect(c.log[0][2]).toBe(Math.ceil(90 * 0.12)); expect(c.parts.hdd2).toBe(90 - c.log[0][2]); } else safe++; } expect(lost).toBeGreaterThan(4); expect(safe).toBeGreaterThan(9);
    const t = start(), s = t.s; go(t); const c = s.cargo!.cur!; c.f = 0.5; c.at = s.time; c.eta = s.time + 1000; c.ev = { id: 'jam', until: s.time + 100 }; t.cmd({ c: 'cargo', a: 'pick', opt: 0 }); expect(c.eta).toBe(s.time + 1780); expect(cargoAt(c, s.time)).toBeCloseTo(0.5);
  });
  it('every event can come up, on its own lane only, with a choice for everything', () => {
    const got = new Set<string>(); for (const r of CARGO_ROUTES) for (let i = 1; i < 400; i++) { const p = cargoPlan(r.id, i); expect(new Set(p).size).toBe(2); for (const id of p) { const e = CARGO_EVENTS.find((x) => x.id === id)!; expect(e.on === undefined || e.on === r.id).toBe(true); got.add(id); } expect(p.filter((id) => CARGO_EVENTS.find((x) => x.id === id)!.on).length).toBe(1); } expect(got.size).toBe(CARGO_EVENTS.length); for (const e of CARGO_EVENTS) { expect(e.opts[0].cost ?? 0, e.id).toBe(0); expect(e.opts[0].risk ?? 0, e.id).toBe(0); }
  });
  it('lies in the save, and nonsense is thrown away', () => { const t = start(); go(t); t.run(2000, 2); const save = (f: (s: SimState) => void = () => {}) => { const c = JSON.parse(JSON.stringify(t.s)); f(c); return migrate({ v: SAVE_VERSION, meta: {}, state: c } as never).state; }; expect(save().cargo).toEqual(t.s.cargo); expect(save((s) => { s.cargo!.cur!.parts = { hdd2: 99999 }; }).cargo).toBeUndefined(); expect(save((s) => { s.cargo!.cur!.route = 'x' as never; }).cargo).toBeUndefined(); expect(save((s) => { s.cargo!.cur!.eta = 'x' as never; }).cargo).toBeUndefined(); });
});
