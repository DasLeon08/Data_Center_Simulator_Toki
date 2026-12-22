// The disaster night: a rare storm, announced at noon, that whoever wants to can sit out for a reward. From eight in the
// evening until four in the morning four things go wrong one after the other: lightning takes the power, attackers use
// the moment, the cooling fails, and at the end the line or the power once more. What counts is how many customers stay
// online. Nobody has to: without an answer the storm passes by.
import { calmOpen } from './calm';
import { C, UPS_LEVELS } from './catalog';
import { upsLoad } from './energy';
import { atSea } from './ship';
import { watchStorm } from './watch';
import type { SimState, SiteId, StormNight, StormPrep, StormState } from './types';
import { SITE_IDS } from './world';

export const STORM_LEN = 480;
/** Announced at noon, it starts at eight in the evening. */
export const STORM_NOON = 12 * 60, STORM_START = 20 * 60;
/** When each wave comes, in minutes from the start. */
export const STORM_WAVES: { id: 'power' | 'ddos' | 'cool' | 'last'; at: number }[] = [
  { id: 'power', at: 20 }, { id: 'ddos', at: 140 }, { id: 'cool', at: 260 }, { id: 'last', at: 370 },
];
/** How long the power stays away in the first cut and in the last one, and how long the attack runs. With the hired
 *  generator the mains is back after a third of an hour, and until then the generator feeds everything. */
export const STORM_CUT = 75, STORM_CUT_GEN = 20, STORM_LAST = 45, STORM_DDOS = 80;
/** Every night with three stars makes the next storm a level stronger: longer cuts, more victims, a bigger reward. */
export const STORM_LEVELS = 5, STORM_LVL_CUT = 20, STORM_LVL_PAY = 0.15;
/** How many customers are attacked, and how many cooling units fail, at a level. */
export const stormVictims = (lvl: number) => (lvl >= 5 ? 3 : lvl >= 3 ? 2 : 1), stormUnits = (lvl: number) => (lvl >= 4 ? 2 : 1);
/** What can be hired for the night: a generator, a filter against attacks, a crew that services the cooling. */
export const STORM_PREPS: StormPrep[] = ['gen', 'filter', 'crew'];
/** From this share of customers online (over the whole night) come one, two and three stars. */
export const STORM_STARS = [0.6, 0.85, 0.95];
/** The reward in hours of income for 0 to 3 stars, at least this much, and the reputation it brings. */
export const STORM_HOURS = [0, 2, 5, 10], STORM_MIN = [0, 3000, 8000, 20000], STORM_REP = [0, 1, 2, 4];
/** Customers understand: downtime counts this much against the SLA during the storm. */
export const STORM_SLA = 0.5;
/** First night after a day and a half, then one every week or so; from this many customers online. */
export const STORM_FIRST = 1.5 * C.DAY, STORM_GAP = 7 * C.DAY, STORM_CUST = 8, STORM_STAGE = 10;

export const newStorm = (): StormState => ({ ask: true, next: 0, cur: null, n: 0, best: 0, lvl: 1 });
export const newNight = (at: number): StormNight => ({ at, yes: false, prep: [], wave: 0, base: null, sum: [0, 0, 0, 0], cnt: [0, 0, 0, 0], rate: 0 });

/** Is this part of the game open? Not where faults are off, and not in the sandbox, scenarios and puzzles. */
export const stormOpen = (s: SimState) => !s.sandbox && !s.scenario && s.diff > 0 && s.mode !== 'tutorial' && !(s.puzzle && !s.puzzle.done)
  && (s.mode === 'career' ? s.stage >= STORM_STAGE : calmOpen(s, 'late'));
/** The storm is raging right now. */
export const stormNow = (s: SimState) => { if (watchStorm(s)) return true; const c = s.storm?.cur; return !!c?.yes && s.time >= c.at && s.time < c.at + STORM_LEN; };
/** What one measure costs: less than an hour of income. */
export const stormPrice = (s: SimState) => Math.max(1500, Math.round((s.rate * 0.75) / 100) * 100);
export const stormReward = (rate: number, stars: number, lvl = 1) => (stars ? Math.round((Math.max(STORM_MIN[stars], rate * STORM_HOURS[stars]) * (1 + STORM_LVL_PAY * (lvl - 1))) / 100) * 100 : 0);
/** Length of the first and of the last cut at a level. */
export const stormCut = (lvl: number, last = false) => (last ? STORM_LAST : STORM_CUT) + STORM_LVL_CUT * (lvl - 1);
/** The hired generator feeds every site while the storm keeps the mains away. */
export const stormGen = (s: SimState) => stormNow(s) && !!s.storm.cur?.prep.includes('gen');
/** Sites whose own UPS will not carry tonight's first cut: none, overloaded, or too short. */
export const stormWeak = (s: SimState): SiteId[] => SITE_IDS.filter((id) => {
  const p = s.power[id];
  const w = upsLoad(p);
  if (w <= 0 || id === 'bunker' || id === 'mond' || id === 'mars' || (id === 'schiff' && atSea(s))) return false;
  const u = UPS_LEVELS[p.ups];
  return w > u.cap || u.wm / w < stormCut(s.storm.lvl);
});

/** Share of the customers of the evening that are online now (one that left in anger counts as offline, one whose
 *  contract simply ended does not count). */
export function stormShare(s: SimState): number {
  const base = s.storm.cur?.base;
  if (!base) return 1;
  let n = 0, up = 0;
  for (const [id, end] of Object.entries(base)) {
    const c = s.contracts[id];
    if (!c && end <= s.time) continue;
    n++;
    if (c?.up) up++;
  }
  return n ? up / n : 1;
}
/** Share online over the whole night so far, and in each wave (null: not there yet). */
export function stormResult(c: StormNight): { share: number; waves: (number | null)[] } {
  const n = c.cnt.reduce((a, b) => a + b, 0);
  return { share: n ? c.sum.reduce((a, b) => a + b, 0) / n : 1, waves: c.cnt.map((k, i) => (k ? c.sum[i] / k : null)) };
}
export const stormStars = (share: number) => STORM_STARS.filter((x) => share >= x).length;
