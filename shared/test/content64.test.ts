// More of the same (6.4): megaprojects and parts that fill gaps.
import { describe, expect, it } from 'vitest';
import { MEGAS, PARTS, PART_LIST, TOWER_PAY, WINDPARK_W, fusionW, megaPay, referenceBuild } from '../src/index';
import { setup } from './helpers';

describe('more content (6.4)', () => {
  it('the wind farm brings green power, the radio tower money every hour', () => {
    const t = setup({ capital: 5_000_000 });
    t.s.mega.windpark = { stage: 2, until: null };
    t.s.mega.tower = { stage: 3, until: null };
    expect(fusionW(t.s)).toBe(2 * WINDPARK_W);
    expect(megaPay(t.s)).toBe(3 * TOWER_PAY);
    const m = t.s.money;
    t.run(60, 1);
    expect(t.s.money - m).toBeGreaterThan(3 * TOWER_PAY * 0.9);
    expect(MEGAS.length).toBeGreaterThanOrEqual(8);
  });

  it('a megaproject is built stage by stage', () => {
    const t = setup({ capital: 5_000_000 });
    expect(t.cmd({ c: 'mega', id: 'tower' })).toBe(true);
    t.run(6 * 60 + 2, 2);
    expect(t.s.mega.tower!.stage).toBe(1);
  });

  it('the new parts fill gaps without being a bargain', () => {
    expect(PART_LIST.length).toBe(86);
    const perUnit = (id: string, k: 'cores' | 'gb' | 'tb') => PARTS[id].price / (PARTS[id] as unknown as Record<string, number>)[k];
    expect(perUnit('cpu_v6', 'cores')).toBeGreaterThanOrEqual(perUnit('cpu_v4', 'cores'));
    expect(perUnit('hdd4', 'tb')).toBeGreaterThan(perUnit('hdd8', 'tb'));
    expect(perUnit('ram4_64', 'gb')).toBeGreaterThanOrEqual(perUnit('ram4_32', 'gb') * 0.95);
    // The first reference build stays the same simple machine.
    expect(referenceBuild({ svc: 'web', cores: 2, ram: 4, tb: 1 }, [])!.cpu).toBe('cpu_v4');
  });
});
