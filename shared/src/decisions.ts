// Decisions: now and then a short card with two choices and a trade-off. Ignoring one costs nothing.
// Amounts follow the hourly income, so a decision means as much early as late in the game.
import { C, PARTS, SOLAR_LEVELS, isSpare } from './catalog';
import type { Decision, ModKind, SimState } from './types';

export type DecisionKind = 'press' | 'ads' | 'overtime' | 'parts' | 'startup' | 'bet' | 'school' | 'intern' | 'power' | 'hackathon'
  | 'conference' | 'tv' | 'teamday' | 'credits' | 'ram' | 'solar' | 'charity' | 'night'
  | 'podcast' | 'university' | 'cooling' | 'sponsor' | 'grant' | 'heatgrid' | 'bugbounty' | 'cpus';

export interface DecisionDef {
  id: DecisionKind;
  /** What option A costs, in hours of the current income, and at least. */
  cost: number;
  min: number;
  /** Only offered when it makes sense right now. */
  ok?: (s: SimState) => boolean;
}

const serving = (s: SimState) => Object.values(s.contracts).filter((c) => c.up).length;

/** The spare part most often built into the racks: the dealer has those. */
export function commonSpare(s: SimState): string | null {
  const n: Record<string, number> = {};
  for (const v of Object.values(s.servers)) {
    if (v.loc.t !== 'rack') continue;
    for (const d of v.disks) n[d.p] = (n[d.p] ?? 0) + 1;
    if (v.psu) n[v.psu] = (n[v.psu] ?? 0) + 1;
  }
  const best = Object.entries(n).filter(([p]) => PARTS[p] && isSpare(PARTS[p].kind)).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

/** The memory module most often built in: the dealer has a box of those. */
export function commonRam(s: SimState): string | null {
  const n: Record<string, number> = {};
  for (const v of Object.values(s.servers)) if (v.loc.t === 'rack') for (const r of v.ram) n[r] = (n[r] ?? 0) + 1;
  const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

/** The processor most often built in: a dealer has a few of those. */
export function commonCpu(s: SimState): string | null {
  const n: Record<string, number> = {};
  for (const v of Object.values(s.servers)) if (v.loc.t === 'rack') for (const c of v.cpus) n[c] = (n[c] ?? 0) + 1;
  const best = Object.entries(n).filter(([p]) => PARTS[p]).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

export const DECISIONS: DecisionDef[] = [
  { id: 'press', cost: 0.5, min: 200 },
  { id: 'ads', cost: 3, min: 800, ok: (s) => Object.keys(s.offers).length < 8 },
  { id: 'overtime', cost: 2, min: 600, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  { id: 'parts', cost: 0, min: 0, ok: (s) => !!commonSpare(s) },
  { id: 'startup', cost: 4, min: 1500, ok: (s) => s.rate >= 100 },
  { id: 'bet', cost: 0, min: 0, ok: (s) => serving(s) >= 3 && !Object.values(s.contracts).some((c) => c.breach) },
  { id: 'school', cost: 1.5, min: 300 },
  { id: 'intern', cost: 1, min: 300 },
  { id: 'power', cost: 0, min: 0, ok: (s) => s.power.hq.grid && !Object.values(s.incidents).some((i) => i.k === 'outage') && s.power.hq.load > 300 },
  { id: 'hackathon', cost: 1, min: 400, ok: (s) => !!s.research.cur && s.research.cur.left > 60 },
  { id: 'conference', cost: 1.5, min: 500 },
  { id: 'tv', cost: 6, min: 2000, ok: (s) => s.rate >= 300 && Object.keys(s.offers).length < 8 },
  { id: 'teamday', cost: 1.5, min: 500, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  { id: 'credits', cost: 0, min: 0, ok: (s) => s.rate >= 100 },
  { id: 'ram', cost: 0, min: 0, ok: (s) => !!commonRam(s) },
  { id: 'solar', cost: 0, min: 0, ok: (s) => s.research.done.includes('energy') && s.power.hq.solar < SOLAR_LEVELS.length - 1 },
  { id: 'charity', cost: 1, min: 250 },
  { id: 'night', cost: 1.5, min: 400, ok: (s) => Object.values(s.servers).some((v) => !!v.job) || Object.values(s.contracts).some((c) => !c.server) },
  { id: 'podcast', cost: 0.5, min: 150 },
  { id: 'university', cost: 3, min: 900, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  { id: 'cooling', cost: 2, min: 500, ok: (s) => s.power.hq.load > 200 },
  { id: 'sponsor', cost: 2, min: 600, ok: (s) => Object.values(s.contracts).some((c) => c.req.svc === 'game') && Object.keys(s.offers).length < 8 },
  { id: 'grant', cost: 0, min: 0, ok: (s) => !!s.research.cur && s.research.cur.left > 180 },
  { id: 'heatgrid', cost: 4, min: 1500, ok: (s) => s.rate >= 100 && s.power.hq.load > 300 },
  { id: 'bugbounty', cost: 1, min: 300, ok: (s) => serving(s) >= 2 },
  { id: 'cpus', cost: 0, min: 0, ok: (s) => !!commonCpu(s) },
];
export const DECISION_BY_ID: Record<string, DecisionDef> = Object.fromEntries(DECISIONS.map((d) => [d.id, d]));

/** How long a decision waits for an answer, and the game minutes between two. */
export const DECISION_TTL = 150;
export const DECISION_GAP = 300;
export const DECISION_SPREAD = 240;
/** The dealer's offer: this many parts at this share of the price. */
export const PARTS_N = 6, PARTS_OFF = 0.5;

/** Decisions come in career games from stage 3 and in normal endless games; not in the tutorial, sandbox or scenarios. */
export function decisionsOpen(s: SimState): boolean {
  if (s.sandbox || s.scenario || s.mode === 'tutorial') return false;
  return s.mode === 'endless' || s.stage >= 3;
}

/** Rounds an amount to something a person would say. */
const round = (n: number) => (n >= 10000 ? Math.round(n / 1000) * 1000 : n >= 1000 ? Math.round(n / 100) * 100 : Math.round(n / 10) * 10);

/** A new decision of this kind with its amounts fixed now. */
export function makeDecision(s: SimState, id: string, k: DecisionKind): Decision {
  const d = DECISION_BY_ID[k];
  const d0: Decision = { id, k, until: s.time + DECISION_TTL, cost: d.cost ? round(Math.max(d.min, s.rate * d.cost)) : 0 };
  if (k === 'parts') {
    const p = commonSpare(s)!;
    d0.part = p; d0.n = PARTS_N; d0.cost = round(PARTS[p].price * PARTS_N * PARTS_OFF);
  } else if (k === 'ram') {
    const p = commonRam(s)!;
    d0.part = p; d0.n = RAM_N; d0.cost = round(PARTS[p].price * RAM_N * PARTS_OFF);
  } else if (k === 'cpus') {
    const p = commonCpu(s)!;
    d0.part = p; d0.n = CPU_N; d0.cost = round(PARTS[p].price * CPU_N * PARTS_OFF);
  } else if (k === 'solar') {
    // A subsidy: the next solar level of the headquarters for half its price.
    d0.cost = round(SOLAR_LEVELS[s.power.hq.solar + 1].price * 0.5);
  } else if (k === 'credits') d0.gain = round(Math.max(800, s.rate * 4));
  else if (k === 'bet') d0.gain = round(Math.max(1000, s.rate * 6));
  else if (k === 'startup') d0.gain = d0.cost * 3;
  else if (k === 'grant') d0.gain = round(Math.max(600, s.rate * 3));
  else if (k === 'heatgrid') d0.gain = round(d0.cost * HEAT_BACK);
  return d0;
}

/** Product of the running effects of one kind (1 without any). */
export function modMul(s: SimState, k: ModKind): number {
  let m = 1;
  for (const x of s.mods ?? []) if (x.k === k && x.until > s.time) m *= x.v;
  return m;
}

/** The effects some decisions leave for a while. */
export const ADS_PAY = 1.1, ADS_TIME = C.DAY;
export const OVERTIME_RES = 2, OVERTIME_TIME = 360;
export const INTERN_JOBS = 1.35, INTERN_TIME = C.DAY;
export const POWER_KWH = 0.7, POWER_TIME = C.DAY;
export const STARTUP_WIN = 0.3, STARTUP_TIME = 2 * C.DAY;
export const BET_TIME = C.DAY;
export const CONF_PAY = 1.05, CONF_TIME = C.DAY;
export const TV_PAY = 1.15, TV_TIME = C.DAY;
export const TEAM_RES = 1.5, TEAM_TIME = 720;
export const CREDITS_KWH = 1.2, CREDITS_TIME = C.DAY;
export const NIGHT_JOBS = 1.5, NIGHT_TIME = 720;
export const RAM_N = 8;
export const CPU_N = 4;
export const UNI_RES = 0.6;
export const COOL_KWH = 0.85, COOL_TIME = C.DAY;
export const SPONSOR_PAY = 1.08, SPONSOR_TIME = C.DAY;
export const GRANT_RES = 0.75, GRANT_TIME = 720;
/** The heat network pays back this share of the connection after two game days: a safe, slow investment. */
export const HEAT_BACK = 1.6, HEAT_TIME = 2 * C.DAY;
