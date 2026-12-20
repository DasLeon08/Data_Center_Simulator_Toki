// More of the same (9.6): stories, decision cards, rushes, challenges.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, EVENT_KINDS, RESEARCH, STORIES, chalProgress, makeDecision, makeEvent, modMul, newRival, priceNow, type Contract } from '../src/index';
import { DECISION_BY_ID } from '../src/decisions';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (9.6)', () => {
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
    { const m = t.s.money; take(t, 'leaseback'); expect(t.s.money).toBe(m + 2500); expect(modMul(t.s, 'pay')).toBeCloseTo(0.97); }
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'ecomode'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.92); expect(modMul(t.s, 'res')).toBeCloseTo(0.95); }
    // Onboarding: slower for four hours, faster after that until the day is over.
    t = fresh(); { take(t, 'onboarding'); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9 * 1.08); t.s.time += 241; expect(modMul(t.s, 'jobs')).toBeCloseTo(1.08); t.s.time += C.DAY; expect(modMul(t.s, 'jobs')).toBe(1); }
    t = fresh(); { const m = t.s.money; take(t, 'researchprize'); expect(t.s.money).toBe(m + 1000); expect(modMul(t.s, 'res')).toBeCloseTo(1.1); }
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'aircon'); expect(priceNow(t.s)).toBeCloseTo(kwh * 1.08); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.05); }
    t = fresh(); { const m = t.s.money; take(t, 'auditprep'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'pay')).toBeCloseTo(1.04); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9); expect(t.s.money).toBe(m - 1000); }
    expect(DECISIONS.length).toBeGreaterThanOrEqual(90);
  });

  it('the new cards only come when they make sense', () => {
    const t = fresh();
    t.s.research.cur = null;
    for (const k of ['ecomode', 'researchprize'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k).toBe(false);
    for (const k of ['leaseback', 'auditprep', 'onboarding', 'aircon'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k + ' in a small data center').toBe(false);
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
    for (const k of ['insurance', 'adfilm', 'chessolymp']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['invites', 0], ['snapshot', 1], ['skiopening', 3]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
    expect(new Set(EVENT_KINDS.map((k) => k.k)).size).toBeGreaterThanOrEqual(75);
  });

  it('sixty-five stories with different customers; the challenges fit', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(65);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
    const chapters = STORIES.reduce((a, d) => a + d.chapters.length, 0);
    expect(ch('chapters250').need).toBeLessThanOrEqual(chapters);
    expect(ch('stories65').need).toBeLessThanOrEqual(STORIES.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 65, chapters: 250, decided: 400, rushes: 350, goodRev: 4000, jobs: 400, tenders: 100 });
    let i = 0;
    for (const [svc, n] of [['game', 150], ['mail', 200], ['web', 200]] as const) for (let j = 0; j < n; j++, i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc } } as unknown as Contract;
    for (const id of ['stories65', 'chapters250', 'decided400', 'rush350', 'games150', 'mail200', 'web200', 'goodrev4000', 'jobs400', 'tenders100']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(140);
  });
});
