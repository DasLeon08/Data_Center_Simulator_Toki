// What the player can use right now. Everything usable has a footprint on the floor plan and a place on the picture;
// the nearest one within arm's reach wins, with a preference for what the player faces or the mouse points at.
import { HELM, C, DOORS, FIBER_LEVELS, FIX, OFFICE, RACK, fiberSite, siteOwned, ROOM, ROOMS, SITE_IDS, SITES, UPLINK_LEVELS, partOf, rackDef, rackId, slotFree, unitsOf, type SimState, type SiteId, FURN_BY_ID } from '@dcs/shared';
import { furnRect } from './pix/furn';
import { blocked, type Collider } from './colliders';
import type { Rect } from './pix/draw';
import { LOAD_H, LOAD_W } from './pix/team';
import { wx, wy, BENCH, BENCH_LIFT, ROUTER, TERMINAL, boxRect, fiberRect, shelfRect, coolerRect, dockRect, exitRect, upsRect, upsSpot, crateRect, doorRect, partRect, rackRect, serverRect, slotRect } from './pix/geo';

export type Target =
  | { k: 'item'; id: string }
  | { k: 'server'; id: string }
  | { k: 'switch'; id: string }
  /** `u` is the rack unit the cursor is on in the open rack, 0 for the rack as a whole. */
  | { k: 'rack'; id: string; u: number }
  | { k: 'pdu'; rack: string }
  | { k: 'router' }
  /** The fibre panel of the second site: the far end of the leased line. */
  | { k: 'fiber'; site: SiteId }
  /** The parts cabinet of the second site: the same stock as the bench. */
  | { k: 'shelf'; site: SiteId }
  /** The way out to the other site. */
  | { k: 'exit'; site: SiteId }
  | { k: 'dock'; site: SiteId }
  | { k: 'bench' }
  | { k: 'terminal' }
  | { k: 'cooler'; room: string }
  | { k: 'ups'; site: SiteId }
  | { k: 'door'; room: string }
  | { k: 'slot'; room: string; slot: number }
  | { k: 'qpu'; id: string }
  | { k: 'coffee' }
  /** The wheel of the ship. */
  | { k: 'helm' }
  /** The heavy load of a team job. */
  | { k: 'load' }
  | { k: 'desk'; i: number }
  /** Something the player has furnished a room with. */
  | { k: 'furn'; id: string }
  /** The cat, wherever it is. */
  | { k: 'cat' }
  /** Somebody here for a taster day. */
  | { k: 'taster' }
  /** Something that waits on the night round (its place in the list of stops). */
  | { k: 'night'; i: number }
  /** Something old that lies on the floor. */
  | { k: 'find'; id: string };

export interface Hit { t: Target; rect: Rect; dist: number }
interface Entry { t: Target; x0: number; z0: number; x1: number; z1: number; rect: Rect; /** Small things win against the furniture they lie on. */ small?: boolean; /** A carpet: only what the mouse or a finger points at. */ flat?: boolean; /** Inside a rack: only reached through the open rack. */ inner?: boolean }

/** How far the player can reach, in metres from the edge of a thing. */
const REACH = 0.9;

export class Interact {
  private list: Entry[] = [];
  private rev = -1;

  /** Where the first thing that passes the test is on the picture (the tutorial points at it). Things inside a rack give the rack. */
  find(test: (t: Target) => boolean): Rect | null {
    return this.list.find((e) => test(e.t))?.rect ?? null;
  }

