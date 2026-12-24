// Service calls somebody has made: whose room, how big, which faults and where, and what the customer says. They travel
// as a code, together with the time of whoever made them. Whatever comes in from outside is checked here first; one
// fault at most per server and per rack keeps every one of them solvable.
import { CALL_SIZE, CALL_THEMES, FAULT, type CallDef, type CallTheme } from './calls';
import { fromB64, fromUtf8, toB64, utf8 } from './puzzles';
import type { FaultKind } from './types';

export const OWN_MAX = 7, OWN_NAME = 18, OWN_TEXT = 140;
export interface OwnFault { k: FaultKind; /** The number of the server or the rack; 0 for the room. */ at: number }
export interface OwnCall { theme: CallTheme; name: string; text: string; size: number; faults: OwnFault[]; /** The time to beat in seconds, and whose it is. */ best?: number; by?: string }
/** Where faults can strike in a room of this size. */
export const ownPlaces = (size: number) => { const x = CALL_SIZE[Math.max(0, Math.min(CALL_SIZE.length, Math.floor(size) || 1) - 1)]; return { racks: x.r, servers: x.s }; };
/** The rack a server stands in (they are dealt out one after the other). */
export const ownRack = (size: number, server: number) => server % ownPlaces(size).racks;

/** One line of plain text, without anything that could be markup. */
const line = (v: unknown, max: number) => (typeof v === 'string' ? [...v.replace(/[<>\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim() : '');
/** A sound call from whatever this is, or null. */
export function checkOwn(v: unknown): OwnCall | null {
  const o = v as OwnCall; if (!o || typeof o !== 'object' || !(CALL_THEMES as readonly string[]).includes(o.theme)) return null;
  if (!Number.isInteger(o.size) || o.size < 1 || o.size > CALL_SIZE.length || !Array.isArray(o.faults) || !o.faults.length || o.faults.length > OWN_MAX) return null;
  const at = ownPlaces(o.size), taken = new Set<string>(), faults: OwnFault[] = [];
  for (const f of o.faults) {
    const d = typeof f?.k === 'string' && Object.hasOwn(FAULT, f.k) ? FAULT[f.k] : null, n = d?.on === 'room' ? 0 : f?.at; if (!d || !Number.isInteger(n) || n < 0 || n >= (d.on === 'srv' ? at.servers : d.on === 'rack' ? at.racks : 1)) return null;
    const key = d.on + n; if (taken.has(key)) return null; taken.add(key); faults.push({ k: f.k, at: n });
  }
  const best = Number(o.best);
  return { theme: o.theme, name: line(o.name, OWN_NAME), text: line(o.text, OWN_TEXT), size: o.size, faults, ...(Number.isFinite(best) && best >= 1 && best < 36_000 ? { best: Math.round(best * 10) / 10, by: line(o.by, 16) } : {}) };
}
/** The call as the game sets it up. */
export const ownDef = (o: OwnCall): CallDef => ({ id: 'own', theme: o.theme, name: o.name, lvl: o.size, faults: o.faults.map((f) => f.k), at: o.faults.map((f) => f.at), seed: 7 });
/** How hard it is, 1 to 5: by its number of faults and how much each of them asks for. */
export const ownLevel = (o: Pick<OwnCall, 'faults'>) => Math.max(1, Math.min(5, Math.round(o.faults.reduce((a, f) => a + 0.45 + FAULT[f.k].lvl * 0.28, 0))));
/** What makes two calls the same, whoever has done them in whatever time. */
export const ownKey = (o: OwnCall) => JSON.stringify([o.theme, o.name, o.text, o.size, [...o.faults].sort((a, b) => (a.k + a.at < b.k + b.at ? -1 : 1)).map((f) => [f.k, f.at])]);

const PREFIX = 'DCS-E1.';
export const ownCode = (o: OwnCall): string => PREFIX + toB64(utf8(JSON.stringify([1, o.theme, o.name, o.text, o.size, o.faults.map((f) => [f.k, f.at]), o.best ?? 0, o.by ?? ''])));
/** The call in a code, wherever in the text it stands; null for anything that is not a sound one. */
export function ownFromCode(text: string): OwnCall | null {
  const m = /DCS-E1\.([A-Za-z0-9_-]{8,3000})/.exec(String(text)); if (!m) return null;
  try {
    const b = fromB64(m[1]), a = b && JSON.parse(fromUtf8(b)); if (!Array.isArray(a) || a[0] !== 1 || !Array.isArray(a[5])) return null;
    return checkOwn({ theme: a[1], name: a[2], text: a[3], size: a[4], faults: a[5].map((f: unknown) => (Array.isArray(f) ? { k: f[0], at: f[1] } : null)), best: a[6], by: a[7] });
  } catch { return null; }
}
