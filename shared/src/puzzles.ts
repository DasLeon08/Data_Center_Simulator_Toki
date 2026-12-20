// Build puzzles: a small, fixed task – one or a few customers with exact wishes, the research it needs and a budget –
// solved by building the right servers. No faults, no other customers, no clock: when every customer is served, the
// puzzle is solved and rated with one to three stars, by the money spent on purchases or by the power the servers
// draw. The marks for the stars come from the cheapest (or leanest) build the catalog allows, so they stay fair when
// prices change. One after the other: a puzzle opens once the one before is solved.
import { C } from './catalog';
import { referenceBuild, specs } from './build';
import type { Req, SimState } from './types';

export type PuzzleMetric = 'spent' | 'watts';
export interface PuzzleCust { cust: string; req: Req; sla: number }
export interface PuzzleDef {
  id: string;
  /** Research done from the start: the parts the puzzle is about. */
  research: string[];
  custs: PuzzleCust[];
  /** What the stars count: CHF spent on purchases, or the peak watts of the servers that serve the customers. */
  metric: PuzzleMetric;
  /** For «spent»: which customers the par build puts on one server (each group one server); default one each. */
  groups?: number[][];
  /** Start money as a multiple of the par (rounded up to 50). */
  budget: number;
  /** For «watts»: the marks for three and two stars, and the start money (set by hand, checked by a test). */
  watts?: [number, number];
  capital?: number;
}

/** Hourly pay of a puzzle customer, and how long the contract runs (long enough to play on afterwards). */
const PAY = 30, DAYS = 20;
const cust = (name: string, req: Req, sla = 0.99): PuzzleCust => ({ cust: name, req, sla });

export const PUZZLES: PuzzleDef[] = [
  // The first server: one small website, plenty of money.
  { id: 'first', research: [], metric: 'spent', budget: 2, custs: [cust('Bäckerei Krume', { svc: 'web', cores: 2, ram: 4 })] },
  // Survives a disk: a database that needs RAID 1.
  { id: 'raid', research: [], metric: 'spent', budget: 1.45, custs: [cust('Praxis Dr. Huber', { svc: 'db', cores: 4, ram: 8, tol: 1 })] },
  // Three websites, money for one server: they share it.
  { id: 'share', research: [], metric: 'spent', budget: 1.4, groups: [[0, 1, 2]], custs: [
    cust('Velo Brunner', { svc: 'web', cores: 2, ram: 4 }), cust('Café Sonne', { svc: 'web', cores: 2, ram: 4 }), cust('Gärtnerei Moos', { svc: 'web', cores: 2, ram: 4 }),
  ] },
  // Twelve terabytes that survive a disk: RAID 5 beats mirroring big disks.
  { id: 'storage', research: ['raid5', 'hddBig'], metric: 'spent', budget: 1.4, custs: [cust('Fotoarchiv Lumen', { svc: 'storage', tb: 12, tol: 1 })] },
  // Fast disks: SSDs, mirrored.
  { id: 'flash', research: ['ssd'], metric: 'spent', budget: 1.4, custs: [cust('Ticketportal Express', { svc: 'db', cores: 4, ram: 16, tb: 1, tier: 2, tol: 1 })] },
  // Little power: 24 cores either from a big x86 chip or from a frugal ARM board.
  { id: 'lean', research: ['platform2', 'arm', 'ssd'], metric: 'watts', budget: 0, watts: [165, 270], capital: 4000, custs: [cust('Ökostrom Netz AG', { svc: 'web', cores: 24, ram: 32 })] },
  // A mixed shop: a website, two mailboxes on one server and a backup.
  { id: 'mixed', research: [], metric: 'spent', budget: 1.35, groups: [[0], [1, 2], [3]], custs: [
    cust('Schreinerei Holz', { svc: 'web', cores: 2, ram: 4 }), cust('Anwalt Keller', { svc: 'mail', cores: 1, ram: 2 }), cust('Treuhand Berger', { svc: 'mail', cores: 1, ram: 2 }),
    cust('Notariat Frei', { svc: 'backup', tb: 4, tol: 1 }),
  ] },
  // The big customer: 32 fast cores and 64 GB – one big chip or two smaller ones.
  { id: 'big', research: ['platform2', 'dual'], metric: 'spent', budget: 1.3, custs: [cust('Spielwelt Nordlicht', { svc: 'game', cores: 32, ram: 64, ghz: 4.2 }, 0.995)] },
];
export const PUZZLE_BY_ID: Record<string, PuzzleDef> = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));

