// More of the same: scenarios with a service focus, more decision cards, more rushes, forgiving clean days.
import { describe, expect, it } from 'vitest';
import { C, DECISIONS, SCENARIO_BY_ID, goalProgress, makeDecision, makeEvent, makeOffer, modMul, newRival, priceNow } from '../src/index';
import { setup } from './helpers';

describe('more content (5.9)', () => {
  it('a scenario brings its own service more often', () => {
    for (const id of ['storage', 'bank', 'weather', 'gpucloud']) {
      const t = setup({ scenario: id });
      t.s.rep = 50;
      const focus = SCENARIO_BY_ID[id].focus!;
      let n = 0;
      for (let i = 0; i < 200; i++) if (makeOffer(t.s, 'o' + i).req.svc === focus) n++;
      expect(n, id).toBeGreaterThan(200 * 0.35);
    }
    expect(setup({ scenario: 'bank' }).s.security.sub).toBe(true);
  });

  it('every decision card can be taken and does what it says', () => {
    for (const d of DECISIONS) {
      const t = setup({ capital: 500_000 });
      t.s.rival = { ...newRival('X', 0), on: false };
      t.s.research.done.push('energy', 'cpu12');
      t.cmd({ c: 'research', id: 'ram32' });
      t.server();
      t.s.rate = 1000;
      if (!d.ok || d.ok(t.s) || ['ram', 'credits'].includes(d.id)) {
        if (d.ok && !d.ok(t.s)) continue;
        t.s.decision = makeDecision(t.s, 'd1', d.id);
        const money = t.s.money, kwh = priceNow(t.s), solar = t.s.power.hq.solar;
        expect(t.cmd({ c: 'decide', id: 'd1', opt: 0 }), d.id).toBe(true);
        if (d.id === 'tv') expect(modMul(t.s, 'pay')).toBeCloseTo(1.15);
        if (d.id === 'credits') { expect(t.s.money).toBeGreaterThan(money); expect(priceNow(t.s)).toBeCloseTo(kwh * 1.2); }
        if (d.id === 'solar') expect(t.s.power.hq.solar).toBe(solar + 1);
        if (d.id === 'ram') expect(t.s.inv.ram4_8).toBe(8);
        if (d.id === 'night') expect(modMul(t.s, 'jobs')).toBeCloseTo(1.5);
      }
    }
    expect(DECISIONS.length).toBeGreaterThanOrEqual(18);
  });

  it('tax season in spring, start of term in autumn', () => {
    const kinds = (season: number) => {
      const t = setup();
      t.s.time = season * C.SEASON_DAYS * C.DAY + 60;
      const out = new Set<string>();
      for (let i = 0; i < 80; i++) { const e = makeEvent(t.s, 'e' + i); if (e) out.add(e.k); }
      return out;
    };
    expect(kinds(0).has('tax')).toBe(true);
    expect(kinds(2).has('semester')).toBe(true);
    expect(kinds(2).has('tax')).toBe(false);
  });

  it('a clean day allows one slip; good days count among the last five', () => {
    const t = setup({ mode: 'career' });
    const g = { k: 'clean' as const, days: 3, n: 0 };
    const day = (d: number, breaches: number) => { t.s.stats.dayBreaches = breaches; t.s.time = (d + 1) * C.DAY - 1; t.s.ledger.day = d; t.run(2, 1); };
    t.s.stats.goodDays = 2;
    day(0, 1);
    expect(goalProgress(t.s, g).cur).toBe(3);
    // A bad day no longer wipes the good ones: they stay until they are five days old.
    day(1, 2);
    expect(goalProgress(t.s, g).cur).toBe(3);
    day(2, 2); day(3, 2);
    expect(goalProgress(t.s, g).cur).toBe(2);
    day(4, 3); day(5, 0);
    expect(goalProgress(t.s, g).cur).toBe(1);
  });
});
