// More of the same (9.4): stories, decision cards, rushes, challenges.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, EVENT_KINDS, RESEARCH, STORIES, chalProgress, makeDecision, makeEvent, modMul, newRival, priceNow, type Contract } from '../src/index';
import { DECISION_BY_ID, commonSpare } from '../src/decisions';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (9.4)', () => {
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
    { const kwh = priceNow(t.s); take(t, 'peakdeal'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.08); expect(priceNow(t.s)).toBeCloseTo(kwh * 1.1); }
    t = fresh(); { const p = commonSpare(t.s)!, n = t.s.inv[p] ?? 0; take(t, 'spareswap'); expect(t.s.inv[p]).toBe(n + 2); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.95); }
    t = fresh(); { const m = t.s.money; take(t, 'streamshow'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'pay')).toBeCloseTo(1.02); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9); expect(t.s.money).toBe(m - 1000); }
    t = fresh(); { const m = t.s.money; take(t, 'consulting'); expect(t.s.money).toBe(m + 3000); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9); expect(modMul(t.s, 'res')).toBeCloseTo(0.95); }
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'fantest'); expect(t.s.rep).toBe(49); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.9); }
    t = fresh(); { const m = t.s.money; take(t, 'scholarship'); expect(t.s.rep).toBe(53); expect(modMul(t.s, 'res')).toBeCloseTo(1.05); expect(t.s.money).toBe(m - 1500); t.s.time += 2 * C.DAY; expect(modMul(t.s, 'res')).toBe(1); }
    // The peak deal ends after six game hours: pay and power back to normal.
    t = fresh(); take(t, 'peakdeal'); t.s.time += 361; expect(modMul(t.s, 'pay')).toBe(1); expect(modMul(t.s, 'kwh')).toBe(1);
    expect(DECISIONS.length).toBeGreaterThanOrEqual(84);
  });

  it('the new cards only come when they make sense', () => {
    const t = fresh();
    t.s.research.cur = null;
    for (const k of ['consulting', 'scholarship'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k).toBe(false);
    t.s.rep = 10; t.s.power.hq.load = 1000;
    expect(DECISION_BY_ID.fantest.ok!(t.s)).toBe(false);
    expect(DECISION_BY_ID.spareswap.ok!(t.s)).toBe(false);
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
    for (const k of ['clubnews', 'yearbook']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['fiscalarchive', 0], ['festtickets', 1], ['foehn', 2], ['bonus13', 3]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
    expect(new Set(EVENT_KINDS.map((k) => k.k)).size).toBeGreaterThanOrEqual(69);
  });

  it('sixty stories with different customers; the challenges fit', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
    const chapters = STORIES.reduce((a, d) => a + d.chapters.length, 0);
    expect(ch('chapters230').need).toBeLessThanOrEqual(chapters);
    expect(ch('stories60').need).toBeLessThanOrEqual(STORIES.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 60, chapters: 230, decided: 350, rushes: 300, qjobs: 300, weather: 75 });
    let i = 0;
    for (const [svc, n] of [['stream', 80], ['db', 80], ['backup', 75]] as const) for (let j = 0; j < n; j++, i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc } } as unknown as Contract;
    for (const id of ['stories60', 'chapters230', 'decided350', 'rush300', 'streams80', 'db80', 'backup75', 'weather75', 'quantum300']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(chalProgress(t.s, ch('gpu400')).done).toBe(false);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(130);
  });
});
