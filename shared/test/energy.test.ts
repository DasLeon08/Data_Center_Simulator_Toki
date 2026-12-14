import { describe, expect, it } from 'vitest';
import { BATTERY_LEVELS, C, SAVE_VERSION, SOLAR_LEVELS, capFactor, dynMult, makeOffer, migrate, outsideTemp, priceNow, seasonOf, toSave, type SimState } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
/** Runs the game until the given hour of the day (and, optionally, of a later day). */
function until(t: T, hour: number, days = 0) {
  const target = (Math.floor(t.s.time / C.DAY) + days) * C.DAY + hour * 60;
  const end = target > t.s.time ? target : target + C.DAY;
  while (t.s.time < end) t.sim.step(Math.min(1, end - t.s.time));
}

describe('weather', () => {
  it('follows the seasons and the time of day', () => {
    const t = setup();
    const at = (day: number, hour: number) => { t.s.time = day * C.DAY + hour * 60; return outsideTemp(t.s); };
    expect(seasonOf(0)).toBe(0);
    expect(seasonOf(C.SEASON_DAYS * C.DAY)).toBe(1);
    expect(at(C.SEASON_DAYS, 15)).toBeGreaterThan(at(0, 15));
    expect(at(3 * C.SEASON_DAYS, 15)).toBeLessThan(at(0, 15));
    expect(at(0, 4)).toBeLessThan(at(0, 15));
    t.s.energy.heat = true;
    expect(at(C.SEASON_DAYS, 15)).toBeGreaterThan(30);
    expect(capFactor(at(C.SEASON_DAYS, 15))).toBeLessThan(1);
  });

  it('brings heat waves in summer that cost cooling capacity for a while', () => {
    const t = setup();
    t.server();
    t.s.time = C.SEASON_DAYS * C.DAY + 12 * 60;
    const inc = t.sim.spawnIncident('heat', undefined, 5)!;
    expect(inc).not.toBeNull();
    t.run(6);
    expect(t.s.energy.heat).toBe(true);
    expect(t.s.energy.out).toBeGreaterThan(30);
    t.run(inc.until - t.s.time + 1);
    expect(t.s.energy.heat).toBe(false);
    // Outside summer there are none.
    t.s.time = 0;
    expect(t.sim.spawnIncident('heat')).toBeNull();
  });
});

describe('electricity', () => {
  it('has a fixed price, a dynamic one, and a manager that takes the cheaper', () => {
    const t = setup();
    t.s.time = 3 * 60;
    expect(priceNow(t.s)).toBe(C.KWH);
    t.cmd({ c: 'tariff', tariff: 'dyn' });
    expect(priceNow(t.s)).toBeCloseTo(C.KWH * 0.55);
    t.s.time = 18 * 60;
    expect(dynMult(t.s.time)).toBe(1.6);
    expect(priceNow(t.s)).toBeCloseTo(C.KWH * 1.6);
    expect(t.cmd({ c: 'energy', what: 'manager' })).toBe(false);
    t.s.research.done.push('energy');
    expect(t.cmd({ c: 'energy', what: 'manager' })).toBe(true);
    expect(priceNow(t.s)).toBe(C.KWH);
    t.s.time = 3 * 60;
    expect(priceNow(t.s)).toBeCloseTo(C.KWH * 0.55);
  });

  it('uses the sun by day and a battery that charges at night and helps in the peak', () => {
    const t = setup({ capital: 100000 });
    t.s.research.done.push('energy');
    for (let i = 0; i < 4; i++) t.server({}, 'raid1', 'web', 1 + i);
    t.cmd({ c: 'energy', what: 'solar' });
    expect(t.s.power.hq.solar).toBe(1);
    t.s.energy.clouds = 1;
    until(t, 13);
    const p = t.s.power.hq;
    expect(p.sun).toBeGreaterThan(0);
    expect(p.grid2).toBeLessThan(p.load);
    until(t, 2);
    expect(p.sun).toBe(0);
    // The battery: full after a night on the dynamic tariff, emptier after the evening peak (without the sun filling it).
    p.solar = 0;
    t.cmd({ c: 'tariff', tariff: 'dyn' });
    t.cmd({ c: 'energy', what: 'battery' });
    until(t, 5, 1);
    const full = p.bat;
    expect(full).toBeGreaterThan(BATTERY_LEVELS[1].kwh * 0.5);
    until(t, 19);
    expect(p.bat).toBeLessThan(full);
    expect(SOLAR_LEVELS.length).toBeGreaterThan(1);
  });

  it('sells waste heat and gives a green label for an efficient day', () => {
    const t = setup({ capital: 100000 });
    t.s.research.done.push('energy');
    const id = t.server();
    t.contract(id);
    expect(t.cmd({ c: 'energy', what: 'heatSale' })).toBe(true);
    // Winter: cold outside, cheap cooling, heat in demand.
    t.s.time = 3 * C.SEASON_DAYS * C.DAY + 60;
    t.run(5);
    expect(t.s.energy.heatInc).toBeGreaterThan(0);
    until(t, 0, 1);
    expect(t.s.energy.pueDay).toBeGreaterThan(1);
    expect(t.s.energy.pueDay).toBeLessThanOrEqual(C.GREEN_PUE);
    expect(t.s.energy.green).toBe(true);
    const a = JSON.parse(JSON.stringify(t.s)) as SimState, b = JSON.parse(JSON.stringify(t.s)) as SimState;
    a.energy.green = false;
    expect(makeOffer(b, 'x').pay).toBe(Math.round(makeOffer(a, 'x').pay * C.GREEN_PAY));
  });

  it('keeps the old cost when nothing is changed', () => {
    const t = setup();
    t.server();
    t.run(5);
    expect(t.s.energy.price).toBe(C.KWH);
    expect(t.s.power.hq.grid2).toBe(t.s.power.hq.load);
  });
});

describe('saves', () => {
  it('upgrade from format 5 with a fixed tariff and no extras', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    save.v = 5;
    delete save.state.energy;
    for (const p of Object.values(save.state.power) as Record<string, unknown>[]) { delete p.solar; delete p.battery; delete p.bat; delete p.heatSale; }
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.energy.tariff).toBe('fix');
    expect(m.state.power.hq.solar).toBe(0);
    expect(m.state.hist).toEqual({ h: [], d: [] });
  });
});

describe('history', () => {
  it('keeps one sample per game hour (48) and one per day (30)', () => {
    const t = setup();
    const id = t.server();
    t.contract(id);
    t.run(3 * C.DAY, 1);
    expect(t.s.hist.h.length).toBe(48);
    const last = t.s.hist.h[t.s.hist.h.length - 1];
    expect(last.h).toBe(Math.floor(t.s.time / 60));
    expect(last.inc).toBeGreaterThan(0);
    expect(t.s.hist.d.length).toBe(3);
    const d = t.s.hist.d[2];
    expect(d.inc).toBeGreaterThan(0);
    expect(d.profit).toBe(d.inc - d.cost);
  });
});
