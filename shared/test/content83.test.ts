// More of the same (8.3): scenarios, megaprojects, daily tasks.
import { describe, expect, it } from 'vitest';
import { MEGAS, OBS_RES, SCENARIOS, TIDAL_W, dailyProgress, fusionW, makeDaily, megaRes, scenarioProgress, specs, type Contract } from '../src/index';
import { setup } from './helpers';

const contract = (id: string, over: Partial<Contract> & { svc?: string }) => ({ id, up: true, sla: 0.99, tier: 1, req: { svc: over.svc ?? 'web' }, ...over }) as unknown as Contract;

describe('more content (8.3)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'quick' });
    expect(t.s.money).toBe(30000);
    for (let i = 0; i < 10; i++) t.s.contracts['k' + i] = contract('k' + i, {});
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'sla' });
    for (let i = 0; i < 5; i++) t.s.contracts['k' + i] = contract('k' + i, { sla: 0.999 });
    t.s.contracts.low = contract('low', { sla: 0.99 });
    expect(scenarioProgress(t.s)!.cur).toBe(5);

    t = setup({ scenario: 'cores', capital: 100000 });
    const id = t.server();
    expect(scenarioProgress(t.s)!.cur).toBe(specs(t.s.servers[id]).cores);

    t = setup({ scenario: 'arm' });
    const a = t.server();
    t.s.servers[a].mb = 'mb_r1';
    t.s.contracts.k1 = contract('k1', { server: a, svc: 'weather' });
    t.s.contracts.k2 = contract('k2', { server: 'nope' });
    expect(scenarioProgress(t.s)!.cur).toBe(1);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(34);
  });

  it('the tidal plant brings green power, the observatory faster research', () => {
    const t = setup();
    t.s.mega.tidal = { stage: 2, until: null };
    t.s.mega.observatory = { stage: 3, until: null };
    expect(fusionW(t.s)).toBe(2 * TIDAL_W);
    expect(megaRes(t.s)).toBeCloseTo(1 + 3 * OBS_RES);
    expect(MEGAS.length).toBeGreaterThanOrEqual(16);
  });

  it('daily tasks for the spot market, graphics cards and big customers', () => {
    const t = setup({ capital: 100000 });
    const id = t.server();
    t.s.spot.on = true; t.s.spot.inc = 40; t.s.spot.total = 500;
    t.s.servers[id].gpus = ['gpu16', 'gpu16']; t.s.servers[id].gpuH = [0, 0];
    t.s.offers.big = { ...Object.values(t.s.offers)[0], id: 'big', tier: 3 };
    const kinds = new Set<string>();
    for (let i = 0; i < 300; i++) for (const task of makeDaily(t.s, 0).tasks) kinds.add(task.k);
    for (const k of ['spot', 'gpus', 'big']) expect(kinds.has(k), k).toBe(true);
    const d = makeDaily(t.s, 0);
    // The spot task counts what the market earns after it was made.
    const spot = { k: 'spot' as const, need: 100, base: 500, done: false };
    t.s.spot.total = 560;
    expect(dailyProgress(t.s, d, spot).cur).toBe(60);
    t.s.spot.total = 600;
    expect(dailyProgress(t.s, d, spot).done).toBe(true);
    expect(dailyProgress(t.s, d, { k: 'gpus', need: 2, base: 0, done: false }).done).toBe(true);
    t.s.contracts.b = contract('b', { tier: 3 });
    expect(dailyProgress(t.s, d, { k: 'big', need: 1, base: 0, done: false }).done).toBe(true);
  });
});
