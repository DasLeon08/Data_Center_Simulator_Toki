// Quantum and training jobs come often enough to keep the machines busy (8.0).
import { describe, expect, it } from 'vitest';
import { C, RESEARCH } from '../src/index';
import { setup } from './helpers';

describe('job supply', () => {
  it('a second quantum computer gets work of its own', () => {
    const run = (n: number) => {
      const t = setup({ capital: 5_000_000, seed: 5 });
      t.s.research.done = RESEARCH.map((r) => r.id);
      for (const r of ['roomA', 'roomB']) { t.s.rooms[r].owned = true; t.s.rooms[r].cool = 3; }
      t.s.power.hq.ups = 3;
      for (let i = 0; i < n; i++) expect(t.cmd({ c: 'buyQpu', room: i ? 'roomB' : 'roomA', slot: 0 })).toBe(true);
      for (let m = 0; m < 4 * C.DAY; m++) { for (const o of [...t.s.quantum.offers]) t.cmd({ c: 'qAccept', id: o.id }); t.sim.step(1); }
      return t.s.stats.qjobs;
    };
    const one = run(1), two = run(2);
    expect(one).toBeGreaterThan(10);
    expect(two).toBeGreaterThan(one * 1.6);
  });

  it("a training server gets customers' jobs several times a day", () => {
    const t = setup({ capital: 5_000_000, seed: 5 });
    t.s.research.done = RESEARCH.map((r) => r.id);
    t.s.rooms.closet.cool = 2;
    t.server({ case: 'case4u', mb: 'mb_g4', cpus: ['cpu_a16'], ram: ['ram5_32'], psu: 'psu2400', gpus: ['gpu48', 'gpu48', 'gpu48', 'gpu48'] }, 'raid1', 'train', 1);
    for (let m = 0; m < 4 * C.DAY; m++) { for (const o of [...t.s.ai.offers]) t.cmd({ c: 'trainJob', id: o.id, accept: true }); t.sim.step(1); }
    expect(t.s.stats.jobs).toBeGreaterThanOrEqual(5);
  });
});
