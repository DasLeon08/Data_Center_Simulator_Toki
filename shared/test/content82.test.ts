// More of the same (8.2): stories, decision cards, rushes, challenges.
import { describe, expect, it } from 'vitest';
import { C, CHALLENGES, DECISIONS, RESEARCH, STORIES, chalProgress, makeDecision, makeEvent, modMul, newRival, priceNow, type Contract } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;

describe('more content (8.2)', () => {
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
    { const p = Object.values(t.s.servers)[0].psu!, n = t.s.inv[p] ?? 0; take(t, 'psus'); expect(t.s.inv[p]).toBe(n + 4); }
    t = fresh(); take(t, 'openday'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9);
    t = fresh(); { const m = t.s.money; take(t, 'meetup'); expect(t.s.money).toBe(m - 1000); expect(modMul(t.s, 'res')).toBeCloseTo(1.25); }
    t = fresh(); take(t, 'workshop'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.05); expect(modMul(t.s, 'jobs')).toBeCloseTo(0.9);
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'freshair'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.88); }
    t = fresh(); take(t, 'reference'); expect(t.s.rep).toBe(52); expect(modMul(t.s, 'pay')).toBeCloseTo(1.03);
    expect(DECISIONS.length).toBe(54);
  });

  it('outside air is no offer in summer', () => {
    const t = setup();
    t.server();
    t.s.power.hq.load = 1000;
    const ok = DECISIONS.find((d) => d.id === 'freshair')!.ok!;
    expect(ok(t.s)).toBe(true);
    t.s.time = 1 * C.SEASON_DAYS * C.DAY + 60;
    expect(ok(t.s)).toBe(false);
  });

  it('five more rushes, the summer sale only in summer', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.security.sub = true;
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Set<string>();
      for (let i = 0; i < 900; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
      return out;
    };
    const all = [0, 1, 2, 3].map(kinds);
    for (const k of ['marathon', 'photo', 'league', 'exams']) expect(all.every((m) => m.has(k)), k).toBe(true);
    all.forEach((m, i) => expect(m.has('summersale'), 'summersale in ' + i).toBe(i === 1));
  });

  it('thirty-five stories with different customers', () => {
    expect(STORIES.length).toBe(35);
    expect(new Set(STORIES.map((d) => d.cust)).size).toBe(35);
    expect(new Set(STORIES.map((d) => d.id)).size).toBe(35);
  });

  it('the new challenges count what they say', () => {
    const t = setup();
    Object.assign(t.s.stats, { stories: 35, chapters: 150, decided: 100, rushes: 75, weather: 30, goodRev: 1000, qjobs: 100 });
    let n = 0;
    const add = (svc: Contract['req']['svc'], k: number) => { for (let i = 0; i < k; i++) { const id = 'k' + n++; t.s.contracts[id] = { id, up: true, req: { svc } } as unknown as Contract; } };
    add('stream', 40); add('db', 40); add('backup', 30);
    for (const id of ['stories35', 'chapters150', 'decided100', 'rush75', 'streams40', 'db40', 'backup30', 'weather30', 'goodrev1000', 'quantum100']) expect(chalProgress(t.s, ch(id)).done, id).toBe(true);
    expect(CHALLENGES.length).toBe(80);
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(80);
  });
});
