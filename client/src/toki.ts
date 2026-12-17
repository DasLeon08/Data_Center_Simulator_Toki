// Safe wrappers around window.toki. Outside Toki every call does nothing.
/** A shared creation as Toki lists it; `picture` is an address for an <img>. */
export interface CreationItem { id: string; name: string; by: string; picture: string; remixOf: string | null; at: string | number; mine: boolean }
type TokiApi = {
  achievement?: (id: string) => void; room?: (code: string | null) => void; onHost?: (fn: () => void) => void; score?: (n: number, board?: string) => void;
  share?: (c: { name: string; data: string; picture: string; remixOf: string | null }) => Promise<{ id: string }>;
  creations?: (q: { list: 'new' | 'friends' | 'mine'; after?: string | null; limit?: number }) => Promise<{ items: CreationItem[]; next: string | null }>;
  creation?: (id: string) => Promise<CreationItem & { data: string }>;
  unshare?: (id: string) => Promise<unknown>; report?: (id: string) => Promise<unknown>;
  onCreation?: (fn: (id: string) => void) => void; onShare?: (fn: (state: string) => void) => void;
};
const api = (): TokiApi | undefined => (window as unknown as { toki?: TokiApi }).toki;

function call(fn: (t: TokiApi) => void) {
  try { const t = api(); if (t) fn(t); } catch { /* the game never depends on Toki */ }
}

/** A Toki call that answers later; outside Toki it fails with the code `not_in_toki`. */
function ask<T>(fn: (t: TokiApi) => Promise<T> | undefined): Promise<T> {
  try {
    const t = api(), p = t && fn(t);
    if (p) return p;
  } catch (e) { return Promise.reject(e); }
  return Promise.reject(Object.assign(new Error('not_in_toki'), { code: 'not_in_toki' }));
}
/** The error code Toki gave (login, off, too_big, limit, name, gone, busy, error, not_in_toki). */
export const tokiError = (e: unknown): string => {
  const c = (e as { code?: unknown })?.code;
  return typeof c === 'string' && /^[a-z_]{1,20}$/.test(c) ? c : 'error';
};

export const toki = {
  /** Whether publishing works right now: 'ready', 'login', 'off', or 'none' outside Toki (until Toki says). */
  shareState: 'none' as string,
  share: (c: { name: string; data: string; picture: string; remixOf: string | null }) => ask((t) => t.share?.(c)),
  creations: (list: 'new' | 'friends' | 'mine', after: string | null = null, limit = 12) => ask((t) => t.creations?.({ list, after, limit })),
  creation: (id: string) => ask((t) => t.creation?.(id)),
  unshare: (id: string) => ask((t) => t.unshare?.(id)),
  report: (id: string) => ask((t) => t.report?.(id)),
  onCreation: (fn: (id: string) => void) => call((t) => t.onCreation?.(fn)),
  onShare(fn: (state: string) => void) { call((t) => t.onShare?.((st) => { toki.shareState = typeof st === 'string' ? st : 'off'; fn(toki.shareState); })); },
  inToki: () => !!api(),
  achievement: (id: string) => call((t) => t.achievement?.(id)),
  room: (code: string | null) => call((t) => t.room?.(code)),
  onHost: (fn: () => void) => call((t) => t.onHost?.(fn)),
  /** Sends a score to the main high-score list, or to the list with the given id. Toki keeps the player's best. */
  score: (n: number, board?: string) => call((t) => (board ? t.score?.(n, board) : t.score?.(n))),
  /** Room code from an invite link (?room=CODE). */
  inviteCode(): string | null {
    try { return new URLSearchParams(location.search).get('room'); } catch { return null; }
  },
};
