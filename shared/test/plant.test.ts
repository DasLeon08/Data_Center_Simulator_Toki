import { describe, expect, it } from 'vitest';
import { C, HYDRO_LEVELS, SAVE_VERSION, WIND_LEVELS, makeOffer, migrate, plantPower, toSave, windNow } from '../src/index';
import { setup } from './helpers';

describe('own power plant', () => {
  it('shares are bought level by level, in the career from stage 8', () => {
    const c = setup({ mode: 'career', capital: 1_000_000 });
    c.s.research.done.push('energy');
    expect(c.cmd({ c: 'energy', what: 'hydro' })).toBe(false);
    c.s.stage = C.PLANT_STAGE;
    expect(c.cmd({ c: 'energy', what: 'hydro' })).toBe(true);
    expect(c.s.plant.hydro).toBe(1);
    expect(c.s.money).toBe(1_000_000 - HYDRO_LEVELS[1].price);
  });

  it('wind changes from day to day, hydro stays the same', () => {
    const t = setup({ capital: 1_000_000 });
    t.s.plant = { wind: 1, hydro: 1 };
    const days = Array.from({ length: 6 }, (_, i) => windNow(i * C.DAY + 600));
    expect(new Set(days.map((x) => x.toFixed(2))).size).toBeGreaterThan(2);
    for (const w of days) { expect(w).toBeGreaterThanOrEqual(0.1); expect(w).toBeLessThanOrEqual(1); }
    expect(plantPower(t.s)).toBeGreaterThanOrEqual(HYDRO_LEVELS[1].kw * 1000);
    expect(plantPower(t.s)).toBeLessThanOrEqual((HYDRO_LEVELS[1].kw + WIND_LEVELS[1].kw) * 1000);
  });

  it('replaces grid power, sells the surplus, and makes the day green', () => {
    const t = setup({ capital: 1_000_000 });
    t.server();
    t.run(10, 1);
    const before = t.s.ledger.power;
    t.run(60, 1);
    const hourWithout = t.s.ledger.power - before;
    expect(hourWithout).toBeGreaterThan(0);
    t.s.plant = { wind: 0, hydro: 1 };
    const p0 = t.s.ledger.power, inc0 = t.s.ledger.inc;
    t.run(60, 1);
    expect(t.s.ledger.power - p0).toBeLessThan(hourWithout * 0.05);
    expect(t.s.energy.feedInc).toBeGreaterThan(0);
    expect(t.s.ledger.inc).toBeGreaterThan(inc0);
    // The last two hours of a day on own power: at midnight the day counts as green.
    t.s.time = (Math.floor(t.s.time / C.DAY) + 1) * C.DAY - 120;
    Object.assign(t.s.energy, { it: 0, cool: 0, solarKwh: 0, plantKwh: 0, co2: 0 });
    t.run(125, 1);
    expect(t.s.energy.greenShare).toBeGreaterThanOrEqual(90);
  });

  it('green customers come with a high green share and pay the extra only while it lasts', () => {
    const t = setup();
    t.s.energy.greenShare = 80;
    const offers = Array.from({ length: 40 }, (_, i) => makeOffer(t.s, 'o' + i));
    expect(offers.some((o) => o.eco)).toBe(true);
    const sv = t.server();
    const id = 'oe';
    t.s.offers[id] = { id, cust: 'Grün AG', req: { svc: 'web', cores: 4, ram: 8 }, sla: 0.99, pay: 100, days: 5, traffic: 10, exp: 1e9, tier: 1, eco: true };
    t.cmd({ c: 'accept', offer: id });
    const cid = Object.keys(t.s.contracts).at(-1)!;
    t.cmd({ c: 'assign', contract: cid, server: sv });
    t.run(5, 1);
    const e0 = t.s.contracts[cid].earned;
    t.run(60, 1);
    const full = t.s.contracts[cid].earned - e0;
    t.s.energy.greenShare = 10;
    const e1 = t.s.contracts[cid].earned;
    t.run(60, 1);
    const less = t.s.contracts[cid].earned - e1;
    expect(less).toBeLessThan(full * 0.9);
  });

  it('a version 15 save gets the plant and the CO2 counters', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 15;
    delete save.state.plant; delete save.state.energy.greenShare; delete save.state.energy.co2;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.plant).toEqual({ wind: 0, hydro: 0 });
    expect(m.state.energy.greenShare).toBe(0);
  });
});
