import { describe, expect, it } from 'vitest';
import { C, PARTS, SAVE_VERSION, migrate, toSave } from '../src/index';
import { setup } from './helpers';

describe('automatic restocking', () => {
  it('orders what is missing and delivers it straight into the store', () => {
    const t = setup({ capital: 100_000 });
    t.s.inv.hdd2 = 1;
    expect(t.cmd({ c: 'restock', part: 'hdd2', min: 4 })).toBe(true);
    t.run(C.RESTOCK_EVERY + 2, 1);
    expect(Object.keys(t.s.orders)).toHaveLength(0);
    expect(t.cmd({ c: 'restock', on: true })).toBe(true);
    const money = t.s.money;
    t.run(2, 1);
    const orders = Object.values(t.s.orders);
    expect(orders).toHaveLength(1);
    expect(orders[0].auto).toBe(true);
    expect(orders[0].parts.hdd2).toBe(3);
    expect(money - t.s.money).toBeGreaterThanOrEqual(PARTS.hdd2.price * 3 * 0.8);
    // While it is on the way, nothing more is ordered.
    t.run(C.RESTOCK_EVERY, 1);
    expect(Object.values(t.s.orders).length).toBeLessThanOrEqual(1);
    t.run(C.DELIVERY + 5, 1);
    expect(t.s.inv.hdd2).toBe(4);
    expect(Object.values(t.s.items).some((it) => it.kind === 'crate')).toBe(false);
    expect(t.toasts()).toContain('t.restocked');
  });

  it('keeps money in reserve and only takes spare parts', () => {
    const t = setup({ capital: 100_000 });
    expect(t.cmd({ c: 'restock', part: 'cpu_v4', min: 2 })).toBe(false);
    t.cmd({ c: 'restock', part: 'gpu16', min: 5, on: true });
    t.s.research.done.push('gpu');
    t.s.money = C.RESTOCK_RESERVE + 100;
    t.run(2, 1);
    expect(Object.keys(t.s.orders)).toHaveLength(0);
    expect(t.toasts()).toContain('t.restockMoney');
  });

  it('a version 20 save gets restocking off', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 20;
    delete save.state.restock;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.restock).toEqual({ on: false, min: {} });
  });
});
