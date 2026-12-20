// More of the same (9.8): stories, decision cards, rushes, challenges.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, EVENT_KINDS, RESEARCH, STORIES, chalProgress, makeDecision, makeEvent, modMul, newRival, type Contract } from '../src/index';
import { DECISION_BY_ID } from '../src/decisions';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (9.8)', () => {
  const fresh = () => {
    const t = setup({ capital: 500_000 });
    t.s.rival = { ...newRival('X', 0), on: false };
    t.server();
    t.s.rate = 1000; t.s.rep = 50;
    return t;
  };
  const take = (t: ReturnType<typeof fresh>, k: Parameters<typeof makeDecision>[2]) => {
    t.s.decision = makeDecision(t.s, 'd1', k);
    expect(t.cmd({ c: 'decide', id: 'd1', opt: 0 }), k).toBe(true);
  };

  it('the new decision cards do what they say', () => {
    let t = fresh();
    { take(t, 'firedrill'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.85); t.s.time += 181; expect(modMul(t.s, 'jobs')).toBe(1); }
    t = fresh(); { take(t, 'jury'); expect(t.s.rep).toBe(53); expect(modMul(t.s, 'res')).toBeCloseTo(0.93); }
    t = fresh(); { take(t, 'pricetest'); expect(t.s.rep).toBe(48); expect(modMul(t.s, 'pay')).toBeCloseTo(1.06); }
    t = fresh(); { const m = t.s.money; take(t, 'helpdesk'); expect(t.s.money).toBe(m - 1000); expect(t.s.rep).toBe(51); expect(modMul(t.s, 'pay')).toBeCloseTo(1.03); t.s.time += 2 * C.DAY + 1; expect(modMul(t.s, 'pay')).toBe(1); }
    t = fresh(); { const m = t.s.money; take(t, 'guestresearch'); expect(t.s.money).toBe(m - 1000); expect(modMul(t.s, 'res')).toBeCloseTo(1.08); }
    t = fresh(); { const m = t.s.money; take(t, 'mascot'); expect(t.s.money).toBe(m - 800); expect(t.s.rep).toBe(53); }
    expect(DECISIONS.length).toBeGreaterThanOrEqual(96);
  });

  it('the new cards only come when they make sense', () => {
    const t = fresh();
    t.s.research.cur = null;
    for (const k of ['jury', 'guestresearch'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k).toBe(false);
    for (const k of ['firedrill', 'pricetest', 'helpdesk', 'mascot'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k + ' in a small data center').toBe(false);
    // Raising prices with a poor name would only cost more of it.
    t.s.rep = 20;
    for (let i = 0; i < 8; i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc: 'web' } } as unknown as Contract;
    expect(DECISION_BY_ID.pricetest.ok!(t.s)).toBe(false);
    t.s.rep = 40;
    expect(DECISION_BY_ID.pricetest.ok!(t.s)).toBe(true);
  });

  it('six more rushes, three of them in their season only', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.security.sub = true;
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Set<string>();
      for (let i = 0; i < 1500; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
      return out;
    };
    const all = [0, 1, 2, 3].map(kinds);
    for (const k of ['hailstorm', 'vrlaunch', 'pension']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['gardenshow', 0], ['holidays', 1], ['carnival', 3]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
    expect(new Set(EVENT_KINDS.map((k) => k.k)).size).toBeGreaterThanOrEqual(81);
  });

  it('seventy stories with different customers; the challenges fit', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(70);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
    const chapters = STORIES.reduce((a, d) => a + d.chapters.length, 0);
    expect(ch('chapters270').need).toBeLessThanOrEqual(chapters);
    expect(ch('stories70').need).toBeLessThanOrEqual(STORIES.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 70, chapters: 270, decided: 450, rushes: 400, weather: 100, qjobs: 400 });
    let i = 0;
    for (const [svc, n] of [['stream', 100], ['db', 100], ['backup', 100]] as const) for (let j = 0; j < n; j++, i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc } } as unknown as Contract;
    for (const id of ['stories70', 'chapters270', 'decided450', 'rush400', 'streams100', 'db100', 'backup100', 'weather100', 'quantum400']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(chalProgress(t.s, ch('gpu500')).cur).toBe(0);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(150);
  });
});
