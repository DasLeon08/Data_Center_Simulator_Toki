// More of the same (9.7): scenarios, megaprojects, daily tasks.
import { describe, expect, it } from 'vitest';
import { BIOGAS_W, C, HOSPITAL_PAY, MEGAS, SCENARIOS, dailyProgress, fusionW, makeDaily, megaPay, scenarioProgress, type Contract } from '../src/index';
import { setup } from './helpers';

const cust = (id: string, svc: string, up = true) => ({ id, up, tier: 1, req: { svc } }) as unknown as Contract;

describe('more content (9.7)', () => {
  it('the new scenarios count the smaller of two services', () => {
    let t = setup({ scenario: 'smallbiz' });
    for (let i = 0; i < 7; i++) t.s.contracts['w' + i] = cust('w' + i, 'web');
    for (let i = 0; i < 5; i++) t.s.contracts['m' + i] = cust('m' + i, 'mail', i < 4);
    expect(scenarioProgress(t.s)!.cur).toBe(4);
    for (let i = 5; i < 8; i++) t.s.contracts['m' + i] = cust('m' + i, 'mail');
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'datasafe' });
    for (let i = 0; i < 5; i++) t.s.contracts['d' + i] = cust('d' + i, 'db');
    expect(scenarioProgress(t.s)!.cur).toBe(0);
    for (let i = 0; i < 5; i++) t.s.contracts['b' + i] = cust('b' + i, 'backup');
    expect(scenarioProgress(t.s)!.done).toBe(true);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(50);
  });

  it('the hospital pays every hour, the biogas plant makes green power', () => {
    const t = setup();
    const w = fusionW(t.s), pay = megaPay(t.s);
    t.s.mega.hospital = { stage: 2, until: null };
    t.s.mega.biogas = { stage: 3, until: null };
    expect(megaPay(t.s) - pay).toBe(2 * HOSPITAL_PAY);
    expect(fusionW(t.s) - w).toBe(3 * BIOGAS_W);
    expect(MEGAS.length).toBeGreaterThanOrEqual(28);
  });

  it('daily tasks for one more service at once and for a new rack', () => {
    const t = setup({ capital: 500000 });
    for (let i = 0; i < 4; i++) t.server({}, 'raid1', 'web', 1 + i);
    t.s.contracts.a = cust('a', 'web'); t.s.contracts.b = cust('b', 'mail');
    t.s.offers.o1 = { id: 'o1', exp: t.s.time + 600, req: { svc: 'db' } } as never;
    // The closet holds two racks: once both stand, there is no place for a new one.
    const slots = Object.values(t.s.racks).filter((r) => r.room === 'closet').map((r) => r.slot);
    for (const i of [0, 1]) if (!slots.includes(i)) expect(t.cmd({ c: 'buyRack', room: 'closet', slot: i })).toBe(true);
    for (let i = 0; i < 100; i++) expect(makeDaily(t.s, 0).tasks.some((x) => x.k === 'rack')).toBe(false);
    t.s.rooms.roomA.owned = true;
    const kinds = new Set<string>();
    for (let i = 0; i < 400; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('mix')).toBe(true);
    expect(kinds.has('rack')).toBe(true);

    const d = makeDaily(t.s, 0);
    const mix = { k: 'mix' as const, need: 3, base: 0, done: false };
    expect(dailyProgress(t.s, d, mix).done).toBe(false);
    t.s.contracts.c = cust('c', 'db');
    expect(dailyProgress(t.s, d, mix).done).toBe(true);

    const rack = { k: 'rack' as const, need: 1, base: Object.keys(t.s.racks).length, done: false };
    expect(dailyProgress(t.s, d, rack).done).toBe(false);
    expect(t.cmd({ c: 'buyRack', room: 'roomA', slot: 0 })).toBe(true);
    expect(dailyProgress(t.s, d, rack).done).toBe(true);
    // Too little money: no rack task.
    t.s.money = C.RACK_PRICE;
    for (let i = 0; i < 100; i++) expect(makeDaily(t.s, 0).tasks.some((x) => x.k === 'rack')).toBe(false);
  });
});
