// More of the same (9.1): scenarios, megaprojects, daily tasks.
import { describe, expect, it } from 'vitest';
import { AIPARK_TRAIN, LONG_DAYS, MEGAS, SCENARIOS, SUPER_TRAIN, TECH_RES, dailyProgress, makeDaily, megaRes, megaTrain, scenarioProgress, type Contract } from '../src/index';
import { setup } from './helpers';

const contract = (id: string, over: Partial<Contract>) => ({ id, up: true, sla: 0.99, tier: 1, days: 2, req: { svc: 'web' }, ...over }) as unknown as Contract;

describe('more content (9.1)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'midsize' });
    for (let i = 0; i < 12; i++) t.s.contracts['k' + i] = contract('k' + i, { tier: i < 11 ? 2 : 1 });
    expect(scenarioProgress(t.s)!.cur).toBe(11);
    t.s.contracts.k11.tier = 3;
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'recordday' });
    t.s.ledger.inc = 16999.6;
    expect(scenarioProgress(t.s)!.done).toBe(false);
    t.s.ledger.inc = 17000;
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'longterm' });
    for (let i = 0; i < 9; i++) t.s.contracts['k' + i] = contract('k' + i, { days: i < 8 ? LONG_DAYS : LONG_DAYS - 1 });
    expect(scenarioProgress(t.s)!.cur).toBe(8);
    t.s.contracts.k8.days = LONG_DAYS + 2;
    expect(scenarioProgress(t.s)!.done).toBe(true);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(44);
  });

  it('the innovation centre speeds up research, the AI park training', () => {
    const t = setup();
    expect(megaRes(t.s)).toBe(1); expect(megaTrain(t.s)).toBe(1);
    t.s.mega.techcenter = { stage: 2, until: null };
    t.s.mega.aipark = { stage: 3, until: null };
    t.s.mega.super = { stage: 1, until: null };
    expect(megaTrain(t.s)).toBeCloseTo(1 + 3 * AIPARK_TRAIN + SUPER_TRAIN);
    expect(megaRes(t.s)).toBeGreaterThan(1 + 2 * TECH_RES);
    expect(MEGAS.length).toBeGreaterThanOrEqual(22);
  });

  it('daily tasks for more memory and more disks', () => {
    const t = setup({ capital: 500000 });
    // Six running servers, one per rack unit, each with 16 GB and two disks: 96 GB of memory and 12 disks.
    for (let i = 0; i < 6; i++) t.server({ ram: ['ram4_8', 'ram4_8'] }, 'raid1', 'web', 1 + i);
    expect(Object.values(t.s.servers).filter((v) => v.pw === 'on').length).toBe(6);
    const kinds = new Set<string>();
    for (let i = 0; i < 400; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('ram')).toBe(true);
    expect(kinds.has('disks')).toBe(true);
    const d = makeDaily(t.s, 0);
    expect(dailyProgress(t.s, d, { k: 'ram', need: 1, base: 0, done: false }).done).toBe(true);
    expect(dailyProgress(t.s, d, { k: 'disks', need: 10_000, base: 0, done: false }).done).toBe(false);
  });
});