  /** Collects everything that can be used. */
  rebuild(s: SimState, rev: number) {
    if (rev === this.rev) return;
    this.rev = rev;
    const out: Entry[] = [];
    const add = (t: Target, x: number, z: number, hx: number, hz: number, rect: Rect, more: Partial<Entry> = {}) => out.push({ t, x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, rect, ...more });
    const j = s.team?.cur;
    if (j?.on && j.kind === 'heavy') add({ k: 'load' }, j.x!, j.z!, 0.4, 0.25, { x: Math.round(wx(j.x!) - LOAD_W / 2), y: Math.round(wy(j.z!) - LOAD_H + 6), w: LOAD_W, h: LOAD_H + 2 }, { small: true });
    const b = FIX.bench, tm = FIX.terminal, ro = FIX.router;
    add({ k: 'bench' }, b.x, b.z, b.hx, b.hz, BENCH);
    add({ k: 'terminal' }, tm.x, tm.z, 0.4, 0.25, TERMINAL);
    add({ k: 'router' }, ro.x, ro.z, 0.4, 0.14, ROUTER);
    const sites = SITE_IDS.filter((id) => siteOwned(s, id)), docks = s.research.done.includes('robots') || Object.keys(s.robots).length > 0;
    for (const site of sites) {
      const def = SITES[site], up = def.ups, ex = def.exit, dk = def.dock;
      if (!s.call) add({ k: 'ups', site }, up.x, up.z, up.hx, up.hz, s.power[site].ups > 0 ? upsRect(site) : upsSpot(site));
      if (sites.length > 1) add({ k: 'exit', site }, ex.x, ex.z, ex.hx, ex.hz, exitRect(site));
      if (docks) add({ k: 'dock', site }, dk.x, dk.z, dk.hx, dk.hz, dockRect(site));
      if (def.fiber && def.shelf) {
        const fb = def.fiber, sh = def.shelf;
        add({ k: 'fiber', site }, fb.x, fb.z, 0.4, 0.14, fiberRect(site));
        add({ k: 'shelf', site }, sh.x, sh.z, sh.hx, sh.hz, shelfRect(site));
      }
    }
    for (const room of ROOMS) {
      if (!s.rooms[room.id]?.owned) continue;
      for (const c of room.coolers) add({ k: 'cooler', room: room.id }, c.x, c.z, c.hx, c.hz, coolerRect(c));
      room.slots.forEach((sl, i) => {
        if (!s.call && slotFree(s, rackId(room.id, i))) add({ k: 'slot', room: room.id, slot: i }, sl.x, sl.z, RACK.w / 2, RACK.d / 2, slotRect(sl.x, sl.z));
      });
    }
    for (const d of DOORS) {
      const a = s.rooms[d.a]?.owned, o = s.rooms[d.b]?.owned;
      if (a === o || s.call) continue;
      const mid = (d.from + d.to) / 2, half = (d.to - d.from) / 2;
      if (d.axis === 'x') add({ k: 'door', room: a ? d.b : d.a }, d.at, mid, 0.12, half, doorRect(d));
      else add({ k: 'door', room: a ? d.b : d.a }, mid, d.at, half, 0.12, doorRect(d));
    }
    const inRack = (t: Target, rack: string) => {
      const d = rackDef(rack), r = rackRect(rack);
      if (d && r) add(t, d.x, d.z, RACK.w / 2, RACK.d / 2, r, { inner: true });
    };
    for (const r of Object.values(s.racks)) {
      const d = rackDef(r.id), rect = rackRect(r.id);
      if (!d || !rect || !ROOM[d.room]) continue;
      add({ k: 'rack', id: r.id, u: 0 }, d.x, d.z, RACK.w / 2, RACK.d / 2, rect);
      inRack({ k: 'pdu', rack: r.id }, r.id);
    }
    if (s.rooms.schiff?.owned) add({ k: 'helm' }, HELM.x, HELM.z, HELM.hx, HELM.hz, boxRect(HELM, 20));
    if (s.rooms.office?.owned) {
      const c = OFFICE.coffee;
      add({ k: 'coffee' }, c.x, c.z, c.hx, c.hz, boxRect(c, 16));
      OFFICE.desks.forEach((d, i) => add({ k: 'desk', i }, d.x, d.z, d.hx, d.hz, boxRect(d, 12)));
    }
    const old = s.finds?.cur; if (old && !s.call) add({ k: 'find', id: old.id }, old.x, old.z, 0.25, 0.22, { x: wx(old.x) - 9, y: wy(old.z) - 15, w: 19, h: 17 }, { small: true });
    if (!s.call) for (const f of Object.values(s.furn ?? {})) { const d = FURN_BY_ID[f.k]; if (d) add({ k: 'furn', id: f.id }, f.x, f.z, d.hx, Math.max(0.05, d.hz), furnRect(f), d.flat ? { flat: true } : {}); }
    for (const q of Object.values(s.qpus ?? {})) {
      const d = rackDef(q.id), rect = rackRect(q.id);
      if (d && rect) add({ k: 'qpu', id: q.id }, d.x, d.z, RACK.w / 2, RACK.d / 2, rect);
    }
    for (const sv of Object.values(s.servers)) {
      const l = sv.loc;
      if (l.t === 'rack') inRack({ k: 'server', id: sv.id }, l.rack);
      else if (l.t === 'floor') add({ k: 'server', id: sv.id }, l.x, l.z, 0.3, 0.34, serverRect(l.x, l.z, sv.case), { small: true });
      else if (l.t === 'bench') { const p = FIX.benchSlots[l.slot]; if (p) add({ k: 'server', id: sv.id }, p.x, p.z, 0.3, 0.4, serverRect(p.x, p.z, sv.case, BENCH_LIFT), { small: true }); }
    }
    for (const sw of Object.values(s.switches)) inRack({ k: 'switch', id: sw.id }, sw.rack);
    for (const it of Object.values(s.items)) {
      const l = it.loc, p = l.t === 'floor' ? l : l.t === 'ramp' ? FIX.rampSpots[l.i] : null;
      if (!p) continue;
      const crate = it.kind === 'crate';
      add({ k: 'item', id: it.id }, p.x, p.z, crate ? 0.3 : 0.2, crate ? 0.3 : 0.2, crate ? crateRect(p.x, p.z) : partRect(p.x, p.z, !!partOf(it.part, 'switch')), { small: true });
    }
    this.list = out;
  }

