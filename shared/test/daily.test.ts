import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, dailyProgress, makeDaily, migrate, spotOffer, toSave } from '../src/index';
import { setup } from './helpers';

describe('daily tasks', () => {
  it('three tasks every game day, new ones at midnight', () => {
    const t = setup();
    t.run(1);
    const d = t.s.daily!;
    expect(d.tasks).toHaveLength(3);
    expect(new Set(d.tasks.map((x) => x.k)).size).toBe(3);
    t.s.time = (d.day + 1) * C.DAY - 0.5;
    t.run(1);
    expect(t.s.daily!.day).toBe(d.day + 1);
  });

  it('pay a reward for each and a bonus for all three, outside the daily profit', () => {
    const t = setup();
    t.run(1);
    const d = t.s.daily!;
    // Make every task finished by its counter or value.
    d.tasks = [{ k: 'build', need: 1, base: t.s.stats.built, done: false }, { k: 'accept', need: 1, base: t.s.stats.accepted, done: false }, { k: 'sell', need: 1, base: t.s.stats.sold, done: false }];
    const money = t.s.money, inc = t.s.ledger.inc;
    t.s.stats.built++; t.s.stats.accepted++; t.s.stats.sold++;
    t.run(1);
    expect(d.tasks.every((x) => x.done)).toBe(true);
    expect(d.all).toBe(true);
    expect(t.s.money).toBeGreaterThanOrEqual(money + 4 * d.reward - 50);
    expect(t.s.ledger.inc - inc).toBeLessThan(50);
    expect(t.s.stats.dailies).toBe(1);
    expect(t.toasts()).toContain('t.dailyAll');
  });

  it('a clean day is decided at midnight', () => {
    const t = setup();
    t.run(1);
    const d = t.s.daily!;
    d.tasks = [{ k: 'clean', need: 1, base: 0, done: false }];
    expect(dailyProgress(t.s, d, d.tasks[0]).done).toBe(false);
    t.s.time = (d.day + 1) * C.DAY - 0.5;
    t.run(1);
    expect(d.tasks[0].done).toBe(true);
  });

  it('only offers what this data center can do', () => {
    const t = setup();
    for (let i = 0; i < 30; i++) {
      const d = makeDaily(t.s, i);
      expect(d.tasks.some((x) => x.k === 'ai' || x.k === 'clean' || x.k === 'swap')).toBe(false);
    }
  });

  it('come in the career from stage 2', () => {
    const t = setup({ mode: 'career' });
    t.run(2);
    expect(t.s.daily).toBeNull();
    t.s.stage = 2;
    t.run(2);
    expect(t.s.daily).toBeTruthy();
  });
});

describe('spot market', () => {
  it('rents out idle cores of a running server when it is switched on', () => {
    const t = setup();
    const sv = t.server({ cpus: ['cpu_v8'] }, 'raid1', 'web');
    t.run(2);
    expect(t.s.spot.inc).toBe(0);
    expect(t.cmd({ c: 'spot', on: true })).toBe(true);
    t.run(3);
    expect(t.s.spot.cores).toBeGreaterThan(0);
    expect(t.s.spot.inc).toBeGreaterThan(0);
    expect(t.s.spot.total).toBeGreaterThan(0);
    // A contract on the server takes its cores first.
    t.contract(sv, { traffic: 5 });
    t.run(3);
    const free = t.s.spot.cores;
    expect(free).toBeLessThan(8);
  });

  it('does not rent out when the electricity costs more than it brings', () => {
    const t = setup();
    const sv = t.server({}, 'raid1', 'web');
    t.s.spot.mult = 0.3;
    t.s.energy.price = 50;
    const o = spotOffer(t.s, t.s.servers[sv], [], 1);
    expect(o.inc).toBeLessThan(o.cost);
  });

  it('is closed in the career before stage 6', () => {
    const t = setup({ mode: 'career' });
    expect(t.cmd({ c: 'spot', on: true })).toBe(false);
    t.s.stage = C.SPOT_STAGE;
    expect(t.cmd({ c: 'spot', on: true })).toBe(true);
  });

  it('a version 10 save gets the new state', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 10;
    delete save.state.daily; delete save.state.spot;
    for (const k of ['accepted', 'sold', 'dailies']) delete save.state.stats[k];
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.spot.on).toBe(false);
    expect(m.state.stats.dailies).toBe(0);
  });
});
