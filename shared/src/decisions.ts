// Decisions: now and then a short card with two choices and a trade-off. Ignoring one costs nothing.
// Amounts follow the hourly income, so a decision means as much early as late in the game.
import { C, PARTS, SOLAR_LEVELS, isSpare } from './catalog';
import { calmOpen } from './calm';
import { PORT } from './ship';
import type { Decision, ModKind, SimState } from './types';

export type DecisionKind = 'press' | 'ads' | 'overtime' | 'parts' | 'startup' | 'bet' | 'school' | 'intern' | 'power' | 'hackathon'
  | 'conference' | 'tv' | 'teamday' | 'credits' | 'ram' | 'solar' | 'charity' | 'night'
  | 'podcast' | 'university' | 'cooling' | 'sponsor' | 'grant' | 'heatgrid' | 'bugbounty' | 'cpus'
  | 'gpus' | 'disks' | 'energyaudit' | 'patent' | 'opensource' | 'apprentice' | 'expo' | 'certificate'
  | 'nics' | 'teamtrip' | 'mentoring' | 'carbon' | 'bonus' | 'cycling' | 'weatherdata' | 'interview'
  | 'cases' | 'greenpledge' | 'tour' | 'researchconf' | 'donatecompute' | 'loyalty'
  | 'psus' | 'openday' | 'meetup' | 'workshop' | 'freshair' | 'reference'
  | 'switches' | 'teamparty' | 'greenaudit' | 'newsletter' | 'maintnight' | 'donatehw'
  | 'mbs' | 'coffee' | 'innovation' | 'solarclean' | 'sublet' | 'lecture'
  | 'run' | 'pizza' | 'exclusive' | 'coop' | 'rainwater' | 'repaircafe'
  | 'poolheat' | 'betatest' | 'trainee' | 'opendata' | 'backcourse' | 'recycling'
  | 'peakdeal' | 'spareswap' | 'streamshow' | 'consulting' | 'fantest' | 'scholarship'
  | 'leaseback' | 'ecomode' | 'onboarding' | 'researchprize' | 'aircon' | 'auditprep'
  | 'firedrill' | 'jury' | 'pricetest' | 'helpdesk' | 'guestresearch' | 'mascot'
  | 'whales' | 'stowaway' | 'squall' | 'flotsam' | 'sos' | 'kite' | 'freight' | 'equator'
  | 'comet' | 'swingby' | 'oldprobe' | 'classcall' | 'spacefilm';

