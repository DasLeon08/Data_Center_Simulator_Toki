// More of the same (8.6): scenarios, megaprojects, daily tasks.
import { describe, expect, it } from 'vitest';
import { C, FLAWLESS_DAYS, MEGAS, PUMPED_W, SCENARIOS, STATION_PAY, dailyProgress, fusionW, makeDaily, megaPay, scenarioProgress, type Contract } from '../src/index';
import { setup } from './helpers';

const contract = (id: string, over: Partial<Contract> & { svc?: string }) => ({ id, up: true, sla: 0.99, tier: 1, req: { svc: over.svc ?? 'web' }, ...over }) as unknown as Contract;

describe('more content (8.6)', () => {
  it('the new scenarios count what they say', () => {
    let t = setup({ scenario: 'gpufarm', capital: 100000 });
    const id = t.server();
    t.s.servers[id].gpus = ['gpu16', 'gpu16']; t.s.servers[id].gpuH = [0, 0];
    expect(scenarioProgress(t.s)!.cur).toBe(2);

    t = setup({ scenario: 'traffic' });
    t.s.infra.wan = 4321;
    expect(scenarioProgress(t.s)!.cur).toBe(4000);
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'flawless' });
    for (let i = 0; i < 14; i++) t.s.contracts['k' + i] = contract('k' + i, {});
    t.s.stats.cleanAt = t.s.time;
    expect(scenarioProgress(t.s)!.cur).toBe(0);
    t.s.time += FLAWLESS_DAYS * C.DAY;
    expect(scenarioProgress(t.s)!.done).toBe(true);

    t = setup({ scenario: 'media' });
    for (let i = 0; i < 4; i++) t.s.contracts['s' + i] = contract('s' + i, { svc: 'stream' });
    for (let i = 0; i < 3; i++) t.s.contracts['g' + i] = contract('g' + i, { svc: 'game' });
    expect(scenarioProgress(t.s)!.cur).toBe(3);
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(38);
  });

  it('the pumped-storage plant brings green power, the station money every hour', () => {
    const t = setup();
    t.s.mega.pumped = { stage: 2, until: null };
    t.s.mega.station = { stage: 3, until: null };
    expect(fusionW(t.s)).toBe(2 * PUMPED_W);
    expect(megaPay(t.s)).toBe(3 * STATION_PAY);
    expect(MEGAS.length).toBeGreaterThanOrEqual(18);
  });

  it('daily tasks for contracts fulfilled today and for traffic', () => {
    const t = setup({ capital: 100000 });
    t.server();
    const end = C.DAY - 30;
    t.s.contracts.a = contract('a', { end } as never); t.s.contracts.b = contract('b', { end } as never);
    t.s.infra.wan = 400;
    const kinds = new Set<string>();
    for (let i = 0; i < 300; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('finish')).toBe(true);
    expect(kinds.has('traffic')).toBe(true);
    const d = makeDaily(t.s, 0);
    const fin = { k: 'finish' as const, need: 2, base: t.s.stats.done, done: false };
    t.s.stats.done += 2;
    expect(dailyProgress(t.s, d, fin).done).toBe(true);
    t.s.infra.wan = 500;
    expect(dailyProgress(t.s, d, { k: 'traffic', need: 500, base: 0, done: false }).done).toBe(true);
  });
});
