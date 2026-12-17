import { describe, expect, it } from 'vitest';
import { MEGAS, MEGA_BY_ID, SAVE_VERSION, UPLINK_LEVELS, megaStage, migrate, plantPower, toSave, uplinkMbps } from '../src/index';
import { setup } from './helpers';

const build = (t: ReturnType<typeof setup>, id: string) => {
  const d = MEGA_BY_ID[id], st = megaStage(t.s, id as never);
  expect(t.cmd({ c: 'mega', id })).toBe(true);
  t.run(d.hours[st] * 60 + 2, 2);
};

describe('megaprojects', () => {
  it('are built in three paid stages, one at a time', () => {
    const t = setup({ capital: 5_000_000 });
    const d = MEGAS[0];
    const money = t.s.money;
    expect(t.cmd({ c: 'mega', id: d.id })).toBe(true);
    expect(money - t.s.money).toBe(d.cost[0]);
    expect(t.cmd({ c: 'mega', id: d.id })).toBe(false);
    t.run(d.hours[0] * 60 + 2, 2);
    expect(megaStage(t.s, d.id)).toBe(1);
    expect(t.toasts()).toContain('t.megaStage');
    build(t, d.id); build(t, d.id);
    expect(megaStage(t.s, d.id)).toBe(3);
    expect(t.toasts()).toContain('t.megaDone');
    expect(t.cmd({ c: 'mega', id: d.id })).toBe(false);
    expect(t.events.filter((e) => e.e === 'mega')).toHaveLength(3);
  });

  it('need the money, a late career stage, and are not part of scenarios', () => {
    const poor = setup({ capital: 1000 });
    expect(poor.cmd({ c: 'mega', id: 'cable' })).toBe(false);
    const early = setup({ mode: 'career', capital: 5_000_000 });
    expect(early.cmd({ c: 'mega', id: 'cable' })).toBe(false);
    early.s.stage = 14;
    expect(early.cmd({ c: 'mega', id: 'cable' })).toBe(true);
    const sc = setup({ scenario: 'cities' });
    sc.s.money = 5_000_000;
    expect(sc.cmd({ c: 'mega', id: 'cable' })).toBe(false);
  });

  it('every stage brings a part of the bonus', () => {
    const t = setup({ capital: 20_000_000 });
    const up = UPLINK_LEVELS[t.s.infra.uplink].mbps;
    build(t, 'cable');
    expect(uplinkMbps(t.s)).toBeCloseTo(up * 1.15);
    const plant = plantPower(t.s);
    build(t, 'fusion');
    expect(plantPower(t.s) - plant).toBeCloseTo(2_000_000, -3);
    const before = t.s.money;
    build(t, 'satellite');
    const rate = t.s.rate;
    expect(rate).toBeGreaterThanOrEqual(1500);
    t.run(60, 1);
    expect(t.s.money - before).toBeGreaterThan(-MEGA_BY_ID.satellite.cost[0]);
  });

  it('the supercomputer speeds up research', () => {
    const fast = setup({ capital: 20_000_000 });
    build(fast, 'super');
    const slow = setup({ capital: 20_000_000 });
    for (const t of [fast, slow]) { t.cmd({ c: 'research', id: 'cpu12' }); t.run(30, 1); }
    expect(fast.s.research.cur!.left).toBeLessThan(slow.s.research.cur!.left);
  });

  it('a version 24 save gets no projects', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 24;
    delete save.state.mega;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.mega).toEqual({});
  });
});
