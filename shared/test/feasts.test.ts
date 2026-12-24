// Holidays: the right days in every year, a present that comes once, and nothing that breaks a save.
import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, FEASTS, FEAST_BY_ID, FURN, FURN_BY_ID, easter, feastHad, feastOn, feastYear, localKey, migrate } from '../src/index';
import { setup } from './helpers';
const at = (d: string) => feastOn(d)?.id ?? null;
describe('holidays', () => {
  it('knows the days', () => {
    expect([at('2026-12-23'), at('2026-12-24'), at('2026-12-26'), at('2026-12-27'), at('2026-12-31'), at('2027-01-01'), at('2027-01-02')]).toEqual([null, 'xmas', 'xmas', null, 'newyear', 'newyear', null]);
    expect([at('2027-03-14'), at('2027-04-01'), at('2027-08-01'), at('2027-10-31'), at('2027-12-06'), at('2027-05-05')]).toEqual(['pi', 'fools', 'swiss', 'halloween', 'samichlaus', null]); expect([at(''), at('today'), at('2027-13-99')]).toEqual([null, null, null]);
    expect([2024, 2025, 2026, 2027, 2028, 2030, 2038].map((y) => easter(y).join('.'))).toEqual(['3.31', '4.20', '4.5', '3.28', '4.16', '4.21', '4.25']);
    expect([at('2027-03-25'), at('2027-03-26'), at('2027-03-29'), at('2027-03-30')]).toEqual([null, 'easter', 'easter', null]);
    expect([at('2026-07-31'), at('2027-07-30'), at('2028-07-28'), at('2027-07-31'), at('2027-07-23')]).toEqual(['admin', 'admin', 'admin', null, null]);
  });
  it('every year has all nine, and the last Friday in July is one', () => {
    for (let y = 2026; y < 2060; y++) { const seen = new Set<string>(); for (let d = Date.UTC(y, 0, 1); d < Date.UTC(y + 1, 0, 1); d += 864e5) { const k = new Date(d).toISOString().slice(0, 10), f = at(k); if (f) seen.add(f); if (f === 'admin') { expect(new Date(d).getUTCDay(), k).toBe(5); expect(new Date(d + 7 * 864e5).getUTCMonth(), k).toBe(7); } } expect(seen.size, String(y)).toBe(FEASTS.length); }
    expect(feastYear('newyear', '2027-01-01')).toBe(2026); expect(feastYear('newyear', '2026-12-31')).toBe(2026); expect(feastYear('swiss', '2027-08-01')).toBe(2027); expect(localKey(new Date(2027, 0, 5))).toBe('2027-01-05');
  });
  it('every present is a piece one can also buy, and nothing else is in the group', () => { expect(FEASTS.map((f) => f.gift).sort()).toEqual(FURN.filter((f) => f.group === 'feast').map((f) => f.id).sort()); for (const f of FEASTS) { expect(FURN_BY_ID[f.gift].price).toBeGreaterThan(0); expect(FURN_BY_ID[f.gift].gift).toBeUndefined(); } });
  it('the present comes once a year and stands in the catalogue', () => {
    const { s, cmd, events } = setup(), go = (c: object) => cmd(c as never), copy = () => migrate(JSON.parse(JSON.stringify({ v: SAVE_VERSION, meta: {}, state: s }))).state;
    go({ c: 'feast', id: 'xmas', y: 2026 }); expect(s.auction.free.xmastree).toBe(1); expect(events.map((e) => e.e)).toContain('feast'); expect(feastHad(s, 'xmas', 2026)).toBe(true); go({ c: 'feast', id: 'xmas', y: 2026 }); go({ c: 'feast', id: 'xmas', y: 2025 }); expect(s.auction.free.xmastree).toBe(1);
    for (const x of [{ id: '__proto__', y: 2027 }, { id: 'constructor', y: 2027 }, { id: 'nope', y: 2027 }, { id: 'pi', y: NaN }, { id: 'pi', y: 9999 }, { id: 'pi' }, { id: 5, y: 2027 }]) go({ c: 'feast', ...x }); expect(Object.keys(s.feasts!)).toEqual(['xmas']); go({ c: 'feast', id: 'xmas', y: 2027 }); expect(s.auction.free.xmastree).toBe(2);
    const back = copy(); expect(back.feasts).toEqual({ xmas: 2027 }); expect(back.auction.free.xmastree).toBe(2); (s as { feasts: unknown }).feasts = { xmas: 'soon' }; expect(copy().feasts).toBeUndefined(); expect(FEAST_BY_ID.xmas.gift).toBe('xmastree');
  });
  it('there are none in a call, a puzzle or a tutorial', () => { const { s, cmd } = setup({ mode: 'tutorial' }); expect(cmd({ c: 'feast', id: 'xmas', y: 2026 })).toBe(false); expect(s.feasts).toBeUndefined(); });
});
