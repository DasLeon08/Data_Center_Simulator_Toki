// The time travel's results on this device: the best score and the most stars of each chapter.
import { ERAS, type EraId } from '@dcs/shared';

const KEY = 'dcs.era';
export type EraBook = Partial<Record<EraId, { score: number; stars: number }>>;
export function eraBook(): EraBook {
  const out: EraBook = {};
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    for (const e of ERAS) { const x = v?.[e.id]; if (x && Number.isFinite(x.score) && Number.isFinite(x.stars)) out[e.id] = { score: x.score, stars: Math.max(0, Math.min(3, Math.floor(x.stars))) }; }
  } catch { /* nothing kept yet, or unreadable */ }
  return out;
}
/** Keeps a result if it is the best one; true when it is. */
export function eraRecord(id: EraId, score: number, stars: number): boolean {
  const b = eraBook(), old = b[id];
  if (old && old.score >= score) return false;
  b[id] = { score, stars };
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* storage full or blocked: the result is just not kept */ }
  return true;
}
export const eraStars = (b = eraBook()) => ERAS.reduce((a, e) => a + (b[e.id]?.stars ?? 0), 0);
