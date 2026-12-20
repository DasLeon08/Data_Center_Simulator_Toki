// More of the same (9.3): scenarios, megaprojects, daily tasks.
import { describe, expect, it } from 'vitest';
import { C, DENSE_SERVERS, HUB_UP, MEGAS, SCENARIOS, SUBST_KWH, UPLINK_LEVELS, dailyProgress, makeDaily, priceNow, scenarioProgress, uplinkMbps, type Contract } from '../src/index';
import { setup } from './helpers';

describe('more content (9.3)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'fivestar' });
    t.s.stats.fiveRev = 7;
    expect(scenarioProgress(t.s)!.done).toBe(false);
    t.s.stats.fiveRev = 8;
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'dense', capital: 500000 });
    for (let i = 0; i < DENSE_SERVERS; i++) t.server({}, 'raid1', 'web', 1 + i);
    const on = Object.values(t.s.servers).filter((v) => v.pw === 'on' && v.loc.t === 'rack');
    // However many the first rack really holds: it counts once it has enough.
    expect(scenarioProgress(t.s)!.cur).toBe(on.length >= DENSE_SERVERS ? 1 : 0);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(46);
  });

  it('a five-star review is counted', () => {
    const t = setup({ capital: 100000 });
    const id = t.server();
    const cid = t.contract(id, { days: 1 });
    t.s.contracts[cid].end = t.s.time + 1;
    const before = t.s.stats.fiveRev ?? 0;
    t.run(5);
    const r = t.s.reviews.at(-1);
    expect(r).toBeTruthy();
    expect(t.s.stats.fiveRev ?? 0).toBe(before + (r!.stars === 5 ? 1 : 0));
  });

  it('the substation makes power cheaper, the data hub adds uplink', () => {
    const t = setup();
    const kwh = priceNow(t.s), base = UPLINK_LEVELS[t.s.infra.uplink].mbps;
    t.s.mega.substation = { stage: 3, until: null };
    t.s.mega.datahub = { stage: 2, until: null };
    expect(priceNow(t.s)).toBeCloseTo(kwh * (1 - 3 * SUBST_KWH));
    expect(uplinkMbps(t.s)).toBeCloseTo(base * (1 + 2 * HUB_UP));
    expect(MEGAS.length).toBeGreaterThanOrEqual(24);
  });

  it('daily tasks for a bigger customer and for reputation', () => {
    const t = setup({ capital: 100000 });
    t.server();
    const end = C.DAY - 30;
    t.s.contracts.m = { id: 'm', up: true, tier: 2, req: { svc: 'web' }, end: 3 * C.DAY } as unknown as Contract;
    t.s.contracts.a = { id: 'a', up: true, tier: 1, req: { svc: 'web' }, end } as unknown as Contract;
    t.s.contracts.b = { id: 'b', up: true, tier: 1, req: { svc: 'web' }, end } as unknown as Contract;
    t.s.rep = 50;
    const kinds = new Set<string>();
    for (let i = 0; i < 400; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('mid')).toBe(true);
    expect(kinds.has('rep')).toBe(true);
    const d = makeDaily(t.s, 0);
    const rep = { k: 'rep' as const, need: 2, base: 50, done: false };
    expect(dailyProgress(t.s, d, rep).done).toBe(false);
    t.s.rep = 52.4;
    expect(dailyProgress(t.s, d, rep).done).toBe(true);
    // At 96 reputation and up there is no reputation task: little room left to gain.
    t.s.rep = 97;
    for (let i = 0; i < 100; i++) expect(makeDaily(t.s, 0).tasks.some((x) => x.k === 'rep')).toBe(false);
  });
});
