// Quality round (7.5): fixes from the code review.
import { describe, expect, it } from 'vitest';
import { C, SAVE_VERSION, SOLAR_LEVELS, SaveError, commonRam, dailyProgress, greenToday, makeDaily, makeDecision, migrate, toSave } from '../src/index';
import { setup } from './helpers';

const meta = { gid: 'g', name: 'n', mode: 'endless' as const, created: 1, updated: 1, played: 0 };

describe('quality round (7.5)', () => {
  it('the green power task counts today, so it can be done before midnight', () => {
    const t = setup({ capital: 500_000 });
    t.server();
    t.s.research.done.push('energy');
    t.s.power.hq.solar = SOLAR_LEVELS.length - 1;
    t.s.energy.greenShare = 20;
    const day = Math.floor(t.s.time / C.DAY);
    t.s.daily = { day, tasks: [{ k: 'green', need: 30, base: 0, done: false }], reward: 100, all: false };
    // Run until mid-afternoon of the same day.
    const until = day * C.DAY + 15 * 60;
    while (t.s.time < until) t.sim.step(1);
    expect(greenToday(t.s)).toBeGreaterThanOrEqual(30);
    expect(t.s.daily!.tasks[0].done).toBe(true);
  });

  it('a solar subsidy card runs out when the level was bought by hand meanwhile', () => {
    const t = setup({ capital: 500_000 });
    t.s.research.done.push('energy');
    t.s.decision = makeDecision(t.s, 'd1', 'solar');
    t.s.power.hq.solar++;
    const money = t.s.money;
    expect(t.cmd({ c: 'decide', id: 'd1', opt: 0 })).toBe(false);
    expect(t.toasts()).toContain('r.gone');
    expect(t.s.money).toBe(money);
    expect(t.s.decision).toBe(null);
  });

  it('the hourly income task always asks for more than now', () => {
    const t = setup();
    for (const r of [30, 30.5, 31, 40.1, 95, 1234.5]) {
      t.s.rate = r;
      for (let i = 0; i < 40; i++) {
        const task = makeDaily(t.s, 0).tasks.find((x) => x.k === 'rate');
        if (task) expect(dailyProgress(t.s, { day: 0, tasks: [task], reward: 1, all: false }, task).done, String(r)).toBe(false);
      }
    }
  });

  it('nothing that ends exactly at midnight is offered as a task for today', () => {
    const t = setup();
    const end = C.DAY;
    t.s.events.push({ id: 'e1', k: 'shop', svc: 'web', at: t.s.time - 10, until: end, mult: 3, bonus: 1.5, earned: 0 });
    t.s.mega.ring = { stage: 0, until: end };
    for (let i = 0; i < 60; i++) for (const k of makeDaily(t.s, 0).tasks) expect(['rush', 'mega']).not.toContain(k.k);
  });

  it('old saves keep the clean days they had earned', () => {
    const t = setup({ mode: 'career' });
    const save = JSON.parse(JSON.stringify(toSave(t.s, { ...meta, mode: 'career' }))) as any;
    save.v = 28;
    delete save.state.stats.goodDays;
    save.state.stats.cleanAt = save.state.time - 2.5 * C.DAY;
    expect(migrate(save).state.stats.goodDays).toBe(2);
  });

  it('the memory card ignores parts it does not know', () => {
    const t = setup();
    const id = t.server();
    t.s.servers[id].ram = ['bogus', 'bogus', 'ram4_8'];
    expect(commonRam(t.s)).toBe('ram4_8');
  });

  it('a save without the power line of a newer site is rejected, not crashing later', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, meta))) as any;
    expect(save.v).toBe(SAVE_VERSION);
    delete save.state.power.hafen;
    expect(() => migrate(save)).toThrow(SaveError);
  });
});
