// The build puzzles solved on this device: the most stars of each, and the value they came with (CHF or watts).
// A puzzle opens once the one before it is solved.
import { PUZZLES } from '@dcs/shared';
import { h } from './dom';

const KEY = 'dcs.puzzles';
export interface PuzzleBest { stars: number; val: number }

export function puzzleBest(): Record<string, PuzzleBest> {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}

/** Keeps a result if it has more stars, or as many with a lower value. True when it is the new best. */
export function puzzleRecord(id: string, stars: number, val: number): boolean {
  const all = puzzleBest(), old = all[id];
  if (old && (old.stars > stars || (old.stars === stars && old.val <= val))) return false;
  all[id] = { stars, val };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full or blocked: the result is just not kept */ }
  return true;
}

/** The first puzzle is open, every other one once the one before it is solved. */
export const puzzleOpen = (i: number, best = puzzleBest()) => i === 0 || !!best[PUZZLES[i - 1]?.id];

/** Stars earned as text (for labels). */
export const starText = (n: number) => '★'.repeat(n);
/** Three stars, the earned ones lit and the others dimmed (a hollow star is not legible at the font's seven pixels). */
export const starRow = (n: number) => h('span', { class: 'stars', 'data-n': n }, h('span', { class: 'on' }, '★'.repeat(n)), h('span', { class: 'off' }, '★'.repeat(3 - n)));
