// More of the same (6.7): two more megaprojects.
import { describe, expect, it } from 'vitest';
import { ACADEMY_RES, GEO_W, MEGAS, fusionW, megaRes } from '../src/index';
import { setup } from './helpers';

describe('more content (6.7)', () => {
  it('the geothermal plant brings green power, the academy faster research', () => {
    const t = setup({ capital: 5_000_000 });
    t.s.mega.geothermal = { stage: 3, until: null };
    t.s.mega.academy = { stage: 2, until: null };
    expect(fusionW(t.s)).toBe(3 * GEO_W);
    expect(megaRes(t.s)).toBeCloseTo(1 + 2 * ACADEMY_RES);
    t.cmd({ c: 'research', id: 'ram32' });
    const left = t.s.research.cur!.left;
    t.run(10, 1);
    expect(left - t.s.research.cur!.left).toBeCloseTo(10 * (1 + 2 * ACADEMY_RES), 0);
    expect(MEGAS.length).toBeGreaterThanOrEqual(10);
  });
});
