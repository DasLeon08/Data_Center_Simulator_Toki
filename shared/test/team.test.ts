// Team jobs: offered only while two people play, and each kind can only be done together.
import { describe, expect, it } from 'vitest';
import { C, DOORS, FIX, HEAVY_APART, HEAVY_START, JOB_TIME, OFFICE, ROOM, SAVE_VERSION, SYNC_HOLD, SYNC_ROUNDS, TEAM_ALONE, TEAM_FIRST, TEAM_GAP, TEAM_LEVELS, TEAM_MIN, TEAM_PAY, TEAM_REST, TEAM_WAIT, migrate, rackDef, relayBest, roomAt, teamKinds, teamLevel, teamOpen, teamPay, teamPlaces, teamReward, toSave, type SimEvent, type TeamKind } from '../src/index';
import { setup } from './helpers';

type T = ReturnType<typeof setup>;
/** Two people in a data center with every room of the headquarters. */
function two(rooms = ['roomA', 'roomB', 'hall']): T {
  const t = setup({ diff: 1, capital: 100000 });
  t.sim.addPlayer('p2', 'Bea');
  for (const r of rooms) t.s.rooms[r].owned = true;
  t.s.nextInc = 1e9;
  return t;
}
const ask = (t: T, kind: TeamKind) => { t.s.team.asked = 0; expect(t.cmd({ c: 'team', a: 'ask', kind })).toBe(true); return t.s.team.cur!; };
const go = (t: T, pid: string, x: number, z: number) => t.cmd({ c: 'move', x, z, yaw: 0, pitch: 0 }, pid);
const events = (t: T) => t.events.filter((e) => e.e === 'team') as Extract<SimEvent, { e: 'team' }>[];
/** Both walk the load along a line of points, one ahead of the other. */
function carry(t: T, points: [number, number][]) {
  for (const [x, z] of points) for (let k = 0; k < 4; k++) {
    const j = t.s.team.cur; if (!j) return;
    const p1 = t.s.players.p1, p2 = t.s.players.p2;
    go(t, 'p1', p1.x + (x + 0.6 - p1.x) / (4 - k), p1.z + (z - p1.z) / (4 - k));
    go(t, 'p2', p2.x + (x - 0.6 - p2.x) / (4 - k), p2.z + (z - p2.z) / (4 - k));
    t.run(0.25);
  }
}

