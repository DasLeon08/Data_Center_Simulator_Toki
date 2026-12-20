// More of the same (9.9): scenarios, megaprojects, daily tasks.
import { describe, expect, it } from 'vitest';
import { BATTPARK_KWH, CHIP_TRAIN, MEGAS, SCENARIOS, dailyProgress, makeDaily, megaTrain, priceNow, scenarioProgress, type Contract } from '../src/index';
import { setup } from './helpers';

const cust = (id: string, svc: string, sla = 0.99) => ({ id, up: true, tier: 1, sla, req: { svc } }) as unknown as Contract;

describe('more content (9.9)', () => {
  it('the new scenarios count the smaller of two services', () => {
    let t = setup({ scenario: 'webshop' });
    for (let i = 0; i < 9; i++) t.s.contracts['w' + i] = cust('w' + i, 'web');
    for (let i = 0; i < 4; i++) t.s.contracts['d' + i] = cust('d' + i, 'db');
    expect(scenarioProgress(t.s)!.cur).toBe(4);
    t.s.contracts.d4 = cust('d4', 'db');
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'archives' });
    for (let i = 0; i < 6; i++) t.s.contracts['s' + i] = cust('s' + i, 'storage');
    expect(scenarioProgress(t.s)!.cur).toBe(0);
    for (let i = 0; i < 6; i++) t.s.contracts['b' + i] = cust('b' + i, 'backup');
    expect(scenarioProgress(t.s)!.done).toBe(true);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(52);
  });

  it('the chip factory speeds up training, the battery park makes power cheaper', () => {
    const t = setup();
    const kwh = priceNow(t.s), train = megaTrain(t.s);
    t.s.mega.chipfab = { stage: 2, until: null };
    t.s.mega.batterypark = { stage: 3, until: null };
    expect(megaTrain(t.s) - train).toBeCloseTo(2 * CHIP_TRAIN);
    expect(priceNow(t.s)).toBeCloseTo(kwh * (1 - 3 * BATTPARK_KWH));
    expect(MEGAS.length).toBeGreaterThanOrEqual(30);
  });

  it('daily tasks for one more strict-SLA customer and for two more flash drives', () => {
    const t = setup({ capital: 500000 });
    for (let i = 0; i < 4; i++) t.server({}, 'raid1', 'web', 1 + i);
    let kinds = new Set<string>();
    for (let i = 0; i < 300; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    // Hard disks only, no strict customers yet: neither task.
    expect(kinds.has('sla')).toBe(false);
    expect(kinds.has('flash')).toBe(false);
    t.s.research.done.push('ssd');
    t.server({ disks: ['ssd2', 'ssd2'] }, 'raid1', 'db', 9);
    // Added after building: the helper runs the game for a while, which would end this bare test contract.
    t.s.contracts.a = cust('a', 'web', 0.999);
    kinds = new Set<string>();
    for (let i = 0; i < 400; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('sla')).toBe(true);
    expect(kinds.has('flash')).toBe(true);

    const d = makeDaily(t.s, 0);
    const sla = { k: 'sla' as const, need: 2, base: 0, done: false };
    expect(dailyProgress(t.s, d, sla).cur).toBe(1);
    t.s.contracts.b = cust('b', 'db', 0.9999);
    expect(dailyProgress(t.s, d, sla).done).toBe(true);
    const flash = { k: 'flash' as const, need: 4, base: 0, done: false };
    expect(dailyProgress(t.s, d, flash).cur).toBe(2);
    t.server({ disks: ['ssd2', 'ssd2'] }, 'raid1', 'db', 11);
    expect(dailyProgress(t.s, d, flash).done).toBe(true);
  });
});