  /**
   * The thing to use. `aim` is a point of the picture (mouse or last tap): something under it wins if it is within reach.
   * Otherwise the nearest thing wins, and what the player faces counts as nearer. Walls block the reach.
   */
  pick(px: number, pz: number, fx: number, fz: number, aim: { x: number; y: number } | null, walls: Collider[], movers: { t: Target; x: number; z: number; rect: Rect }[] = []): Hit | null {
    let best: Hit | null = null, bestScore = 1e9, aimed: Hit | null = null, aimedArea = 1e9;
    // The cat and a visitor move by themselves: they are asked where they are every time.
    const list = movers.length ? [...this.list, ...movers.map((m) => ({ t: m.t, x0: m.x - 0.15, x1: m.x + 0.15, z0: m.z - 0.12, z1: m.z + 0.12, rect: m.rect, small: m.t.k === 'cat' }) as Entry)] : this.list;
    for (const e of list) {
      if (e.inner) continue;
      const nx = Math.max(e.x0, Math.min(e.x1, px)), nz = Math.max(e.z0, Math.min(e.z1, pz));
      const dx = nx - px, dz = nz - pz, d = Math.hypot(dx, dz);
      if (d > REACH) continue;
      // The way to it must be free. The last bit is left out, because things on a wall touch that wall.
      if (d > 0.3) { const k = (d - 0.28) / d; if (blocked(px, pz, px + dx * k, pz + dz * k, walls)) continue; }
      const r = e.rect;
      if (aim && aim.x >= r.x - 1 && aim.x <= r.x + r.w + 1 && aim.y >= r.y - 1 && aim.y <= r.y + r.h + 1) {
        const area = r.w * r.h;
        if (area < aimedArea) { aimedArea = area; aimed = { t: e.t, rect: r, dist: d }; }
      }
      // A carpet is only meant when somebody points at it: one walks over it all day.
      if (e.flat) continue;
      const ahead = d > 0.01 ? (dx * fx + dz * fz) / d : 0;
      const score = d - 0.3 * ahead - (e.small ? 0.3 : 0);
      if (score < bestScore) { bestScore = score; best = { t: e.t, rect: r, dist: d }; }
    }
    return aimed ?? best;
  }
}

/** Free ports of a device, for labels. */
export function portsFree(s: SimState, dev: string, k: 'pwr' | 'net'): { used: number; cap: number } {
  let cap = 0;
  if (dev === 'router') cap = k === 'net' ? UPLINK_LEVELS[s.infra.uplink].ports : 0;
  else if (fiberSite(dev)) cap = k === 'net' ? FIBER_LEVELS[s.infra.fiber].ports : 0;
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
/** Height of a device in rack units, by the id of a server or a switch. */
export const deviceUnits = (s: SimState, id: string) => (s.servers[id] ? unitsOf(s.servers[id].case) : 1);
