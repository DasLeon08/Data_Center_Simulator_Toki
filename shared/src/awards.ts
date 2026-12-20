// The jury: at the end of every season it rates availability, efficiency, green power and tidiness.
// Four good seasons in a row make the data center of the year.
import { C } from './catalog';
import type { AwardTrack, SimState } from './types';

export interface AwardParts { up: number; pue: number; green: number; tidy: number }

/** Not in the tutorial, the sandbox or scenarios; in the career once the data center is a real business. */
export function awardsOpen(s: SimState): boolean {
  if (s.sandbox || s.scenario || s.mode === 'tutorial' || (s.puzzle && !s.puzzle.done)) return false;
  return s.mode === 'endless' || s.stage >= AWARD_STAGE;
}
export const AWARD_STAGE = 5;
/** The jury only comes to a data center with at least this many customers served. */
export const AWARD_MIN_CUST = 3;
export const newAward = (): AwardTrack => ({ breaches: 0, lost: 0, pue: [], green: [] });

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/** What lies around: servers and parts on the floor, broken parts still built in, tripped power strips. */
export function mess(s: SimState): { floor: number; broken: number; trips: number } {
  let floor = 0, broken = 0;
  for (const v of Object.values(s.servers)) {
    if (v.loc.t === 'floor') floor++;
    else if (v.loc.t === 'rack' && (v.lost || v.fanBad || v.psuBad > 0 || v.disks.some((d) => d.h === 2) || v.gpuH?.some((h) => h === 2))) broken++;
  }
  for (const it of Object.values(s.items)) if (it.loc.t === 'floor') floor++;
  const trips = Object.values(s.racks).filter((r) => r.trip).length;
  return { floor, broken, trips };
}

/** The four marks, 0–100 each, for the season so far. */
export function awardParts(s: SimState, a: AwardTrack = s.award): AwardParts {
  const pue = a.pue.length ? avg(a.pue) : s.energy.pue > 0 ? s.energy.pue : 1.6;
  const green = a.green.length ? avg(a.green) : s.energy.greenShare;
  const m = mess(s);
  return {
    up: clamp(100 - 12 * a.breaches - 25 * a.lost),
    // A power usage effectiveness of 1.3 earns full marks, 2.0 none.
    pue: clamp(((2.0 - pue) / 0.7) * 100),
    green: clamp(green),
    tidy: clamp(100 - 10 * m.floor - 5 * m.broken - 20 * m.trips),
  };
}

export const awardTotal = (p: AwardParts) => Math.round((p.up + p.pue + p.green + p.tidy) / 4);
/** 3 gold, 2 silver, 1 bronze, 0 none. */
export const medalOf = (score: number) => (score >= 85 ? 3 : score >= 70 ? 2 : score >= 55 ? 1 : 0);
/** Prize money in hours of income, and at least; reputation per medal. */
export const AWARD_HOURS = [0, 3, 6, 12], AWARD_MIN = [0, 500, 1000, 2000], AWARD_REP = [0, 1, 2, 4];
/** The year: the last four seasons average at least this; its prize in hours of income. */
export const YEAR_SCORE = 75, YEAR_HOURS = 24, YEAR_MIN = 5000, YEAR_REP = 6;
export const SEASON_LEN = C.SEASON_DAYS * C.DAY;
/** Game minutes until the jury comes. */
export const juryIn = (s: SimState) => SEASON_LEN - (s.time % SEASON_LEN);
