import { describe, expect, it } from 'vitest';
import { C, makeOffer, osSupports, partOf, referenceBuild, reqFor, servicesUnlocked } from '../src/index';
import { setup } from './helpers';

describe('banks and weather simulations', () => {
  it('open with their research, stage and (for banks) the security subscription', () => {
    const t = setup();
    expect(servicesUnlocked(t.s)).not.toContain('weather');
    expect(servicesUnlocked(t.s)).not.toContain('bank');
    t.s.research.done.push('platform2', 'ssd', 'cpu12', 'ram32');
    expect(servicesUnlocked(t.s)).toContain('weather');
    expect(servicesUnlocked(t.s)).not.toContain('bank');
    t.s.security.sub = true;
    expect(servicesUnlocked(t.s)).toContain('bank');
    const c = setup({ mode: 'career' });
    c.s.research.done.push('platform2', 'ssd');
    c.s.security.sub = true;
    c.s.stage = C.WEATHER_STAGE - 1;
    expect(servicesUnlocked(c.s)).not.toContain('weather');
    c.s.stage = C.BANK_STAGE;
    expect(servicesUnlocked(c.s)).toEqual(expect.arrayContaining(['weather', 'bank']));
  });

  it('banks want strict SLAs, redundant fast disks and pay more', () => {
    const t = setup();
    t.s.research.done.push('platform2', 'ssd', 'nvme', 'cpu12', 'ram32', 'raid5');
    t.s.rep = 60;
    for (let i = 0; i < 20; i++) {
      const o = makeOffer(t.s, 'b' + i, { svc: 'bank', tier: 3 });
      expect(o.sla).toBeGreaterThanOrEqual(0.999);
      expect(o.req.tol).toBe(1);
      expect(o.req.tier).toBeGreaterThanOrEqual(2);
    }
    expect(osSupports('windows', 'bank')).toBe(true);
    expect(osSupports('windows', 'weather')).toBe(false);
  });

  it('weather runs are short and want many cores; ARM servers suit them', () => {
    const t = setup();
    t.s.research.done.push('platform2', 'ssd', 'nvme', 'cpu12', 'ram32', 'ram128', 'dual', 'arm', 'arm2', 'raid5');
    t.s.rep = 80;
    for (let i = 0; i < 20; i++) {
      const o = makeOffer(t.s, 'w' + i, { svc: 'weather', tier: 4 });
      expect(o.days).toBeLessThanOrEqual(2);
      expect(o.sla).toBeLessThanOrEqual(0.995);
      expect(o.req.os).toBeUndefined();
    }
    const ref = referenceBuild(reqFor('weather', 5).req, t.s.research.done)!;
    expect(partOf(ref.mb, 'mb')!.socket).toBe('ARM1');
  });
});
