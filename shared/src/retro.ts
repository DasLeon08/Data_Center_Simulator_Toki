// The time-lapse retrospective: how the data center grew, rebuilt from when its rooms were bought, its racks set up
// and its switches and servers put into racks. What was sold or taken apart since is not in it, and things from
// before these times were recorded (older saves) count as there from the start.
import { C } from './catalog';
import { ROOM } from './world';
import type { SimState } from './types';

/** At most this many pictures; at least this many, so a short game still plays for a few seconds. */
export const RETRO_MAX = 48, RETRO_MIN = 12;

/** When the recorded growth starts: the earliest time anything was bought or built, or null when nothing was. */
export function retroStart(s: SimState): number | null {
  let t = Infinity;
  for (const r of Object.values(s.rooms)) if (r.owned && r.since !== undefined) t = Math.min(t, r.since);
  for (const r of Object.values(s.racks)) if (r.at !== undefined) t = Math.min(t, r.at);
  for (const v of Object.values(s.servers)) if (v.loc.t === 'rack' && v.at !== undefined) t = Math.min(t, v.at);
  for (const w of Object.values(s.switches)) if (w.at !== undefined) t = Math.min(t, w.at);
  return t === Infinity || t >= s.time ? null : t;
}

/** The moments to show: a picture per game day (fewer for long games), from just before the first build to now. */
export function retroTimes(s: SimState): number[] {
  const start = retroStart(s);
  if (start === null) return [];
  const from = start - 1, span = s.time - from;
  const n = Math.max(RETRO_MIN, Math.min(RETRO_MAX, Math.ceil(span / C.DAY)));
  return Array.from({ length: n + 1 }, (_, i) => from + (span * i) / n);
}

const before = (at: number | undefined, t: number) => at === undefined || at <= t;

/**
 * The data center as it stood at time `t`, as far as it can be told from today's: a copy with only the rooms, racks,
 * switches and servers that were there then. People, parts on the floor and incidents are left out.
 */
export function pastState(s: SimState, t: number): SimState {
  const p: SimState = JSON.parse(JSON.stringify(s));
  p.time = t;
  for (const r of Object.values(p.rooms)) if (r.owned && !before(r.since, t)) r.owned = false;
  for (const [id, r] of Object.entries(p.racks)) if (!before(r.at, t) || !p.rooms[r.room]?.owned) delete p.racks[id];
  for (const [id, v] of Object.entries(p.servers)) if (v.loc.t !== 'rack' || !p.racks[v.loc.rack] || !before(v.at, t)) delete p.servers[id];
  for (const [id, w] of Object.entries(p.switches)) if (!p.racks[w.rack] || !before(w.at, t)) delete p.switches[id];
  // A cable stays when both of its ends were there: servers, switches and the power strips of racks.
  const there = (d: string) => (d.startsWith('pdu:') ? !!p.racks[d.slice(4)] : d in s.servers ? d in p.servers : d in s.switches ? d in p.switches : true);
  for (const [id, c] of Object.entries(p.cables)) if (!c.b || !there(c.a.d) || !there(c.b.d)) delete p.cables[id];
  p.items = {};
  p.players = {};
  p.robots = {};
  p.incidents = {};
  return p;
}

/** What a picture of the retrospective says: the day, the servers and rooms then, and that day's income if known. */
export function retroInfo(s: SimState, p: SimState): { day: number; servers: number; rooms: number; sites: number; inc: number | null } {
  const day = Math.floor(p.time / C.DAY);
  const owned = Object.values(p.rooms).filter((r) => r.owned);
  const h = s.hist.d.find((x) => x.d === day) ?? (s.ledger.day === day ? { inc: s.ledger.inc } : null);
  return { day: day + 1, servers: Object.keys(p.servers).length, rooms: owned.length, sites: new Set(owned.map((r) => ROOM[r.id]?.site)).size, inc: h ? Math.round(h.inc) : null };
}
