import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, migrate, toSave } from '../src/index';
import { setup } from './helpers';

function ended(worst: number, opts: { lost?: boolean } = {}) {
  const t = setup({ capital: 100_000 });
  const id = t.server();
  const cid = t.contract(id, { days: 1 });
  const c = t.s.contracts[cid];
  if (opts.lost) { c.grace = 0; c.D = 1e6; t.run(1, 1); }
  else { c.worst = worst; c.end = t.s.time + 2; t.run(3, 1); }
  return t;
}

describe('customer reviews', () => {
  it('stars follow how much downtime the customer saw', () => {
    expect(ended(0).s.reviews[0].stars).toBe(5);
    expect(ended(0.4).s.reviews[0].stars).toBe(4);
    expect(ended(0.8).s.reviews[0].stars).toBe(3);
    expect(ended(0, { lost: true }).s.reviews[0].stars).toBe(1);
  });

  it('good reviews bring a little reputation and are counted', () => {
    const t = setup({ capital: 100_000 });
    const id = t.server();
    t.s.rep = 30;
    t.contract(id, { days: 1 });
    const c = Object.values(t.s.contracts)[0];
    c.end = t.s.time + 2;
    const rep = t.s.rep;
    t.run(3, 1);
    // The completion itself brings 1 + 0.4 per tier; the five stars one more.
    expect(t.s.rep - rep).toBeGreaterThan(1 + 0.4 + 0.9);
    expect(t.s.revN).toBe(1);
    expect(t.s.revSum).toBe(5);
    expect(t.s.reviews[0].cust).toBe('Test AG');
  });

  it('every tenth review reports the average; only the latest are kept', () => {
    const t = setup({ capital: 500_000 });
    const id = t.server();
    for (let i = 0; i < 22; i++) {
      t.contract(id, { days: 1 });
      const c = Object.values(t.s.contracts).at(-1)!;
      c.end = t.s.time + 1;
      t.run(2, 1);
    }
    expect(t.s.revN).toBe(22);
    expect(t.s.reviews.length).toBeLessThanOrEqual(20);
    expect(t.toasts().filter((k) => k === 't.revAvg')).toHaveLength(2);
    expect(C.DAY).toBeGreaterThan(0);
  });

  it('a version 27 save starts without reviews', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 27;
    delete save.state.reviews; delete save.state.revN; delete save.state.revSum;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.reviews).toEqual([]);
    expect(m.state.revN).toBe(0);
  });
});
