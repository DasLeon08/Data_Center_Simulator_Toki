// Where things are on the picture of the world. The world is seen from above: x runs to the right, z down the screen,
// and one metre is 40 pixels. Things that stand up (racks, walls, cabinets) show their top and the side facing south.
import { DOORS, FIX, FIX2, RACK, ROOMS, SITES, rackDef, unitsOf, type Box, type DoorDef, type RoomDef, type SiteId } from '@dcs/shared';
import type { Rect } from './draw';

/** Pixels per metre. */
export const S = 40;
/** Free border around the building, so the tall north walls and the signs have room. */
export const OX = 24, OY = 72;
export const wx = (x: number) => Math.round(x * S) + OX;
export const wy = (z: number) => Math.round(z * S) + OY;
export const WORLD_W = wx(Math.max(...ROOMS.map((r) => r.x1))) + 24;
/** The part of the world picture that shows one site: its rooms, with room for the tall walls, the signs and the way out.
 *  Only this part is drawn while the player is there. */
export function siteBounds(site: SiteId): Rect {
  const rooms = ROOMS.filter((r) => r.site === site);
  const x0 = wx(Math.min(...rooms.map((r) => r.x0))) - 34, x1 = wx(Math.max(...rooms.map((r) => r.x1))) + 34;
  const y0 = wy(Math.min(...rooms.map((r) => r.z0))) - 70, y1 = wy(Math.max(...rooms.map((r) => r.z1))) + 40;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
export const WORLD_H = wy(Math.max(...ROOMS.map((r) => r.z1))) + 24;

/** Walls: how far the face of a north wall reaches into the room and above its line, and how thick a wall is seen from above. */
export const WALL_IN = 16, WALL_UP = 34, WALL_T = 6;

export const RACK_W = 24, RACK_H = 52, RACK_RISE = 12;
/** First row of the device bay inside the picture of a rack, and the height of one rack unit there. */
export const RACK_BAY = 9, RACK_U = 2;

export function rackRect(id: string): Rect | null {
  const d = rackDef(id);
  return d ? { x: wx(d.x) - RACK_W / 2, y: wy(d.z - RACK.d / 2) - RACK_RISE, w: RACK_W, h: RACK_H } : null;
}
export const slotRect = (x: number, z: number): Rect => ({ x: wx(x) - RACK_W / 2, y: wy(z - RACK.d / 2), w: RACK_W, h: RACK.d * S });

export const BENCH: Rect = { x: wx(FIX.bench.x - FIX.bench.hx), y: wy(FIX.bench.z - FIX.bench.hz) - 6, w: FIX.bench.hx * 2 * S, h: FIX.bench.hz * 2 * S + 6 };
export const TERMINAL: Rect = { x: wx(FIX.terminal.x) - 14, y: wy(0) - 30, w: 28, h: 52 };
export const ROUTER: Rect = { x: wx(FIX.router.x) - 14, y: wy(7) - 3 - 14, w: 28, h: 14 };
/** The picture of a box that stands on the floor: its top and, `rise` pixels high, its front. */
export const boxRect = (b: Box, rise = 8): Rect => ({ x: wx(b.x - b.hx), y: wy(b.z - b.hz) - rise, w: Math.round(b.hx * 2 * S), h: Math.round(b.hz * 2 * S) + rise });
export const upsRect = (site: SiteId): Rect => boxRect(SITES[site].ups);
export const upsSpot = (site: SiteId): Rect => { const r = upsRect(site); return { x: r.x, y: r.y + 8, w: r.w, h: r.h - 8 }; };
export const UPS: Rect = upsRect('hq');
export const UPS_SPOT: Rect = upsSpot('hq');

/** Furniture of the second site: the spare parts cabinet against the north wall and the fiber panel on it. */
export const shelfRect = (site: SiteId): Rect => { const b = SITES[site].shelf ?? FIX2.shelf; return { x: wx(b.x - b.hx), y: wy(b.z - b.hz) - 34, w: Math.round(b.hx * 2 * S), h: Math.round(b.hz * 2 * S) + 34 }; };
export const fiberRect = (site: SiteId): Rect => { const f = SITES[site].fiber ?? FIX2.fiber; return { x: wx(f.x) - 14, y: wy(f.z - FIX2.fiber.z) - 30, w: 28, h: 24 }; };
export const SHELF: Rect = shelfRect('dc2');
export const FIBER: Rect = fiberRect('dc2');
/** The doors to the street: the roller shutter of the ramp, and the entrance of the second site. */
export const exitRect = (site: SiteId): Rect => {
  const e = SITES[site].exit;
  return { x: wx(e.x - e.hx) - 4, y: wy(e.z - e.hz), w: 12, h: Math.round(e.hz * 2 * S) };
};
/** The charging station of the robots: a low cabinet against the wall. */
export const dockRect = (site: SiteId): Rect => boxRect(SITES[site].dock, 10);

/** A cooling unit that stands on the floor (the one of the first room hangs on the wall instead). */
export const onFloor = (c: Box) => c.y - c.hy < 0.5;
export function coolerRect(c: Box): Rect {
  if (!onFloor(c)) return { x: wx(c.x - c.hx), y: wy(c.z - c.hz), w: wx(7) - WALL_T / 2 - wx(c.x - c.hx), h: c.hz * 2 * S };
  return { x: wx(c.x - c.hx), y: wy(c.z - c.hz) - 10, w: c.hx * 2 * S, h: c.hz * 2 * S + 10 };
}

export function doorRect(d: DoorDef): Rect {
  return d.axis === 'x' ? { x: wx(d.at) - 6, y: wy(d.from), w: 12, h: (d.to - d.from) * S } : { x: wx(d.from), y: wy(d.at) - 8, w: (d.to - d.from) * S, h: WALL_IN + 8 };
}

/** Loose things on the floor, on the ramp or on the workbench. `lift` raises them onto the bench top. */
export function crateRect(x: number, z: number): Rect { return { x: wx(x) - 11, y: wy(z) - 14, w: 22, h: 24 }; }
export function partRect(x: number, z: number, flat: boolean): Rect { return flat ? { x: wx(x) - 10, y: wy(z) - 5, w: 20, h: 10 } : { x: wx(x) - 6, y: wy(z) - 6, w: 12, h: 11 }; }
export function serverRect(x: number, z: number, model: string, lift = 0): Rect {
  const f = unitsOf(model) * 2;
  return { x: wx(x) - 10, y: wy(z) - 13 - f - lift, w: 20, h: 26 + f };
}
export const BENCH_LIFT = 8;

/** Middle points of the ceiling lamps of a room: a loose grid. Only their light on the floor is seen. */
export function lamps(r: RoomDef): [number, number][] {
  const nx = Math.max(1, Math.round((r.x1 - r.x0) / 3.5)), nz = Math.max(1, Math.round((r.z1 - r.z0) / 3.5)), out: [number, number][] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push([r.x0 + ((i + 0.5) * (r.x1 - r.x0)) / nx, r.z0 + ((j + 0.5) * (r.z1 - r.z0)) / nz]);
  return out;
}

/** The rows of rack places of a room: places that share a line and a direction. */
export function rackRows(r: RoomDef): { z: number; dir: number; x0: number; x1: number }[] {
  const rows = new Map<string, { z: number; dir: number; x0: number; x1: number }>();
  for (const sl of r.slots) {
    const k = sl.z + '|' + sl.dir, row = rows.get(k);
    if (row) { row.x0 = Math.min(row.x0, sl.x); row.x1 = Math.max(row.x1, sl.x); } else rows.set(k, { z: sl.z, dir: sl.dir, x0: sl.x, x1: sl.x });
  }
  return [...rows.values()];
}

export interface Side { axis: 'x' | 'z'; at: number; lo: number; hi: number; inward: number }
export const sidesOf = (r: RoomDef): Side[] => [
  { axis: 'z', at: r.z0, lo: r.x0, hi: r.x1, inward: 1 }, { axis: 'z', at: r.z1, lo: r.x0, hi: r.x1, inward: -1 },
  { axis: 'x', at: r.x0, lo: r.z0, hi: r.z1, inward: 1 }, { axis: 'x', at: r.x1, lo: r.z0, hi: r.z1, inward: -1 },
];
export const doorsOn = (side: Side, id: string): DoorDef[] => DOORS.filter((d) => d.axis === side.axis && d.at === side.at && (d.a === id || d.b === id)).sort((a, b) => a.from - b.from);

/**
 * The stretches of the north wall of a room. Where another room of the player lies behind it the wall is cut low,
 * so that room stays in view; everywhere else it stands tall.
 */
export function northSegs(r: RoomDef, owned: (id: string) => boolean): { x0: number; x1: number; tall: boolean }[] {
  const behind = ROOMS.filter((o) => o.z1 === r.z0 && o.x1 > r.x0 && o.x0 < r.x1);
  const cuts = [...new Set([r.x0, r.x1, ...behind.flatMap((o) => [o.x0, o.x1]).filter((x) => x > r.x0 && x < r.x1)])].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((x0, i) => {
    const x1 = cuts[i + 1], mid = (x0 + x1) / 2;
    const n = behind.find((o) => o.x0 <= mid && o.x1 >= mid);
    return { x0, x1, tall: !(n && owned(n.id)) };
  });
}

/** "A-3" style label for a rack. */
export function rackLabel(id: string): string {
  const [room, slot] = id.split(':');
  const letter = room === 'closet' ? 'L' : room === 'roomA' ? 'A' : room === 'roomB' ? 'B' : room === 'hall' ? 'H' : room === 'dc2' ? 'Z' : room === 'campus' ? 'K' : room === 'office' ? 'O' : room === 'nord' ? 'N' : room === 'sued' ? 'S' : room === 'see' ? 'W' : room === 'stadt' ? 'C' : room === 'bunker' ? 'R' : room === 'island' ? 'I' : room === 'wueste' ? 'D' : room === 'hafen' ? 'P' : room === 'alpen' ? 'M' : room === 'arktis' ? 'X' : room === 'tropen' ? 'T'
    // The second sites of a kind: the letters still free.
    : room === 'nord2' ? 'Q' : room === 'stadt2' ? 'J' : room === 'hafen2' ? 'E' : room === 'wueste2' ? 'V' : room === 'island2' ? 'U' : room === 'tropen2' ? 'G' : room === 'alpen2' ? 'F'
    // All letters are taken: the moon and the ship get two.
    : room === 'mond' ? 'MO' : room === 'mars' ? 'MA' : room === 'schiff' ? 'SH' : 'Y';
  return letter + (Number(slot) + 1);
}