export interface DecisionDef {
  id: DecisionKind;
  /** What option A costs, in hours of the current income, and at least. */
  cost: number;
  min: number;
  /** Only offered when it makes sense right now. */
  ok?: (s: SimState) => boolean;
  /** Only on a crossing of the ship. */
  sea?: true;
  /** Only on an expedition. */
  space?: true;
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
  const best = Object.entries(n).filter(([p]) => PARTS[p]).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

/** The processor most often built in: a dealer has a few of those. */
export function commonCpu(s: SimState): string | null {
  const n: Record<string, number> = {};
  for (const v of Object.values(s.servers)) if (v.loc.t === 'rack') for (const c of v.cpus) n[c] = (n[c] ?? 0) + 1;
  const best = Object.entries(n).filter(([p]) => PARTS[p]).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}

/** The graphics card most often built in, and the disk most often built in: dealers have boxes of those. */
function common(s: SimState, k: 'gpus' | 'disks' | 'nics' | 'cases' | 'psus' | 'mbs'): string | null {
  const n: Record<string, number> = {};
  for (const v of Object.values(s.servers)) {
    if (v.loc.t !== 'rack') continue;
    for (const p of k === 'gpus' ? v.gpus : k === 'nics' ? (v.nic ? [v.nic] : []) : k === 'cases' ? [v.case] : k === 'psus' ? (v.psu ? [v.psu] : []) : k === 'mbs' ? (v.mb ? [v.mb] : []) : v.disks.map((d) => d.p)) n[p] = (n[p] ?? 0) + 1;
  }
  const best = Object.entries(n).filter(([p]) => PARTS[p]).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : null;
}
export const commonGpu = (s: SimState) => common(s, 'gpus');
export const commonDisk = (s: SimState) => common(s, 'disks');
export const commonNic = (s: SimState) => common(s, 'nics');
export const commonCase = (s: SimState) => common(s, 'cases');
export const commonPsu = (s: SimState) => common(s, 'psus');
export const commonMb = (s: SimState) => common(s, 'mbs');
/** The switch model most often in the racks. */
export function commonSwitch(s: SimState): string | null {
  const n: Record<string, number> = {};
  for (const w of Object.values(s.switches)) n[w.model] = (n[w.model] ?? 0) + 1;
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
  { id: 'gpus', cost: 0, min: 0, ok: (s) => !!commonGpu(s) },
  { id: 'disks', cost: 0, min: 0, ok: (s) => !!commonDisk(s) },
  { id: 'energyaudit', cost: 3, min: 900, ok: (s) => s.power.hq.load > 300 },
  { id: 'patent', cost: 0, min: 0, ok: (s) => s.rate >= 150 && s.rep >= 20 },
  { id: 'opensource', cost: 0, min: 0, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  { id: 'apprentice', cost: 2, min: 500, ok: (s) => Object.keys(s.servers).length >= 4 },
  { id: 'expo', cost: 3, min: 900, ok: (s) => Object.keys(s.offers).length < 8 },
  { id: 'certificate', cost: 4, min: 1200, ok: (s) => serving(s) >= 4 },
  { id: 'nics', cost: 0, min: 0, ok: (s) => !!commonNic(s) },
  { id: 'teamtrip', cost: 2, min: 500, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  { id: 'mentoring', cost: 0, min: 0 },
  { id: 'carbon', cost: 2, min: 600, ok: (s) => (s.energy?.greenShare ?? 0) < 50 },
  { id: 'bonus', cost: 2, min: 600, ok: (s) => Object.keys(s.servers).length >= 4 },
  { id: 'cycling', cost: 1.5, min: 400 },
  { id: 'weatherdata', cost: 1, min: 300, ok: (s) => s.power.hq.load > 200 },
  { id: 'interview', cost: 0, min: 0, ok: (s) => s.rep >= 30 },
  { id: 'cases', cost: 0, min: 0, ok: (s) => !!commonCase(s) },
  { id: 'greenpledge', cost: 0, min: 0, ok: (s) => (s.energy?.greenShare ?? 0) < 80 },
  { id: 'tour', cost: 0, min: 0, ok: (s) => Object.keys(s.servers).length >= 6 },
  { id: 'researchconf', cost: 2, min: 600, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  { id: 'donatecompute', cost: 0, min: 0, ok: (s) => Object.keys(s.servers).length >= 8 },
  { id: 'loyalty', cost: 3, min: 900, ok: (s) => serving(s) >= 5 },
  { id: 'psus', cost: 0, min: 0, ok: (s) => !!commonPsu(s) },
  { id: 'openday', cost: 0, min: 0, ok: (s) => Object.keys(s.servers).length >= 4 && s.rep >= 15 },
  { id: 'meetup', cost: 1, min: 300, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  { id: 'workshop', cost: 1.5, min: 400, ok: (s) => serving(s) >= 4 },
  // Cooling with outside air only makes sense when it is not summer.
  { id: 'freshair', cost: 2, min: 600, ok: (s) => s.power.hq.load > 300 && Math.floor(s.time / C.DAY / C.SEASON_DAYS) % 4 !== 1 },
  { id: 'reference', cost: 0, min: 0, ok: (s) => serving(s) >= 10 && s.rep < 95 },
  { id: 'switches', cost: 0, min: 0, ok: (s) => !!commonSwitch(s) && Object.keys(s.switches).length >= 2 },
  { id: 'teamparty', cost: 1.5, min: 400, ok: (s) => Object.keys(s.servers).length >= 6 },
  { id: 'greenaudit', cost: 1, min: 300, ok: (s) => s.power.hq.load > 300 },
  { id: 'newsletter', cost: 0.5, min: 150, ok: (s) => serving(s) >= 3 },
  { id: 'maintnight', cost: 0, min: 0, ok: (s) => s.power.hq.load > 300 },
  { id: 'donatehw', cost: 1, min: 300, ok: (s) => s.rep < 95 && Object.keys(s.servers).length >= 4 },
  { id: 'mbs', cost: 0, min: 0, ok: (s) => !!commonMb(s) && Object.keys(s.servers).length >= 4 },
  { id: 'coffee', cost: 0.5, min: 150, ok: (s) => Object.keys(s.servers).length >= 4 },
  { id: 'innovation', cost: 0, min: 0, ok: (s) => !!s.research.cur && s.research.cur.left > 120 },
  // Clean panels only help where there are panels.
  { id: 'solarclean', cost: 0.5, min: 150, ok: (s) => s.power.hq.solar >= 1 },
  { id: 'sublet', cost: 0, min: 0, ok: (s) => s.rate >= 100 && Object.keys(s.servers).length >= 4 },
  { id: 'lecture', cost: 1, min: 300, ok: (s) => s.rep < 95 && !!s.research.cur && s.research.cur.left > 120 },
  { id: 'run', cost: 1, min: 300, ok: (s) => s.rep < 95 && Object.keys(s.servers).length >= 4 },
  { id: 'pizza', cost: 0.3, min: 100, ok: (s) => Object.keys(s.servers).length >= 4 },
  // An exclusive partner pays better for a day, but the talks keep the team from research.
  { id: 'exclusive', cost: 0, min: 0, ok: (s) => serving(s) >= 5 && !!s.research.cur && s.research.cur.left > 120 },
  // A research partner speeds up research for a day and takes a small share of the new contracts.
  { id: 'coop', cost: 0, min: 0, ok: (s) => serving(s) >= 3 && !!s.research.cur && s.research.cur.left > 240 },
  { id: 'rainwater', cost: 1.5, min: 400, ok: (s) => s.power.hq.load > 300 },
  { id: 'repaircafe', cost: 0.5, min: 150, ok: (s) => s.rep < 95 && !!commonSpare(s) },
  // Selling the waste heat to the swimming pool only pays in winter, when the pool needs it.
  { id: 'poolheat', cost: 0, min: 0, ok: (s) => s.power.hq.load > 300 && Math.floor(s.time / C.DAY / C.SEASON_DAYS) % 4 === 3 },
  { id: 'betatest', cost: 0, min: 0, ok: (s) => !!commonGpu(s) && !!s.research.cur && s.research.cur.left > 120 },
  { id: 'trainee', cost: 1, min: 300, ok: (s) => s.rep < 95 && Object.keys(s.servers).length >= 4 && !!s.research.cur },
  { id: 'opendata', cost: 0, min: 0, ok: (s) => s.rep < 95 && serving(s) >= 5 },
  { id: 'backcourse', cost: 1, min: 300, ok: (s) => Object.keys(s.servers).length >= 6 },
  { id: 'recycling', cost: 0, min: 0, ok: (s) => s.rep < 95 && Object.keys(s.servers).length >= 8 },
  // A peak-load deal: better pay for a few hours, but the power for it costs more.
  { id: 'peakdeal', cost: 0, min: 0, ok: (s) => serving(s) >= 5 && s.power.hq.load > 300 },
  { id: 'spareswap', cost: 0, min: 0, ok: (s) => !!commonSpare(s) && Object.keys(s.servers).length >= 6 },
  { id: 'streamshow', cost: 1, min: 300, ok: (s) => s.rep < 95 && serving(s) >= 5 },
  { id: 'consulting', cost: 0, min: 0, ok: (s) => s.rate >= 100 && !!s.research.cur && s.research.cur.left > 120 },
  // Fans tested at night: cheaper power, but the neighbours hear it.
  { id: 'fantest', cost: 0, min: 0, ok: (s) => s.power.hq.load > 300 && s.rep >= 20 },
  { id: 'scholarship', cost: 1.5, min: 400, ok: (s) => s.rep < 95 && !!s.research.cur && s.research.cur.left > 240 },
  // Selling servers to a bank and leasing them back: money now, a small fee on new contracts for two days.
  { id: 'leaseback', cost: 0, min: 0, ok: (s) => s.rate >= 100 && serving(s) >= 5 },
  // The cooling in eco mode: cheaper power, a little warmer, so tests in the lab take longer.
  { id: 'ecomode', cost: 0, min: 0, ok: (s) => s.power.hq.load > 300 && !!s.research.cur && s.research.cur.left > 120 },
  { id: 'onboarding', cost: 0.5, min: 150, ok: (s) => Object.keys(s.servers).length >= 6 },
  { id: 'researchprize', cost: 0, min: 0, ok: (s) => !!s.research.cur && s.research.cur.left > 240 && s.research.done.length >= 6 },
  { id: 'aircon', cost: 0, min: 0, ok: (s) => s.power.hq.load > 300 && Object.keys(s.servers).length >= 6 },
  { id: 'auditprep', cost: 1, min: 300, ok: (s) => s.rep < 95 && serving(s) >= 8 },
  // A fire drill: the team leaves the building for a while, the fire brigade praises the data center.
  { id: 'firedrill', cost: 0, min: 0, ok: (s) => s.rep < 98 && Object.keys(s.servers).length >= 6 },
  // A seat on the jury of a start-up prize: a good name, but the team reads business plans instead of researching.
  { id: 'jury', cost: 0, min: 0, ok: (s) => s.rep >= 30 && s.rep < 97 && !!s.research.cur && s.research.cur.left > 240 },
  // Higher prices for new customers, as a test: more money for a day, some grumbling.
  { id: 'pricetest', cost: 0, min: 0, ok: (s) => s.rep >= 30 && serving(s) >= 6 },
  { id: 'helpdesk', cost: 1, min: 300, ok: (s) => s.rep < 95 && serving(s) >= 5 },
  { id: 'guestresearch', cost: 1, min: 300, ok: (s) => !!s.research.cur && s.research.cur.left > 240 },
  { id: 'mascot', cost: 0.8, min: 200, ok: (s) => s.rep < 95 && Object.keys(s.servers).length >= 4 },
  // At sea: these only come on a crossing of the ship, at most one on each.
  { id: 'whales', cost: 0, min: 0, sea: true },
  { id: 'stowaway', cost: 0.2, min: 150, sea: true },
  { id: 'squall', cost: 0, min: 0, sea: true },
  { id: 'flotsam', cost: 0, min: 0, sea: true, ok: (s) => !!commonSpare(s) },
  { id: 'sos', cost: 0, min: 0, sea: true },
  { id: 'kite', cost: 0.5, min: 600, sea: true },
  { id: 'freight', cost: 0, min: 0, sea: true },
  { id: 'equator', cost: 0.3, min: 300, sea: true, ok: (s) => !!s.ship.from && PORT[s.ship.from].at[0] * PORT[s.ship.port].at[0] < 0 },
  { id: 'comet', cost: 0, min: 0, space: true },
  { id: 'swingby', cost: 0.5, min: 1500, space: true },
  { id: 'oldprobe', cost: 0, min: 0, space: true },
  { id: 'classcall', cost: 0.1, min: 300, space: true },
  { id: 'spacefilm', cost: 0, min: 0, space: true },
];
export const DECISION_BY_ID: Record<string, DecisionDef> = Object.fromEntries(DECISIONS.map((d) => [d.id, d]));

/** How long a decision waits for an answer, and the game minutes between two. */
export const DECISION_TTL = 150;
export const DECISION_GAP = 420;
/** After cards left unanswered the next one takes longer, by this many gaps for each in a row, up to three. */
export const DECISION_REST = 0.75, DECISION_REST_MAX = 3;
export const DECISION_SPREAD = 240;
/** The dealer's offer: this many parts at this share of the price. */
export const PARTS_N = 6, PARTS_OFF = 0.5;

/** Decisions come in career games from stage 3 and in normal endless games; not in the tutorial, sandbox or scenarios. */
export function decisionsOpen(s: SimState): boolean {
  if (s.sandbox || s.scenario || s.mode === 'tutorial') return false;
  return (s.mode === 'endless' && calmOpen(s, 'decisions')) || (s.mode !== 'endless' && s.stage >= 3);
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
  } else if (k === 'gpus' || k === 'disks' || k === 'nics' || k === 'cases' || k === 'psus' || k === 'switches' || k === 'mbs') {
    const p = (k === 'gpus' ? commonGpu(s) : k === 'nics' ? commonNic(s) : k === 'cases' ? commonCase(s) : k === 'psus' ? commonPsu(s) : k === 'switches' ? commonSwitch(s) : k === 'mbs' ? commonMb(s) : commonDisk(s))!, n = k === 'gpus' ? GPU_N : k === 'nics' ? NIC_N : k === 'cases' ? CASE_N : k === 'psus' ? PSU_N : k === 'switches' ? SWITCH_N : k === 'mbs' ? MB_N : DISK_N;
    d0.part = p; d0.n = n; d0.cost = round(PARTS[p].price * n * PARTS_OFF);
  } else if (k === 'spareswap') {
    // A neighbour swaps two of the spare parts used most here.
    d0.part = commonSpare(s)!; d0.n = SWAP_N;
  } else if (k === 'betatest') {
    // A maker sends one card of the kind most used here, to try out.
    d0.part = commonGpu(s)!; d0.n = BETA_N;
  } else if (k === 'repaircafe') {
    // The visitors bring a dealer along who leaves two spare parts.
    d0.part = commonSpare(s)!; d0.n = REPAIR_N;
  } else if (k === 'solar') {
    // A subsidy: the next solar level of the headquarters for half its price (`n`: that level, so a later manual buy makes the card stale).
    d0.n = s.power.hq.solar + 1;
    d0.cost = round(SOLAR_LEVELS[d0.n].price * 0.5);
  } else if (k === 'credits') d0.gain = round(Math.max(800, s.rate * 4));
  else if (k === 'bet') d0.gain = round(Math.max(1000, s.rate * 6));
  else if (k === 'startup') d0.gain = d0.cost * 3;
  else if (k === 'grant') d0.gain = round(Math.max(600, s.rate * 3));
  else if (k === 'heatgrid') d0.gain = round(d0.cost * HEAT_BACK);
  else if (k === 'patent') d0.gain = round(Math.max(1500, s.rate * 5));
  else if (k === 'tour') d0.gain = round(Math.max(200, s.rate * 0.6));
  else if (k === 'sublet') d0.gain = round(Math.max(600, s.rate * 2));
  else if (k === 'poolheat') d0.gain = round(Math.max(400, s.rate * 1.5));
  else if (k === 'recycling') d0.gain = round(Math.max(300, s.rate));
  else if (k === 'consulting') d0.gain = round(Math.max(800, s.rate * 3));
  else if (k === 'leaseback') d0.gain = round(Math.max(1000, s.rate * 2.5));
  else if (k === 'oldprobe') d0.gain = round(Math.max(3000, s.rate * 3));
  else if (k === 'spacefilm') d0.gain = round(Math.max(2500, s.rate * 2));
  else if (k === 'flotsam') { d0.part = commonSpare(s)!; d0.n = FLOTSAM_N; }
  else if (k === 'freight') d0.gain = round(Math.max(800, s.rate * 2));
  else if (k === 'researchprize') d0.gain = round(Math.max(500, s.rate));
  return d0;
}

/** Product of the running effects of one kind (1 without any). */
export function modMul(s: SimState, k: ModKind): number {
  let m = 1;
  for (const x of s.mods ?? []) if (x.k === k && x.until > s.time) m *= x.v;
  return m;
}

/** The effects some decisions leave for a while. */
/** At sea: minutes a stop costs, and what the wind does to the time that is left. */
export const WHALE_WAIT = 60, WHALE_REP = 2, FLOTSAM_WAIT = 45, FLOTSAM_N = 3, SOS_WAIT = 90, SOS_REP = 4, FREIGHT_WAIT = 40, SQUALL_LEFT = 0.6, KITE_LEFT = 0.65;
export const STOW_JOBS = 1.1, STOW_TIME = C.DAY, EQUATOR_REP = 1, EQUATOR_RES = 1.2, EQUATOR_TIME = 720;
/** Expeditions: a comet to measure costs time and speeds research up; a swing-by saves time; an old probe to pick up and a film cost time and bring money; a school class asks questions. */
export const COMET_WAIT = 240, COMET_RES = 1.3, COMET_TIME = C.DAY, SWING_LEFT = 0.7, PROBE_WAIT = 180, PROBE_REP = 2, CLASS_REP = 3, FILM_WAIT = 120;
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
export const GPU_N = 2, DISK_N = 10;
export const AUDIT_KWH = 0.8, AUDIT_TIME = 2 * C.DAY;
export const PATENT_REP = 3;
export const OPEN_RES = 0.8, OPEN_TIME = 360;
export const APPRENTICE_JOBS = 1.2, APPRENTICE_TIME = 2 * C.DAY;
export const EXPO_PAY = 1.1, EXPO_TIME = C.DAY;
export const CERT_PAY = 1.05, CERT_TIME = 2 * C.DAY;
export const NIC_N = 6;
export const TRIP_RES = 1.3, TRIP_TIME = 720;
export const MENTOR_JOBS = 0.9, MENTOR_TIME = 360;
export const BONUS_MUL = 1.15, BONUS_TIME = C.DAY;
export const CYCLING_PAY = 1.03, CYCLING_TIME = C.DAY;
export const WEATHER_KWH = 0.9, WEATHER_TIME = C.DAY;
export const CASE_N = 4;
export const PLEDGE_KWH = 1.1, PLEDGE_TIME = C.DAY;
export const TOUR_JOBS = 0.9, TOUR_TIME = 180;
export const RCONF_RES = 1.4, RCONF_TIME = 360;
export const DONATE_JOBS = 0.85, DONATE_TIME = 720;
export const LOYALTY_PAY = 1.06, LOYALTY_TIME = 2 * C.DAY;
export const PSU_N = 4;
export const OPENDAY_REP = 2, OPENDAY_JOBS = 0.9, OPENDAY_TIME = 240;
export const MEETUP_RES = 1.25, MEETUP_TIME = 480;
export const WORKSHOP_PAY = 1.05, WORKSHOP_TIME = C.DAY, WORKSHOP_JOBS = 0.9, WORKSHOP_JOBS_TIME = 240;
export const FRESHAIR_KWH = 0.88, FRESHAIR_TIME = C.DAY;
export const REF_REP = 2, REF_PAY = 1.03, REF_TIME = C.DAY;
export const SWITCH_N = 2;
export const PARTY_JOBS = 1.1, PARTY_TIME = C.DAY;
export const GAUDIT_REP = 2, GAUDIT_KWH = 0.95, GAUDIT_TIME = C.DAY;
export const NEWS_PAY = 1.03, NEWS_TIME = C.DAY;
export const MNIGHT_KWH = 0.85, MNIGHT_KWH_TIME = 720, MNIGHT_JOBS = 0.9, MNIGHT_JOBS_TIME = 180;
export const DONATEHW_REP = 3;
export const MB_N = 4;
export const COFFEE_JOBS = 1.05, COFFEE_TIME = 2 * C.DAY;
export const INNOV_RES = 1.3, INNOV_TIME = 480, INNOV_JOBS = 0.9, INNOV_JOBS_TIME = 180;
export const SOLARCLEAN_KWH = 0.92, SOLARCLEAN_TIME = C.DAY;
export const SUBLET_JOBS = 0.9, SUBLET_TIME = C.DAY;
export const LECTURE_REP = 2, LECTURE_RES = 1.15, LECTURE_TIME = 480;
export const RUN_REP = 1, RUN_JOBS = 1.05, RUN_TIME = C.DAY;
export const PIZZA_JOBS = 1.15, PIZZA_TIME = 240;
export const EXCL_PAY = 1.06, EXCL_RES = 0.9, EXCL_TIME = C.DAY;
export const COOP_RES = 1.2, COOP_PAY = 0.97, COOP_TIME = C.DAY;
export const RAIN_KWH = 0.93, RAIN_TIME = 2 * C.DAY;
export const REPAIR_REP = 1, REPAIR_N = 2;
export const POOL_KWH = 0.95, POOL_TIME = C.DAY;
export const BETA_N = 1, BETA_RES = 0.95, BETA_TIME = C.DAY;
export const TRAINEE_REP = 2, TRAINEE_JOBS = 0.95, TRAINEE_RES = 1.05, TRAINEE_TIME = C.DAY;
export const OPENDATA_REP = 2, OPENDATA_PAY = 0.98, OPENDATA_TIME = C.DAY;
export const BACK_JOBS = 1.04, BACK_TIME = 3 * C.DAY;
export const RECYCLE_REP = 1;
export const PEAK_PAY = 1.08, PEAK_KWH = 1.1, PEAK_TIME = 360;
export const SWAP_N = 2, SWAP_JOBS = 0.95, SWAP_TIME = 180;
export const SHOW_REP = 2, SHOW_PAY = 1.02, SHOW_TIME = C.DAY, SHOW_JOBS = 0.9, SHOW_JOBS_TIME = 180;
export const CONSULT_JOBS = 0.9, CONSULT_RES = 0.95, CONSULT_TIME = C.DAY;
export const FANTEST_KWH = 0.9, FANTEST_TIME = 720, FANTEST_REP = 1;
export const SCHOLAR_REP = 3, SCHOLAR_RES = 1.05, SCHOLAR_TIME = 2 * C.DAY;
export const LEASE_PAY = 0.97, LEASE_TIME = 2 * C.DAY;
export const ECO_KWH = 0.92, ECO_RES = 0.95, ECO_TIME = C.DAY;
export const ONBOARD_SLOW = 0.9, ONBOARD_SLOW_TIME = 240, ONBOARD_FAST = 1.08, ONBOARD_TIME = C.DAY;
export const PRIZE_RES = 1.1, PRIZE_TIME = C.DAY;
export const AIRCON_KWH = 1.08, AIRCON_JOBS = 1.05, AIRCON_TIME = C.DAY;
export const FIRE_REP = 2, FIRE_JOBS = 0.85, FIRE_TIME = 180;
export const JURY_REP = 3, JURY_RES = 0.93, JURY_TIME = C.DAY;
export const PRICETEST_PAY = 1.06, PRICETEST_REP = 2, PRICETEST_TIME = C.DAY;
export const HELP_REP = 1, HELP_PAY = 1.03, HELP_TIME = 2 * C.DAY;
export const GUEST_RES = 1.08, GUEST_TIME = C.DAY;
export const MASCOT_REP = 3;
export const AUDIT2_REP = 2, AUDIT2_PAY = 1.04, AUDIT2_TIME = 2 * C.DAY, AUDIT2_JOBS = 0.9, AUDIT2_JOBS_TIME = 360;
