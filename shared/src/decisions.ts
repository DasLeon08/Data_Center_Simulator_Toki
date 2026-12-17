// Decisions: now and then a short card with two choices and a trade-off. Ignoring one costs nothing.
// Amounts follow the hourly income, so a decision means as much early as late in the game.
import { C, PARTS, isSpare } from './catalog';
import type { Decision, ModKind, SimState } from './types';

export type DecisionKind = 'press' | 'ads' | 'overtime' | 'parts' | 'startup' | 'bet' | 'school' | 'intern' | 'power' | 'hackathon';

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
  } else if (k === 'bet') d0.gain = round(Math.max(1000, s.rate * 6));
  else if (k === 'startup') d0.gain = d0.cost * 3;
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
