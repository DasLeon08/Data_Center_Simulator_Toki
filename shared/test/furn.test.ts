// Furnishing: things go where there is room and never in the way, make rooms cosy, can be used, and travel along when a
// data center is shared or rebuilt.
import { describe, expect, it } from 'vitest';
import { CUPS, SIGN_MAX, COSY_HEARTS, COSY_MOOD, FURN, FURN_BACK, FURN_BY_ID, FURN_ROOM, FURN_SAYS, OFFICE, RACK, ROOM, SAVE_VERSION, allHearts, cosyHearts, cosyPoints, crewWish, findPath, fromShowcase, furnBad, furnBox, furnSpot, migrate, remixGame, roomHearts, solidFurn, toSave, toShowcase, workSpot, type SimEvent } from '../src/index';
import { setup } from './helpers';

const game = () => { const t = setup({ capital: 5_000_000 }); t.s.nextInc = t.s.nextDecision = 1e9; for (const r of ['roomA', 'office', 'hall'] as const) t.s.rooms[r].owned = true; return t; };
const at = (t: ReturnType<typeof game>, x: number, z: number) => { t.s.players.p1.x = x; t.s.players.p1.z = z; };
/** Puts something down with the player standing nearby. */
const put = (t: ReturnType<typeof game>, k: string, x: number, z: number, col = 0) => { at(t, x, FURN_BY_ID[k].wall ? z + 1.4 : z + 1.1); return t.cmd({ c: 'furn', a: 'put', k, x, z: FURN_BY_ID[k].wall ? z + 0.3 : z, col }); };
const last = (t: ReturnType<typeof game>) => Object.values(t.s.furn).at(-1)!;

