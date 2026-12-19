// More of the same (8.8): scenarios, megaprojects, daily tasks, texts.
import { describe, expect, it } from 'vitest';
import { ARENA_PAY, C, MEGAS, RADIO_UP, REVIEW_LINES, RIVAL_NAMES, SCENARIOS, UPLINK_LEVELS, cheapestUpgrade, dailyProgress, makeDaily, megaPay, scenarioProgress, uplinkMbps } from '../src/index';
import { setup } from './helpers';

describe('more content (8.8)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'disks', capital: 100000 });
    const id = t.server();
    const n = t.s.servers[id].disks.length;
    expect(n).toBeGreaterThan(0);
    expect(scenarioProgress(t.s)!.cur).toBe(n);
    t.s.servers[id].pw = 'off';
    expect(scenarioProgress(t.s)!.cur).toBe(0);

    t = setup({ scenario: 'deliver' });
    t.s.stats.done = 10;
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'memory', capital: 100000 });
    const m = t.server();
    expect(scenarioProgress(t.s)!.cur).toBeGreaterThan(0);
    t.s.servers[m].pw = 'off';
    expect(scenarioProgress(t.s)!.cur).toBe(0);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(41);
  });

  it('the radio link adds uplink, the arena money every hour', () => {
    const t = setup();
    const base = UPLINK_LEVELS[t.s.infra.uplink].mbps;
    t.s.mega.radiolink = { stage: 2, until: null };
    t.s.mega.arena = { stage: 3, until: null };
    expect(uplinkMbps(t.s)).toBeCloseTo(base * (1 + 2 * RADIO_UP));
    expect(megaPay(t.s)).toBe(3 * ARENA_PAY);
    expect(MEGAS.length).toBeGreaterThanOrEqual(20);
  });

  it('daily tasks for more cores and for one infrastructure step', () => {
    const t = setup({ capital: 500000 });
    for (let i = 0; i < 4; i++) t.server();
    const kinds = new Set<string>();
    for (let i = 0; i < 300; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('cores')).toBe(true);
    expect(kinds.has('upgrade')).toBe(true);
    const d = makeDaily(t.s, 0);
    // The cheapest step really can be bought: buying it counts.
    expect(cheapestUpgrade(t.s)).not.toBeNull();
    const task = { k: 'upgrade' as const, need: 1, base: t.s.stats.upgrades ?? 0, done: false };
    expect(t.cmd({ c: 'upgrade', what: 'uplink' })).toBe(true);
    expect(dailyProgress(t.s, d, task).done).toBe(true);
    // Without money, no upgrade task.
    t.s.money = 10;
    for (let i = 0; i < 100; i++) expect(makeDaily(t.s, 0).tasks.some((x) => x.k === 'upgrade')).toBe(false);
  });

  it('more review lines and rival names', () => {
    expect(REVIEW_LINES).toBe(12);
    expect(RIVAL_NAMES.length).toBe(16);
    expect(new Set(RIVAL_NAMES).size).toBe(16);
    expect(C.DAY).toBe(1440);
  });
});
