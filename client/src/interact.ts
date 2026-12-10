// What the player is looking at and what can be done with it.
// Targets are boxes in the world; the nearest box hit by the view ray within reach wins.
import { C, CEILING, DOORS, FIX, RACK, ROOM, ROOMS, UPLINK_LEVELS, face, partOf, rackDef, rackId, unitsOf, type Box, type SimState } from '@dcs/shared';
import type { Collider } from './gfx/building';
import { box, pduBox, rackBox, rackDeviceBox, unitAt, type AABB } from './gfx/layout';

export type Target =
  | { k: 'item'; id: string }
  | { k: 'server'; id: string }
  | { k: 'switch'; id: string }
  | { k: 'rack'; id: string; u: number }
  | { k: 'pdu'; rack: string }
  | { k: 'router' }
  | { k: 'bench' }
  | { k: 'terminal' }
  | { k: 'cooler'; room: string }
  | { k: 'ups' }
  | { k: 'door'; room: string }
  | { k: 'slot'; room: string; slot: number };

export interface Hit { t: Target; box: AABB; dist: number; x: number; y: number; z: number }

const REACH = 2.9;
const fromBox = (b: Box): AABB => box(b.x, b.y, b.z, b.hx, b.hy, b.hz);

/** Ray against box; returns the entry distance or -1. */
function rayBox(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, b: AABB): number {
  let t0 = 0, t1 = 1e9;
  for (const [o, d, lo, hi] of [[ox, dx, b.x0, b.x1], [oy, dy, b.y0, b.y1], [oz, dz, b.z0, b.z1]] as const) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return -1; continue; }
    let a = (lo - o) / d, c = (hi - o) / d;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return -1;
  }
  return t0;
}

export class Interact {
  private boxes: { t: Target; box: AABB }[] = [];
  private rev = -1;

  /** The box of the first target that passes the test (used by the tutorial to point at things). */
  find(test: (t: Target) => boolean): AABB | null {
    return this.boxes.find((b) => test(b.t))?.box ?? null;
  }

  /** Collects the boxes of everything that can be aimed at. */
  rebuild(s: SimState, rev: number) {
    if (rev === this.rev) return;
    this.rev = rev;
    const out: { t: Target; box: AABB }[] = [];
    out.push({ t: { k: 'bench' }, box: { ...fromBox(FIX.bench), y1: FIX.benchTop + 0.02 } });
    out.push({ t: { k: 'terminal' }, box: fromBox({ ...FIX.terminal, hx: 0.42, hy: 0.36, hz: 0.16 }) });
    out.push({ t: { k: 'router' }, box: fromBox({ ...FIX.router, hz: 0.14 }) });
    out.push({ t: { k: 'ups' }, box: fromBox(FIX.ups) });
    for (const room of ROOMS) {
      if (!s.rooms[room.id]?.owned) continue;
      for (const c of room.coolers) out.push({ t: { k: 'cooler', room: room.id }, box: fromBox(c) });
      room.slots.forEach((sl, i) => {
        if (!s.racks[rackId(room.id, i)]) out.push({ t: { k: 'slot', room: room.id, slot: i }, box: box(sl.x, 0.03, sl.z, RACK.w / 2, 0.03, RACK.d / 2) });
      });
    }
    for (const d of DOORS) {
      const a = s.rooms[d.a]?.owned, b = s.rooms[d.b]?.owned;
      if (a === b) continue;
      const locked = a ? d.b : d.a;
      const mid = (d.from + d.to) / 2, half = (d.to - d.from) / 2;
      out.push({ t: { k: 'door', room: locked }, box: d.axis === 'x' ? box(d.at, 1.1, mid, 0.12, 1.1, half) : box(mid, 1.1, d.at, half, 1.1, 0.12) });
    }
    for (const r of Object.values(s.racks)) {
      const rb = rackBox(r.id);
      if (rb) out.push({ t: { k: 'rack', id: r.id, u: 1 }, box: rb });
      const pb = pduBox(r.id);
      if (pb) out.push({ t: { k: 'pdu', rack: r.id }, box: pb });
    }
    for (const sv of Object.values(s.servers)) {
      const l = sv.loc, u = unitsOf(sv.case);
      if (l.t === 'rack') { const b = rackDeviceBox(l.rack, l.u, u); if (b) out.push({ t: { k: 'server', id: sv.id }, box: b }); }
      else if (l.t === 'floor') out.push({ t: { k: 'server', id: sv.id }, box: box(l.x, (u * RACK.uh) / 2, l.z, 0.36, (u * RACK.uh) / 2 + 0.03, 0.36) });
      else if (l.t === 'bench') { const p = FIX.benchSlots[l.slot]; if (p) out.push({ t: { k: 'server', id: sv.id }, box: box(p.x, FIX.benchTop + (u * RACK.uh) / 2, p.z, 0.25, (u * RACK.uh) / 2 + 0.02, 0.36) }); }
    }
    for (const sw of Object.values(s.switches)) { const b = rackDeviceBox(sw.rack, sw.u, 1); if (b) out.push({ t: { k: 'switch', id: sw.id }, box: b }); }
    for (const it of Object.values(s.items)) {
      const l = it.loc;
      const hy = it.kind === 'crate' ? 0.25 : 0.06, hw = it.kind === 'crate' ? 0.3 : 0.2;
      if (l.t === 'floor') out.push({ t: { k: 'item', id: it.id }, box: box(l.x, hy, l.z, hw, hy, hw) });
      else if (l.t === 'ramp') { const p = FIX.rampSpots[l.i]; if (p) out.push({ t: { k: 'item', id: it.id }, box: box(p.x, hy, p.z, hw, hy, hw) }); }
    }
    this.boxes = out;
  }

