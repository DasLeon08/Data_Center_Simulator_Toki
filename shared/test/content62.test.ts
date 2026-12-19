// More of the same (6.2): daily task kinds, rushes for every service, decision cards.
import { describe, expect, it } from 'vitest';
import { C, DECISIONS, HEAT_TIME, RESEARCH, dailyProgress, makeDaily, makeDecision, makeEvent, modMul, newRival, priceNow, type DailyTask } from '../src/index';
import { setup } from './helpers';

describe('more content (6.2)', () => {
  it('the new decision cards do what they say', () => {
    const fresh = () => {
      const t = setup({ capital: 500_000 });
      t.s.rival = { ...newRival('X', 0), on: false };
      t.server();
      t.s.rate = 1000;
      t.cmd({ c: 'research', id: 'ram32' });
      t.s.research.cur!.left = 600;
      return t;
    };
    const take = (t: ReturnType<typeof fresh>, k: Parameters<typeof makeDecision>[2]) => {
      t.s.decision = makeDecision(t.s, 'd1', k);
      expect(t.cmd({ c: 'decide', id: 'd1', opt: 0 }), k).toBe(true);
      return t.s.decision;
    };
    let t = fresh(), rep = t.s.rep;
    take(t, 'podcast'); expect(t.s.rep).toBe(rep + 2);
    t = fresh(); take(t, 'university'); expect(t.s.research.cur!.left).toBe(360);
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'cooling'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.85); }
    t = fresh(); take(t, 'sponsor'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.08);
    t = fresh(); { const m = t.s.money; take(t, 'grant'); expect(t.s.money).toBe(m + 3000); expect(modMul(t.s, 'res')).toBeCloseTo(0.75); }
    t = fresh(); rep = t.s.rep; take(t, 'bugbounty'); expect(t.s.rep).toBe(rep + 3);
    t = fresh(); { const n = t.s.inv.cpu_v4 ?? 0; take(t, 'cpus'); expect(t.s.inv.cpu_v4).toBe(n + 4); }
    // The heat network pays back more than it cost, two days later, without a gamble.
    t = fresh();
    {
      const d = makeDecision(t.s, 'd1', 'heatgrid');
      expect(d.gain).toBeGreaterThan(d.cost);
      take(t, 'heatgrid');
      t.s.time += HEAT_TIME;
      const m = t.s.money;
      t.run(1, 1);
      expect(t.toasts()).toContain('t.decHeatPaid');
      expect(t.s.money).toBeGreaterThan(m + d.gain! * 0.9);
    }
    expect(DECISIONS.length).toBeGreaterThanOrEqual(26);
  });

  it('every customer service has a rush, the seasonal ones only in their season', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.security.sub = true;
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Map<string, string>();
      for (let i = 0; i < 400; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.set(e.k, e.svc); }
      return out;
    };
    const all = [0, 1, 2, 3].map(kinds);
    const svcs = new Set(all.flatMap((m) => [...m.values()]));
    for (const svc of ['web', 'db', 'storage', 'backup', 'game', 'gpu', 'mail', 'stream', 'bank', 'weather']) expect(svcs.has(svc), svc).toBe(true);
    for (const [k, season] of [['backupday', 0], ['photos', 1], ['mmo', 2], ['ski', 3]] as const)
      all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
  });

  it('new daily tasks count what they say', () => {
    const t = setup();
    const d = { day: 0, tasks: [], reward: 100, all: false };
    const task = (k: DailyTask['k'], need: number): DailyTask => ({ k, need, base: 0, done: false });
    t.s.rate = 120;
    expect(dailyProgress(t.s, d, task('rate', 100)).done).toBe(true);
    t.s.energy.greenShare = 40;
    expect(dailyProgress(t.s, d, task('green', 50)).done).toBe(false);
    t.s.stats.goodRev = 1;
    expect(dailyProgress(t.s, d, task('review', 1)).done).toBe(true);
    // The pool offers what makes sense here.
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) for (const k of makeDaily(t.s, i).tasks) seen.add(k.k);
    expect(seen.has('rate')).toBe(true);
    expect(seen.has('green')).toBe(true);
    expect(seen.has('quantum')).toBe(false);
  });
});
