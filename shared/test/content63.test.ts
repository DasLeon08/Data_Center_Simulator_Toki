// More of the same (6.3): scenarios, stories and challenges.
import { describe, expect, it } from 'vitest';
import { CHALLENGES, SCENARIOS, SCENARIO_BY_ID, STORIES, chalProgress, makeOffer, scenarioProgress } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (6.3)', () => {
  it('the new scenarios bring their own customers and count them', () => {
    for (const id of ['stream', 'mail', 'game', 'db']) {
      const t = setup({ scenario: id });
      t.s.rep = 50;
      let n = 0;
      for (let i = 0; i < 200; i++) if (makeOffer(t.s, 'o' + i).req.svc === id) n++;
      expect(n, id).toBeGreaterThan(200 * 0.35);
      expect(SCENARIO_BY_ID[id].focus).toBe(id);
      expect(scenarioProgress(t.s)!.cur).toBe(0);
    }
    const t = setup({ scenario: 'revenue' });
    expect(t.s.money).toBe(150_000);
    t.s.stats.earned = 100_000;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(15);
  });

  it('fifteen stories, each with its own customer', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(15);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
    for (const d of STORIES) expect(d.chapters.length, d.id).toBeGreaterThanOrEqual(3);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 15, goodRev: 100, rushes: 15, tenders: 15, dailies: 30, qjobs: 25, jobs: 40, rswaps: 250 });
    t.s.subs = [{ name: 'A', pay: 1 }, { name: 'B', pay: 1 }];
    for (const id of ['stories15', 'goodrev100', 'rush15', 'tenders15', 'daily30', 'quantum25', 'jobs40', 'robot250', 'takeover2']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(chalProgress(t.s, ch('streams20')).cur).toBe(0);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(40);
  });
});
