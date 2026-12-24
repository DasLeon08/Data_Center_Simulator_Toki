// The finds: one after another they turn up in owned rooms, in nobody's way, are picked up by whoever stands next to
// them, make rows of six, and never come twice.
import { describe, expect, it } from 'vitest';
import { C, FINDS, FIND_FIRST, FIND_GAP, FIND_REACH, FIND_ROW, FIND_SETS, ROOM, SAVE_VERSION, findDays, findPlace, findsOf, findsOn, furnBad, migrate, newFinds, stepFinds, toSave } from '../src/index';
import { setup } from './helpers';

const game = (seed = 5) => { const t = setup({ seed, diff: 0 }); for (const r of ['roomA', 'office', 'hall'] as const) t.s.rooms[r].owned = true; return t; };
const pick = (t: ReturnType<typeof game>) => { const s = t.s, c = s.finds.cur!; s.players.p1.x = c.x + 0.5; s.players.p1.z = c.z; return t.cmd({ c: 'find' }); };

describe('finds', () => {
  it('four rows of six different things', () => { expect(FINDS).toHaveLength(24); expect(new Set(FINDS.map((f) => f.id)).size).toBe(24); for (const x of FIND_SETS) expect(findsOf(x)).toHaveLength(6); expect(findDays()).toBeGreaterThan(12); expect(findDays()).toBeLessThan(25); });

  it('the first one after a few hours, always in an owned room, where nothing is in the way', () => {
    const t = game(), s = t.s; s.time = 8 * 60 + FIND_FIRST - 2; t.sim.step(0.25); expect(s.finds.cur).toBeNull(); s.time = 8 * 60 + FIND_FIRST; for (let i = 0; i < 8; i++) t.sim.step(0.25); const c = s.finds.cur!; expect(c).toBeTruthy(); expect(s.rooms[c.room].owned).toBe(true);
    for (let i = 0; i < 60; i++) { const p = findPlace(s)!, r = ROOM[p.room]; expect(p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1).toBe(true); expect(r.site).toBe('hq'); expect(Math.hypot(p.x - s.players.p1.x, p.z - s.players.p1.z)).toBeGreaterThan(2.9); }
    // Furniture does not go on top of it, everything else goes on.
    expect(furnBad(s, 'cactus', c.x, c.z)).toBe('fu_find'); const only = game(); for (const r of Object.keys(only.s.rooms)) only.s.rooms[r].owned = false; expect(findPlace(only.s)).toBeNull(); only.s.time = 5 * C.DAY; stepFinds(only.s); expect(only.s.finds.cur).toBeNull(); expect(only.s.finds.next).toBeGreaterThan(only.s.time);
  });

  it('one has to stand next to it; the next one takes its time; rows bring money and reputation; none comes twice', () => {
    const t = game(), s = t.s, seen: string[] = [], rows: string[] = [], on = t.sim.emit; t.sim.emit = (e) => { if (e.e === 'find') { seen.push(e.id); if (e.row) rows.push(e.row); } on(e); }; expect(t.cmd({ c: 'find' })).toBe(false); let paid = 0;
    for (let i = 0; i < 24; i++) {
      s.time = s.finds.next; stepFinds(s); const c = s.finds.cur!; expect(c, 'find ' + i).toBeTruthy(); s.players.p1.x = c.x + FIND_REACH + 0.3; s.players.p1.z = c.z; expect(t.cmd({ c: 'find' })).toBe(false); const m = s.money, r = rows.length; expect(pick(t)).toBe(true); if (rows.length > r) { paid++; expect(s.money - m).toBe(FIND_ROW.money); } else expect(s.money).toBe(m);
      expect(s.finds.cur).toBeNull(); expect(s.finds.next - s.time).toBeGreaterThanOrEqual(FIND_GAP[0]); expect(s.finds.next - s.time).toBeLessThanOrEqual(FIND_GAP[1]);
    }
    expect(new Set(seen).size).toBe(24); expect(paid).toBe(4); expect(new Set(rows).size).toBe(4); s.time = s.finds.next + 9 * C.DAY; stepFinds(s); expect(s.finds.cur).toBeNull(); expect(t.cmd({ c: 'find' })).toBe(false);
  });

  it('stays away from short rounds and comes into older saves', () => {
    const t = game(); expect(findsOn(t.s)).toBe(true); expect(findsOn({ ...t.s, mode: 'tutorial' })).toBe(false); t.s.time = 9000; const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))); save.v = 44; delete save.state.finds; const m = migrate(save); expect(m.v).toBe(SAVE_VERSION); expect(m.state.finds).toEqual(newFinds(9000));
  });
});
