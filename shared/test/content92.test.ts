// More of the same (9.2): stories, decision cards, rushes, challenges.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, EVENT_KINDS, RESEARCH, STORIES, chalProgress, makeDecision, makeEvent, modMul, newRival, priceNow, type Contract } from '../src/index';
import { DECISION_BY_ID, commonGpu } from '../src/decisions';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (9.2)', () => {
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
    { const m = t.s.money, kwh = priceNow(t.s); take(t, 'poolheat'); expect(t.s.money).toBe(m + 1500); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.95); }
    t = fresh();
    { const sv = Object.values(t.s.servers)[0]; sv.gpus = ['gpu16']; sv.gpuH = [0]; }
    { const g = commonGpu(t.s)!, n = t.s.inv[g] ?? 0; take(t, 'betatest'); expect(t.s.inv[g]).toBe(n + 1); expect(modMul(t.s, 'res')).toBeCloseTo(0.95); }
    t = fresh(); { const m = t.s.money; take(t, 'trainee'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.95); expect(modMul(t.s, 'res')).toBeCloseTo(1.05); expect(t.s.money).toBe(m - 1000); }
    t = fresh(); take(t, 'opendata'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'pay')).toBeCloseTo(0.98);
    t = fresh(); take(t, 'backcourse'); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.04); t.s.time += 2 * C.DAY; expect(modMul(t.s, 'jobs')).toBeCloseTo(1.04); t.s.time += C.DAY; expect(modMul(t.s, 'jobs')).toBe(1);
    t = fresh(); { const m = t.s.money; take(t, 'recycling'); expect(t.s.money).toBe(m + 1000); expect(t.s.rep).toBe(51); }
    expect(DECISIONS.length).toBeGreaterThanOrEqual(78);
  });

  it('the pool only wants heat in winter, the maker only sends cards one uses', () => {
    const t = fresh();
    t.s.power.hq.load = 1000;
    for (let season = 0; season < 4; season++) {
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      expect(DECISION_BY_ID.poolheat.ok!(t.s), 'season ' + season).toBe(season === 3);
    }
    expect(DECISION_BY_ID.betatest.ok!(t.s)).toBe(false);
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
    for (const k of ['mortgage', 'migration', 'aihack']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['inventory', 0], ['drone', 1], ['retro', 3]] as const) all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
    expect(new Set(EVENT_KINDS.map((k) => k.k)).size).toBeGreaterThanOrEqual(63);
  });

  it('fifty-five stories, the last ones for stages 15 and 16; the challenges fit', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(55);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(STORIES.length);
    expect(STORIES.some((d) => d.stage === 15) && STORIES.some((d) => d.stage === 16)).toBe(true);
    const chapters = STORIES.reduce((a, d) => a + d.chapters.length, 0);
    expect(ch('chapters210').need).toBeLessThanOrEqual(chapters);
    expect(ch('stories55').need).toBeLessThanOrEqual(STORIES.length);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 55, chapters: 210, decided: 300, rushes: 250, goodRev: 3000, jobs: 300, tenders: 75 });
    let i = 0;
    for (const [svc, n] of [['game', 100], ['mail', 150], ['web', 150]] as const) for (let j = 0; j < n; j++, i++) t.s.contracts['k' + i] = { id: 'k' + i, up: true, req: { svc } } as unknown as Contract;
    for (const id of ['stories55', 'chapters210', 'decided300', 'rush250', 'games100', 'mail150', 'web150', 'goodrev3000', 'jobs300', 'tenders75']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(120);
  });
});
