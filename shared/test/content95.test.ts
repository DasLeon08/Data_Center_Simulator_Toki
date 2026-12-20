// More of the same (9.5): scenarios, megaprojects, daily tasks.
import { describe, expect, it } from 'vitest';
import { C, EXPOCENTER_PAY, MEGAS, RIVER_KWH, SCENARIOS, SUBST_KWH, dailyProgress, makeDaily, megaPay, priceNow, scenarioProgress, type Contract } from '../src/index';
import { setup } from './helpers';

describe('more content (9.5)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'tier4' });
    for (let i = 0; i < 3; i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, tier: i < 2 ? 4 : 3, req: { svc: 'web' } } as unknown as Contract;
    expect(scenarioProgress(t.s)!.cur).toBe(2);
    t.s.contracts.k2.tier = 5;
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'flash', capital: 100000 });
    const hdd = t.server(), ssd = t.server({ disks: ['ssd2', 'ssd2'] }, 'raid1', 'db', 2);
    expect(t.s.servers[hdd].disks.length).toBeGreaterThan(0);
    expect(scenarioProgress(t.s)!.cur).toBe(t.s.servers[ssd].pw === 'on' ? 2 : 0);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(48);
  });

  it('river-water cooling makes power cheaper too, the exhibition centre pays every hour', () => {
    const t = setup();
    const kwh = priceNow(t.s);
    t.s.mega.riverwater = { stage: 3, until: null };
    t.s.mega.substation = { stage: 1, until: null };
    t.s.mega.expocenter = { stage: 2, until: null };
    expect(priceNow(t.s)).toBeCloseTo(kwh * (1 - 3 * RIVER_KWH - SUBST_KWH));
    expect(megaPay(t.s)).toBe(2 * EXPOCENTER_PAY);
    expect(MEGAS.length).toBeGreaterThanOrEqual(26);
  });

  it('daily tasks for spare parts in store and for a decoration', () => {
    const t = setup({ capital: 500000 });
    for (let i = 0; i < 4; i++) t.server({}, 'raid1', 'web', 1 + i);
    const kinds = new Set<string>();
    for (let i = 0; i < 400; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('stock')).toBe(true);
    expect(kinds.has('deco')).toBe(true);
    const d = makeDaily(t.s, 0);
    const deco = { k: 'deco' as const, need: 1, base: 0, done: false };
    expect(dailyProgress(t.s, d, deco).done).toBe(false);
    const room = Object.keys(t.s.rooms).find((id) => t.s.rooms[id].owned)!;
    expect(t.cmd({ c: 'deco', room: room as never, k: 'plants' })).toBe(true);
    expect(dailyProgress(t.s, d, deco).done).toBe(true);
    // Every room fully decorated: no decoration task any more.
    for (const [id, r] of Object.entries(t.s.rooms)) if (r.owned) t.s.company.deco[id] = Object.keys(C.DECO_PRICE) as never;
    for (let i = 0; i < 100; i++) expect(makeDaily(t.s, 0).tasks.some((x) => x.k === 'deco')).toBe(false);
  });
});
