// The quiet mode: the camera finds its way through every kind of company and never jumps, the weather stays on the glass,
// and everything has its words.
import { describe, expect, it } from 'vitest';
import { newGame } from '@dcs/shared';
import { AMBI, AMBI_LOUD } from '../client/src/ambience';
import { REST_H, RestCam, SCENES, SILL, Weather, restCat, stopsOf } from '../client/src/pix/rest';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';
const seeded = (n: number) => () => ((n = (n * 48271) % 2147483647) / 2147483647);
describe('the quiet mode', () => {
  it('the camera glides, and goes through black when it changes the city', () => {
    const s = newGame({ mode: 'endless', seed: 3 }); expect(stopsOf(s).length).toBeGreaterThanOrEqual(1); for (const r of ['roomA', 'office', 'hall', 'dc2'] as const) s.rooms[r].owned = true; const rack = (room: string, i: number) => { s.racks[room + i] = { id: room + i, room, slot: i, pdu: 0, liq: 0, trip: false, ov: 0, load: 0 } as never; }; rack('roomA', 0); rack('hall', 0); rack('dc2', 0);
    const cam = new RestCam(s, 'hq', 200, 200, seeded(5)), sites = new Set<string>(); let far = 0; for (let i = 0; i < 30 * 60 * 20; i++) { const { x, y, site } = cam; cam.step(1 / 30); sites.add(cam.site); const d = Math.hypot(cam.x - x, cam.y - y); if (cam.site !== site) { expect(cam.dark).toBeGreaterThan(0.95); far++; } else expect(d).toBeLessThan(0.6); expect(cam.dark).toBeGreaterThanOrEqual(0); expect(cam.dark).toBeLessThanOrEqual(1); expect(Number.isFinite(cam.x + cam.y)).toBe(true); } expect(sites.size).toBe(2); expect(far).toBeGreaterThan(2);
  });
  it('rain, snow and fireflies stay where they belong', () => { for (const sc of SCENES) { const w = new Weather(356, seeded(9)); for (let i = 0; i < 3000; i++) w.step(sc, 1 / 30); expect(w.drops.length).toBe({ rain: 70, snow: 90, summer: 16, fire: 0 }[sc]); for (const d of w.drops) { expect(d.x).toBeGreaterThan(-6); expect(d.x).toBeLessThan(364); expect(d.y).toBeLessThanOrEqual(REST_H - SILL + 5); } expect(w.pile > 0.3).toBe(sc === 'snow'); } const c = restCat(356); expect(c.x + c.w).toBeLessThan(356); expect(c.y + c.h).toBeLessThanOrEqual(REST_H); });
  it('has its words, and a loudness for every sound', () => { for (const d of [de, en] as Record<string, string>[]) { for (const x of SCENES) expect(d['re.s.' + x]).toBeTruthy(); for (const x of AMBI) { expect(d['re.a.' + x]).toBeTruthy(); expect(AMBI_LOUD[x]).toBeGreaterThan(0); } } });
});
