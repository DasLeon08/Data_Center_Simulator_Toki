// Duels won and lost on this device, by opponent, and the chapters in which Kolb has been beaten.
import { DUEL_FOES, ERA_BY_ID, type DuelFoe, type EraId } from '@dcs/shared';

const KEY = 'dcs.duel';
export type DuelWho = DuelFoe | 'human';
export interface DuelBook { won: Record<DuelWho, number>; lost: Record<DuelWho, number>; kolb: EraId[] }
const WHO: DuelWho[] = [...DUEL_FOES.map((f) => f.id), 'human'];
export function duelBook(): DuelBook {
  const zero = () => Object.fromEntries(WHO.map((w) => [w, 0])) as Record<DuelWho, number>, b: DuelBook = { won: zero(), lost: zero(), kolb: [] };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    for (const w of WHO) for (const k of ['won', 'lost'] as const) { const n = v?.[k]?.[w]; if (Number.isFinite(n) && n > 0) b[k][w] = Math.floor(n); }
    if (Array.isArray(v?.kolb)) b.kolb = v.kolb.filter((x: unknown): x is EraId => typeof x === 'string' && x in ERA_BY_ID);
  } catch { /* nothing kept yet, or unreadable */ }
  return b;
}
/** Keeps a result (above 0: won, below: lost, 0: a draw counts for nobody). */
export function duelResult(who: DuelWho, id: EraId, r: number): DuelBook {
  const b = duelBook();
  if (r > 0) b.won[who]++; else if (r < 0) b.lost[who]++;
  if (who === 'kolb' && r > 0 && !b.kolb.includes(id)) b.kolb.push(id);
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* storage full or blocked: the result is just not kept */ }
  return b;
}
