// Build puzzles: a small task – one or a few customers with exact wishes, the research it needs and a budget – solved
// by building the right servers. No faults, no other customers, no clock: when every customer is served, the puzzle is
// solved and rated with one to three stars, by the money spent on purchases or by the power the servers draw. The
// marks for the stars come from the cheapest (or leanest) build the catalog allows, so they stay fair when prices
// change, and any puzzle can be checked before it is played: the eight fixed ones, a new one every day, random ones
// and the ones players make in the workshop and pass on as a code.
import { RESEARCH } from './career';
import { C, PARTS } from './catalog';
import { referenceBuild, specs, type RefBuild } from './build';
import { NAME_A, NAME_B } from './gen';
import type { CustSvc, Req, SimState } from './types';

export type PuzzleMetric = 'spent' | 'watts';
/** Fixed (the eight in order), the daily one, a random one, or one made in the workshop. */
export type PuzzleKind = 'fixed' | 'daily' | 'random' | 'custom';
export interface PuzzleCust { cust: string; req: Req; sla: number }
export interface PuzzleDef {
  id: string;
  kind?: PuzzleKind;
  /** A made puzzle's own title (the others are named by the game). */
  name?: string;
  /** Research done from the start: the parts the puzzle is about. */
  research: string[];
  custs: PuzzleCust[];
  /** What the stars count: CHF spent on purchases, or the peak watts of the servers that serve the customers. */
  metric: PuzzleMetric;
  /** Start money as a multiple of the par (rounded up to 50). */
  budget: number;
  /** Marks for three and two stars and the start money set by hand (the fixed power puzzle; checked by a test). */
  watts?: [number, number];
  capital?: number;
  /** The daily puzzle's UTC date, or a random puzzle's number. */
  date?: string;
  seed?: number;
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
  { id: 'share', research: [], metric: 'spent', budget: 1.4, custs: [
    cust('Velo Brunner', { svc: 'web', cores: 2, ram: 4 }), cust('Café Sonne', { svc: 'web', cores: 2, ram: 4 }), cust('Gärtnerei Moos', { svc: 'web', cores: 2, ram: 4 }),
  ] },
  // Twelve terabytes that survive a disk: RAID 5 beats mirroring big disks.
  { id: 'storage', research: ['raid5', 'hddBig'], metric: 'spent', budget: 1.4, custs: [cust('Fotoarchiv Lumen', { svc: 'storage', tb: 12, tol: 1 })] },
  // Fast disks: SSDs, mirrored.
  { id: 'flash', research: ['ssd'], metric: 'spent', budget: 1.4, custs: [cust('Ticketportal Express', { svc: 'db', cores: 4, ram: 16, tb: 1, tier: 2, tol: 1 })] },
  // Little power: 24 cores either from a big x86 chip or from a frugal ARM board.
  { id: 'lean', research: ['platform2', 'arm', 'ssd'], metric: 'watts', budget: 0, watts: [165, 270], capital: 4000, custs: [cust('Ökostrom Netz AG', { svc: 'web', cores: 24, ram: 32 })] },
  // A mixed shop: a website, two mailboxes on one server and a backup.
  { id: 'mixed', research: [], metric: 'spent', budget: 1.35, custs: [
    cust('Schreinerei Holz', { svc: 'web', cores: 2, ram: 4 }), cust('Anwalt Keller', { svc: 'mail', cores: 1, ram: 2 }), cust('Treuhand Berger', { svc: 'mail', cores: 1, ram: 2 }),
    cust('Notariat Frei', { svc: 'backup', tb: 4, tol: 1 }),
  ] },
  // The big customer: 32 fast cores and 64 GB – one big chip or two smaller ones.
  { id: 'big', research: ['platform2', 'dual'], metric: 'spent', budget: 1.3, custs: [cust('Spielwelt Nordlicht', { svc: 'game', cores: 32, ram: 64, ghz: 4.2 }, 0.995)] },
];
for (const d of PUZZLES) d.kind = 'fixed';
export const PUZZLE_BY_ID: Record<string, PuzzleDef> = Object.fromEntries(PUZZLES.map((p) => [p.id, p]));

