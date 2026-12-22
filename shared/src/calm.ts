// A calm start in endless mode: the side systems open one after another as the data center grows (or, at the
// latest, after a few game days), the way the career brings them in stages, instead of all at once on day one.
// Games started with «everything at once», older games, scenarios and the sandbox are not affected.
import { C } from './catalog';
import type { SimState } from './types';

export type CalmStep = 'daily' | 'stories' | 'events' | 'decisions' | 'rival' | 'late';

/** In order: a step opens with this many servers running, or on this game day, whichever comes first. */
export const CALM_STEPS: { id: CalmStep; servers: number; day: number }[] = [
  { id: 'daily', servers: 2, day: 1 },
  { id: 'stories', servers: 3, day: 1 },
  { id: 'events', servers: 5, day: 2 },
  { id: 'decisions', servers: 6, day: 2 },
  { id: 'rival', servers: 8, day: 3 },
  // Challenges, megaprojects and the spot market.
  { id: 'late', servers: 12, day: 4 },
];

/** Is this part of the game open? Always, except in a calm endless game that has not got there yet. */
export function calmOpen(s: SimState, id: CalmStep): boolean {
  if (s.mode !== 'endless' || !s.calm) return true;
  return (s.calmLvl ?? 0) > CALM_STEPS.findIndex((x) => x.id === id);
}

/** Moves a calm game on: the steps whose condition holds open, and stay open. Returns the steps that opened now. */
export function calmAdvance(s: SimState): CalmStep[] {
  // Nothing opens while a build puzzle is being solved, or in a storm watch or service call.
  if (s.mode !== 'endless' || !s.calm || (s.puzzle && !s.puzzle.done) || s.watch || s.call) return [];
  const on = Object.values(s.servers).filter((v) => v.pw === 'on').length;
  const day = Math.floor(s.time / C.DAY);
  const opened: CalmStep[] = [];
  let lvl = s.calmLvl ?? 0;
  while (lvl < CALM_STEPS.length && (on >= CALM_STEPS[lvl].servers || day >= CALM_STEPS[lvl].day)) opened.push(CALM_STEPS[lvl++].id);
  s.calmLvl = lvl;
  return opened;
}
