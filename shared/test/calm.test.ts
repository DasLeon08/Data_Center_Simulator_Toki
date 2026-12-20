// The calm start in endless mode (7.6): side systems open step by step.
import { describe, expect, it } from 'vitest';
import { C, CALM_STEPS, SAVE_VERSION, calmAdvance, calmOpen, challengesOpen, dailyOpen, decisionsOpen, megaOpen, migrate, newGame, rivalOpen, spotOpen, storyOpen, STORIES, toSave } from '../src/index';
import { setup } from './helpers';

const meta = { gid: 'g', name: 'n', mode: 'endless' as const, created: 1, updated: 1, played: 0 };

describe('calm start', () => {
  it('a new endless game starts calm; scenarios, the sandbox and «everything at once» do not', () => {
    expect(newGame({ mode: 'endless' }).calm).toBe(true);
    expect(newGame({ mode: 'endless', calm: false }).calm).toBeFalsy();
    expect(newGame({ mode: 'endless', scenario: 'rush' }).calm).toBeFalsy();
    expect(newGame({ mode: 'endless', sandbox: true }).calm).toBeFalsy();
    expect(newGame({ mode: 'career' }).calm).toBeFalsy();
  });

  it('nothing on the side runs on the first day', () => {
    const t = setup({ calm: true });
    expect(dailyOpen(t.s)).toBe(false);
    expect(storyOpen(t.s, STORIES[0])).toBe(false);
    expect(decisionsOpen(t.s)).toBe(false);
    expect(rivalOpen(t.s)).toBe(false);
    expect(challengesOpen(t.s) || megaOpen(t.s) || spotOpen(t.s)).toBe(false);
    expect(calmOpen(t.s, 'events')).toBe(false);
    // A day of play without servers brings no daily task, no decision and no rush.
    t.run(12 * 60, 2);
    expect(t.s.daily).toBe(null);
    expect(t.s.decision).toBe(null);
  });

  it('steps open with the servers running, in order, and stay open', () => {
    const t = setup({ calm: true, capital: 1_000_000 });
    t.server();
    t.server({}, 'raid1', 'web', 3);
    // The simulation moves the steps on by itself while the servers come up.
    calmAdvance(t.s);
    expect(t.s.calmLvl).toBe(1);
    expect(dailyOpen(t.s)).toBe(true);
    expect(storyOpen(t.s, STORIES[0])).toBe(false);
    // Switching the servers off does not close anything again.
    for (const v of Object.values(t.s.servers)) v.pw = 'off';
    expect(calmAdvance(t.s)).toEqual([]);
    expect(dailyOpen(t.s)).toBe(true);
  });

  it('at the latest after a few game days everything is open', () => {
    const t = setup({ calm: true });
    t.s.time = CALM_STEPS[CALM_STEPS.length - 1].day * C.DAY + 10;
    calmAdvance(t.s);
    expect(t.s.calmLvl).toBe(CALM_STEPS.length);
    expect(dailyOpen(t.s) && decisionsOpen(t.s) && rivalOpen(t.s) && challengesOpen(t.s) && spotOpen(t.s)).toBe(true);
  });

  it('games that exist already go on with everything open', () => {
    const t = setup({ calm: true });
    const save = JSON.parse(JSON.stringify(toSave(t.s, meta))) as any;
    save.v = 31;
    delete save.state.calm; delete save.state.calmLvl;
    const s = migrate(save).state;
    expect(s.calm).toBe(false);
    expect(dailyOpen(s)).toBe(true);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(32);
  });
});