describe('furnishing', () => {
  it('the list: 75 different things in eleven groups, at sensible prices, each with what it needs', () => {
    expect(FURN).toHaveLength(75); expect(new Set(FURN.map((f) => f.id)).size).toBe(75); expect(new Set(FURN.map((f) => f.group)).size).toBe(11);
    for (const f of FURN) { expect(f.price, f.id).toBeGreaterThanOrEqual(f.gift ? 0 : f.group === 'cat' ? 10 : 60); expect(f.cosy).toBeGreaterThan(0); expect(!!f.wall && !!f.flat).toBe(false); expect(f.use === 'say', f.id).toBe(!!FURN_SAYS[f.id]); if (f.wall) expect(f.hz).toBe(0); }
  });

  it('stands where one puts it, costs its price, and brings most of it back when sold', () => {
    const t = game(), money = t.s.money; expect(put(t, 'sofa', 12, 3.5, 3)).toBe(true); const f = last(t); expect(f).toMatchObject({ k: 'sofa', room: 'roomA', c: 3 }); expect(money - t.s.money).toBe(900);
    at(t, 12.5, 4.6); expect(t.cmd({ c: 'furn', a: 'move', id: f.id, x: 13, z: 3.25, col: 99 })).toBe(true); expect(f.x).toBe(13); expect(f.c).toBe(5); expect(money - t.s.money).toBe(900);
    expect(t.cmd({ c: 'furn', a: 'sell', id: f.id })).toBe(true); expect(t.s.furn[f.id]).toBeUndefined(); expect(money - t.s.money).toBe(900 - 900 * FURN_BACK); expect(t.cmd({ c: 'furn', a: 'sell', id: f.id })).toBe(false);
    t.s.money = 10; expect(put(t, 'sofa', 12, 3.5)).toBe(false); at(t, 3, 3); expect(t.cmd({ c: 'furn', a: 'put', k: 'cactus', x: 12, z: 3.5 })).toBe(false);
  });

  it('never blocks a rack, a door, the ramp, a desk or a person', () => {
    const t = game(), s = t.s; s.players.p1.x = 3.4; s.players.p1.z = 3.4;
    for (const r of ['closet', 'roomA', 'hall', 'office'] as const) for (const sl of ROOM[r].slots) { const w = sl.z + (sl.dir === 0 ? 1 : -1) * (RACK.d / 2 + 0.4); expect(furnBad(s, 'cactus', sl.x, sl.z), r).toBeTruthy(); expect(furnBad(s, 'cactus', sl.x, w), r).toBeTruthy(); }
    expect(furnBad(s, 'armchair', 6.6, 3.3)).toBe('fu_free'); expect(furnBad(s, 'cactus', 0.9, 3.5)).toBe('fu_free'); expect(furnBad(s, 'cactus', 3.2, 0.6)).toBe('fu_taken'); expect(furnBad(s, 'cactus', OFFICE.desks[1].x, OFFICE.desks[1].z)).toBe('fu_taken');
    s.players.p1.x = 12; s.players.p1.z = 3.5; expect(furnBad(s, 'armchair', 12, 3.5)).toBe('fu_person'); expect(furnBad(s, 'cactus', 200, 200)).toBe('fu_room'); s.rooms.roomA.owned = false; expect(furnBad(s, 'cactus', 12, 3.5)).toBe('fu_room');
  });

  it('a row of sofas may not cut a room in two', () => {
    const t = game(), r = ROOM.hall, mid = (r.z0 + r.z1) / 2; let last2: string | null = null, n = 0; t.s.players.p1.x = 3.4; t.s.players.p1.z = 3.4;
    // A wall of armchairs across the middle, wherever there is room for one: at some point the answer is no.
    for (let x = r.x0 + 0.5; x < r.x1; x += 0.125) { const bad = furnBad(t.s, 'armchair', x, mid); if (!bad) { const p = furnSpot('armchair', x, mid)!; t.s.furn['q' + n] = { id: 'q' + n++, k: 'armchair', room: 'hall', x: p.x, z: p.z, c: 0 }; } else if (bad === 'fu_way') last2 = bad; }
    for (const [i, sl] of r.slots.entries()) { const w = workSpot('hall:' + i)!; expect(findPath(t.s, 'hq', 3.4, 3.4, w.x, w.z), 'slot ' + sl.x).not.toBeNull(); }
    expect(n).toBeGreaterThan(3); expect(last2 === 'fu_way' || n >= FURN_ROOM || n > 8).toBe(true);
  });

  it('robots walk around what stands on the floor, and over a rug', () => {
    const t = game(); expect(put(t, 'rug', 12, 3.5)).toBe(true); expect(solidFurn(t.s, () => true)).toHaveLength(0); expect(put(t, 'football', 12, 3.5)).toBe(true); const b = furnBox(last(t));
    const p = findPath(t.s, 'hq', 10.5, 3.5, 13.7, 3.5)!; expect(p).not.toBeNull(); for (let i = 0; i + 1 < p.length; i += 2) expect(Math.abs(p[i] - b.x) < b.hx && Math.abs(p[i + 1] - b.z) < b.hz).toBe(false); expect(put(t, 'roundrug', 12, 3.5)).toBe(false);
  });

  it('pictures hang on tall walls, side by side, and not over a door', () => {
    const t = game(); expect(put(t, 'poster', 14, 0, 7)).toBe(true); expect(last(t)).toMatchObject({ z: 0, c: 7 }); expect(put(t, 'clock', 14.1, 0)).toBe(false); expect(put(t, 'clock', 15, 0)).toBe(true);
    const h = ROOM.hall; if (h.z0 > 0) expect(furnBad(t.s, 'poster', 20, h.z0 + 0.3)).toBe('fu_low');
  });

  it('gets cosier with every different thing, not with twenty cacti; the office feels it', () => {
    const t = game(); expect(cosyHearts(0)).toBe(0); expect(cosyHearts(COSY_HEARTS[4])).toBe(5); const s = t.s, add = (k: string, n: number, room = 'office') => { for (let i = 0; i < n; i++) s.furn[k + i] = { id: k + i, k, room: room as never, x: 20, z: 5, c: 0 }; };
    add('cactus', 20); expect(cosyPoints(s, 'office')).toBe(1.5); const mood = crewWish(s, 'res', false).to; add('sofa', 1); add('aquarium', 1); add('rug', 1); expect(roomHearts(s, 'office')).toBe(2); expect(crewWish(s, 'res', false).to).toBe(mood + 2 * COSY_MOOD); expect(allHearts(s)).toBe(2);
    s.furn = {}; s.rep = 50; expect(put(t, 'football', 12, 3.5)).toBe(true); expect(s.rep).toBe(51); expect(s.stats.cosy).toBe(1); t.cmd({ c: 'furn', a: 'sell', id: last(t).id }); put(t, 'football', 12, 3.5); expect(s.rep).toBe(51);
  });

  it('things can be used: they go on and off, tell something, or count points', () => {
    const t = game(), ev: SimEvent[] = []; const emit = t.sim.emit; t.sim.emit = (e) => { ev.push(e); emit(e); }; const use = () => t.cmd({ c: 'furn', a: 'use', id: last(t).id });
    put(t, 'floorlamp', 11, 3.5); use(); expect(last(t).off).toBe(true); use(); expect(last(t).off).toBeUndefined();
    put(t, 'dart', 12.5, 0); expect(use()).toBe(true); const f = last(t), hi = f.hi!; expect(hi).toBeGreaterThan(2); expect(use()).toBe(false); for (let i = 0; i < 12; i++) { t.run(3); use(); } expect(f.hi).toBeGreaterThanOrEqual(hi); expect(ev.filter((e) => e.e === 'furn' && e.best).length).toBeGreaterThan(0);
    put(t, 'telescope', 13, 3.5); use(); const e = ev.at(-1)!; expect(e.e === 'furn' && e.n < FURN_SAYS.telescope).toBe(true); put(t, 'cactus', 14, 3.5); expect(use()).toBe(false); at(t, 3, 3); expect(t.cmd({ c: 'furn', a: 'use', id: f.id })).toBe(false);
  });

  it('the arcade machine keeps the three best of every game, for a franc a round', () => {
    const t = game(); put(t, 'arcade', 12, 3.5); const f = last(t), m = t.s.money, score = (g: string, n: number) => t.cmd({ c: 'furn', a: 'score', id: f.id, g, n }); expect(t.cmd({ c: 'furn', a: 'use', id: f.id })).toBe(false);
    for (const n of [120, 450, 90, 300, 0, 1e12]) expect(score('stack', n)).toBe(true); expect(f.hs!.stack.map((x) => x[0])).toEqual([99_990, 450, 300]); expect(m - t.s.money).toBe(6); expect(score('schach', 5)).toBe(false); expect(score('cable', NaN)).toBe(false); expect(score('cable', -5)).toBe(false); expect(f.hs!.cable).toBeUndefined();
    put(t, 'cactus', 14, 3.5); expect(t.cmd({ c: 'furn', a: 'score', id: last(t).id, g: 'stack', n: 5 })).toBe(false);
  });

  it('comes along in saves, in shared data centers and in a rebuilt one; broken entries stay out', () => {
    const t = game(); put(t, 'sofa', 12, 3.5, 2); put(t, 'poster', 14, 0, 3); const save = JSON.parse(JSON.stringify(toSave(t.s, { gid: 'g', name: 'n', mode: 'endless', created: 1, updated: 1, played: 0 }))); expect(Object.keys(migrate(save).state.furn)).toHaveLength(2);
    const old = JSON.parse(JSON.stringify(save)); old.v = 43; delete old.state.furn; expect(migrate(old).state.furn).toEqual({}); expect(migrate(JSON.parse(JSON.stringify(old))).v).toBe(SAVE_VERSION);
    const sc = JSON.parse(JSON.stringify(toShowcase(t.s))); sc.fu.push(['nichts', 'roomA', 1, 1, 0, 0], ['sofa', 'toString', 1, 1, 0, 0], ['sofa', 'roomA', null, 1, 0, 0], ['cactus', 'roomA', 1e9, -5, 77, 0], 5); const v = fromShowcase(sc)!; const l = Object.values(v.s.furn); expect(l).toHaveLength(3); expect(l[0]).toMatchObject({ k: 'sofa', c: 2 }); expect(l[2].x).toBeLessThan(ROOM.roomA.x1); expect(l[2].c).toBe(0);
    const re = remixGame(sc); expect(Object.values(re!.furn).map((f) => f.k)).toEqual(expect.arrayContaining(['sofa', 'poster']));
  });
  it('trophies: brought in once each, never for sale, and a save keeps them', () => {
    const t = game(), s = t.s; expect(Object.keys(CUPS).sort()).toEqual(FURN.filter((f) => f.group === 'cup').map((f) => f.id).sort()); expect(new Set(Object.values(CUPS)).size).toBe(12); expect(t.cmd({ c: 'cup', id: 'cupknot' })).toBe(true); expect(t.cmd({ c: 'cup', id: 'cupknot' })).toBe(false); expect(s.auction.free.cupknot).toBe(1); for (const id of ['sofa', '__proto__', 'constructor', '', 7]) expect(t.cmd({ c: 'cup', id } as never)).toBe(false); expect(s.cups).toEqual(['cupknot']);
    const money = s.money; expect(put(t, 'cupknot', 12.5, 3.5)).toBe(true); expect(s.money).toBe(money); const f = last(t); expect(t.cmd({ c: 'furn', a: 'sell', id: f.id })).toBe(true); expect(s.money).toBe(money); expect(s.auction.free.cupknot).toBe(1); expect(put(t, 'cupgate', 12.5, 3.5)).toBe(false);
    const copy = () => migrate(JSON.parse(JSON.stringify({ v: SAVE_VERSION, meta: {}, state: s }))).state; expect(copy().cups).toEqual(['cupknot']); (s as { cups: unknown }).cups = 'all'; expect(copy().cups).toBeUndefined();
  });
  it('the sign shows what somebody writes, cleaned and not too long, and nothing else can be written on', () => {
    const t = game(), s = t.s; expect(put(t, 'ledsign', 14, 0)).toBe(true); const f = last(t), say = (name: unknown) => t.cmd({ c: 'furn', a: 'text', id: f.id, name } as never); expect(say('  Kaffee \u0007 <b>ist</b>  fertig ')).toBe(true); expect(f.tx).toBe('Kaffee b ist /b fertig'); expect(say('x'.repeat(200))).toBe(true); expect(f.tx).toHaveLength(SIGN_MAX); expect(say('')).toBe(true); expect(f.tx).toBeUndefined(); expect(say(7)).toBe(true); expect(f.tx).toBeUndefined(); expect(t.cmd({ c: 'furn', a: 'use', id: f.id })).toBe(false);
    put(t, 'cactus', 12, 3.5); expect(t.cmd({ c: 'furn', a: 'text', id: last(t).id, name: 'hi' })).toBe(false);
  });
});
