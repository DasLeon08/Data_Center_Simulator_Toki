import { describe, expect, it } from 'vitest';
import { AWARD_MIN, C, SAVE_VERSION, SEASON_LEN, YEAR_MIN, awardParts, medalOf, migrate, toSave } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
/** A small running data center with three customers. */
function three(o: Parameters<typeof setup>[0] = {}): T {
  const t = setup({ capital: 200_000, ...o });
  for (let i = 0; i < 3; i++) { const id = t.server({}, 'raid1', 'web', 1 + i * 2); t.contract(id, { days: 60 }); }
  t.run(20, 1);
  return t;
}
/** Jumps to just before the end of the season `n` (1 = the first) and lets the jury come. */
function toSeasonEnd(t: T, n = 1) {
  t.s.time = n * SEASON_LEN - 20;
  t.s.ledger.day = Math.floor(t.s.time / C.DAY);
  t.run(30, 1);
}
const awardEvents = (t: T) => t.events.filter((e) => e.e === 'award') as { e: 'award'; k: string; medal: number; score: number; prize: number }[];

describe('the data center award', () => {
  it('the jury rates the season and pays a prize for a medal', () => {
    const t = three();
    t.s.award.pue = [1.35, 1.4];
    t.s.award.green = [60, 70];
    const money = t.s.money;
    toSeasonEnd(t);
    const ev = awardEvents(t);
    expect(ev).toHaveLength(1);
    expect(ev[0].k).toBe('season');
    expect(ev[0].medal).toBeGreaterThanOrEqual(2);
    expect(ev[0].prize).toBeGreaterThanOrEqual(AWARD_MIN[ev[0].medal]);
    expect(t.s.money - money).toBeGreaterThan(ev[0].prize - 1000);
    expect(t.s.awards).toHaveLength(1);
    // A new season starts with clean notes.
    expect(t.s.award.breaches).toBe(0);
  });

  it('breaches, lost customers, things on the floor and broken parts cost marks', () => {
    const t = three();
    const before = awardParts(t.s);
    expect(before.up).toBe(100);
    expect(before.tidy).toBe(100);
    t.s.award.breaches = 2; t.s.award.lost = 1;
    t.s.items.x1 = { id: 'x1', kind: 'part', part: 'hdd2', loc: { t: 'floor', x: 2, z: 2 } } as never;
    const sv = Object.values(t.s.servers)[0];
    sv.fanBad = true;
    const after = awardParts(t.s);
    expect(after.up).toBe(100 - 24 - 25);
    expect(after.tidy).toBe(100 - 10 - 5);
    expect(medalOf(90)).toBe(3); expect(medalOf(72)).toBe(2); expect(medalOf(60)).toBe(1); expect(medalOf(40)).toBe(0);
  });

  it('a small data center and the sandbox get no visit', () => {
    const t = setup({ capital: 200_000 });
    toSeasonEnd(t);
    expect(awardEvents(t)).toHaveLength(0);
    expect(t.toasts()).toContain('t.awardSkip');
    const sb = three({ sandbox: true });
    toSeasonEnd(sb);
    expect(awardEvents(sb)).toHaveLength(0);
  });

  it('four good seasons make the data center of the year', () => {
    const t = three();
    for (let i = 1; i <= 3; i++) t.s.awards.push({ t: i * SEASON_LEN, k: 'season', medal: 3, score: 90 });
    t.s.award.pue = [1.3]; t.s.award.green = [100];
    toSeasonEnd(t, 4);
    const ev = awardEvents(t);
    expect(ev.map((e) => e.k)).toEqual(['season', 'year']);
    expect(ev[1].prize).toBeGreaterThanOrEqual(YEAR_MIN);
    expect(t.s.awards.at(-1)!.k).toBe('year');
  });

  it('a version 23 save gets empty notes', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 23;
    delete save.state.award; delete save.state.awards;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.award).toEqual({ breaches: 0, lost: 0, pue: [], green: [] });
    expect(m.state.awards).toEqual([]);
  });
});
