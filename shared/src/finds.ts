// Finds: things from the history of computing that turn up in the rooms of the headquarters, one at a time. Whoever picks
// one up reads its true story and what Ruth remembers about it; every row of six that is complete is worth a little.
import { C } from './catalog';
import { furnBad } from './furn';
import { rnd } from './gen';
import { paperOn } from './paper';
import { ROOMS } from './world';
import type { SimState } from './types';

export const FIND_SETS = ['calc', 'store', 'link', 'hand'] as const;
export type FindSet = (typeof FIND_SETS)[number];
/** The 24 things: calculating, storing, connecting, operating. */
export const FINDS: { id: string; set: FindSet }[] = ([
  ['calc', ['abacus', 'sliderule', 'tube', 'transistor', 'calculator', 'chip']],
  ['store', ['punchcard', 'corememory', 'floppy8', 'cassette', 'floppy3', 'tapereel']],
  ['link', ['morse', 'telex', 'coupler', 'coax', 'modem', 'pager']],
  ['hand', ['typekey', 'lightpen', 'trackball', 'woodmouse', 'fanfold', 'joystick']],
] as [FindSet, string[]][]).flatMap(([set, l]) => l.map((id) => ({ id, set })));
export const FIND_BY_ID = Object.fromEntries(FINDS.map((f) => [f.id, f])) as Record<string, (typeof FINDS)[number]>;
export const findsOf = (set: FindSet) => FINDS.filter((f) => f.set === set);
/** Minutes until the first one, and from one that was picked up to the next (between these two). */
export const FIND_FIRST = 6 * 60, FIND_GAP: [number, number] = [780, 1300];
/** How near one has to be, and what a find and a complete row bring. */
export const FIND_REACH = 1.7, FIND_REP = 0.5, FIND_ROW = { money: 2500, rep: 2 };

export interface FindState { got: string[]; cur: { id: string; room: string; x: number; z: number; t: number } | null; next: number }
export const newFinds = (time = 8 * 60): FindState => ({ got: [], cur: null, next: time + FIND_FIRST });
export const findsOn = paperOn;

/** A free place somewhere in an owned room of the headquarters, where it is in nobody's way. */
export function findPlace(s: SimState): { room: string; x: number; z: number } | null {
  const rooms = ROOMS.filter((r) => r.site === 'hq' && s.rooms[r.id]?.owned);
  for (let i = 0; i < 40 && rooms.length; i++) {
    const r = rooms[Math.floor(rnd(s) * rooms.length)], x = r.x0 + 0.5 + rnd(s) * (r.x1 - r.x0 - 1), z = r.z0 + 0.5 + rnd(s) * (r.z1 - r.z0 - 1);
    // Not right in front of somebody: it wants to be found.
    if (furnBad(s, 'cactus', x, z) === null && !Object.values(s.players).some((p) => p.on && Math.hypot(p.x - x, p.z - z) < 3)) return { room: r.id, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
  }
  return null;
}
/** Once a minute: lays out the next thing when it is time. */
export function stepFinds(s: SimState) {
  const f = s.finds;
  if (f.cur || s.time < f.next || !findsOn(s)) return;
  const left = FINDS.filter((x) => !f.got.includes(x.id));
  if (!left.length) return;
  // Mostly from a row that has been begun, so that rows get finished.
  const begun = left.filter((x) => f.got.some((g) => FIND_BY_ID[g]?.set === x.set)), pool = begun.length && rnd(s) < 0.6 ? begun : left, at = findPlace(s);
  if (!at) { f.next = s.time + 60; return; }
  f.cur = { id: pool[Math.floor(rnd(s) * pool.length)].id, ...at, t: s.time };
}
/** Picks it up; true when that completes a row. */
export function takeFind(s: SimState): { id: string; row: FindSet | null } | null {
  const f = s.finds, c = f.cur;
  if (!c) return null;
  f.cur = null; f.next = Math.round(s.time + FIND_GAP[0] + rnd(s) * (FIND_GAP[1] - FIND_GAP[0]));
  if (!f.got.includes(c.id)) f.got.push(c.id);
  const set = FIND_BY_ID[c.id].set, row = findsOf(set).every((x) => f.got.includes(x.id)) ? set : null;
  s.rep = Math.min(100, s.rep + FIND_REP + (row ? FIND_ROW.rep : 0)); if (row) s.money += FIND_ROW.money;
  return { id: c.id, row };
}
/** How long the finds take if every one is picked up at once, in days (for the handbook and the tests). */
export const findDays = () => (FIND_FIRST + ((FIND_GAP[0] + FIND_GAP[1]) / 2) * (FINDS.length - 1)) / C.DAY;
