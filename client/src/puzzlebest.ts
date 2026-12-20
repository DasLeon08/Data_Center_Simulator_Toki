// The build puzzles solved on this device: the most stars of each, and the value they came with (CHF or watts).
// The fixed puzzles open one after the other; daily, random and made ones are kept by their own key.
import { PUZZLES, puzzleCode, puzzleHash, type PuzzleDef, type Req } from '@dcs/shared';
import { h } from './dom';
import { t } from './i18n';

const KEY = 'dcs.puzzles';
export interface PuzzleBest { stars: number; val: number }

export function puzzleBest(): Record<string, PuzzleBest> {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}

/** Where a puzzle's result is kept: a fixed one by its id, the daily one by its date, a made one by its code. */
export function puzzleKey(d: PuzzleDef): string {
  if (d.kind === 'daily') return 'daily:' + d.date;
  if (d.kind === 'random') return 'random:' + d.seed;
  if (d.kind === 'custom') return 'code:' + puzzleHash(puzzleCode(d)).toString(36);
  return d.id;
}

/** Keeps a result if it has more stars, or as many with a lower value. True when it is the new best. */
export function puzzleRecord(key: string, stars: number, val: number): boolean {
  const all = puzzleBest(), old = all[key];
  if (old && (old.stars > stars || (old.stars === stars && old.val <= val))) return false;
  all[key] = { stars, val };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage full or blocked: the result is just not kept */ }
  return true;
}

/** The first puzzle is open, every other one once the one before it is solved. */
export const puzzleOpen = (i: number, best = puzzleBest()) => i === 0 || !!best[PUZZLES[i - 1]?.id];

/** Stars earned as text (for labels). */
export const starText = (n: number) => '★'.repeat(n);
/** Three stars, the earned ones lit and the others dimmed (a hollow star is not legible at the font's seven pixels). */
export const starRow = (n: number) => h('span', { class: 'stars', 'data-n': n }, h('span', { class: 'on' }, '★'.repeat(n)), h('span', { class: 'off' }, '★'.repeat(3 - n)));

/** A puzzle's title: the fixed ones by name, the daily one by its date, a random one by its number, a made one its own. */
export function puzzleTitle(d: PuzzleDef): string {
  if (d.kind === 'daily') return t('pz.dailyName', { d: (d.date ?? '').split('-').reverse().join('.') });
  if (d.kind === 'random') return t('pz.randomName', { n: (d.seed ?? 0) % 10000 });
  if (d.kind === 'custom') return d.name || t('pz.customName');
  return t('pz.name.' + d.id);
}

/** What a customer wants, in a line: service, cores, memory, storage, how many disks may fail, disk kind, clock, network. */
export function reqText(r: Req): string {
  const p = [t('svc.' + r.svc)];
  if (r.cores) p.push(t('pz.rq.cores', { n: r.cores }));
  if (r.ghz) p.push(t('pz.rq.ghz', { n: r.ghz }));
  if (r.ram) p.push(t('pz.rq.ram', { n: r.ram }));
  if (r.tb) p.push(t('pz.rq.tb', { n: r.tb }));
  if (r.tol) p.push(t('pz.rq.tol', { n: r.tol }));
  if (r.tier && r.tier > 1) p.push(t('pz.rq.tier' + r.tier));
  if (r.nic && r.nic > 1000) p.push(t('pz.rq.nic', { n: r.nic / 1000 }));
  return p.join(' · ');
}
