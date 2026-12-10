// Static layout of the building. Units are metres; x points east, z south, y up.
import { PARTS } from './catalog';
import type { RoomId, SimState } from './types';

export const RACK = { w: 0.6, d: 1.0, h: 2.0, units: 20, u0: 0.14, uh: 0.09 };
export const CEILING = 3;

export interface SlotDef { x: number; z: number; dir: 0 | 2 }
export interface RoomDef {
  id: RoomId;
  x0: number; z0: number; x1: number; z1: number;
  price: number;
  /** Rent per day. */
  rent: number;
  /** Heat capacity in watt-minutes per degree. */
  cth: number;
  /** Passive heat loss in watts per degree above ambient. */
  loss: number;
  maxCool: number;
  slots: SlotDef[];
  /** Cooling unit boxes: centre and half extents. */
  coolers: Box[];
}
export interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number }

function row(x0: number, z: number, n: number, dir: 0 | 2, step = 0.65): SlotDef[] {
  return Array.from({ length: n }, (_, i) => ({ x: +(x0 + i * step).toFixed(2), z, dir }));
}

export const ROOMS: RoomDef[] = [
  {
    id: 'closet', x0: 0, z0: 0, x1: 7, z1: 7, price: 0, rent: 60, cth: 420, loss: 45, maxCool: 2,
    slots: row(4.6, 6.45, 2, 2),
    coolers: [{ x: 6.82, y: 2.0, z: 1.3, hx: 0.14, hy: 0.28, hz: 0.5 }],
  },
  {
    id: 'roomA', x0: 7, z0: 0, x1: 18, z1: 7, price: 8000, rent: 320, cth: 950, loss: 80, maxCool: 3,
    slots: [...row(9.2, 0.6, 5, 0), ...row(9.2, 6.4, 5, 2)],
    coolers: [{ x: 17.45, y: 0.95, z: 2.2, hx: 0.45, hy: 0.95, hz: 0.7 }],
  },
  {
    id: 'roomB', x0: 0, z0: 7, x1: 11, z1: 17, price: 32000, rent: 800, cth: 1600, loss: 120, maxCool: 4,
    slots: [...row(4.2, 7.6, 8, 0), ...row(4.2, 16.4, 8, 2)],
    coolers: [{ x: 0.55, y: 0.95, z: 12, hx: 0.45, hy: 0.95, hz: 0.8 }],
  },
  {
    id: 'hall', x0: 11, z0: 7, x1: 29, z1: 21, price: 120000, rent: 2200, cth: 4200, loss: 260, maxCool: 5,
    slots: [...row(15.5, 10, 8, 0), ...row(15.5, 14, 8, 2), ...row(15.5, 15.1, 8, 0), ...row(15.5, 19.5, 8, 2)],
    coolers: [
      { x: 28.45, y: 0.95, z: 10, hx: 0.45, hy: 0.95, hz: 0.9 },
      { x: 28.45, y: 0.95, z: 17, hx: 0.45, hy: 0.95, hz: 0.9 },
    ],
  },
];
export const ROOM: Record<string, RoomDef> = Object.assign(Object.create(null), Object.fromEntries(ROOMS.map((r) => [r.id, r])));

export interface DoorDef { a: RoomId; b: RoomId; axis: 'x' | 'z'; at: number; from: number; to: number }
/** axis 'x': the wall runs along z at x = at; axis 'z': the wall runs along x at z = at. */
export const DOORS: DoorDef[] = [
  { a: 'closet', b: 'roomA', axis: 'x', at: 7, from: 2.6, to: 4.0 },
  { a: 'closet', b: 'roomB', axis: 'z', at: 7, from: 1.2, to: 2.6 },
  { a: 'roomA', b: 'hall', axis: 'z', at: 7, from: 15.8, to: 17.2 },
  { a: 'roomB', b: 'hall', axis: 'x', at: 11, from: 11.3, to: 12.7 },
];

