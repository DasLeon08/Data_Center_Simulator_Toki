// Safe wrappers around window.toki. Outside Toki every call does nothing.
type TokiApi = { achievement?: (id: string) => void; room?: (code: string | null) => void; onHost?: (fn: () => void) => void; score?: (n: number, board?: string) => void };
const api = (): TokiApi | undefined => (window as unknown as { toki?: TokiApi }).toki;

function call(fn: (t: TokiApi) => void) {
  try { const t = api(); if (t) fn(t); } catch { /* the game never depends on Toki */ }
}

export const toki = {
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
