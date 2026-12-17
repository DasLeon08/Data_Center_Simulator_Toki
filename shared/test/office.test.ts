import { describe, expect, it } from 'vitest';
import { C, OFFICE, PARTS, SAVE_VERSION, STAFF, makeOffer, migrate, partPrice, roomUnlocked, toSave } from '../src/index';
import { setup } from './helpers';

function officeGame() {
  const t = setup({ capital: 500_000 });
  expect(t.cmd({ c: 'hire', role: 'tech', on: true })).toBe(false);
  expect(t.cmd({ c: 'buyRoom', room: 'office' })).toBe(true);
  return t;
}

describe('office and team', () => {
  it('the office opens at career stage 5', () => {
    const t = setup({ mode: 'career' });
    t.s.stage = 4;
    expect(roomUnlocked(t.s, 'office')).toBe(false);
    t.s.stage = C.OFFICE_STAGE;
    expect(roomUnlocked(t.s, 'office')).toBe(true);
  });

  it('staff cost a daily wage, kept apart in the ledger', () => {
    const t = officeGame();
    for (const r of STAFF) expect(t.cmd({ c: 'hire', role: r.id, on: true })).toBe(true);
    const day = STAFF.reduce((a, r) => a + r.wage, 0);
    t.run(60, 1);
    // An hour of wages, scaled by the difficulty's cost factor like rent and fees.
    expect(t.s.ledger.wage).toBeGreaterThan(day / 24 * 0.5);
    expect(t.s.ledger.wage).toBeLessThan(day / 24 * 1.5);
    t.cmd({ c: 'hire', role: 'res', on: false });
    expect(t.s.staff.res).toBe(false);
  });

  it('the buyer makes parts cheaper and shipping free', () => {
    const t = officeGame();
    const before = partPrice(t.s, 'hdd2');
    t.cmd({ c: 'hire', role: 'buy', on: true });
    expect(partPrice(t.s, 'hdd2')).toBe(Math.round(PARTS.hdd2.price * (1 - C.BUY_OFF)));
    expect(partPrice(t.s, 'hdd2')).toBeLessThan(before);
    const money = t.s.money;
    t.cmd({ c: 'order', parts: { hdd2: 2 }, express: false });
    expect(money - t.s.money).toBe(partPrice(t.s, 'hdd2') * 2);
  });

  it('the salesperson gets better offers, the researcher faster research, the technician faster setup', () => {
    const t = officeGame();
    const a = makeOffer({ ...t.s, rng: 5 } as never, 'a', { svc: 'web', tier: 1 });
    t.cmd({ c: 'hire', role: 'sales', on: true });
    const b = makeOffer({ ...t.s, rng: 5 } as never, 'b', { svc: 'web', tier: 1 });
    expect(b.pay).toBeGreaterThan(a.pay);
    t.cmd({ c: 'hire', role: 'res', on: true });
    t.s.research.cur = { id: 'cpu12', left: 100 };
    t.run(10, 1);
    expect(t.s.research.cur!.left).toBeCloseTo(100 - 10 * C.RES_FAST, 0);
    t.cmd({ c: 'hire', role: 'tech', on: true });
    const sv = t.build();
    t.rackIt(sv);
    t.cmd({ c: 'power', server: sv, on: true });
    t.run(15);
    t.cmd({ c: 'setRaid', server: sv, level: 'raid1' });
    const job = t.s.servers[sv].job!;
    t.run(2, 1);
    expect(job.left).toBeCloseTo(C.JOB_RAID - 2 * C.TECH_FAST, 0);
  });

  it('coffee makes a player faster for a while, at the machine only', () => {
    const t = officeGame();
    const pl = t.s.players.p1;
    expect(t.cmd({ c: 'coffee' })).toBe(false);
    pl.x = OFFICE.coffee.x; pl.z = OFFICE.coffee.z - 1;
    expect(t.cmd({ c: 'coffee' })).toBe(true);
    expect(pl.coffee).toBe(t.s.time + C.COFFEE_TIME);
  });

  it('a version 12 save gets an empty office', () => {
    const t = setup();
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))) as any;
    save.v = 12;
    delete save.state.staff; delete save.state.rooms.office; delete save.state.ledger.wage;
    const m = migrate(save);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.state.staff.tech).toBe(false);
    expect(m.state.rooms.office.owned).toBe(false);
    expect(m.state.ledger.wage).toBe(0);
  });
});
