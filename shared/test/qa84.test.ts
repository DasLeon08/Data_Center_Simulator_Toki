// Quality round (8.4): goals that could not be reached, daily tasks that looked at the wrong day or could not be done.
import { describe, expect, it } from 'vitest';
import { AI_VERSIONS, C, CHALLENGES, STORIES, chalProgress, dailyProgress, makeDaily, type Contract } from '../src/index';
import { setup } from './helpers';

describe('quality round (8.4)', () => {
  it('story challenges never ask for more than the stories have', () => {
    const chapters = STORIES.reduce((a, d) => a + d.chapters.length, 0);
    for (const ch of CHALLENGES) {
      if (ch.id.startsWith('chapters')) expect(ch.need, ch.id).toBeLessThanOrEqual(chapters);
      if (ch.id.startsWith('stories')) expect(ch.need, ch.id).toBeLessThanOrEqual(STORIES.length);
    }
    expect(CHALLENGES.some((c) => c.id === 'chapters150')).toBe(false);
  });

  it('new daily tasks at midnight look at the day that just ended', () => {
    // Over several seeds until «earn» is one of the three tasks of the new day.
    let checked = 0;
    for (let seed = 1; seed < 40 && !checked; seed++) {
      const t = setup({ seed, capital: 100000 });
      t.server();
      t.run(C.DAY - t.s.time % C.DAY - 2);
      t.s.ledger.inc = 50000;
      t.run(4);
      const earn = t.s.daily?.tasks.find((x) => x.k === 'earn');
      if (!earn) continue;
      // Yesterday was 50 000: the target is above it, not built from the day before.
      expect(t.s.ledgerPrev?.inc).toBeGreaterThanOrEqual(50000);
      expect(earn.need).toBeGreaterThanOrEqual(50000);
      checked++;
    }
    expect(checked).toBe(1);
  });

  it('more AI users only while the live version can draw them', () => {
    const t = setup();
    const top = AI_VERSIONS.length;
    t.s.ai.live = top; t.s.ai.ver = top; t.s.rep = 100;
    t.s.ai.users = AI_VERSIONS[top - 1].demand;
    const kinds = new Set<string>();
    for (let i = 0; i < 200; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('ai')).toBe(false);
    t.s.ai.users = 100;
    for (let i = 0; i < 200; i++) for (const x of makeDaily(t.s, 0).tasks) kinds.add(x.k);
    expect(kinds.has('ai')).toBe(true);
  });

  it('training and quantum tasks only when a job can finish before midnight', () => {
    const t = setup();
    const kinds = () => { const k = new Set<string>(); for (let i = 0; i < 200; i++) for (const x of makeDaily(t.s, 0).tasks) k.add(x.k); return k; };
    t.s.qpus = { q1: { id: 'q1' } as never };
    t.s.ai.tf = 100;
    // Far too much work for the rest of the day.
    t.s.ai.jobs = [{ need: 1e9, done: 0 } as never];
    t.s.quantum.jobs = [{ id: 'j', cust: 'X', need: 1e6, done: 0, pay: 1, exp: 1e9 }];
    let k = kinds();
    expect(k.has('job')).toBe(false);
    expect(k.has('quantum')).toBe(false);
    // Little left: both can be done today.
    t.s.ai.jobs = [{ need: 1000, done: 500 } as never];
    t.s.quantum.jobs = [{ id: 'j', cust: 'X', need: 60, done: 0, pay: 1, exp: 1e9 }];
    k = kinds();
    expect(k.has('job')).toBe(true);
    expect(k.has('quantum')).toBe(true);
  });

  it('swapping a fan counts for the daily swap task', () => {
    const t = setup({ capital: 100000 });
    const id = t.server();
    const sv = t.s.servers[id];
    sv.fanBad = true;
    const d = makeDaily(t.s, 0);
    const task = { k: 'swap' as const, need: 1, base: (t.s.stats.fixes ?? 0) + (t.s.stats.rswaps ?? 0), done: false };
    const it = 'i' + t.s.nid++;
    t.s.items[it] = { id: it, kind: 'part', part: 'fan', loc: { t: 'hand', p: 'p1' } };
    t.s.players.p1.hold = { k: 'item', id: it };
    const p = t.s.players.p1;
    p.x = 3; p.z = 1.5;
    expect(t.cmd({ c: 'swap', server: id })).toBe(true);
    expect(sv.fanBad).toBe(false);
    expect(dailyProgress(t.s, d, task).done).toBe(true);
  });

  it('a geo-redundant contract counts only with a running server in each city', () => {
    const t = setup();
    const a = t.server();
    t.s.contracts.g = { id: 'g', up: true, geo: true, server: a, req: { svc: 'web' } } as unknown as Contract;
    const geo = CHALLENGES.find((c) => c.id === 'geo10')!;
    expect(chalProgress(t.s, geo).cur).toBe(0);
    t.s.contracts.g.server2 = a;
    expect(chalProgress(t.s, geo).cur).toBe(1);
  });
});
