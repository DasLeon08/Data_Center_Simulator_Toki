// More of the same (6.8): decision cards, rushes, daily tasks, stories.
import { describe, expect, it } from 'vitest';
import { C, DECISIONS, RESEARCH, STORIES, makeDaily, makeDecision, makeEvent, modMul, newRival, priceNow } from '../src/index';
import { setup } from './helpers';

describe('more content (6.8)', () => {
  it('the new decision cards do what they say', () => {
    const fresh = () => {
      const t = setup({ capital: 500_000 });
      t.s.rival = { ...newRival('X', 0), on: false };
      t.server();
      t.s.rate = 1000; t.s.rep = 50;
      t.cmd({ c: 'research', id: 'ram32' });
      t.s.research.cur!.left = 600;
      return t;
    };
    const take = (t: ReturnType<typeof fresh>, k: Parameters<typeof makeDecision>[2]) => {
      t.s.decision = makeDecision(t.s, 'd1', k);
      expect(t.cmd({ c: 'decide', id: 'd1', opt: 0 }), k).toBe(true);
    };
    let t = fresh();
    { const n = t.s.inv.nic1 ?? 0; take(t, 'nics'); expect(t.s.inv.nic1).toBe(n + 6); }
    t = fresh(); take(t, 'teamtrip'); expect(modMul(t.s, 'res')).toBeCloseTo(1.3);
    t = fresh(); take(t, 'mentoring'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9);
    t = fresh(); take(t, 'carbon'); expect(t.s.rep).toBe(53);
    t = fresh(); take(t, 'bonus'); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.15); expect(modMul(t.s, 'res')).toBeCloseTo(1.15);
    t = fresh(); take(t, 'cycling'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.03);
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'weatherdata'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.9); }
    t = fresh(); take(t, 'interview'); expect(t.s.rep).toBe(52); expect(t.s.stats.decided).toBe(1);
    expect(DECISIONS.length).toBeGreaterThanOrEqual(42);
  });

  it('five more rushes; the year-end audit only in winter', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.security.sub = true;
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Set<string>();
      for (let i = 0; i < 600; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
      return out;
    };
    const all = [0, 1, 2, 3].map(kinds);
    for (const k of ['marathon', 'startup', 'quizshow', 'scan']) expect(all.every((m) => m.has(k)), k).toBe(true);
    all.forEach((m, i) => expect(m.has('audit'), 'audit in ' + i).toBe(i === 3));
  });

  it('daily tasks for storage and story chapters', () => {
    const t = setup();
    const id = t.server({ disks: ['hdd2', 'hdd2'] });
    t.s.contracts.c1 = { ...Object.values(t.s.contracts)[0], id: 'c1', up: true, story: 'hof', chap: 0, end: t.s.time + 200, server: id, req: { svc: 'storage', tb: 6 } } as any;
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) for (const k of makeDaily(t.s, 0).tasks) seen.add(k.k);
    expect(seen.has('chapter')).toBe(true);
    expect(STORIES.length).toBeGreaterThanOrEqual(25);
  });
});
