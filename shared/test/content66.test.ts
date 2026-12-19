// More of the same (6.6): scenarios, stories and challenges.
import { describe, expect, it } from 'vitest';
import { CHALLENGES, SCENARIOS, STORIES, chalProgress, makeOffer, scenarioProgress } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (6.6)', () => {
  it('the new scenarios count what they say', () => {
    for (const [id, svc] of [['backup', 'backup'], ['webhost', 'web']] as const) {
      const t = setup({ scenario: id });
      t.s.rep = 50;
      let n = 0;
      for (let i = 0; i < 200; i++) if (makeOffer(t.s, 'o' + i).req.svc === svc) n++;
      expect(n, id).toBeGreaterThan(200 * 0.35);
    }
    let t = setup({ scenario: 'reputation' });
    t.s.rep = 40;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    t = setup({ scenario: 'reviews' });
    t.s.stats.goodRev = 10;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    t = setup({ scenario: 'farm' });
    expect(t.s.money).toBe(250_000);
    t.server();
    expect(scenarioProgress(t.s)!.cur).toBe(1);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(20);
  });

  it('twenty stories with different customers', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(20);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { goodRev: 250, greenRun: 30 });
    t.s.money = 25_000_000;
    for (const id of ['goodrev250', 'greenmonth', 'money25m']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    t.server({ gpus: ['gpu16'], case: 'case2u', psu: 'psu550' });
    expect(chalProgress(t.s, ch('servers250')).cur).toBe(1);
    expect(chalProgress(t.s, ch('mega8')).cur).toBe(0);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(50);
  });
});
