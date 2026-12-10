// Where things are in the world: device boxes, port positions and cable routes.
import { FIX, RACK, face, partOf, rackDef, unitY, unitsOf, type Cable, type CableEnd, type SimState, type Vec3 } from '@dcs/shared';

export interface AABB { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }

export const box = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number): AABB => ({ x0: cx - hx, x1: cx + hx, y0: cy - hy, y1: cy + hy, z0: cz - hz, z1: cz + hz });

/** Front plate of a device mounted in a rack. */
export function rackDeviceBox(rack: string, u: number, units: number): AABB | null {
  const d = rackDef(rack);
  if (!d) return null;
  const f = face(d.dir);
  const zf = d.z + f * (RACK.d / 2);
  return box(d.x, unitY(u, units), zf + f * 0.02, 0.25, (units * RACK.uh) / 2 - 0.004, 0.035);
}

export function rackBox(rack: string): AABB | null {
  const d = rackDef(rack);
  return d ? box(d.x, RACK.h / 2, d.z, RACK.w / 2, RACK.h / 2, RACK.d / 2) : null;
}

export function pduBox(rack: string): AABB | null {
  const d = rackDef(rack);
  if (!d) return null;
  const f = face(d.dir);
  return box(d.x - f * 0.275, 1.05, d.z + f * (RACK.d / 2 + 0.035), 0.03, 0.85, 0.035);
}

/** Rack unit under a height on the rack front. */
export function unitAt(y: number): number {
  return Math.max(1, Math.min(RACK.units, Math.floor((y - RACK.u0) / RACK.uh) + 1));
}

/** Position of the port a cable end is plugged into. */
export function portPos(s: SimState, end: CableEnd, k: 'pwr' | 'net'): Vec3 | null {
  if (end.d === 'router') {
    const n = 12;
    return { x: FIX.router.x - 0.25 + 0.5 * ((end.p % n) / (n - 1)), y: FIX.router.y - 0.08, z: FIX.router.z - FIX.router.hz - 0.01 };
  }
  if (end.d.startsWith('pdu:')) {
    const b = pduBox(end.d.slice(4));
    return b ? { x: (b.x0 + b.x1) / 2, y: 0.3 + (end.p % 16) * 0.1, z: (b.z0 + b.z1) / 2 } : null;
  }
  const sv = s.servers[end.d];
  const sw = s.switches[end.d];
  const rack = sv?.loc.t === 'rack' ? sv.loc.rack : sw?.rack;
  const u = sv?.loc.t === 'rack' ? sv.loc.u : sw?.u;
  if (!rack || !u) return null;
  const d = rackDef(rack);
  if (!d) return null;
  const f = face(d.dir);
  const y = unitY(u, sv ? unitsOf(sv.case) : 1);
  const z = d.z + f * (RACK.d / 2 + 0.06);
  if (k === 'pwr') return { x: d.x - f * 0.21, y: y - 0.012, z };
  if (sv) return { x: d.x + f * 0.21, y: y - 0.012, z };
  // Switch ports sit in two rows, one above the other, as painted on the switch front.
  const n = partOf(sw!.model, 'switch')?.ports ?? 8;
  const cols = Math.ceil(n / 2), pitch = Math.min(0.026, 0.3 / Math.max(1, cols - 1));
  return { x: d.x + f * (Math.floor(end.p / 2) - (cols - 1) / 2) * pitch, y: y - 0.005 + (end.p % 2) * 0.014, z };
}

/** The direction along z in which a plug sticks out of its port (0 when the device is gone). */
export function portOut(s: SimState, end: CableEnd): number {
  if (end.d === 'router') return -1;
  const sv = s.servers[end.d];
  const rack = end.d.startsWith('pdu:') ? end.d.slice(4) : sv?.loc.t === 'rack' ? sv.loc.rack : s.switches[end.d]?.rack;
  const d = rack ? rackDef(rack) : null;
  return d ? face(d.dir) : 0;
}

/** Where the cable of a port turns upwards: cables of one rack run up side by side in front of its right post. */
function riser(s: SimState, end: CableEnd, at: Vec3, id: string): Vec3 {
  if (end.d === 'router') return { x: at.x, y: at.y, z: at.z - 0.03 };
  const sv = s.servers[end.d];
  const rack = sv?.loc.t === 'rack' ? sv.loc.rack : s.switches[end.d]?.rack;
  const d = rack ? rackDef(rack) : null;
  if (!d) return at;
  const f = face(d.dir), h = hash(id);
  return { x: d.x + f * (0.285 - (h % 2) * 0.013), y: at.y, z: d.z + f * (RACK.d / 2 + 0.075 + ((h >> 1) % 4) * 0.013) };
}

function hash(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Top of the rungs of the cable trays above the rack fronts. */
export const TRAY_Y = 2.16;

/** Corner points of a plugged cable. Every segment runs along one axis. */
export function cablePath(s: SimState, c: Cable): Vec3[] {
  if (!c.b) return [];
  const A = portPos(s, c.a, c.k), B = portPos(s, c.b, c.k);
  if (!A || !B) return [];
  if (c.k === 'pwr') {
    const [dev, pdu] = c.a.d.startsWith('pdu:') ? [B, A] : [A, B];
    return [dev, { x: pdu.x, y: dev.y, z: dev.z }];
  }
  const ra = riser(s, c.a, A, c.id), rb = riser(s, c.b, B, c.id);
  // A cable leaves its port straight ahead before it bends towards the riser.
  const a1 = { x: A.x, y: A.y, z: ra.z }, b1 = { x: B.x, y: B.y, z: rb.z };
  const sameRack = Math.abs(ra.x - rb.x) < 0.01 && Math.abs(ra.z - rb.z) < 0.01;
  if (sameRack) return [A, a1, { x: ra.x, y: A.y, z: ra.z }, { x: ra.x, y: B.y, z: ra.z }, b1, B];
  // Between racks the cables lie on the tray above the fronts (see the ladder trays in building.ts).
  const tray = TRAY_Y + 0.02 + (hash(c.id) % 3) * 0.013;
  return [A, a1, { x: ra.x, y: A.y, z: ra.z }, { x: ra.x, y: tray, z: ra.z }, { x: rb.x, y: tray, z: ra.z }, { x: rb.x, y: tray, z: rb.z }, { x: rb.x, y: B.y, z: rb.z }, b1, B];
}

const NET_COLORS = [0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7, 0xe5e7eb, 0x06b6d4];
export const cableColor = (c: Cable) => (c.k === 'pwr' ? 0xf97316 : NET_COLORS[hash(c.id) % NET_COLORS.length]);