/** Fixed furniture of the start room. */
export const FIX = {
  bench: { x: 3.2, y: 0.45, z: 0.55, hx: 1.2, hy: 0.45, hz: 0.45 } as Box,
  benchSlots: [{ x: 2.6, z: 0.55 }, { x: 3.8, z: 0.55 }],
  benchTop: 0.9,
  terminal: { x: 5.5, y: 1.3, z: 0.22, hx: 0.38, hy: 0.3, hz: 0.12 } as Box,
  router: { x: 3.5, y: 1.5, z: 6.86, hx: 0.34, hy: 0.2, hz: 0.1 } as Box,
  ups: { x: 6.4, y: 0.6, z: 6.4, hx: 0.38, hy: 0.6, hz: 0.45 } as Box,
  rampSpots: [
    { x: 0.9, z: 2.6 }, { x: 0.9, z: 3.5 }, { x: 0.9, z: 4.4 },
    { x: 1.8, z: 2.6 }, { x: 1.8, z: 3.5 }, { x: 1.8, z: 4.4 },
  ],
  rampDoor: { from: 2.1, to: 4.9 },
  spawn: { x: 3.4, z: 3.4 },
};

export const rackId = (room: string, slot: number) => `${room}:${slot}`;

export function rackDef(id: string): (SlotDef & { room: RoomId; slot: number }) | null {
  const i = id.lastIndexOf(':');
  if (i < 0) return null;
  const room = ROOM[id.slice(0, i)];
  const slot = Number(id.slice(i + 1));
  const s = room?.slots[slot];
  return s ? { ...s, room: room.id, slot } : null;
}

/** Vertical centre of a device of height h units mounted at unit u (1 = bottom). */
export function unitY(u: number, h = 1): number {
  return RACK.u0 + (u - 1) * RACK.uh + (h * RACK.uh) / 2;
}

/** Sign of the direction a rack front faces along z. */
export const face = (dir: number) => (dir === 0 ? 1 : -1);

export function roomAt(x: number, z: number): RoomDef | null {
  for (const r of ROOMS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r;
  return null;
}

/** Height in rack units of a device model (case or switch). */
export function unitsOf(partId: string): number {
  const p = PARTS[partId];
  return p && p.kind === 'case' ? p.u : 1;
}

export interface Vec3 { x: number; y: number; z: number }

/** World position of the front centre of a device in a rack. */
export function rackFront(rack: string, u: number, h: number): Vec3 | null {
  const d = rackDef(rack);
  if (!d) return null;
  return { x: d.x, y: unitY(u, h), z: d.z + face(d.dir) * (RACK.d / 2) };
}

/** Position of something a cable can be plugged into, or a carryable. Used for reach checks and rendering. */
export function devPos(s: SimState, id: string): Vec3 | null {
  if (id === 'router') return { x: FIX.router.x, y: FIX.router.y, z: FIX.router.z - FIX.router.hz };
  if (id.startsWith('pdu:')) {
    const d = rackDef(id.slice(4));
    return d ? { x: d.x - face(d.dir) * (RACK.w / 2 - 0.03), y: 1.1, z: d.z + face(d.dir) * (RACK.d / 2) } : null;
  }
  const sv = s.servers[id];
  if (sv) return locPos(s, sv.loc, unitsOf(sv.case));
  const sw = s.switches[id];
  if (sw) return rackFront(sw.rack, sw.u, 1);
  const it = s.items[id];
  if (it) return locPos(s, it.loc, 1);
  return null;
}

export function locPos(s: SimState, loc: SimState['servers'][string]['loc'], h: number): Vec3 | null {
  switch (loc.t) {
    case 'rack': return rackFront(loc.rack, loc.u, h);
    case 'bench': { const b = FIX.benchSlots[loc.slot]; return b ? { x: b.x, y: FIX.benchTop + 0.1, z: b.z } : null; }
    case 'floor': return { x: loc.x, y: 0.2, z: loc.z };
    case 'ramp': { const r = FIX.rampSpots[loc.i]; return r ? { x: r.x, y: 0.3, z: r.z } : null; }
    case 'hand': { const p = s.players[loc.p]; return p ? { x: p.x, y: 1.2, z: p.z } : null; }
  }
}
