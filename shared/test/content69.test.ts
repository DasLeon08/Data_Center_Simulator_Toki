// More of the same (6.9): scenarios and challenges.
import { describe, expect, it } from 'vitest';
import { CHALLENGES, SCENARIOS, chalProgress, scenarioProgress } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (6.9)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'research' });
    expect(scenarioProgress(t.s)!.cur).toBe(0);
    t.s.research.done.push('ram32', 'cpu12');
    expect(scenarioProgress(t.s)!.cur).toBe(2);
    t = setup({ scenario: 'bigcust' });
    expect(scenarioProgress(t.s)!.cur).toBe(0);
    t = setup({ scenario: 'mixed' });
    t.server();
    expect(scenarioProgress(t.s)!.cur).toBeLessThanOrEqual(1);
    t = setup({ scenario: 'bigrate' });
    t.s.rate = 1500;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(25);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 25, rushes: 30, tenders: 30, qjobs: 60, jobs: 100 });
    t.s.money = 100_000_000;
    for (const id of ['stories25', 'rush30', 'tenders30', 'quantum60', 'jobs100', 'money100m']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(chalProgress(t.s, ch('sites11')).cur).toBe(1);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(60);
  });
});
