// More of the same (7.2): decision cards, rushes, stories.
import { describe, expect, it } from 'vitest';
import { C, DECISIONS, RESEARCH, STORIES, makeDecision, makeEvent, modMul, newRival, priceNow } from '../src/index';
import { setup } from './helpers';

describe('more content (7.2)', () => {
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
    { const n = t.s.inv.case1u ?? 0; take(t, 'cases'); expect(t.s.inv.case1u).toBe(n + 4); }
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'greenpledge'); expect(t.s.rep).toBe(53); expect(priceNow(t.s)).toBeCloseTo(kwh * 1.1); }
    t = fresh(); { const m = t.s.money; take(t, 'tour'); expect(t.s.money).toBe(m + 600); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9); }
    t = fresh(); take(t, 'researchconf'); expect(modMul(t.s, 'res')).toBeCloseTo(1.4);
    t = fresh(); take(t, 'donatecompute'); expect(t.s.rep).toBe(54); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.85);
    t = fresh(); take(t, 'loyalty'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.06);
    expect(DECISIONS.length).toBeGreaterThanOrEqual(48);
  });

  it('five more rushes, two of them seasonal', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.security.sub = true;
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Set<string>();
      for (let i = 0; i < 700; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
      return out;
    };
    const all = [0, 1, 2, 3].map(kinds);
    for (const k of ['eclipse', 'spam', 'satellite']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['easter', 0], ['snowstorm', 3]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
  });

  it('thirty stories with different customers', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
  });
});
