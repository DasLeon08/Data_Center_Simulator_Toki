// Messages between client and server, and the entity-level state patches.
import { COLLECTIONS, type Cmd, type SimEvent, type SimState } from './types';
import type { SaveGame, SaveMeta } from './save';
import type { DuelNews, DuelState } from './duel';
import type { EraId } from './era';

export const PROTOCOL = 89;

export type ClientMsg =
  | { t: 'create'; v: number; name: string; token: string; save: SaveGame; code?: string }
  | { t: 'join'; v: number; name: string; token: string; code: string }
  | { t: 'cmd'; cmd: Cmd }
  | { t: 'ping'; ts: number }
  | { t: 'leave' }
  /** A duel in the time travel: opens one (without a code) or joins one; then the chapter, being ready, and news for the other. */
  | { t: 'duel'; v: number; name: string; token: string; code?: string; id?: EraId }
  | { t: 'dset'; id: EraId }
  | { t: 'dready'; on: boolean }
  | { t: 'dend'; round: number }
  | { t: 'dm'; m: DuelNews };

export type ErrorCode = 'no_room' | 'full' | 'bad_save' | 'version' | 'bad_request' | 'busy';

export type ServerMsg =
  | { t: 'joined'; code: string; you: string; state: SimState; meta: SaveMeta; created: boolean }
  | { t: 'patch'; p: Patch }
  | { t: 'ev'; ev: SimEvent[] }
  | { t: 'save'; save: SaveGame }
  | { t: 'error'; code: ErrorCode }
  | { t: 'duel'; d: DuelState }
  /** Both are ready: a round starts. */
  | { t: 'dgo'; d: DuelState }
  | { t: 'dm'; m: DuelNews }
  | { t: 'pong'; ts: number };

export interface Patch {
  /** Changed top-level values. */
  g?: Record<string, unknown>;
  /** Changed or new entities per collection. */
  u?: Record<string, Record<string, unknown>>;
  /** Removed entity ids per collection. */
  d?: Record<string, string[]>;
}

const COLS = new Set<string>(COLLECTIONS);

/** Remembers what was sent and produces the difference to the current state. */
export class Differ {
  private ent = new Map<string, string>();
  private glob = new Map<string, string>();

  /**
   * Difference since the last call. With scope "players" only the players are compared: that is the
   * cheap path for the many position updates between two simulation steps.
   */
  diff(s: SimState, scope: 'all' | 'players' = 'all'): Patch | null {
    const p: Patch = {};
    let any = false;
    const all = scope === 'all';
    if (all) for (const [k, v] of Object.entries(s)) {
      if (COLS.has(k)) continue;
      const j = JSON.stringify(v);
      if (this.glob.get(k) !== j) { this.glob.set(k, j); (p.g ??= {})[k] = v; any = true; }
    }
    const alive = new Set<string>();
    for (const col of all ? COLLECTIONS : (['players'] as const)) {
      for (const [id, e] of Object.entries(s[col])) {
        const key = col + '/' + id;
        alive.add(key);
        const j = JSON.stringify(e);
        if (this.ent.get(key) !== j) { this.ent.set(key, j); ((p.u ??= {})[col] ??= {})[id] = JSON.parse(j); any = true; }
      }
    }
    if (all) for (const key of this.ent.keys()) if (!alive.has(key)) {
      this.ent.delete(key);
      const i = key.indexOf('/');
      ((p.d ??= {})[key.slice(0, i)] ??= []).push(key.slice(i + 1));
      any = true;
    }
    return any ? p : null;
  }
}

export function applyPatch(s: SimState, p: Patch) {
  const st = s as unknown as Record<string, any>;
  if (p.g) for (const [k, v] of Object.entries(p.g)) if (!COLS.has(k)) st[k] = v;
  if (p.u) for (const [col, ents] of Object.entries(p.u)) if (COLS.has(col)) for (const [id, e] of Object.entries(ents)) st[col][id] = e;
  if (p.d) for (const [col, ids] of Object.entries(p.d)) if (COLS.has(col)) for (const id of ids) delete st[col][id];
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeRoomCode(rand: () => number = Math.random): string {
  let c = '';
  for (let i = 0; i < 5; i++) c += CODE_CHARS[Math.floor(rand() * CODE_CHARS.length)];
  return c;
}
/** Room codes follow Toki's rule: letters, digits, - and _, at most 32 characters. */
export function cleanRoomCode(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const c = v.trim().toUpperCase();
  return /^[A-Z0-9_-]{3,32}$/.test(c) ? c : null;
}
