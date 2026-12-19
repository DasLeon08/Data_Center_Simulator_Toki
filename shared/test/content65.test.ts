// More of the same (6.5): decision cards, rushes, daily tasks, texts.
import { describe, expect, it } from 'vitest';
import { C, DECISIONS, RESEARCH, RIVAL_NAMES, REVIEW_LINES, makeDaily, makeDecision, makeEvent, modMul, newRival, priceNow } from '../src/index';
import { setup } from './helpers';

describe('more content (6.5)', () => {
  it('the new decision cards do what they say', () => {
    const fresh = () => {
      const t = setup({ capital: 500_000 });
      t.s.rival = { ...newRival('X', 0), on: false };
      t.server({ gpus: ['gpu16'], case: 'case2u', psu: 'psu550' });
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
    t.s.research.done.push('gpu');
    { const n = t.s.inv.hdd2 ?? 0; take(t, 'disks'); expect(t.s.inv.hdd2).toBe(n + 10); }
    t = fresh(); { const kwh = priceNow(t.s); take(t, 'energyaudit'); expect(priceNow(t.s)).toBeCloseTo(kwh * 0.8); }
    t = fresh(); { const m = t.s.money; take(t, 'patent'); expect(t.s.money).toBe(m + 5000); expect(t.s.rep).toBe(47); }
    t = fresh(); take(t, 'opensource'); expect(t.s.rep).toBe(53); expect(modMul(t.s, 'res')).toBeCloseTo(0.8);
    t = fresh(); take(t, 'apprentice'); expect(modMul(t.s, 'jobs')).toBeCloseTo(1.2);
    t = fresh(); take(t, 'expo'); expect(modMul(t.s, 'pay')).toBeCloseTo(1.1); expect(t.s.rep).toBe(52);
    t = fresh(); take(t, 'certificate'); expect(t.s.rep).toBe(54);
    expect(DECISIONS.length).toBeGreaterThanOrEqual(34);
  });

  it('seven more rushes, the seasonal ones in their season', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.research.done = RESEARCH.map((r) => r.id);
      t.s.security.sub = true;
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Set<string>();
      for (let i = 0; i < 500; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
      return out;
    };
    const all = [0, 1, 2, 3].map(kinds);
    for (const k of ['concert', 'lottery', 'render']) expect(all.every((m) => m.has(k)), k).toBe(true);
    for (const [k, season] of [['gamejam', 0], ['heatwave', 1], ['archive', 2], ['greetings', 3]] as const)
      all.forEach((m, i) => expect(m.has(k), k + ' in ' + i).toBe(i === season));
  });

  it('daily tasks only ask for what can end today', () => {
    const t = setup();
    t.s.events.push({ id: 'e1', k: 'shop', svc: 'web', at: t.s.time - 10, until: t.s.time + 200, mult: 3, bonus: 1.5, earned: 0 });
    t.s.mega.ring = { stage: 0, until: t.s.time + 300 };
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) for (const k of makeDaily(t.s, 0).tasks) seen.add(k.k);
    expect(seen.has('rush')).toBe(true);
    expect(seen.has('mega')).toBe(true);
    expect(seen.has('tender')).toBe(false);
    t.s.mega.ring.until = t.s.time + 1;
    t.run(2, 1);
    expect(t.s.stats.megaDone).toBe(1);
  });

  it('more texts to draw from', () => {
    expect(REVIEW_LINES).toBeGreaterThanOrEqual(8);
    expect(RIVAL_NAMES.length).toBeGreaterThanOrEqual(12);
  });
});
