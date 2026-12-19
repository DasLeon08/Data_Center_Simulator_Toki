import { describe, expect, it } from 'vitest';
import { C, RESEARCH, SAVE_VERSION, SCENARIOS, SCENARIO_BY_ID, migrate, scenarioProgress, toSave } from '../src/index';
import { setup } from './helpers';

describe('sandbox and scenarios', () => {
  it('the sandbox has everything researched, plenty of money and no faults', () => {
    const t = setup({ sandbox: true, diff: 2 });
    expect(t.s.sandbox).toBe(true);
    expect(t.s.diff).toBe(0);
    expect(t.s.money).toBe(100_000_000);
    expect(t.s.research.done).toHaveLength(RESEARCH.length);
    expect(t.s.scenario ?? null).toBeNull();
    // Challenges and achievements would be gifts here.
    const money = t.s.money;
    t.run(5, 1);
    expect(t.s.chal).toHaveLength(0);
    expect(t.s.ach).toHaveLength(0);
    expect(t.s.money).toBeLessThanOrEqual(money);
  });

  it('sandbox and scenarios only exist in endless games', () => {
    const t = setup({ mode: 'career', sandbox: true, scenario: 'rush' });
    expect(t.s.sandbox).toBeFalsy();
    expect(t.s.scenario ?? null).toBeNull();
  });

  it('every scenario starts with its money, research and deadline', () => {
    for (const d of SCENARIOS) {
      const t = setup({ scenario: d.id });
      expect(t.s.money).toBe(d.capital);
      expect(t.s.diff).toBe(d.diff);
      for (const r of d.research) expect(t.s.research.done).toContain(r);
      expect(t.s.scenario).toMatchObject({ id: d.id, done: false, failed: false });
      expect(t.s.scenario!.until - t.s.time).toBe(d.days * C.DAY);
      expect(scenarioProgress(t.s)).toMatchObject({ cur: d.id === 'reputation' ? Math.floor(t.s.rep) : 0, need: d.need, done: false });
    }
  });

  it('the heat scenario starts in summer', () => {
    const t = setup({ scenario: 'heat' });
    expect(Math.floor(t.s.time / (C.SEASON_DAYS * C.DAY)) % 4).toBe(1);
  });

  it('reaching the goal ends the scenario with its time', () => {
    const t = setup({ scenario: 'rush' });
    t.run(30, 1);
    // The income is computed anew every step: set it right before the check.
    t.s.rate = 700;
    (t.sim as unknown as { stepProgress(): void }).stepProgress();
    expect(t.s.scenario!.done).toBe(true);
    expect(t.toasts()).toContain('t.scDone');
    const ev = t.events.find((e) => e.e === 'scenario') as { done: boolean; id: string; time: number } | undefined;
    expect(ev).toMatchObject({ done: true, id: 'rush' });
    expect(ev!.time).toBeGreaterThanOrEqual(30);
    expect(ev!.time).toBeLessThan(40);
    // Done is done: no second end.
    t.s.time = t.s.scenario!.until + 1;
    t.run(16, 1);
    expect(t.events.filter((e) => e.e === 'scenario')).toHaveLength(1);
  });

  it('the deadline ends a scenario that is not reached', () => {
    const t = setup({ scenario: 'ai' });
    t.s.time = t.s.scenario!.until - 1;
    t.run(16, 1);
    expect(t.s.scenario!.failed).toBe(true);
    expect(t.toasts()).toContain('t.scFail');
    expect(t.events.filter((e) => e.e === 'scenario')).toHaveLength(1);
  });

  it('the green goal needs many customers served', () => {
    const t = setup({ scenario: 'green' });
    t.s.energy.greenShare = 90;
    expect(scenarioProgress(t.s)!.cur).toBe(0);
    expect(SCENARIO_BY_ID.green.need).toBe(80);
  });

  it('a version 21 save gets no scenario', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 21;
    delete save.state.scenario;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.scenario).toBeNull();
  });
});
