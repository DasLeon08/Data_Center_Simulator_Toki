// More of the same (7.3): scenarios, challenges, megaprojects.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, MEGAS, MUSEUM_PAY, SCENARIOS, SOLARPARK_W, chalProgress, fusionW, megaPay, scenarioProgress, seasonOf } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (7.3)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'winter' });
    expect(seasonOf(t.s.time)).toBe(3);
    t.s.rate = 800;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    t = setup({ scenario: 'regulars' });
    t.s.stats.chapters = 3;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    t = setup({ scenario: 'dailies' });
    t.s.stats.dailies = 3;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    t = setup({ scenario: 'budget' });
    expect(t.s.money).toBe(6000);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(30);
    expect(C.DAY).toBe(1440);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 30, rushes: 50, decided: 50, chapters: 100, goodRev: 500, dailies: 60 });
    for (const id of ['stories30', 'rush50', 'decided50', 'chapters100', 'goodrev500', 'daily60']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(chalProgress(t.s, ch('sites13')).cur).toBe(1);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(70);
  });

  it('the solar park brings green power, the museum money every hour', () => {
    const t = setup();
    t.s.mega.solarpark = { stage: 2, until: null };
    t.s.mega.museum = { stage: 3, until: null };
    expect(fusionW(t.s)).toBe(2 * SOLARPARK_W);
    expect(megaPay(t.s)).toBe(3 * MUSEUM_PAY);
    expect(MEGAS.length).toBeGreaterThanOrEqual(14);
  });
});
