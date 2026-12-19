// More of the same (8.9): stories, decision cards, rushes, challenges.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, EVENT_KINDS, RESEARCH, STORIES, chalProgress, makeDecision, makeEvent, modMul, newRival, priceNow, type Contract } from '../src/index';
import { DECISION_BY_ID, commonSpare } from '../src/decisions';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (8.9)', () => {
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
    { const m = t.s.money; take(t, 'run'); expect(t.s.rep).toBe(51); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.05); expect(t.s.money).toBe(m - 1000); }
    t = fresh(); { const m = t.s.money; take(t, 'pizza'); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.15); expect(t.s.money).toBe(m - 300); }
    t = fresh(); take(t, 'exclusive'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.06); expect(modMul(t.s, 'res')).toBeCloseTo(0.9);
    t = fresh(); take(t, 'coop'); expect(modMul(t.s, 'res')).toBeCloseTo(1.2); expect(modMul(t.s, 'pay')).toBeCloseTo(0.97);
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'rainwater'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.93); }
    t = fresh(); { const p = commonSpare(t.s)!, n = t.s.inv[p] ?? 0; take(t, 'repaircafe'); expect(t.s.rep).toBe(51); expect(t.s.inv[p]).toBe(n + 2); }
    // The effects end: a day later the pizza is long gone, the rainwater still helps.
    t = fresh(); take(t, 'pizza'); take(t, 'rainwater'); t.s.time += C.DAY;
    expect(modMul(t.s, 'jobs')).toBe(1); expect(modMul(t.s, 'kwh')).toBeCloseTo(0.93);
    expect(DECISIONS.length).toBeGreaterThanOrEqual(72);
  });

  it('the new cards only come when they make sense', () => {
    const t = fresh();
    t.s.research.cur = null;
    for (const k of ['exclusive', 'coop'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k).toBe(false);
    for (const k of ['run', 'pizza'] as const) expect(DECISION_BY_ID[k].ok!(t.s), k + ' with one server').toBe(false);
    t.s.rep = 99;
    expect(DECISION_BY_ID.repaircafe.ok!(t.s)).toBe(false);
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
    for (const k of ['filmarchive', 'protein', 'vote']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['regatta', 1], ['shopping', 2], ['yearbackup', 3]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
    expect(new Set(EVENT_KINDS.map((k) => k.k)).size).toBeGreaterThanOrEqual(57);
  });

  it('fifty stories with different customers, some for the late stages; the challenges fit', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(50);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
    expect(STORIES.filter((d) => d.stage >= 13).length).toBeGreaterThanOrEqual(2);
    const chapters = STORIES.reduce((a, d) => a + d.chapters.length, 0);
    expect(ch('chapters190').need).toBeLessThanOrEqual(chapters);
    expect(ch('stories50').need).toBeLessThanOrEqual(STORIES.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 50, chapters: 190, decided: 250, rushes: 200 });
    let i = 0;
    for (const [svc, n] of [['web', 100], ['stream', 60], ['db', 60], ['backup', 50]] as const) for (let j = 0; j < n; j++, i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc } } as unknown as Contract;
    for (const id of ['stories50', 'chapters190', 'decided250', 'rush200', 'web100', 'streams60', 'db60', 'backup50']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    for (const id of ['weather50', 'gpu300']) expect(chalProgress(t.s, ch(id)).done, id).toBe(false);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(110);
  });
});
