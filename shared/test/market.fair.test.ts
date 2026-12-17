import { describe, expect, it } from 'vitest';
import { C, PARTS, SAVE_VERSION, fairNow, migrate, partPrice, toSave } from '../src/index';
import { setup } from './helpers';

describe('hardware fair', () => {
  it('is announced a day ahead and makes the shop cheaper for a few hours', () => {
    const t = setup();
    t.s.nextFair = t.s.time + 1;
    t.run(2);
    const f = t.s.fair!;
    expect(f).toBeTruthy();
    // The kind on special offer is drawn at random; this test uses disks.
    f.kind = 'disk';
    expect(t.toasts()).toContain('t.fairAnnounced');
    expect(f.at - t.s.time).toBeGreaterThan(C.DAY - 10);
    expect(fairNow(t.s)).toBeNull();
    expect(partPrice(t.s, 'hdd2')).toBe(PARTS.hdd2.price);
    t.s.time = f.at;
    t.run(1);
    expect(fairNow(t.s)).toBeTruthy();
    expect(t.toasts()).toContain('t.fairStart');
    const kindPart = Object.values(PARTS).find((p) => p.kind === f.kind && !p.research)!;
    const other = Object.values(PARTS).find((p) => p.kind !== f.kind && !p.research)!;
    expect(partPrice(t.s, kindPart.id)).toBe(Math.round(kindPart.price * (1 - C.FAIR_OFF_KIND)));
    expect(partPrice(t.s, other.id)).toBe(Math.round(other.price * (1 - C.FAIR_OFF)));
    // An order pays the fair price.
    const before = t.s.money;
    expect(t.cmd({ c: 'order', parts: { [other.id]: 2 }, express: false })).toBe(true);
    expect(before - t.s.money).toBe(partPrice(t.s, other.id) * 2 + C.SHIPPING);
    t.s.time = f.until;
    t.run(1);
    expect(t.s.fair).toBeNull();
    expect(t.s.nextFair).toBeGreaterThan(t.s.time + 4 * C.DAY);
  });

  it('comes in the career only from stage 4', () => {
    const t = setup({ mode: 'career' });
    t.s.nextFair = t.s.time;
    t.run(2);
    expect(t.s.fair).toBeNull();
    t.s.stage = C.FAIR_STAGE;
    t.run(2);
    expect(t.s.fair).toBeTruthy();
  });
});

describe('used market', () => {
  it('sells a listed part after a few hours for more than the bench', () => {
    const t = setup();
    t.s.inv.gpu16 = 2;
    expect(t.cmd({ c: 'list', part: 'gpu16', n: 1 })).toBe(true);
    expect(t.s.inv.gpu16).toBe(1);
    const l = t.s.market[0];
    expect(l.price).toBeGreaterThan(PARTS.gpu16.price * C.SELL_SHARE);
    expect(l.price).toBeLessThanOrEqual(PARTS.gpu16.price * 0.8);
    expect(l.sells - t.s.time).toBeGreaterThanOrEqual(C.MARKET_MIN);
    const money = t.s.money;
    t.s.time = l.sells;
    t.run(1);
    expect(t.s.market).toHaveLength(0);
    expect(t.s.money).toBeGreaterThan(money + l.price - 10);
    expect(t.toasts()).toContain('t.marketSold');
  });

  it('can withdraw a listing and has a limit', () => {
    const t = setup();
    t.s.inv.hdd2 = 30;
    for (let i = 0; i < C.MARKET_MAX; i++) expect(t.cmd({ c: 'list', part: 'hdd2', n: 1 })).toBe(true);
    expect(t.cmd({ c: 'list', part: 'hdd2', n: 1 })).toBe(false);
    expect(t.cmd({ c: 'unlist', id: t.s.market[0].id })).toBe(true);
    expect(t.s.inv.hdd2).toBe(30 - C.MARKET_MAX + 1);
    expect(t.cmd({ c: 'list', part: 'hdd2', n: 99 })).toBe(false);
  });

  it('a version 8 save gets an empty market and a planned fair', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 8;
    delete save.state.market; delete save.state.fair; delete save.state.nextFair;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.market).toEqual([]);
    expect(m.state.fair).toBeNull();
    expect(m.state.nextFair).toBeGreaterThan(m.state.time);
  });
});