describe('team jobs', () => {
  it('are offered only while two people play, and go away without an answer', () => {
    const solo = setup({ diff: 1 }); solo.run(TEAM_FIRST + 20);
    expect(solo.s.team.cur).toBeNull();
    expect(solo.cmd({ c: 'team', a: 'ask' })).toBe(false);
    const t = two();
    t.run(TEAM_FIRST + 3);
    expect(t.s.team.cur).toMatchObject({ on: false, n: 2 });
    t.run(TEAM_WAIT + 2);
    expect(t.s.team.cur).toBeNull();
    expect(t.s.team.next).toBeGreaterThan(t.s.time + TEAM_GAP - 10);
    expect(teamOpen(two().s)).toBe(true);
    const sand = setup({ sandbox: true }); sand.sim.addPlayer('p2', 'B');
    expect(teamOpen(sand.s)).toBe(false);
    // Carrying needs another room, the spots need enough of them.
    expect(teamKinds(two([]).s)).toEqual(['relay']);
    expect(teamKinds(two().s)).toEqual(['heavy', 'sync', 'relay']);
  });

  it('can be turned down, asked for and given up', () => {
    const t = two(); t.run(TEAM_FIRST + 3);
    expect(t.cmd({ c: 'team', a: 'no' }, 'p2')).toBe(true);
    expect(t.s.team.cur).toBeNull();
    ask(t, 'relay');
    expect(t.cmd({ c: 'team', a: 'ask' })).toBe(false);
    expect(t.cmd({ c: 'team', a: 'no' })).toBe(false);
    t.cmd({ c: 'team', a: 'stop' });
    expect(events(t).at(-1)).toMatchObject({ ok: false, reward: 0 });
    // A short rest before the next one.
    expect(t.cmd({ c: 'team', a: 'ask' })).toBe(false);
    t.run(TEAM_REST + 1);
    expect(t.cmd({ c: 'team', a: 'ask' })).toBe(true);
  });

  it('heavy: only two people move the load, and it arrives in the farthest room', () => {
    const t = two(), j = ask(t, 'heavy');
    expect([j.x, j.z]).toEqual([HEAVY_START.x, HEAVY_START.z]);
    go(t, 'p1', 20, 12);
    expect(t.cmd({ c: 'team', a: 'hold' })).toBe(false);
    go(t, 'p1', HEAVY_START.x + 0.6, HEAVY_START.z); go(t, 'p2', HEAVY_START.x - 0.6, HEAVY_START.z);
    expect(t.cmd({ c: 'team', a: 'hold' })).toBe(true);
    // Alone it does not move, and whoever walks off lets go.
    go(t, 'p1', HEAVY_START.x + 1.5, HEAVY_START.z); t.run(1);
    expect(t.s.team.cur!.x).toBe(HEAVY_START.x);
    go(t, 'p1', HEAVY_START.x + 4, HEAVY_START.z); t.run(1);
    expect(t.s.players.p1.hold).toBeNull();
    // Together: to the door of room B, through it, and on into the hall.
    go(t, 'p1', HEAVY_START.x + 0.6, HEAVY_START.z);
    expect(t.cmd({ c: 'team', a: 'hold' }, 'p1')).toBe(true);
    expect(t.cmd({ c: 'team', a: 'hold' }, 'p2')).toBe(true);
    expect(t.cmd({ c: 'take', part: 'hdd2' }, 'p2')).toBe(false);
    const m = t.s.money;
    carry(t, [[1.9, 6.4], [1.9, 9], [6, 12], [10, 12], [13, 12], [18, 12.2], [22, 12.2], [25, 12.2], [26.6, 12.2]]);
    const e = events(t).at(-1)!;
    expect(e).toMatchObject({ kind: 'heavy', ok: true, level: 1, up: true, fast: true });
    expect(t.s.money).toBeGreaterThanOrEqual(m + TEAM_MIN);
    expect([t.s.players.p1.hold, t.s.players.p2.hold]).toEqual([null, null]);
  });

  it('heavy: the load slips when the two drift apart', () => {
    const t = two(); ask(t, 'heavy');
    go(t, 'p1', HEAVY_START.x + 0.6, HEAVY_START.z); go(t, 'p2', HEAVY_START.x - 0.6, HEAVY_START.z);
    t.cmd({ c: 'team', a: 'hold' }, 'p1'); t.cmd({ c: 'team', a: 'hold' }, 'p2'); t.run(0.5);
    go(t, 'p1', HEAVY_START.x - 0.6 + HEAVY_APART + 0.3, HEAVY_START.z); t.run(0.5);
    expect(t.toasts()).toContain('t.teamSlip');
    expect(t.s.team.cur!.hold).toEqual([]);
    expect(t.s.players.p2.hold).toBeNull();
  });

  it('sync: all spots have to be covered at the same time, round after round', () => {
    const t = two(), j = ask(t, 'sync');
    expect(j.spots!.length).toBe(2);
    // One person alone, or both on the same spot, is not enough.
    const [a, b] = j.spots!;
    go(t, 'p1', a.x, a.z); go(t, 'p2', a.x, a.z); t.run(SYNC_HOLD + 2);
    expect(t.s.team.cur!.round).toBe(0);
    go(t, 'p2', b.x, b.z); t.run(1); go(t, 'p2', 3, 3); t.run(0.5);
    expect(t.s.team.cur!.held).toBe(0);
    for (let r = 0; r < SYNC_ROUNDS; r++) {
      const [c, d] = t.s.team.cur!.spots!;
      expect(Math.hypot(c.x - d.x, c.z - d.z)).toBeGreaterThan(1.5);
      go(t, 'p1', c.x, c.z); go(t, 'p2', d.x, d.z);
      t.run(SYNC_HOLD + 0.5);
      if (r < SYNC_ROUNDS - 1) expect(t.s.team.cur!.round).toBe(r + 1);
    }
    expect(events(t).at(-1)).toMatchObject({ kind: 'sync', ok: true });
  });

  it('sync: has a spot for everybody, and one less when somebody leaves', () => {
    const t = two(); t.sim.addPlayer('p3', 'Cem'); t.sim.addPlayer('p4', 'Dia');
    expect(ask(t, 'sync').spots!.length).toBe(4);
    t.sim.dropPlayer('p4'); t.run(0.5);
    expect(t.s.team.cur!.spots!.length).toBe(3);
  });

  it('relay: a server built by one, racked by the next and cabled by another hand', () => {
    const t = two(); ask(t, 'relay');
    const make = (who: string) => {
      go(t, who, 3.2, 1.4);
      const spec = ['mb_a1', 'cpu_v4', 'ram4_8', 'hdd2', 'hdd2', 'psu300', 'nic1'];
      for (const p of ['case1u', ...spec]) t.s.inv[p] = (t.s.inv[p] ?? 0) + 1;
      const old = new Set(Object.keys(t.s.servers));
      t.cmd({ c: 'benchNew', case: 'case1u', slot: 0 }, who);
      const id = Object.keys(t.s.servers).find((k) => !old.has(k))!;
      for (const p of spec) expect(t.cmd({ c: 'benchAdd', server: id, part: p }, who), p).toBe(true);
      return id;
    };
    const rack = (id: string, who: string, u: number) => { const d = rackDef('closet:0')!; go(t, who, 3.2, 1.4); expect(t.cmd({ c: 'grab', id }, who)).toBe(true); go(t, who, d.x, d.z - 1); expect(t.cmd({ c: 'rackInsert', rack: 'closet:0', u }, who)).toBe(true); };
    const cable = (id: string, who: string) => { const d = rackDef('closet:0')!; go(t, who, d.x, d.z - 1); t.cmd({ c: 'cableStart', dev: id, k: 'pwr' }, who); expect(t.cmd({ c: 'cableEnd', dev: 'pdu:closet:0' }, who)).toBe(true); t.cmd({ c: 'power', server: id, on: true }, who); t.run(20); };
    // All by one person: nice, but not what was asked for.
    const own = make('p1'); rack(own, 'p1', 1); cable(own, 'p1');
    expect(t.s.servers[own].pw).toBe('on');
    expect(t.s.team.cur).toBeTruthy();
    const id = make('p1'); rack(id, 'p2', 3);
    expect(relayBest(t.s.team.cur!)).toBeTruthy();
    cable(id, 'p1');
    expect(events(t).at(-1)).toMatchObject({ kind: 'relay', ok: true });
  });

  it('end after their time, and without blame when the other one is gone', () => {
    const t = two(); ask(t, 'sync'); t.run(JOB_TIME.sync + 1);
    expect(events(t).at(-1)).toMatchObject({ ok: false });
    const u = two(); ask(u, 'heavy');
    go(u, 'p2', HEAVY_START.x, HEAVY_START.z + 0.6); u.cmd({ c: 'team', a: 'hold' }, 'p2');
    u.sim.dropPlayer('p2'); u.run(5);
    expect(u.s.team.cur!.hold).toEqual([]);
    // Back in time: it goes on, and the clock had stopped.
    u.sim.addPlayer('p2', 'Bea'); u.run(2);
    expect(u.s.team.cur).toBeTruthy();
    u.sim.dropPlayer('p2'); u.run(TEAM_ALONE + 2);
    expect(u.s.team.cur).toBeNull();
    expect(events(u).length).toBe(0);
    expect(u.toasts()).toContain('t.teamGone');
  });

  it('attune the team: every level pays a little more, but only together', () => {
    const t = two();
    expect(teamPay(t.s)).toBe(1);
    TEAM_LEVELS.forEach((n, i) => { t.s.team.n = n; expect(teamLevel(t.s)).toBe(i + 1); expect(teamPay(t.s)).toBeCloseTo(1 + TEAM_PAY * (i + 1), 6); });
    t.sim.dropPlayer('p2');
    expect(teamPay(t.s)).toBe(1);
    t.s.rate = 10000;
    expect(teamReward(t.s, true)).toBeGreaterThan(teamReward(t.s));
  });

  it('send nobody into a wall, a rack or a piece of furniture', () => {
    for (const [room, x, z] of teamPlaces()) {
      const r = roomAt(x, z)!;
      expect(r.id, `${x}/${z}`).toBe(room);
      for (const sl of ROOM[room].slots) expect(Math.abs(sl.x - x) > 0.65 || Math.abs(sl.z - z) > 0.85, `rack at ${x}/${z}`).toBe(true);
      const boxes = [...r.coolers, ...(room === 'closet' ? [FIX.bench, FIX.terminal, FIX.ups] : []), ...(room === 'office' ? [...OFFICE.desks, OFFICE.coffee, OFFICE.sofa, OFFICE.plant] : [])];
      for (const b of boxes) expect(Math.abs(b.x - x) > b.hx + 0.3 || Math.abs(b.z - z) > b.hz + 0.3, `furniture at ${x}/${z}`).toBe(true);
      expect(Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z)).toBeGreaterThan(0.6);
    }
    expect(DOORS.length).toBeGreaterThan(3);
  });

  it('come to an older save with nothing done, and end with the session', () => {
    const t = two(); ask(t, 'sync');
    const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 })));
    expect(save.state.team.cur).toBeNull();
    save.v = 35; delete save.state.team;
    expect(migrate(save).state.team).toEqual({ n: 0, next: 0, asked: 0, cur: null, done: { heavy: 0, sync: 0, relay: 0 } });
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(36);
    expect(C.DAY).toBe(1440);
  });
});
