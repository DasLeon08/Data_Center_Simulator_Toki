// The four people in the office, as people: they learn from day to day, have moods of their own and like different things,
// specialise when they know their trade, and tell a small story each. Freshly hired they help exactly as much as the
// job says (catalog: TECH_FAST and so on); experience and a good mood add to that, a bad one takes a little away.
import { C, STAFF } from './catalog';
import { CAT_CHEERS, CAT_MOOD, catHearts } from './cat';
import { cosyMood } from './furn';
import type { TaleLine, TaleScene } from './tale';
import type { CrewMember, CrewState, SimState, StaffRole } from './types';

/** Days of work it takes to reach level 1, 2, … 5. */
export const CREW_LEVELS = [0, 1, 3, 6, 10], CREW_MAX = CREW_LEVELS.length;
/** From this level on somebody specialises. */
export const PERK_LEVEL = 3;
export const MOOD_START = 60, MOOD_GOOD = 70, MOOD_LOW = 40;
/** What a level and the mood do to the help somebody gives; the raise a level brings; Mara's extra after her last scene. */
const PER_LEVEL = 0.075, GOOD_MUL = 1.15, LOW_MUL = 0.85, WAGE_LEVEL = 0.1, RAISE = 1.2, RAISE_MOOD = 10;
/** Mood for a chat and for a bonus (each once a day), and what everybody else feels when somebody has to go. */
export const CHAT_MOOD = 10, GIFT_MOOD = 25, FIRE_MOOD = -8, EXPRESS_MOOD = -6;
/** A new specialisation costs this many daily wages. */
export const PERK_CHANGE = 3;
/** The specialisations in numbers: 1 is the first choice, 2 the second. */
export const PERK = { careGap: 1.2, fixAfter: 3, loyal: 0.7, hunterGap: 0.7, haggle: 0.03, focus: 0.1, ideaRep: 1, ideaMin: 500 };
/** With everything researched the researcher teaches: the others learn this much faster. */
export const TEACH = 1.5;

/** Decision cards that are a treat for the team, and what they do to everybody's mood. */
export const TREATS = new Set(['teamday', 'teamtrip', 'teamparty', 'pizza', 'bonus', 'coffee', 'run']), TREAT_MOOD = 15;

export const newMember = (xp = 0): CrewMember => ({ xp, lvl: 1, mood: MOOD_START, perk: 0, chat: -1, gift: -1 });
export const newCrew = (): CrewState => ({ m: { tech: newMember(), sales: newMember(), buy: newMember(), res: newMember() }, tale: { wait: [], done: [], f: {} } });
export const crewLevel = (xp: number) => { const d = xp / C.DAY; let n = 1; while (n < CREW_MAX && d >= CREW_LEVELS[n]) n++; return n; };
/** The way to the next level, 0 to 1 (1 at the top). */
export const crewProgress = (m: CrewMember) => (m.lvl >= CREW_MAX ? 1 : Math.max(0, Math.min(1, (m.xp / C.DAY - CREW_LEVELS[m.lvl - 1]) / (CREW_LEVELS[m.lvl] - CREW_LEVELS[m.lvl - 1]))));
export const hasPerk = (s: SimState, r: StaffRole, n: 1 | 2) => !!s.staff?.[r] && s.crew?.m[r].perk === n;

/** How much of the job's help somebody gives: 0 not hired, 1 on the first day. */
export function crewBoost(s: SimState, r: StaffRole): number {
  if (!s.staff?.[r]) return 0;
  const m = s.crew?.m[r];
  return m ? (1 + PER_LEVEL * (m.lvl - 1)) * (m.mood >= MOOD_GOOD ? GOOD_MUL : m.mood < MOOD_LOW ? LOW_MUL : 1) : 1;
}
export const techFast = (s: SimState) => 1 + (C.TECH_FAST - 1) * crewBoost(s, 'tech');
export const salesPay = (s: SimState) => 1 + (C.SALES_PAY - 1) * crewBoost(s, 'sales');
export const buyOff = (s: SimState) => C.BUY_OFF * crewBoost(s, 'buy') + (hasPerk(s, 'buy', 1) ? PERK.haggle : 0);
export const resFast = (s: SimState) => 1 + (C.RES_FAST - 1) * crewBoost(s, 'res') + (hasPerk(s, 'res', 1) ? PERK.focus : 0);
/** What somebody costs a day: a little more with every level. */
export function crewWage(s: SimState, r: StaffRole): number {
  const base = STAFF.find((x) => x.id === r)!.wage, m = s.crew?.m[r];
  return m ? Math.round(base * (1 + WAGE_LEVEL * (m.lvl - 1)) * (m.raise ? RAISE : 1)) : base;
}
export const crewWages = (s: SimState) => STAFF.reduce((a, r) => a + (s.staff[r.id] ? crewWage(s, r.id) : 0), 0);
/** The express surcharge does not apply with the buyer's second specialisation. */
export const expressFree = (s: SimState) => hasPerk(s, 'buy', 2);

