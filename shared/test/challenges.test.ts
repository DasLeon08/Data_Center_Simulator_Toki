import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, SAVE_VERSION, chalProgress, challengesOpen, migrate, toSave } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('challenges', () => {
  it('open in endless mode and in the career from stage 12', () => {
    expect(challengesOpen(setup().s)).toBe(true);
    const t = setup({ mode: 'career' });
    expect(challengesOpen(t.s)).toBe(false);
    t.s.stage = C.CHAL_STAGE;
    expect(challengesOpen(t.s)).toBe(true);
    expect(challengesOpen(setup({ mode: 'tutorial' }).s)).toBe(false);
  });

  it('pay their reward once, with a message', () => {
    const t = setup();
    t.s.money = 10_001_000;
    t.run(2);
    expect(t.s.chal).toContain('money10m');
    expect(t.s.money).toBeGreaterThanOrEqual(10_000_000 + ch('money10m').reward - 1000);
    expect(t.toasts()).toContain('t.chalDone');
    const after = t.s.money;
    t.run(5);
    expect(t.s.chal.filter((x) => x === 'money10m')).toHaveLength(1);
    expect(t.s.money).toBeLessThan(after + 1000);
  });

  it('do not count in the career before stage 12', () => {
    const t = setup({ mode: 'career' });
    t.s.money = 10_001_000;
    t.run(2);
    expect(t.s.chal).toEqual([]);
  });

  it('count green days in a row and reset the streak on a bad day', () => {
    const t = setup();
    const e = t.s.energy;
    // Seven days with a low PUE.
    for (let d = 0; d < 7; d++) { e.it = 100; e.cool = 10; (t.sim as any).endEnergyDay(); }
    expect(t.s.stats.greenRun).toBe(7);
    expect(chalProgress(t.s, ch('greenweek')).done).toBe(true);
    e.it = 100; e.cool = 80; (t.sim as any).endEnergyDay();
    expect(t.s.stats.greenRun).toBe(0);
  });

  it('a version 7 save gets the counters and an empty challenge list', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 7;
    delete save.state.chal;
    for (const k of ['tenders', 'rushes', 'jobs', 'rswaps', 'greenRun']) delete save.state.stats[k];
    for (const r of Object.values(save.state.racks) as any[]) delete r.liq;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.chal).toEqual([]);
    expect(m.state.stats.greenRun).toBe(0);
    expect(m.state.racks['closet:0'].liq).toBe(0);
  });
});