/** A group of customers on one server needs what they need together: shared resources add up, the rest the strictest. */
export function groupReq(reqs: Req[]): Req {
  const sum = (k: 'cores' | 'ram' | 'tb') => reqs.reduce((a, r) => a + (r[k] ?? 0), 0) || undefined;
  const max = (k: 'ghz' | 'tier' | 'tol' | 'nic') => Math.max(0, ...reqs.map((r) => r[k] ?? 0)) || undefined;
  return { svc: reqs[0].svc, cores: sum('cores'), ram: sum('ram'), tb: sum('tb'), ghz: max('ghz'), tier: max('tier'), tol: max('tol'), nic: max('nic') };
}

/** The par of a «spent» puzzle: the cheapest builds the catalog allows (one per group) and one delivery. */
export function puzzlePar(d: PuzzleDef): number {
  const groups = d.groups ?? d.custs.map((_, i) => [i]);
  let sum = C.SHIPPING;
  for (const g of groups) {
    const ref = referenceBuild(groupReq(g.map((i) => d.custs[i].req)), d.research);
    if (!ref) return Infinity;
    sum += ref.price;
  }
  return sum;
}

/** The marks for three and two stars (CHF or watts; at or below the mark earns it). */
export function puzzleMarks(d: PuzzleDef): [number, number] {
  if (d.metric === 'watts') return d.watts!;
  const par = puzzlePar(d);
  return [Math.round(par * 1.05), Math.round(par * 1.3) + C.SHIPPING];
}

/** Start money: the par times the puzzle's factor, rounded up to 50 (or set by hand). */
export const puzzleCapital = (d: PuzzleDef) => d.capital ?? Math.ceil((puzzlePar(d) * d.budget) / 50) * 50;

export const puzzleStars = (d: PuzzleDef, val: number): 1 | 2 | 3 => {
  const [three, two] = puzzleMarks(d);
  return val <= three ? 3 : val <= two ? 2 : 1;
};

/** A puzzle that is still being solved: no other customers, no clock, the purchases counted. */
export const puzzleOn = (s: SimState) => !!s.puzzle && !s.puzzle.done;

/** Sets up a new game for a puzzle: an empty closet with its rack, the money, the research and the customers' offers. */
export function applyPuzzle(s: SimState, id: string) {
  const d = PUZZLE_BY_ID[id];
  if (!d) return;
  s.diff = 0;
  s.money = puzzleCapital(d);
  for (const r of d.research) if (!s.research.done.includes(r)) s.research.done.push(r);
  // The side systems stay closed while the puzzle runs (and open step by step if one plays on afterwards).
  s.calm = true; s.calmLvl = 0;
  s.offers = {};
  for (const c of d.custs) {
    const oid = 'o' + s.nid++;
    s.offers[oid] = { id: oid, cust: c.cust, req: c.req, sla: c.sla, pay: PAY, days: DAYS, traffic: 10, exp: 1e12, tier: 1 };
  }
  s.puzzle = { id, spent: 0, done: false };
}

/** The current value of what the stars count. */
export function puzzleValue(s: SimState): number {
  const d = s.puzzle ? PUZZLE_BY_ID[s.puzzle.id] : null;
  if (!d || !s.puzzle) return 0;
  if (d.metric === 'spent') return Math.round(s.puzzle.spent);
  const used = new Set(Object.values(s.contracts).flatMap((c) => [c.server, c.server2]).filter((x): x is string => !!x));
  return [...used].reduce((a, id) => a + (s.servers[id] ? specs(s.servers[id]).peak : 0), 0);
}

/** Customers of the puzzle served right now, of how many. */
export function puzzleServed(s: SimState): { n: number; of: number } {
  const d = s.puzzle ? PUZZLE_BY_ID[s.puzzle.id] : null;
  return { n: Object.values(s.contracts).filter((c) => c.up).length, of: d?.custs.length ?? 0 };
}
