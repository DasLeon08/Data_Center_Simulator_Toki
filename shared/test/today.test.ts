// The daily challenge (10.0): the same task for everyone on a UTC day, one game day long, points at the end.
import { describe, expect, it } from 'vitest';
import { C, Sim, TODAY_CHEAP, TODAY_DAYS, challengesOpen, decisionsOpen, modMul, newGame, offlineReport, todayDef, todayKey, todayLeftMs, todayOpts, todayScore, type SimEvent } from '../src/index';
import { setup } from './helpers';

const start = (date: string) => {
  const s = newGame(todayOpts(date));
  const sim = new Sim(s);
  const events: SimEvent[] = [];
  sim.emit = (e) => events.push(e);
  sim.addPlayer('p1', 'P');
  return { s, sim, events };
};

describe('daily challenge', () => {
  it('is the same task for the same UTC day and changes at midnight UTC', () => {
    expect(todayKey(Date.UTC(2026, 11, 20, 23, 59))).toBe('2026-12-20');
    expect(todayKey(Date.UTC(2026, 11, 21, 0, 0))).toBe('2026-12-21');
    expect(todayLeftMs(Date.UTC(2026, 11, 20, 23, 0))).toBe(3_600_000);
    expect(todayDef('2026-12-20')).toEqual(todayDef('2026-12-20'));
    const a = start('2026-12-20'), b = start('2026-12-20');
    expect(b.s.rng).toBe(a.s.rng);
    for (let i = 0; i < 240; i++) { a.sim.step(0.5); b.sim.step(0.5); }
    expect(Object.keys(a.s.offers).length).toBeGreaterThan(0);
    expect(Object.values(b.s.offers).map((o) => [o.req, o.pay])).toEqual(Object.values(a.s.offers).map((o) => [o.req, o.pay]));
    // A month gives different tasks: several focuses, start money and twists.
    const days = Array.from({ length: 31 }, (_, i) => todayDef(todayKey(Date.UTC(2027, 0, 1 + i))));
    expect(new Set(days.map((d) => JSON.stringify(d.focus))).size).toBeGreaterThanOrEqual(6);
    expect(new Set(days.map((d) => d.capital)).size).toBeGreaterThanOrEqual(5);
    expect(new Set(days.map((d) => d.twist)).size).toBe(5);
    expect(new Set(days.map((d) => d.seed)).size).toBe(31);
  });

  it('starts like a scenario of the day: its money, research, season and twist', () => {
    const date = Array.from({ length: 60 }, (_, i) => todayKey(Date.UTC(2027, 0, 1 + i))).find((d) => todayDef(d).twist === 'cheap')!;
    const d = todayDef(date);
    const { s } = start(date);
    expect(s.money).toBe(d.capital);
    for (const r of d.research) expect(s.research.done).toContain(r);
    expect(Math.floor(s.time / (C.SEASON_DAYS * C.DAY)) % 4).toBe(d.season);
    expect(modMul(s, 'kwh')).toBeCloseTo(TODAY_CHEAP);
    expect(s.scenario).toMatchObject({ id: 'today', date, done: false });
    expect(s.scenario!.until - s.time).toBe(TODAY_DAYS * C.DAY);
    // Like a scenario: no decision cards, no challenges.
    expect(decisionsOpen(s)).toBe(false);
    expect(challengesOpen(s)).toBe(false);
  });

  it('counts income minus penalties and reports them once at the end; the game goes on', () => {
    const { s, sim, events } = start('2026-12-20');
    s.stats.earned = 5000;
    s.stats.pens = 1200;
    expect(todayScore(s)).toBe(3800);
    s.time = s.scenario!.until - 1;
    sim.step(0.5); sim.step(0.5); sim.step(0.5);
    for (let i = 0; i < 20; i++) sim.step(0.5);
    const ends = events.filter((e) => e.e === 'today');
    expect(ends).toHaveLength(1);
    expect(ends[0]).toMatchObject({ e: 'today', date: '2026-12-20' });
    expect(s.scenario!.done).toBe(true);
    expect(s.scenario!.score).toBe((ends[0] as { score: number }).score);
    expect(events.some((e) => e.e === 'scenario')).toBe(false);
  });

  it('pays no offline income while it runs, and penalties add up', () => {
    const { s } = start('2026-12-20');
    s.rate = 500;
    expect(offlineReport(s, 3 * 3600_000)).toBeNull();
    s.scenario!.done = true;
    expect(offlineReport(s, 3 * 3600_000)).not.toBeNull();
    const t = setup();
    const id = t.server();
    const cid = t.contract(id, { sla: 0.999, pay: 100 });
    t.s.contracts[cid].grace = 0;
    t.cmd({ c: 'power', server: id, on: false });
    t.run(20);
    expect(t.s.stats.pens).toBe(t.s.ledger.pen);
    expect(t.s.stats.pens).toBeGreaterThan(0);
  });
});