/** Where somebody's mood is heading, and why (a key for the text). */
export function crewWish(s: SimState, r: StaffRole, allResearched: boolean): { to: number; why: string } {
  // (A cosy office does everybody good, and so does a cat that feels at home.)
  const plus = (s.crew?.m[r].raise ? RAISE_MOOD : 0) + cosyMood(s) + (catHearts(s.cat?.love ?? 0) >= CAT_CHEERS ? CAT_MOOD : 0), at = (to: number, why: string) => ({ to: Math.max(0, Math.min(100, to + plus)), why });
  if (r === 'tech') { const n = Object.values(s.incidents).filter((i) => i.ph === 1).length; return n ? at(Math.max(30, 68 - 7 * n), 'faults') : at(82, 'calm'); }
  if (r === 'sales') return at(35 + s.rep * 0.45, s.rep >= 70 ? 'famous' : s.rep >= 30 ? 'known' : 'unknown');
  if (r === 'buy') return s.money < 0 ? at(25, 'debt') : at(50 + 30 * Math.min(1, s.money / Math.max(5000, s.rate * 8)), s.money >= Math.max(5000, s.rate * 8) ? 'till' : 'tight');
  return allResearched ? at(76, 'teach') : s.research.cur ? at(80, 'busy') : at(35, 'idle');
}

// ---------------------------------------------------------------------------------------------------------- their stories

const WHO = { tech: 'mara', sales: 'luca', buy: 'nina', res: 'jonas' } as const;
export const crewWho = (r: StaffRole) => WHO[r];
const L = (who: TaleLine['who'], mood: TaleLine['mood'], k: string): TaleLine => ({ who, mood, k });
/** One scene when they start, and at levels 2, 3 (what to specialise in) and 5. */
export const CREW_SCENES: TaleScene[] = [
  { id: 'mara1', lines: [L('mara', 'n', '1'), L('mara', 's', '2'), L('mara', 'n', '3')] },
  { id: 'mara2', lines: [L('mara', 'w', '1'), L('mara', 's', '2'), L('mara', 'n', '3')] },
  { id: 'mara3', lines: [L('mara', 'n', '1')], choice: [{ k: 'a', fx: { perk: ['tech', 1] }, then: [L('mara', 's', 'a1')] }, { k: 'b', fx: { perk: ['tech', 2] }, then: [L('mara', 's', 'b1')] }] },
  { id: 'mara5', lines: [L('mara', 'n', '1'), L('mara', 'w', '2')], choice: [{ k: 'a', fx: { raise: 'tech', mood: { tech: 20 } }, then: [L('mara', 's', 'a1')] }, { k: 'b', fx: { mood: { tech: 30 }, rep: 1 }, then: [L('mara', 'n', 'b1'), L('mara', 'l', 'b2')] }] },
  { id: 'luca1', lines: [L('luca', 'l', '1'), L('luca', 's', '2'), L('luca', 's', '3')] },
  { id: 'luca2', lines: [L('luca', 'w', '1'), L('luca', 'n', '2'), L('luca', 'l', '3')] },
  { id: 'luca3', lines: [L('luca', 'n', '1')], choice: [{ k: 'a', fx: { perk: ['sales', 1] }, then: [L('luca', 's', 'a1')] }, { k: 'b', fx: { perk: ['sales', 2] }, then: [L('luca', 'l', 'b1')] }] },
  { id: 'luca5', lines: [L('luca', 'w', '1'), L('luca', 'n', '2')], choice: [{ k: 'a', fx: { rep: 4, mood: { sales: 20 } }, then: [L('luca', 's', 'a1')] }, { k: 'b', fx: { hours: 3, min: 2000 }, then: [L('luca', 's', 'b1')] }] },
  { id: 'nina1', lines: [L('nina', 'n', '1'), L('nina', 's', '2'), L('nina', 'n', '3')] },
  { id: 'nina2', lines: [L('nina', 'w', '1'), L('nina', 's', '2'), L('nina', 'n', '3')] },
  { id: 'nina3', lines: [L('nina', 'n', '1'), L('nina', 's', '2')], choice: [{ k: 'a', fx: { perk: ['buy', 1] }, then: [L('nina', 's', 'a1')] }, { k: 'b', fx: { perk: ['buy', 2] }, then: [L('nina', 'n', 'b1')] }] },
  { id: 'nina5', lines: [L('nina', 'n', '1'), L('nina', 'a', '2')], choice: [{ k: 'a', fx: { cost: 1500, all: 20 }, then: [L('nina', 'w', 'a1'), L('nina', 's', 'a2')] }, { k: 'b', fx: { cost: 100, mood: { buy: 40 } }, then: [L('nina', 'l', 'b1')] }] },
  { id: 'jonas1', lines: [L('jonas', 's', '1'), L('jonas', 'n', '2'), L('jonas', 's', '3')] },
  { id: 'jonas2', lines: [L('jonas', 'l', '1'), L('jonas', 'n', '2'), L('jonas', 'w', '3')] },
  { id: 'jonas3', lines: [L('jonas', 'n', '1')], choice: [{ k: 'a', fx: { perk: ['res', 1] }, then: [L('jonas', 'n', 'a1')] }, { k: 'b', fx: { perk: ['res', 2] }, then: [L('jonas', 's', 'b1')] }] },
  { id: 'jonas5', lines: [L('jonas', 'l', '1'), L('jonas', 'n', '2')], choice: [{ k: 'a', fx: { all: 15 }, then: [L('jonas', 's', 'a1')] }, { k: 'b', fx: { rep: 4, mood: { res: 20 } }, then: [L('jonas', 'w', 'b1')] }] },
];
export const CREW_BY_ID: Record<string, TaleScene> = Object.fromEntries(CREW_SCENES.map((x) => [x.id, x]));
/** The scenes somebody has reached with a level, in order. */
export const crewDue = (r: StaffRole, lvl: number) => [1, 2, 3, 5].filter((n) => n <= lvl).map((n) => WHO[r] + n);
