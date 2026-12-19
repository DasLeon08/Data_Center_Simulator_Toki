// More of the same (8.5): stories, decision cards, rushes, challenges; and no list has the same id twice.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, EVENT_KINDS, MEGAS, PART_LIST, RESEARCH, SCENARIOS, STORIES, chalProgress, makeDecision, makeEvent, modMul, newRival, priceNow, type Contract } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (8.5)', () => {
  it('no content list has the same id twice', () => {
    const lists: Record<string, string[]> = {
      rushes: EVENT_KINDS.map((k) => k.k), decisions: DECISIONS.map((d) => d.id), challenges: CHALLENGES.map((c) => c.id),
      stories: STORIES.map((d) => d.id), scenarios: SCENARIOS.map((d) => d.id), megas: MEGAS.map((m) => m.id), parts: PART_LIST.map((p) => p.id),
    };
    for (const [name, ids] of Object.entries(lists)) expect(new Set(ids).size, name).toBe(ids.length);
  });

  it('the new decision cards do what they say', () => {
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
    let t = fresh();
    { const sw = Object.values(t.s.switches)[0].model, n = t.s.inv[sw] ?? 0; take(t, 'switches'); expect(t.s.inv[sw]).toBe(n + 2); }
    t = fresh(); take(t, 'teamparty'); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.1);
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'greenaudit'); expect(t.s.rep).toBe(52); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.95); }
    t = fresh(); take(t, 'newsletter'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.03);
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'maintnight'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.85); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9); }
    t = fresh(); { const m = t.s.money; take(t, 'donatehw'); expect(t.s.rep).toBe(53); expect(t.s.money).toBe(m - 1000); }
    expect(DECISIONS.length).toBeGreaterThanOrEqual(60);
  });

  it('six more rushes, three of them in their season only', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.security.sub = true;
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Set<string>();
      for (let i = 0; i < 1000; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
      return out;
    };
    const all = [0, 1, 2, 3].map(kinds);
    for (const k of ['podcast', 'census', 'cartoon']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['pollen', 0], ['bookfair', 2], ['valentine', 3]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
    expect(new Set(EVENT_KINDS.map((k) => k.k)).size).toBeGreaterThanOrEqual(45);
  });

  it('forty stories with different customers', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 40, decided: 150, rushes: 100, goodRev: 2000, qjobs: 200 });
    t.s.money = 250_000_000;
    for (let i = 0; i < 300; i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc: 'web' } } as unknown as Contract;
    for (const id of ['stories40', 'decided150', 'rush100', 'contracts300', 'money250m', 'goodrev2000', 'quantum200']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    for (const id of ['servers500', 'gpu200', 'storage20pb']) expect(chalProgress(t.s, ch(id)).need, id).toBeGreaterThan(0);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(90);
  });
});
