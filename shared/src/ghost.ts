// Ghosts of the time travel: a round one has played, kept as what the hands did, so that somebody can race it later –
// oneself, or a friend with a code. As in a duel nobody sends a score: whoever has the code plays the round through and
// sees what comes of it.
import { DuelRun, duelLen, type DuelIn } from './duel';
import { ERA_BY_ID, newEra, type EraId } from './era';
import { fromB64, fromUtf8, toB64, utf8 } from './puzzles';

export interface Ghost { id: EraId; seed: number; name: string; log: DuelIn[] }
/** Raised when the rules of a chapter change: older codes would play out differently. */
export const GHOST_RULES = 1, GHOST_MAX = 2500;
const ERA_IDS = Object.keys(ERA_BY_ID) as EraId[], DIRS: [number, number][] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const cleanName = (v: unknown) => (typeof v === 'string' ? [...v.replace(/[<>\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, 16).join('').trim() : '');

/** The round of a ghost, played to its end. */
export function ghostRun(g: Ghost): DuelRun { const r = new DuelRun(g.id, g.seed); for (const x of g.log) r.log.push(x); r.to(duelLen(g.id) + 3600); return r; }
/** What the hands did in a round that is over, without what changed nothing. */
export function ghostOf(run: DuelRun, name: string): Ghost | null {
  const log: DuelIn[] = []; for (const x of run.log) { const p = log.at(-1); if (x[1] === 's' && p?.[1] === 's' && p[0] === x[0]) log.pop(); const q = log.at(-1); if (x[1] === 's' && q?.[1] === 's' && q[2] === x[2] && q[3] === x[3]) continue; log.push(x[1] === 'w' ? [x[0], 'w', x[2] + 0, x[3] + 0] : x); }
  if (log.length > GHOST_MAX) return null; const g: Ghost = { id: run.id, seed: run.seed, name: cleanName(name), log };
  // Only what plays out exactly the same way is worth keeping.
  return ghostRun(g).g.score === run.g.score ? g : null;
}

// Two or three bytes for everything the hands did: the steps since the last thing, then what it was.
const KIND = { a: 0, s: 1, g: 16, w: 60 };
export function packLog(id: EraId, log: DuelIn[]): Uint8Array {
  const st = newEra(id, 1).stations.map((s) => s.id), out: number[] = []; let last = 0;
  for (const x of log) { let d = Math.max(0, x[0] - last); last = x[0]; while (d > 127) { out.push((d & 127) | 128); d >>= 7; } out.push(d); if (x[1] === 'a') out.push(KIND.a); else if (x[1] === 's') out.push(KIND.s + Math.max(0, DIRS.findIndex(([a, b]) => a === x[2] && b === x[3]))); else if (x[1] === 'g') out.push(KIND.g + Math.max(0, st.indexOf(x[2]))); else { const a = Math.max(0, Math.min(1023, x[2] + 100)), b = Math.max(0, Math.min(1023, x[3] + 100)); out.push(KIND.w, a >> 2, ((a & 3) << 6) | (b >> 4), b & 15); } }
  return new Uint8Array(out);
}
export function unpackLog(id: EraId, b: Uint8Array): DuelIn[] | null {
  const st = newEra(id, 1).stations.map((s) => s.id), out: DuelIn[] = [], end = duelLen(id) + 3600; let i = 0, n = 0;
  while (i < b.length) { let d = 0, k = 0, c = 0; do { if (i >= b.length || k > 21) return null; c = b[i++]; d |= (c & 127) << k; k += 7; } while (c & 128); n += d; if (n > end || i >= b.length || out.length >= GHOST_MAX) return null; const q = b[i++]; if (q === KIND.a) out.push([n, 'a']); else if (q >= KIND.s && q < KIND.s + 9) out.push([n, 's', ...DIRS[q - KIND.s]]); else if (q >= KIND.g && q < KIND.g + st.length) out.push([n, 'g', st[q - KIND.g]]); else if (q === KIND.w && i + 3 <= b.length) { const a = (b[i] << 2) | (b[i + 1] >> 6), z = ((b[i + 1] & 63) << 4) | (b[i + 2] & 15); i += 3; out.push([n, 'w', a - 100, z - 100]); } else return null; }
  return out;
}
const PREFIX = 'DCS-G1.';
export const ghostCode = (g: Ghost): string => PREFIX + toB64(utf8(JSON.stringify([GHOST_RULES, ERA_IDS.indexOf(g.id), g.seed, g.name, toB64(packLog(g.id, g.log))])));
/** The ghost in a code, wherever in the text it stands; null for anything else, and for codes from other rules. */
export function ghostFromCode(text: string): Ghost | null {
  const m = /DCS-G1\.([A-Za-z0-9_-]{8,16000})/.exec(String(text)); if (!m) return null;
  try { const b = fromB64(m[1]), a = b && JSON.parse(fromUtf8(b)); if (!Array.isArray(a) || a[0] !== GHOST_RULES || typeof a[4] !== 'string') return null; const id = ERA_IDS[a[1]], raw = id && Number.isInteger(a[2]) && a[2] > 0 && a[2] < 2 ** 31 ? fromB64(a[4]) : null, log = raw && unpackLog(id, raw); return log ? { id, seed: a[2], name: cleanName(a[3]), log } : null; } catch { return null; }
}