/** A group of customers on one server needs what they need together: shared resources add up, the rest the strictest. */
export function groupReq(reqs: Req[]): Req {
  const sum = (k: 'cores' | 'ram' | 'tb') => reqs.reduce((a, r) => a + (r[k] ?? 0), 0) || undefined;
  const max = (k: 'ghz' | 'tier' | 'tol' | 'nic') => Math.max(0, ...reqs.map((r) => r[k] ?? 0)) || undefined;
  return { svc: reqs[0].svc, cores: sum('cores'), ram: sum('ram'), tb: sum('tb'), ghz: max('ghz'), tier: max('tier'), tol: max('tol'), nic: max('nic') };
}

// The searches below run over the whole catalog; a puzzle's numbers are asked for on every screen update.
const memo = new Map<string, unknown>();
function cached<T>(key: string, f: () => T): T {
  if (!memo.has(key)) { if (memo.size > 400) memo.clear(); memo.set(key, f()); }
  return memo.get(key) as T;
}
const ref = (req: Req, research: string[], by: 'price' | 'watts') => cached('r' + by + JSON.stringify(req) + research.join(','), () => referenceBuild(req, research, by));
const key = (d: PuzzleDef) => JSON.stringify([d.research, d.custs.map((c) => c.req), d.metric]);

/**
 * Which customers the best build puts on one server: customers of the same service share one server when that is
 * cheaper (or, for the power puzzles, leaner) than a server each. Each group is one server.
 */
export function puzzleGroups(d: PuzzleDef): number[][] {
  return cached('g' + key(d), () => {
    const by = d.metric === 'watts' ? 'watts' : 'price';
    const val = (b: RefBuild | null) => (b ? (by === 'watts' ? b.peak : b.price) : Infinity);
    const bySvc = new Map<string, number[]>();
    d.custs.forEach((c, i) => bySvc.set(c.req.svc, [...(bySvc.get(c.req.svc) ?? []), i]));
    const out: number[][] = [];
    for (const idx of bySvc.values()) {
      if (idx.length === 1) { out.push(idx); continue; }
      const together = val(ref(groupReq(idx.map((i) => d.custs[i].req)), d.research, by));
      const apart = idx.reduce((a, i) => a + val(ref(d.custs[i].req, d.research, by)), 0);
      if (together <= apart) out.push(idx); else for (const i of idx) out.push([i]);
    }
    return out;
  });
}

/** The best builds of a puzzle, one per group (null when one of them cannot be built with its research). */
export function puzzleBuilds(d: PuzzleDef, by: 'price' | 'watts' = d.metric === 'watts' ? 'watts' : 'price'): RefBuild[] | null {
  const builds = puzzleGroups(d).map((g) => ref(groupReq(g.map((i) => d.custs[i].req)), d.research, by));
  return builds.every((b) => b) ? (builds as RefBuild[]) : null;
}

/** The par of a «spent» puzzle: the cheapest builds the catalog allows and one delivery (Infinity if not buildable). */
export function puzzlePar(d: PuzzleDef): number {
  const b = puzzleBuilds(d, 'price');
  return b ? b.reduce((a, x) => a + x.price, C.SHIPPING) : Infinity;
}

/** The marks for three and two stars (CHF or watts; at or below the mark earns it). */
export function puzzleMarks(d: PuzzleDef): [number, number] {
  if (d.watts) return d.watts;
  if (d.metric === 'watts') {
    // Three stars close to the leanest build; two for the cheapest one, which draws more.
    const lean = (puzzleBuilds(d, 'watts') ?? []).reduce((a, b) => a + b.peak, 0);
    const cheap = (puzzleBuilds(d, 'price') ?? []).reduce((a, b) => a + b.peak, 0);
    const three = Math.round(lean * 1.06) + 2;
    return [three, Math.max(three + 10, Math.round(Math.max(cheap, lean * 1.3)) + 5)];
  }
  const par = puzzlePar(d);
  return [Math.round(par * 1.05), Math.round(par * 1.3) + C.SHIPPING];
}

