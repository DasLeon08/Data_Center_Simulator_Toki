// Customers on their way out (9.9.1): the warning says when they leave, and several leaving one after another cost
// less reputation each.
import { describe, expect, it } from 'vitest';
import { LOSS_RUN, lossIn, lossLimit, repLoss } from '../src/index';
import { setup } from './helpers';

describe('customers about to leave', () => {
  it('know how long they still wait, and stop counting down once served again', () => {
    const t = setup();
    const id = t.server();
    const cid = t.contract(id, { sla: 0.999, pay: 100 });
    t.s.contracts[cid].grace = 0;
    t.run(5);
    expect(lossIn(t.s.contracts[cid])).toBeNull();
    t.cmd({ c: 'power', server: id, on: false });
    t.run(20);
    const c = t.s.contracts[cid];
    expect(c.drain).toBe(1);
    // Fully down: the account grows a minute per minute, so the wait is what is left up to the limit.
    expect(lossIn(c)).toBeCloseTo(lossLimit(0.999) - c.D, 5);
    const before = lossIn(c)!;
    t.run(10);
    expect(lossIn(t.s.contracts[cid])!).toBeCloseTo(before - 10, 0);
    t.cmd({ c: 'power', server: id, on: true });
    t.run(30);
    expect(t.s.contracts[cid].drain).toBe(0);
    expect(lossIn(t.s.contracts[cid])).toBeNull();
    expect(t.s.contracts[cid]).toBeTruthy();
  });

  it('several leaving after one incident cost less reputation each', () => {
    const t = setup();
    const id = t.server({ ram: ['ram4_8', 'ram4_8'] });
    const ids = [0, 1, 2].map(() => t.contract(id, { sla: 0.99, pay: 50 }));
    for (const cid of ids) { const c = t.s.contracts[cid]; c.grace = 0; c.D = lossLimit(0.99) - 1; }
    t.s.rep = 60;
    t.cmd({ c: 'power', server: id, on: false });
    t.run(3);
    for (const cid of ids) expect(t.s.contracts[cid]).toBeUndefined();
    // 5 + 5/2 + 5/3 instead of 3 × 5 (tier 1 costs 4 + 1); the breaches on the way cost 2 each.
    const per = 5 * repLoss(t.s);
    expect(60 - t.s.rep).toBeCloseTo(per * (1 + 1 / 2 + 1 / 3) + 3 * 2 * repLoss(t.s), 0);
    expect(t.s.stats.lostRun).toBe(3);
    // After a quiet hour the next one counts in full again.
    const cid = t.contract(id, { sla: 0.99, pay: 50 });
    t.cmd({ c: 'power', server: id, on: true });
    t.run(LOSS_RUN + 5);
    t.s.contracts[cid].D = lossLimit(0.99) - 0.5;
    t.s.contracts[cid].grace = 0;
    t.cmd({ c: 'power', server: id, on: false });
    const rep = t.s.rep;
    t.run(3);
    expect(t.s.contracts[cid]).toBeUndefined();
    expect(t.s.stats.lostRun).toBe(1);
    expect(rep - t.s.rep).toBeCloseTo(per + 2 * repLoss(t.s), 0);
  });
});
