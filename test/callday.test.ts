// The service call of the day: the same for everybody, another one tomorrow, its time goes to the day list only while it is
// still that day, and days in a row are counted.
import { describe, expect, it } from 'vitest';
import { DAY_LEVELS, dayBefore, dayCall, newGame, randomCall, todayKey } from '@dcs/shared';
import { Scores, type RecordStore, type Records } from '../client/src/scores';

const DAY = 86_400_000, NOW = Date.parse('2026-12-24T03:00:00Z');
const dates = Array.from({ length: 400 }, (_, i) => todayKey(NOW + i * DAY));

describe('service call of the day', () => {
  it('is the same for everybody, changes every day, and is easiest on Sundays', () => {
    const all = dates.map((d) => ({ d, c: dayCall(d), x: randomCall(dayCall(d).seed, dayCall(d).lvl) })); expect(dayCall('2026-12-24')).toEqual(dayCall('2026-12-24')); expect(new Set(all.map((a) => a.c.seed)).size).toBeGreaterThan(395);
    for (const a of all) { expect(a.c.lvl).toBe(DAY_LEVELS[new Date(a.d + 'T00:00:00Z').getUTCDay()]); expect(a.x.faults.length).toBeGreaterThanOrEqual(2); expect(a.x.id).toBe('r' + a.c.seed); } expect(new Set(all.slice(0, 30).map((a) => a.x.theme)).size).toBeGreaterThan(5);
    for (const a of all.slice(0, 40)) { const r = (seed: number) => { const s = newGame({ mode: 'endless', call: a.c, seed } as never); return JSON.stringify([s.call!.faults, Object.values(s.servers).map((v) => [v.name, v.loc])]); }; expect(r(1), a.d).toBe(r(99)); }
  });
  it('knows the day before, also across months and years', () => { expect(dayBefore('2027-01-01')).toBe('2026-12-31'); expect(dayBefore('2028-03-01')).toBe('2028-02-29'); });
  it('sends milliseconds, keeps the fastest, and counts days in a row', () => {
    const sent: [number, string?][] = []; let kept: Records = {}; const store: RecordStore = { load: () => JSON.parse(JSON.stringify(kept)), save: (r) => { kept = r; } }, s = new Scores((n, b) => { sent.push([n, b]); }, store), at = (i: number) => NOW + i * DAY, key = (i: number) => todayKey(at(i));
    expect(s.callDay(at(0))).toEqual({ best: null, row: 0 }); expect(s.callDayDone(key(0), 142.25, 2, at(0))).toEqual({ sent: true, best: true, row: 1 }); expect(s.callDayDone(key(0), 200, 2, at(0)).best).toBe(false); expect(s.callDayDone(key(0), 99.5, 3, at(0))).toEqual({ sent: true, best: true, row: 1 }); expect(sent).toEqual([[142250, 'call-day'], [200000, 'call-day'], [99500, 'call-day']]); expect(s.callDay(at(0))).toEqual({ best: { time: 99.5, stars: 3 }, row: 1 });
    expect(s.callDay(at(1))).toEqual({ best: null, row: 1 }); expect(s.callDayDone(key(0), 50, 3, at(1)).sent).toBe(false); expect(s.callDayDone(key(1), 300, 1, at(1)).row).toBe(2); expect(s.callDayDone(key(2), 300, 1, at(2)).row).toBe(3); expect(s.callDay(at(4))).toEqual({ best: null, row: 0 }); expect(s.callDayDone(key(4), 300, 1, at(4)).row).toBe(1); expect(s.callDayDone(key(4), 0, 1, at(4)).sent).toBe(false);
  });
});