/** Start money: the par (for a power puzzle the dearer of its two builds) times the puzzle's factor, rounded up to 50. */
export function puzzleCapital(d: PuzzleDef): number {
  if (d.capital) return d.capital;
  const lean = d.metric === 'watts' ? (puzzleBuilds(d, 'watts') ?? []).reduce((a, b) => a + b.price, C.SHIPPING) : 0;
  return Math.ceil((Math.max(puzzlePar(d), lean) * d.budget) / 50) * 50;
}

export const puzzleStars = (d: PuzzleDef, val: number): 1 | 2 | 3 => {
  const [three, two] = puzzleMarks(d);
  return val <= three ? 3 : val <= two ? 2 : 1;
};

/** The research a puzzle needs for its best builds: the parts' research, and RAID 5 for the levels it brings. */
export function neededResearch(custs: PuzzleCust[], metric: PuzzleMetric): string[] {
  const all = RESEARCH.map((r) => r.id);
  const d: PuzzleDef = { id: 'x', research: all, custs, metric, budget: 1 };
  const out = new Set<string>();
  for (const b of puzzleBuilds(d) ?? []) {
    for (const p of [b.case, b.mb, b.cpu, b.ram, b.disk, b.nic, b.psu]) { const r = PARTS[p]?.research; if (r) out.add(r); }
    if (!['single', 'raid0', 'raid1'].includes(b.raid)) out.add('raid5');
  }
  return [...out].sort();
}

// ---- Generated puzzles: the daily one and random ones ----

/** Services a generated or made puzzle may ask for (no GPU, bank or weather: they need more than a server). */
export const PUZZLE_SVCS: CustSvc[] = ['web', 'mail', 'db', 'game', 'storage', 'backup', 'stream'];
/** Extra research a generated puzzle may bring, so there is more than one way to build it. */
const EXTRAS = ['ssd', 'cpu12', 'ram32', 'platform2', 'raid5', 'hddBig', 'psuR', 'arm', 'dual'];

/** A small hash of a text, the same in every browser. */
export function puzzleHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** A puzzle made from a number: one of six kinds of task, customers with their wishes, research and a budget. */
export function genPuzzle(seed: number, kind: 'daily' | 'random' = 'random', date?: string): PuzzleDef {
  let x = (seed >>> 0) || 1;
  const rnd = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
  const name = (svc: CustSvc) => pick(NAME_A) + ' ' + pick(NAME_B[svc]);
  const one = (svc: CustSvc): Req => {
    const r: Req = { svc };
    if (svc === 'storage' || svc === 'backup') { r.tb = pick([4, 6, 8, 12, 16, 24]); r.tol = pick([1, 1, 1, 2]); return r; }
    r.cores = pick([2, 4, 4, 6, 8, 12]); r.ram = pick([4, 8, 8, 16, 32]);
    if (svc === 'db') { r.tol = 1; r.tb = pick([0.5, 1, 2]); r.tier = pick([1, 2, 2, 3]); }
    if (svc === 'mail') r.tol = pick([0, 1]);
    if (svc === 'game') r.ghz = pick([0, 0, 3.5, 4]) || undefined;
    if (svc === 'stream') { r.tb = pick([1, 2, 4]); r.nic = pick([1000, 10000]); }
    return r;
  };
  // Leaves out what a wish does not set, so codes and texts stay short.
  const clean = (r: Req): Req => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined && v !== 0)) as unknown as Req;
  const tasks = kind === 'daily' ? ['one', 'store', 'share', 'mix', 'big'] : ['one', 'store', 'share', 'mix', 'big', 'lean'];
  const task = pick(tasks);
  let custs: PuzzleCust[] = [], metric: PuzzleMetric = 'spent', budget = 1.4;
  if (task === 'one') { const svc = pick(['web', 'mail', 'db', 'game', 'stream'] as CustSvc[]); custs = [cust(name(svc), one(svc))]; }
  else if (task === 'store') { const svc = pick(['storage', 'backup'] as CustSvc[]); custs = [cust(name(svc), one(svc))]; }
  else if (task === 'share') {
    const svc = pick(['web', 'mail'] as CustSvc[]), n = pick([2, 3, 3, 4]);
    custs = Array.from({ length: n }, () => cust(name(svc), { svc, cores: pick([1, 2, 2, 4]), ram: pick([2, 4, 4, 8]) }));
  } else if (task === 'mix') {
    const svcs = [...PUZZLE_SVCS].sort(() => rnd() - 0.5).slice(0, pick([2, 3]));
    custs = svcs.map((svc) => cust(name(svc), one(svc)));
    budget = 1.35;
  } else if (task === 'big') {
    const svc = pick(['game', 'db', 'web'] as CustSvc[]);
    custs = [cust(name(svc), { ...one(svc), cores: pick([16, 24, 32, 48]), ram: pick([32, 64, 128]), ...(svc === 'game' ? { ghz: pick([0, 4.2]) || undefined } : {}) }, 0.995)];
    budget = 1.3;
  } else {
    metric = 'watts';
    const svc = pick(['web', 'game'] as CustSvc[]);
    custs = [cust(name(svc), { svc, cores: pick([16, 24, 32, 48]), ram: pick([16, 32, 64]) })];
  }
  custs = custs.map((c) => ({ ...c, req: clean(c.req) }));
  const research = [...new Set([...neededResearch(custs, metric), ...(rnd() < 0.7 ? [pick(EXTRAS)] : []), ...(metric === 'watts' ? ['arm', 'platform2'] : [])])].sort();
  const d: PuzzleDef = { id: kind === 'daily' ? 'daily' : 'random', kind, research, custs, metric, budget, ...(kind === 'daily' ? { date } : { seed }) };
  // Customers who share: the money is for one server less than a server each would need.
  const groups = puzzleGroups(d);
  if (groups.length < custs.length && metric === 'spent') {
    const apart = custs.reduce((a, c) => a + (ref(c.req, research, 'price')?.price ?? 0), C.SHIPPING);
    d.budget = Math.max(1.1, Math.min(budget, (apart / puzzlePar(d)) * 0.95));
  }
  return d;
}

