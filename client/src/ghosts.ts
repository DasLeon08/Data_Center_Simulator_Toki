// The best round of every chapter on this device, kept as what the hands did. A round is only kept when it plays out the
// same way again.
import { ERA_BY_ID, ghostCode, ghostFromCode, ghostOf, ghostRun, type DuelRun, type EraId, type Ghost } from '@dcs/shared';
const KEY = 'dcs.ghosts';
interface Kept { score: number; code: string }
function load(): Partial<Record<EraId, Kept>> { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'), out: Partial<Record<EraId, Kept>> = {}; for (const id of Object.keys(ERA_BY_ID) as EraId[]) { const k = v?.[id]; if (k && Number.isFinite(k.score) && typeof k.code === 'string') out[id] = { score: k.score, code: k.code }; } return out; } catch { return {}; } }
/** One's best ghost of a chapter and its points, or null; one that no longer fits the rules is thrown away. */
export function myGhost(id: EraId): { g: Ghost; score: number } | null {
  const all = load(), k = all[id]; if (!k) return null; const g = ghostFromCode(k.code); if (g) return { g, score: k.score };
  delete all[id]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* then next time */ } return null;
}
/** Keeps a round that is over if it is the best one so far; gives the ghost of this round back in any case. */
export function keepGhost(run: DuelRun, name: string): Ghost | null {
  if (!run.g.over || run.g.score <= 0) return null; const g = ghostOf(run, name); if (!g) return null; const all = load();
  if (run.g.score > (all[run.id]?.score ?? 0)) { all[run.id] = { score: run.g.score, code: ghostCode(g) }; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* not kept then */ } } return g;
}
/** The points a ghost makes: played through once and remembered. */
const points = new Map<string, number>();
export function ghostScore(g: Ghost): number { const k = ghostCode(g); let n = points.get(k); if (n === undefined) { n = ghostRun(g).g.score; points.set(k, n); } return n; }
