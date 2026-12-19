// More of the same (7.0): two more megaprojects.
import { describe, expect, it } from 'vitest';
import { CDN_UP, MEGAS, PARK_PAY, UPLINK_LEVELS, megaPay, uplinkMbps } from '../src/index';
import { setup } from './helpers';

describe('more content (7.0)', () => {
  it('the delivery network widens the uplink, the technology park pays every hour', () => {
    const t = setup({ capital: 5_000_000 });
    const base = UPLINK_LEVELS[t.s.infra.uplink].mbps;
    t.s.mega.cdn = { stage: 3, until: null };
    t.s.mega.techpark = { stage: 2, until: null };
    expect(uplinkMbps(t.s)).toBeCloseTo(base * (1 + 3 * CDN_UP));
    expect(megaPay(t.s)).toBe(2 * PARK_PAY);
    expect(MEGAS.length).toBeGreaterThanOrEqual(12);
  });
});
