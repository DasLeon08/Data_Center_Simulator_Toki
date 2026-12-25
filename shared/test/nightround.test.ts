// The night round counts once a night, only in the dark, and brings a quiet morning.
import { describe, expect, it } from 'vitest';
import { C, NIGHT_CALM, NIGHT_PAY, SAVE_VERSION, isNight, migrate, nightFresh, nightNo } from '../src/index';
import { setup } from './helpers';
describe('the night round', () => {
  it('is for the night, and midnight does not cut it in two', () => { expect([12, 19.9, 20, 23, 0, 5.9, 6].map((h) => isNight(h * 60))).toEqual([false, false, true, true, true, true, false]); expect(nightNo(3 * C.DAY + 21 * 60)).toBe(nightNo(4 * C.DAY + 5 * 60)); expect(nightNo(4 * C.DAY + 21 * 60)).toBe(nightNo(3 * C.DAY + 21 * 60) + 1); });
  it('pays once a night and puts the next fault off', () => {
    const t = setup({ diff: 1 }), s = t.s; s.time = 3 * C.DAY + 12 * 60; expect(t.cmd({ c: 'night' })).toBe(false); s.time = 3 * C.DAY + 22 * 60; s.nextInc = s.time + 100; const m = s.money, r = s.rep; expect(t.cmd({ c: 'night' })).toBe(true); expect(s.money).toBe(m + NIGHT_PAY); expect(s.rep).toBeGreaterThan(r); expect(s.nextInc).toBe(s.time + 100 + NIGHT_CALM); expect(nightFresh(s)).toBe(false); s.time = 4 * C.DAY + 3 * 60; expect(t.cmd({ c: 'night' })).toBe(false); s.time = 4 * C.DAY + 21 * 60; expect(t.cmd({ c: 'night' })).toBe(true); expect(s.nights!.n).toBe(2);
    const save = JSON.parse(JSON.stringify(s)); expect(migrate({ v: SAVE_VERSION, meta: {}, state: save } as never).state.nights).toEqual(s.nights); save.nights = { day: 'x' }; expect(migrate({ v: SAVE_VERSION, meta: {}, state: save } as never).state.nights).toBeUndefined();
  });
});
describe('the box of broken parts', () => { it('fills with every swap by hand and pays for what is repaired, never more than is in it', () => { const t = setup({ diff: 0 }), s = t.s; expect(t.cmd({ c: 'junk', n: 1 })).toBe(false); s.junk = 3; const m = s.money; expect(t.cmd({ c: 'junk', n: 4 })).toBe(false); expect(t.cmd({ c: 'junk', n: 2 })).toBe(true); expect(s.junk).toBe(1); expect(s.money).toBeGreaterThan(m); for (const n of [0, -1, 9, 'x']) expect(t.cmd({ c: 'junk', n } as never)).toBe(false); }); });
