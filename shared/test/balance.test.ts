// Balancing rules that are not covered by the career run.
import { describe, expect, it } from 'vitest';
import { STAGES } from '../src/index';
import { setup } from './helpers';

function lose(diff: number): number {
  const t = setup({ diff });
  const id = t.server();
  const cid = t.contract(id);
  const c = t.s.contracts[cid];
  t.s.rep = 40;
  c.grace = 0;
  c.D = 1e6;
  t.run(1, 1);
  expect(t.s.contracts[cid]).toBeUndefined();
  return 40 - t.s.rep;
}

describe('balancing', () => {
  it('customers forgive more on the easy difficulty', () => {
    const normal = lose(2), easy = lose(1);
    expect(normal).toBeGreaterThan(4);
    expect(easy).toBeCloseTo(normal / 2, 0);
  });

  it('the career asks for at most three clean days in a row', () => {
    for (const st of STAGES) for (const g of st.goals) if (g.k === 'clean') expect(g.days).toBeLessThanOrEqual(3);
  });
});