/** The daily puzzle of a UTC date (YYYY-MM-DD): the same for everybody, always about money. */
export const dailyPuzzle = (date: string) => genPuzzle(puzzleHash('dcs-puzzle-' + date), 'daily', date);

// ---- Puzzles made in the workshop, and codes to pass any puzzle on ----

/** Limits of a made puzzle (also what a code may carry). */
export const PZ_MAX_CUSTS = 4;
const LIM = { cores: 128, ram: 1024, tb: 400, tol: 2, tier: 3, ghz: 5, nic: 100000 };

/** A puzzle from outside (a code, a shared creation) cleaned up and checked: null unless it is sound and buildable. */
export function checkPuzzle(raw: unknown): PuzzleDef | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.custs) || o.custs.length < 1 || o.custs.length > PZ_MAX_CUSTS) return null;
  const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(max, v) : undefined);
  const custs: PuzzleCust[] = [];
  for (const c of o.custs as Record<string, unknown>[]) {
    const r = (c?.req ?? {}) as Record<string, unknown>;
    if (!PUZZLE_SVCS.includes(r.svc as CustSvc)) return null;
    const req: Req = { svc: r.svc as CustSvc };
    for (const k of ['cores', 'ram', 'tb', 'tol', 'tier', 'ghz', 'nic'] as const) { const v = num(r[k], LIM[k]); if (v !== undefined) (req as unknown as Record<string, number>)[k] = k === 'tb' || k === 'ghz' ? Math.round(v * 10) / 10 : Math.round(v); }
    const sla = typeof c.sla === 'number' && c.sla >= 0.9 && c.sla <= 0.9999 ? c.sla : 0.99;
    custs.push({ cust: String(c.cust ?? '').slice(0, 40) || 'Kunde ' + (custs.length + 1), req, sla });
  }
  const metric: PuzzleMetric = o.metric === 'watts' ? 'watts' : 'spent';
  const budget = typeof o.budget === 'number' && o.budget >= 1.05 && o.budget <= 3 ? Math.round(o.budget * 100) / 100 : 1.4;
  // The research is what the best builds need, whatever the code says: a made puzzle cannot hide parts.
  const research = neededResearch(custs, metric);
  const d: PuzzleDef = { id: 'custom', kind: 'custom', name: String(o.name ?? '').slice(0, 40), research, custs, metric, budget };
  return Number.isFinite(puzzlePar(d)) ? d : null;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function toB64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '') + (i + 2 < bytes.length ? B64[n & 63] : '');
  }
  return out;
}
export function fromB64(str: string): Uint8Array | null {
  const out: number[] = [];
  let buf = 0, bits = 0;
  for (const ch of str) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255); }
  }
  return new Uint8Array(out);
}
/** UTF-8 by hand (the shared code runs in browsers and Node alike, without the DOM's encoders). */
export function utf8(str: string): Uint8Array {
  const out: number[] = [];
  for (const ch of str) {
    const c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return new Uint8Array(out);
}
export const fromUtf8 = (b: Uint8Array) => decodeURIComponent(Array.from(b, (x) => '%' + x.toString(16).padStart(2, '0')).join(''));
const CODE_PREFIX = 'DCS-R1.';

/** A short code for any puzzle: title, scoring, budget and the customers (research follows from them). */
export function puzzleCode(d: PuzzleDef): string {
  const custs = d.custs.map((c) => [c.cust, c.req.svc, c.req.cores ?? 0, c.req.ram ?? 0, c.req.tb ?? 0, c.req.tol ?? 0, c.req.tier ?? 0, c.req.ghz ?? 0, c.req.nic ?? 0, c.sla]);
  return CODE_PREFIX + toB64(utf8(JSON.stringify([1, d.name ?? '', d.metric === 'watts' ? 1 : 0, d.budget, custs])));
}

/** The puzzle of a code, checked (null for anything that is not a sound, buildable puzzle). */
export function puzzleFromCode(code: string): PuzzleDef | null {
  const m = /DCS-R1\.([A-Za-z0-9_-]{8,4000})/.exec(code.trim());
  if (!m) return null;
  try {
    const bytes = fromB64(m[1]);
    if (!bytes) return null;
    const a = JSON.parse(fromUtf8(bytes));
    if (!Array.isArray(a) || a[0] !== 1 || !Array.isArray(a[4])) return null;
    const custs = (a[4] as unknown[]).map((c) => {
      const v = Array.isArray(c) ? c : [];
      return { cust: v[0], sla: v[9], req: { svc: v[1], cores: v[2], ram: v[3], tb: v[4], tol: v[5], tier: v[6], ghz: v[7], nic: v[8] } };
    });
    return checkPuzzle({ name: a[1], metric: a[2] === 1 ? 'watts' : 'spent', budget: a[3], custs });
  } catch { return null; }
}

// ---- A puzzle in a game ----

/** The puzzle a game is about (made, daily and random ones travel with the game; fixed ones are looked up). */
export function puzzleDefOf(s: SimState): PuzzleDef | null {
  if (!s.puzzle) return null;
  return (s.puzzle.def as PuzzleDef | undefined) ?? PUZZLE_BY_ID[s.puzzle.id] ?? null;
}

/** A puzzle that is still being solved: no other customers, no clock, the purchases counted. */
export const puzzleOn = (s: SimState) => !!s.puzzle && !s.puzzle.done;

/** Sets up a new game for a puzzle: an empty closet with its rack, the money, the research and the customers' offers. */
export function applyPuzzle(s: SimState, p: string | PuzzleDef) {
  const d = typeof p === 'string' ? PUZZLE_BY_ID[p] : p;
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
  s.puzzle = { id: d.id, spent: 0, done: false, ...(d.kind && d.kind !== 'fixed' ? { def: d } : {}) };
}

/** The current value of what the stars count. */
export function puzzleValue(s: SimState): number {
  const d = puzzleDefOf(s);
  if (!d || !s.puzzle) return 0;
  if (d.metric === 'spent') return Math.round(s.puzzle.spent);
  const used = new Set(Object.values(s.contracts).flatMap((c) => [c.server, c.server2]).filter((x): x is string => !!x));
  return [...used].reduce((a, id) => a + (s.servers[id] ? specs(s.servers[id]).peak : 0), 0);
}

/** Customers of the puzzle served right now, of how many. */
export function puzzleServed(s: SimState): { n: number; of: number } {
  const d = puzzleDefOf(s);
  return { n: Object.values(s.contracts).filter((c) => c.up).length, of: d?.custs.length ?? 0 };
}