  /** Finds what the view ray hits first. Walls block the view. */
  pick(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, walls: Collider[]): Hit | null {
    let best: Hit | null = null;
    let bd = REACH;
    for (const e of this.boxes) {
      const d = rayBox(ox, oy, oz, dx, dy, dz, e.box);
      if (d < 0 || d >= bd) continue;
      // Looking at a rack: its devices sit in the same box, they are separate targets and win by distance.
      bd = d;
      best = { t: e.t, box: e.box, dist: d, x: ox + dx * d, y: oy + dy * d, z: oz + dz * d };
    }
    if (!best) return null;
    for (const w of walls) {
      const d = rayBox(ox, oy, oz, dx, dy, dz, { x0: w.x0, x1: w.x1, z0: w.z0, z1: w.z1, y0: 0, y1: CEILING });
      if (d >= 0 && d < best.dist - 0.25) return null;
    }
    if (best.t.k === 'rack') {
      const u = unitAt(best.y);
      const d = rackDef(best.t.id)!;
      best = { ...best, t: { k: 'rack', id: best.t.id, u }, box: box(d.x, RACK.u0 + (u - 0.5) * RACK.uh, d.z + face(d.dir) * (RACK.d / 2), 0.25, RACK.uh / 2, 0.02) };
    }
    return best;
  }
}

/** Free ports of a device, for labels. */
export function portsFree(s: SimState, dev: string, k: 'pwr' | 'net'): { used: number; cap: number } {
  let cap = 0;
  if (dev === 'router') cap = k === 'net' ? UPLINK_LEVELS[s.infra.uplink].ports : 0;
  else if (dev.startsWith('pdu:')) cap = 0;
  else if (s.servers[dev]) cap = k === 'pwr' ? 1 : s.servers[dev].nic ? 1 : 0;
  else if (s.switches[dev]) cap = k === 'pwr' ? 1 : (partOf(s.switches[dev].model, 'switch')?.ports ?? 0);
  let used = 0;
  for (const c of Object.values(s.cables)) if (c.k === k && (c.a.d === dev || c.b?.d === dev)) used++;
  return { used, cap };
}

export const cableOf = (s: SimState, dev: string, k: 'pwr' | 'net') => Object.values(s.cables).find((c) => c.k === k && c.b && (c.a.d === dev || c.b.d === dev));
export const roomOfRack = (rack: string) => ROOM[rackDef(rack)?.room ?? ''];
export const REACH_CMD = C.REACH;
