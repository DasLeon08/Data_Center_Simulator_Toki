import { describe, expect, it } from 'vitest';
import { RACK, ROOM, Sim, fromShowcase, postCheck, remixGame, showcaseText, toShowcase, type SimState } from '../src/index';
import { setup } from './helpers';

/** Runs a remix for a while and gives what a player would see: running, reachable, hot, tripped. */
function play(s: SimState, minutes = 120) {
  const sim = new Sim(s);
  const keys: string[] = [];
  sim.emit = (e) => { if (e.e === 'toast') keys.push(e.key); };
  sim.addPlayer('p1', 'Tester');
  for (let t = 0; t < minutes; t += 0.5) sim.step(0.5);
  const svs = Object.values(s.servers);
  return {
    on: svs.filter((v) => v.pw === 'on').length,
    online: svs.filter((v) => v.online).length,
    hot: Object.values(s.rooms).filter((r) => r.owned && r.temp >= 30).length,
    trips: Object.values(s.racks).filter((r) => r.trip).length,
    keys,
  };
}

describe('building on a shared data center', () => {
  it('starts a sandbox with the same racks and servers, set up and running', () => {
    const t = setup({ capital: 100_000 });
    t.server({}, 'raid1', 'web', 1);
    t.server({ case: 'case2u', mb: 'mb_a1', disks: ['hdd2', 'hdd2', 'hdd2'] }, 'raid5', 'db', 3);
    t.s.company.color = 4; t.s.company.deco = { closet: ['plants'] };
    const s = remixGame(showcaseText(t.s)!, { seed: 1, from: 'abc_123' })!;
    expect(s.sandbox).toBe(true);
    expect(s.remixOf).toBe('abc_123');
    expect(s.company.color).toBe(4);
    expect(s.company.deco.closet).toEqual(['plants']);
    // No customers, money or awards of the original.
    expect(Object.keys(s.contracts)).toHaveLength(0);
    expect(Object.keys(s.racks)).toEqual(Object.keys(t.s.racks));
    const mine = (st: SimState) => Object.values(st.servers).filter((v) => v.loc.t === 'rack')
      .map((v) => [v.case, v.mb, v.cpus.join(), v.ram.length, v.disks.length, v.raid, v.os, v.svc, (v.loc as { u: number }).u].join('|')).sort();
    expect(mine(s)).toEqual(mine(t.s));
    const r = play(s);
    expect(r.on).toBe(2);
    expect(r.online).toBe(2);
    expect(r.hot + r.trips).toBe(0);
    expect(r.keys).not.toContain('t.roomHot');
    // The sandbox starts with the title of its reputation, without a message about it.
    expect(r.keys).not.toContain('t.newTitle');
  });

  it('gives servers of older showcases (without builds) a standard build that boots', () => {
    const t = setup({ capital: 100_000 });
    t.server({}, 'raid1', 'web', 1);
    const sc = toShowcase(t.s);
    // As older versions shared it: no builds, no cooling or network levels; and a GPU server in it.
    const old = { ...sc, srv: [...sc.srv.map((e) => e.slice(0, 8)), ['closet:0', 3, 'case4u', 'G', 2, 2, 'hdd2', 1]], cool: undefined, net: undefined };
    const s = remixGame(JSON.stringify(old))!;
    const svs = Object.values(s.servers);
    expect(svs).toHaveLength(2);
    for (const v of svs) {
      expect(postCheck(v).errors).toEqual([]);
      expect(v.os).toBe('linux');
      expect(v.svc).toBeNull();
    }
    expect(svs.find((v) => v.case === 'case4u')!.gpus).toHaveLength(2);
    const r = play(s);
    expect(r.online).toBe(2);
  });

  it('sizes power strips, switches, the uplink and cooling so a full hall runs', () => {
    const racks: unknown[] = [], srv: unknown[] = [];
    for (let i = 0; i < ROOM.hall.slots.length; i++) {
      racks.push(['hall:' + i, 0, 0, 0]);
      // Four GPU servers with impossible eight cards each, no switch, no line to the router.
      for (let u = 1; u + 3 <= RACK.units - 4; u += 4) srv.push(['hall:' + i, u, 'case4u', 'G' + u, 8, 2, 'nvme2', 1]);
    }
    // A rack whose eight servers fill every outlet of its strip, and whose switch was in another rack.
    racks.push(['roomA:0', 0, 0, 0]);
    for (let u = 1; u <= 8; u++) srv.push(['roomA:0', u, 'case1u', 'W' + u, 0, 2, 'hdd2', 1]);
    const s = remixGame({ v: 1, co: {}, rooms: ['closet', 'roomA', 'roomB', 'hall'], racks, srv, sw: [], links: [], st: {} })!;
    const n = Object.keys(s.servers).length;
    expect(n).toBe(ROOM.hall.slots.length * 4 + 8);
    const r = play(s, 180);
    expect(r.on).toBe(n);
    expect(r.online).toBe(n);
    expect(r.hot + r.trips).toBe(0);
  });

  it('keeps nothing invalid: no build that does not fit, no strange ids', () => {
    expect(remixGame('nonsense')).toBeNull();
    expect(remixGame({ v: 9 })).toBeNull();
    const sc = {
      v: 1, rooms: ['closet'], racks: [['closet:0', 0, 0, 0]], sw: [['closet:0', 20, 'sw8']], links: [['closet:0', 'router']], st: {},
      srv: [
        // A 4U board in a 1U case, a CPU for another socket, Windows with a GPU service: each build is refused.
        ['closet:0', 1, 'case1u', 'a', 0, 2, 'hdd2', 1, ['mb_g8', 'cpu_v4', 1, 'ram4_8', 1, 'psu300', 'nic1', '', 'raid1', 'linux', 'web']],
        ['closet:0', 2, 'case1u', 'b', 0, 2, 'hdd2', 1, ['mb_a1', 'cpu_x', 1, 'ram4_8', 1, 'psu300', 'nic1', '', 'raid1', 'linux', 'web']],
        ['closet:0', 3, 'case1u', 'c', 0, 2, 'hdd2', 1, ['mb_a1', 'cpu_v4', 1, 'ram4_8', 1, 'psu300', 'nic1', '', 'raid1', 'windows', 'gpu']],
        ['closet:0', 4, 'case1u', 'd', 0, 2, 'hdd2', 1, ['mb_a1', 'cpu_v4', 99, 'ram4_8', 99, 'psu300', 'nic1', '', 'raid9', 'dos', 'evil']],
      ],
    };
    const vis = fromShowcase(sc)!;
    const byName = Object.fromEntries(Object.values(vis.s.servers).map((v) => [v.name, v]));
    expect(byName.a.mb).toBeNull();
    expect(byName.b.mb).toBeNull();
    // A valid board with a service its system cannot run: the parts stay, the service does not.
    expect(byName.c.svc).toBeNull();
    expect(byName.d.cpus.length).toBe(1);
    expect(byName.d.raid).toBeNull();
    const s = remixGame(sc, { from: '../../etc' })!;
    expect(s.remixOf).toBeUndefined();
    for (const v of Object.values(s.servers)) expect(postCheck(v).errors).toEqual([]);
  });

  it('shares a remix with the original named, and still fits Toki when the data center is huge', () => {
    const t = setup({ capital: 100_000 });
    t.server({}, 'raid1', 'web', 1);
    const txt = showcaseText(t.s)!;
    expect(JSON.parse(txt).srv[0]).toHaveLength(9);
    // A data center too big for builds and lines still goes out, without them.
    const st: SimState = JSON.parse(JSON.stringify(t.s));
    const proto = Object.values(st.servers)[0];
    for (let i = 0; i < 1200; i++) st.servers['x' + i] = { ...proto, id: 'x' + i, name: 'S'.repeat(16) };
    const out = showcaseText(st);
    expect(out).not.toBeNull();
    expect(out!.length).toBeLessThanOrEqual(100_000);
    expect(JSON.parse(out!).srv[0]).toHaveLength(8);
  });
});
