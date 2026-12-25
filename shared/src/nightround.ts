// The night round: whoever walks through the dark headquarters with the torch and looks into everything finds what is loose
// before it breaks. Once a night it brings a quiet morning, a little extra pay and a team that sleeps better.
import { C } from './catalog';
import { paperOn } from './paper';
import type { SimState } from './types';

export const NIGHT_FROM = 20, NIGHT_TO = 6, NIGHT_STOPS = 5, NIGHT_PAY = 120, NIGHT_REP = 0.3, NIGHT_CALM = 180, NIGHT_MOOD = 2;
export interface NightState { /** The last night with a round (nights count from noon to noon), and how many there were. */ day: number; n: number }
export const isNight = (time: number) => { const h = (time % C.DAY) / 60; return h >= NIGHT_FROM || h < NIGHT_TO; };
export const nightNo = (time: number) => Math.floor((time - C.DAY / 2) / C.DAY);
export const nightOn = (s: SimState) => paperOn(s) && isNight(s.time);
/** Whether tonight's round still counts. */
export const nightFresh = (s: SimState) => s.nights?.day !== nightNo(s.time);
/** A round is over; true when it counts. */
export function nightDone(s: SimState): boolean {
  if (!nightOn(s) || !nightFresh(s)) return false; s.nights = { day: nightNo(s.time), n: (s.nights?.n ?? 0) + 1 }; s.money += NIGHT_PAY; s.rep = Math.min(100, s.rep + NIGHT_REP); s.nextInc = Math.max(s.nextInc, s.time) + NIGHT_CALM; return true;
}
export const nightValid = (v: unknown): v is NightState => { const n = v as NightState; return !!n && typeof n === 'object' && Number.isInteger(n.day) && Number.isInteger(n.n) && n.n >= 0; };
