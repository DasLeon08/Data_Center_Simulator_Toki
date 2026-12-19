// More of the same (8.7): stories, decision cards, rushes, challenges.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, EVENT_KINDS, MEGAS, RESEARCH, STORIES, chalProgress, decisionsOpen, makeDecision, makeEvent, modMul, newRival, priceNow, type Contract } from '../src/index';
import { DECISION_BY_ID } from '../src/decisions';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (8.7)', () => {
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
    { const mb = Object.values(t.s.servers)[0].mb!, n = t.s.inv[mb] ?? 0; take(t, 'mbs'); expect(t.s.inv[mb]).toBe(n + 4); }
    t = fresh(); { const m = t.s.money; take(t, 'coffee'); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.05); expect(t.s.money).toBe(m - 500); }
    t = fresh(); take(t, 'innovation'); expect(modMul(t.s, 'res')).toBeCloseTo(1.3); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9);
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'solarclean'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.92); }
    t = fresh(); { const m = t.s.money; take(t, 'sublet'); expect(t.s.money).toBe(m + 2000); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9); }
    t = fresh(); { const m = t.s.money; take(t, 'lecture'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'res')).toBeCloseTo(1.15); expect(t.s.money).toBe(m - 1000); }
    // Saying no changes nothing.
    t = fresh(); { const m = t.s.money; t.s.decision = makeDecision(t.s, 'd1', 'sublet'); t.cmd({ c: 'decide', id: 'd1', opt: 1 }); expect(t.s.money).toBe(m); expect(modMul(t.s, 'jobs')).toBe(1); }
    expect(DECISIONS.length).toBeGreaterThanOrEqual(66);
  });

  it('the new cards only come when they make sense', () => {
    const t = fresh();
    t.s.power.hq.solar = 0;
    expect(DECISION_BY_ID.solarclean.ok!(t.s)).toBe(false);
    t.s.power.hq.solar = 1;
    expect(DECISION_BY_ID.solarclean.ok!(t.s)).toBe(true);
    t.s.research.cur = null;
    expect(DECISION_BY_ID.innovation.ok!(t.s)).toBe(false);
    expect(DECISION_BY_ID.lecture.ok!(t.s)).toBe(false);
    // Few servers: no dealer, no coffee, nothing to sublet.
    for (const k of ['mbs', 'coffee', 'sublet'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k).toBe(false);
    expect(decisionsOpen).toBeTypeOf('function');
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
    for (const k of ['ransomalert', 'jobfair', 'deadline']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['dividend', 0], ['cupfinal', 1], ['harvest', 2]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
    expect(new Set(EVENT_KINDS.map((k) => k.k)).size).toBeGreaterThanOrEqual(51);
  });

  it('forty-five stories with different customers; the challenges fit', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(45);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
    const chapters = STORIES.reduce((a, d) => a + d.chapters.length, 0);
    expect(ch('chapters170').need).toBeLessThanOrEqual(chapters);
    expect(ch('stories45').need).toBeLessThanOrEqual(STORIES.length);
    expect(ch('mega18').need).toBeLessThanOrEqual(MEGAS.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 45, chapters: 170, decided: 200, rushes: 150, tenders: 50, jobs: 200 });
    for (const m of MEGAS) (t.s.mega ??= {})[m.id] = { stage: 3 } as never;
    const svcs: [string, number][] = [['mail', 100], ['game', 60], ['bank', 50]];
    let i = 0;
    for (const [svc, n] of svcs) for (let j = 0; j < n; j++, i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc } } as unknown as Contract;
    for (const id of ['stories45', 'chapters170', 'decided200', 'rush150', 'mail100', 'games60', 'banks50', 'tenders50', 'jobs200', 'mega18']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(100);
  });
});
