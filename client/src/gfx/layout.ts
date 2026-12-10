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
  const n = partOf(sw!.model, 'switch')?.ports ?? 8;
  return { x: d.x + f * (-0.15 + 0.3 * (end.p / Math.max(1, n - 1))), y: y - 0.005 + (end.p % 2) * 0.014, z };
}

function riser(s: SimState, end: CableEnd, at: Vec3): Vec3 {
  if (end.d === 'router') return { x: at.x, y: at.y, z: at.z - 0.03 };
  const sv = s.servers[end.d];
  const rack = sv?.loc.t === 'rack' ? sv.loc.rack : s.switches[end.d]?.rack;
  const d = rack ? rackDef(rack) : null;
  if (!d) return at;
  const f = face(d.dir);
  return { x: d.x + f * 0.285, y: at.y, z: d.z + f * (RACK.d / 2 + 0.075) };
}

function hash(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Corner points of a plugged cable. Every segment runs along one axis. */
export function cablePath(s: SimState, c: Cable): Vec3[] {
  if (!c.b) return [];
  const A = portPos(s, c.a, c.k), B = portPos(s, c.b, c.k);
  if (!A || !B) return [];
  if (c.k === 'pwr') {
    const [dev, pdu] = c.a.d.startsWith('pdu:') ? [B, A] : [A, B];
    return [dev, { x: pdu.x, y: dev.y, z: dev.z }];
  }
  const ra = riser(s, c.a, A), rb = riser(s, c.b, B);
  const sameRack = Math.abs(ra.x - rb.x) < 0.01 && Math.abs(ra.z - rb.z) < 0.01;
  if (sameRack) return [A, { x: ra.x, y: A.y, z: ra.z }, { x: ra.x, y: B.y, z: ra.z }, { x: B.x, y: B.y, z: ra.z }];
  const tray = 2.2 + (hash(c.id) % 9) * 0.025;
  return [A, { x: ra.x, y: A.y, z: ra.z }, { x: ra.x, y: tray, z: ra.z }, { x: rb.x, y: tray, z: ra.z }, { x: rb.x, y: tray, z: rb.z }, { x: rb.x, y: B.y, z: rb.z }, { x: B.x, y: B.y, z: rb.z }];
}

const NET_COLORS = [0x3b82f6, 0xfacc15, 0x22c55e, 0xa855f7, 0xe5e7eb, 0x06b6d4];
export const cableColor = (c: Cable) => (c.k === 'pwr' ? 0xf97316 : NET_COLORS[hash(c.id) % NET_COLORS.length]);
