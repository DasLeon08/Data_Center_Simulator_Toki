// The time-lapse retrospective (10.2): times to show, and the data center as it stood at each of them.
import { describe, expect, it } from 'vitest';
import { C, RETRO_MAX, RETRO_MIN, newGame, pastState, retroInfo, retroStart, retroTimes } from '../src/index';
import { setup } from './helpers';

describe('retrospective', () => {
  it('has nothing to show before anything is built', () => {
    const s = newGame({ mode: 'endless', seed: 3 });
    expect(retroStart(s)).toBeNull();
    expect(retroTimes(s)).toEqual([]);
  });

  it('rebuilds the past from when things were bought and built', () => {
    const t = setup({ capital: 500_000 });
    const t0 = t.s.time;
    const a = t.server();
    expect(t.s.servers[a].at).toBeGreaterThanOrEqual(t0);
    t.run(C.DAY);
    expect(t.cmd({ c: 'buyRoom', room: 'roomA' })).toBe(true);
    expect(t.s.rooms.roomA.since).toBe(t.s.time);
    expect(t.cmd({ c: 'buyRack', room: 'roomA', slot: 0 })).toBe(true);
    expect(t.s.racks['roomA:0'].at).toBe(t.s.time);
    t.run(C.DAY);
    const b = t.server({}, 'raid1', 'web', 5);
    t.run(60);

    const times = retroTimes(t.s);
    expect(times.length).toBeGreaterThanOrEqual(RETRO_MIN + 1);
    expect(times.length).toBeLessThanOrEqual(RETRO_MAX + 1);
    expect(times.at(-1)).toBe(t.s.time);
    // Before anything: no servers, no second room, but the first rack stands from the start.
    const first = pastState(t.s, times[0]);
    expect(Object.keys(first.servers)).toEqual([]);
    expect(first.rooms.roomA.owned).toBe(false);
    expect(first.racks['closet:0']).toBeTruthy();
    expect(first.racks['roomA:0']).toBeUndefined();
    // After the first day: the first server, not yet the second.
    const mid = pastState(t.s, t0 + C.DAY - 1);
    expect(Object.keys(mid.servers)).toEqual([a]);
    // Today: as it is now, and the live game is untouched.
    const last = pastState(t.s, times.at(-1)!);
    expect(Object.keys(last.servers).sort()).toEqual([a, b].sort());
    expect(last.rooms.roomA.owned).toBe(true);
    expect(Object.keys(last.cables).length).toBe(Object.values(t.s.cables).filter((c) => c.b).length);
    expect(t.s.rooms.roomA.owned).toBe(true);
    expect(Object.keys(t.s.players)).toHaveLength(1);
    // Cables only between things that were there.
    for (const c of Object.values(mid.cables)) for (const d of [c.a.d, c.b!.d]) if (d in t.s.servers) expect(mid.servers[d], d).toBeTruthy();
    const info = retroInfo(t.s, last);
    expect(info).toMatchObject({ servers: 2, rooms: 2, sites: 1 });
    expect(info.day).toBe(Math.floor(t.s.time / C.DAY) + 1);
  });

  it('keeps long games to a few dozen pictures', () => {
    const t = setup();
    t.server();
    t.s.time += 200 * C.DAY;
    expect(retroTimes(t.s).length).toBe(RETRO_MAX + 1);
  });
});
