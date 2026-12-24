// What the player cannot walk through: walls, locked doors, furniture and racks. Boxes on the floor plan, in metres.
import { HELM, DOORS, FIX, OFFICE, RACK, ROOM, ROOMS, SITE_IDS, SITES, rackDef, siteOwned, furnBox, solidFurn, type Box, type RoomDef, type SimState } from '@dcs/shared';
import { CALL_BOX } from './pix/callroom';

export interface Collider { x0: number; z0: number; x1: number; z1: number }

const HALF = 0.1;

function sides(r: RoomDef): { axis: 'x' | 'z'; at: number; lo: number; hi: number }[] {
  return [{ axis: 'z', at: r.z0, lo: r.x0, hi: r.x1 }, { axis: 'z', at: r.z1, lo: r.x0, hi: r.x1 }, { axis: 'x', at: r.x0, lo: r.z0, hi: r.z1 }, { axis: 'x', at: r.x1, lo: r.z0, hi: r.z1 }];
}

/** Walls of the rooms the player owns; a door to a room that is not owned yet is closed. These also block the view. */
export function wallColliders(s: SimState): Collider[] {
  const out: Collider[] = [];
  const owned = (id: string) => !!s.rooms[id]?.owned;
  const seg = (axis: 'x' | 'z', at: number, a: number, b: number) => {
    if (b - a < 0.01) return;
    out.push(axis === 'x' ? { x0: at - HALF, x1: at + HALF, z0: a, z1: b } : { x0: a, x1: b, z0: at - HALF, z1: at + HALF });
  };
  for (const r of ROOMS) {
    if (!owned(r.id)) continue;
    for (const side of sides(r)) {
      let cur = side.lo;
      for (const d of DOORS.filter((d) => d.axis === side.axis && d.at === side.at && (d.a === r.id || d.b === r.id)).sort((a, b) => a.from - b.from)) {
        seg(side.axis, side.at, cur, d.from);
        if (!owned(d.a === r.id ? d.b : d.a)) seg(side.axis, side.at, d.from, d.to);
        cur = d.to;
      }
      seg(side.axis, side.at, cur, side.hi);
    }
  }
  return out;
}

/** Everything that stops the player: the walls plus furniture, cooling units and racks. */
export function allColliders(s: SimState, walls: Collider[]): Collider[] {
  const out = [...walls];
  const b = FIX.bench, tm = FIX.terminal;
  const box = (u: Box) => out.push({ x0: u.x - u.hx, x1: u.x + u.hx, z0: u.z - u.hz, z1: u.z + u.hz });
  out.push({ x0: b.x - b.hx, x1: b.x + b.hx, z0: 0, z1: b.z + b.hz });
  out.push({ x0: tm.x - 0.3, x1: tm.x + 0.3, z0: 0, z1: tm.z + 0.3 });
  const docks = s.research.done.includes('robots') || Object.keys(s.robots).length > 0;
  for (const site of SITE_IDS) {
    if (!siteOwned(s, site)) continue;
    if (s.power[site].ups > 0) box(SITES[site].ups);
    if (docks) box(SITES[site].dock);
    const sh = SITES[site].shelf;
    if (sh) box({ ...sh, z: sh.z / 2 + 0.05, hz: sh.z / 2 + sh.hz - 0.05 });
  }
  if (s.rooms.schiff?.owned) box(HELM);
  if (s.call) out.push({ x0: CALL_BOX.x - CALL_BOX.hx, x1: CALL_BOX.x + CALL_BOX.hx, z0: CALL_BOX.z - CALL_BOX.hz, z1: CALL_BOX.z + CALL_BOX.hz });
  if (s.rooms.office?.owned) for (const b of [...OFFICE.desks, OFFICE.coffee, OFFICE.sofa, OFFICE.plant]) box(b);
  for (const r of ROOMS) {
    if (!s.rooms[r.id]?.owned) continue;
    for (const c of r.coolers) if (c.y - c.hy < 0.5) out.push({ x0: c.x - c.hx, x1: c.x + c.hx, z0: c.z - c.hz, z1: c.z + c.hz });
  }
  for (const f of solidFurn(s, () => true)) box(furnBox(f));
  for (const id of [...Object.keys(s.racks), ...Object.keys(s.qpus ?? {})]) {
    const d = rackDef(id);
    if (d && ROOM[d.room]) out.push({ x0: d.x - RACK.w / 2, x1: d.x + RACK.w / 2, z0: d.z - RACK.d / 2, z1: d.z + RACK.d / 2 });
  }
  return out;
}

/** True when a wall lies between two points. */
export function blocked(ax: number, az: number, bx: number, bz: number, walls: Collider[]): boolean {
  const dx = bx - ax, dz = bz - az;
  for (const w of walls) {
    let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, lo, hi] of [[ax, dx, w.x0, w.x1], [az, dz, w.z0, w.z1]] as const) {
      if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { hit = false; break; } continue; }
      let a = (lo - o) / d, c = (hi - o) / d;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) { hit = false; break; }
    }
    if (hit) return true;
  }
  return false;
}
