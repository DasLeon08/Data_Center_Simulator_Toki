// Scenarios: a fixed start, one goal and a deadline – short games with a clear end.
// The sandbox: everything unlocked, plenty of money, no faults – just for building.
import { RESEARCH } from './career';
import { C } from './catalog';
import { REMOTE, SITE_IDS, siteOf } from './world';
import type { SimState } from './types';

export interface ScenarioDef {
  id: string;
  capital: number;
  diff: number;
  days: number;
  /** Research done from the start. */
  research: string[];
  /** Start in this season (0 spring … 3 winter). */
  season?: number;
  need: number;
}

export const SCENARIOS: ScenarioDef[] = [
  { id: 'rush', capital: 8000, diff: 2, days: 3, research: [], need: 400 },
  { id: 'ai', capital: 150000, diff: 2, days: 4, research: ['cpu12', 'platform2', 'dual', 'chassis4u', 'pdu2', 'cool2', 'gpu', 'ai'], need: 1500 },
  { id: 'green', capital: 60000, diff: 1, days: 8, research: ['energy'], need: 80 },
  { id: 'heat', capital: 40000, diff: 2, days: 6, research: ['cool2'], season: 1, need: 16 },
  { id: 'cities', capital: 320000, diff: 1, days: 4, research: ['cpu12', 'platform2', 'monitor', 'robots'], need: 4 },
];
/** Days without an SLA breach the heat scenario needs. */
export const HEAT_CLEAN = 3;
/** Customers served the green scenario needs. */
export const GREEN_CUST = 20;
export const SCENARIO_BY_ID: Record<string, ScenarioDef> = Object.fromEntries(SCENARIOS.map((x) => [x.id, x]));

/** The scenario's progress toward its goal right now. */
export function scenarioProgress(s: SimState): { cur: number; need: number; done: boolean } | null {
  const sc = s.scenario, d = sc ? SCENARIO_BY_ID[sc.id] : null;
  if (!sc || !d) return null;
  const serving = Object.values(s.contracts).filter((c) => c.up);
  let cur = 0;
  switch (d.id) {
    case 'rush': cur = Math.floor(s.rate); break;
    case 'ai': cur = Math.floor(s.ai.users); break;
    // A day with this much green power, while many customers are served.
    case 'green': cur = serving.length >= GREEN_CUST ? s.energy.greenShare : 0; break;
    // Many customers at once, the last three days without an SLA breach.
    case 'heat': cur = s.time - s.stats.cleanAt >= HEAT_CLEAN * C.DAY ? serving.length : 0; break;
    case 'cities': cur = SITE_IDS.filter((id) => Object.values(s.servers).some((v) => v.pw === 'on' && v.loc.t === 'rack' && siteOf(s, v.id) === id)).length; break;
  }
  return { cur: Math.max(0, Math.min(cur, d.need)), need: d.need, done: cur >= d.need };
}

/** Sets up a new game for a scenario or the sandbox (called by newGame). */
export function applyStart(s: SimState, scenario?: string, sandbox?: boolean) {
  if (sandbox) {
    s.sandbox = true;
    s.diff = 0;
    s.money = 100_000_000;
    s.rep = 60;
    s.research.done = RESEARCH.map((r) => r.id);
    return;
  }
  const d = scenario ? SCENARIO_BY_ID[scenario] : null;
  if (!d) return;
  s.money = d.capital;
  s.diff = d.diff;
  for (const r of d.research) if (!s.research.done.includes(r)) s.research.done.push(r);
  if (d.season) s.time += d.season * C.SEASON_DAYS * C.DAY;
  // Clean days count from the start of the scenario, not from the start of the calendar.
  s.stats.cleanAt = s.time;
  s.ledger.day = Math.floor(s.time / C.DAY);
  s.scenario = { id: d.id, until: s.time + d.days * C.DAY, done: false, failed: false };
}

/** A far site counts for the cities scenario too (re-exported for the client's goal text). */
export const scenarioSites = () => REMOTE.length + 1;
