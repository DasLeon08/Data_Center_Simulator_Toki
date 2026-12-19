// More of the same: stories, challenges and megaprojects added in 6.0.
import { describe, expect, it } from 'vitest';
import { CHALLENGES, MEGA_BY_ID, STORIES, UPLINK_LEVELS, chalProgress, megaStage, plantPower, uplinkMbps } from '../src/index';
import { setup } from './helpers';

const ch = (id: string) => CHALLENGES.find((c) => c.id === id)!;
const build = (t: ReturnType<typeof setup>, id: string) => { const d = MEGA_BY_ID[id], st = megaStage(t.s, id as never); expect(t.cmd({ c: 'mega', id })).toBe(true); t.run(d.hours[st] * 60 + 2, 2); };

describe('more content (6.0)', () => {
  it('ten stories, each with its chapters', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(10);
    for (const s of STORIES) { expect(s.chapters.length).toBeGreaterThanOrEqual(3); expect(s.bonus).toBeGreaterThan(0); }
  });

  it('the new challenges count what they say', () => {
    const t = setup({ capital: 500_000 });
    t.s.revN = 50;
    t.s.awards = [1, 2, 3].map((i) => ({ t: i, k: 'season' as const, medal: 3, score: 90 }));
    t.s.mega = { cable: { stage: 3, until: null }, fusion: { stage: 3, until: null }, ring: { stage: 2, until: null } };
    t.s.stats.weather = 10;
    for (const r of Object.values(t.s.rooms)) r.owned = true;
    expect(chalProgress(t.s, ch('reviews50')).done).toBe(true);
    expect(chalProgress(t.s, ch('gold3')).done).toBe(true);
    expect(chalProgress(t.s, ch('mega3')).cur).toBe(2);
    expect(chalProgress(t.s, ch('weather10')).done).toBe(true);
    expect(chalProgress(t.s, ch('sites9')).done).toBe(true);
    expect(CHALLENGES.length).toBeGreaterThanOrEqual(30);
  });

  it('the hydrogen store adds green power and the fiber ring uplink', () => {
    const t = setup({ capital: 5_000_000 });
    const up = UPLINK_LEVELS[t.s.infra.uplink].mbps, pw = plantPower(t.s);
    build(t, 'ring');
    expect(uplinkMbps(t.s)).toBeCloseTo(up * 1.1);
    build(t, 'hydrogen');
    expect(plantPower(t.s) - pw).toBeCloseTo(800_000, -3);
  });

  it('a finished weather simulation is counted', () => {
    const t = setup({ capital: 100_000 });
    t.s.research.done.push('platform2');
    const id = t.server({}, 'raid1', 'weather');
    t.contract(id, { days: 1 });
    const c = Object.values(t.s.contracts)[0];
    c.req.svc = 'weather';
    c.end = t.s.time + 2;
    t.run(3, 1);
    expect(t.s.stats.weather).toBe(1);
  });
});
