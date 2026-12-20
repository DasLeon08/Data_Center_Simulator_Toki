// Late-game check (9.6.2): the shortcuts that spare large data centers give the same results.
import { describe, expect, it } from 'vitest';
import { CHALLENGES, chalFacts, chalProgress, type Contract } from '../src/index';
import { setup } from './helpers';

describe('late-game check (9.6.2)', () => {
  it('challenges counted with shared numbers match the ones counted one by one', () => {
    const t = setup({ capital: 500000 });
    for (let i = 0; i < 4; i++) t.server({}, 'raid1', 'web', 1 + 2 * i);
    for (const sv of Object.values(t.s.servers).slice(0, 2)) { sv.gpus = ['gpu16']; sv.gpuH = [0]; }
    const svcs = ['web', 'mail', 'game', 'stream', 'db', 'bank', 'backup'];
    for (let i = 0; i < 14; i++) t.s.contracts['k' + i] = { id: 'k' + i, up: i % 5 !== 0, req: { svc: svcs[i % svcs.length], tb: 1 } } as unknown as Contract;
    t.s.mega.riverwater = { stage: 3, until: null };
    expect(chalProgress(t.s, CHALLENGES.find((c) => c.id === 'gpu100')!).cur).toBeGreaterThan(0);
    const facts = chalFacts(t.s);
    for (const ch of CHALLENGES) expect(chalProgress(t.s, ch, facts), ch.id).toEqual(chalProgress(t.s, ch));
    expect(facts.svc).toBeTruthy();
  });

  it('a finished daily task is still noticed within a game minute', () => {
    const t = setup();
    t.run(1);
    const d = t.s.daily!;
    d.tasks = [{ k: 'build', need: 1, base: t.s.stats.built, done: false }];
    t.s.stats.built++;
    t.run(1);
    expect(d.tasks[0].done).toBe(true);
  });
});
