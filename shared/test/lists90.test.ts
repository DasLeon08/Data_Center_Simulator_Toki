// Long lists (9.0): challenges come in series, and the open list shows only the next step of each.
import { describe, expect, it } from 'vitest';
import { CHALLENGES, chalNext, chalSeries, chalSteps } from '../src/index';
import { setup } from './helpers';

describe('challenge series', () => {
  it('every series climbs: each step asks for more than the one before', () => {
    for (const c of CHALLENGES) {
      const steps = chalSteps(c.id);
      expect(steps.map((x) => x.id)).toContain(c.id);
      for (let i = 1; i < steps.length; i++) expect(steps[i].need, chalSeries(c.id)).toBeGreaterThan(steps[i - 1].need);
    }
    // The numbers at the end make the series: stories3 … stories50 are one, the green week is its own.
    expect(chalSteps('stories3').length).toBeGreaterThanOrEqual(9);
    expect(chalSeries('money250m')).toBe('money');
    expect(chalSeries('storage20pb')).toBe('storage');
    expect(chalSteps('greenweek').map((c) => c.id)).toEqual(['greenweek']);
  });

  it('the open list holds the next step of each series and nothing done', () => {
    const t = setup();
    const series = new Set(CHALLENGES.map((c) => chalSeries(c.id)));
    expect(chalNext(t.s).length).toBe(series.size);
    expect(chalNext(t.s).find((c) => chalSeries(c.id) === 'stories')!.id).toBe('stories3');
    t.s.chal.push('stories3', 'stories8');
    const next = chalNext(t.s);
    expect(next.find((c) => chalSeries(c.id) === 'stories')!.id).toBe('stories15');
    expect(next.some((c) => t.s.chal.includes(c.id))).toBe(false);
    // A finished series drops out.
    t.s.chal.push('greenweek');
    expect(chalNext(t.s).some((c) => c.id === 'greenweek')).toBe(false);
    expect(series.size).toBeLessThan(CHALLENGES.length / 2);
  });
});
