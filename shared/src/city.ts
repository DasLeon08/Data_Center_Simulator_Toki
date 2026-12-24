// The town: every customer is a house in it, and now and then somebody stands at the door and waves. Whoever goes there
// hears a kind word and gets something small. Nobody has to: they go on waving, and nothing is lost.
import { paperOn } from './paper';
import type { Contract, SimState } from './types';

/** How a customer is doing: served well, slowly, not at all, or still being set up. */
export type House = 'ok' | 'slow' | 'down' | 'new';
export function houseOf(s: SimState, c: Contract): House {
  if (!c.up) return s.time < c.grace ? 'new' : 'down';
  return c.drain ? 'slow' : 'ok';
}
/** Customers with a house in the town (the services of the colony are far away). */
export const townOf = (s: SimState): Contract[] => Object.values(s.contracts).filter((c) => !c.colony).sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));

export const WAVES = ['cake', 'tip', 'word', 'gift'] as const;
export type Wave = (typeof WAVES)[number];
/** `next`: when somebody waves again; `who`: the contract of whoever is waving, `k`: what they have for one, `n`: visits so far. */
export interface CityState { next: number; who: string | null; k: Wave; n: number }
/** Game minutes from a visit to the next wave (between these two), how long somebody has been a customer before they wave, and how many there have to be. */
export const WAVE_GAP: [number, number] = [1080, 1700], WAVE_OLD = 240, WAVE_MIN = 2;
export const WAVE_MOOD = 5, WAVE_REP = 0.5, WAVE_GIFTS = ['cactus', 'herbs', 'poster', 'mat', 'monstera', 'globe', 'lavalamp'];
/** A number from words, so that waving never touches the chance everything else depends on. */
export const cityHash = (x: string): number => { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };

/** Once a minute: somebody begins to wave, or whoever waved is no longer a customer. */
export function stepCity(s: SimState) {
  if (!paperOn(s)) return;
  const st = (s.city ??= { next: s.time + WAVE_GAP[0] / 2, who: null, k: 'word', n: 0 });
  if (st.who) { if (!s.contracts[st.who]) { st.who = null; st.next = s.time + 60; } return; }
  if (s.time < st.next) return;
  const l = townOf(s).filter((c) => s.time - c.start >= WAVE_OLD && !c.breach && houseOf(s, c) === 'ok'); if (l.length < WAVE_MIN) return;
  const h = cityHash(`${Math.floor(s.time)}.${st.n}`); st.who = l[h % l.length].id; const q = (h >>> 8) % 10; st.k = q < 3 ? 'cake' : q < 6 ? 'tip' : q < 9 ? 'word' : 'gift';
}
export const cityNext = (s: SimState, n: number) => s.time + WAVE_GAP[0] + (cityHash('gap' + n + Math.floor(s.time)) % (WAVE_GAP[1] - WAVE_GAP[0]));
/** What a tip comes to: a few hours of what the customer pays. */
export const waveTip = (c: Contract) => Math.max(50, Math.round((c.pay * 4) / 10) * 10);
export const cityValid = (v: unknown): v is CityState => { const c = v as CityState; return !!c && typeof c === 'object' && !Array.isArray(c) && Number.isFinite(c.next) && Number.isFinite(c.n) && (c.who === null || typeof c.who === 'string') && WAVES.includes(c.k); };
