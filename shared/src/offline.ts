// Money earned while the game was closed: a small share of the hourly income, minus the bill of the service
// technicians who replaced worn parts in the meantime. Nothing in the data center changes; only the account does.
import { C, PARTS, relOf } from './catalog';
import type { OfflineLine, OfflineReport, SimState } from './types';

/** Failures per real hour of one running part. */
const WEAR = { disk: 0.0025, psu: 0.001, fan: 0.0015, gpu: 0.0015 } as const;
/** A service call costs the part with a surcharge, the work per part, and a call-out per visit. */
const SURCHARGE = 1.3, LABOUR = 60, CALLOUT = 150;
/** Part lines on the bill; the rest are summed up in one line. */
const MAX_LINES = 5;

/** Number of events with the given mean (Poisson; a normal approximation for large means). */
function events(mean: number, rand: () => number): number {
  if (mean <= 0) return 0;
  if (mean > 30) {
    const g = Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    return Math.max(0, Math.round(mean + Math.sqrt(mean) * g));
  }
  const l = Math.exp(-mean);
  let k = 0, p = 1;
  do { k++; p *= rand(); } while (p > l);
  return k - 1;
}

/**
 * The bill for `awayMs` milliseconds away, or null when there is nothing to pay out (too short, no income, tutorial).
 * `rand` returns numbers in [0, 1).
 */
export function offlineReport(s: SimState, awayMs: number, rand: () => number = Math.random): OfflineReport | null {
  // Not during the daily challenge or a build puzzle: points and budget must come from playing.
  if (s.mode === 'tutorial' || (s.scenario?.id === 'today' && !s.scenario.done) || (s.puzzle && !s.puzzle.done) || s.watch || s.call || !(awayMs >= C.OFFLINE_MIN * 60000)) return null;
  const hours = Math.min(awayMs / 3600000, C.OFFLINE_MAX_H);
  const gross = Math.round(Math.max(0, s.rate) * C.OFFLINE_SHARE * hours);
  if (gross < 1) return null;
  // Expected failures of what was running, by part.
  const mean = new Map<string, { k: keyof typeof WEAR; part: string; m: number }>();
  const add = (k: keyof typeof WEAR, part: string | null) => {
    if (!part || !PARTS[part]) return;
    const e = mean.get(k + ':' + part) ?? { k, part, m: 0 };
    e.m += WEAR[k] * hours * relOf(part);
    mean.set(k + ':' + part, e);
  };
  for (const sv of Object.values(s.servers)) {
    if (sv.loc.t !== 'rack' || sv.pw !== 'on') continue;
    for (const d of sv.disks) add('disk', d.p);
    add('psu', sv.psu);
    add('fan', 'fan');
    for (const g of sv.gpus ?? []) add('gpu', g);
  }
  let lines: OfflineLine[] = [];
  let parts = 0;
  for (const e of [...mean.values()].sort((a, b) => (a.k + a.part < b.k + b.part ? -1 : 1))) {
    const n = events(e.m, rand);
    if (!n) continue;
    parts += n;
    lines.push({ k: e.k, part: e.part, n, sum: Math.round(n * (PARTS[e.part].price * SURCHARGE + LABOUR)) });
  }
  // The most expensive positions one by one, the rest in one line.
  lines.sort((a, b) => b.sum - a.sum);
  if (lines.length > MAX_LINES) {
    const rest = lines.slice(MAX_LINES - 1);
    lines = [...lines.slice(0, MAX_LINES - 1), { k: 'other', n: rest.reduce((a, l) => a + l.n, 0), sum: rest.reduce((a, l) => a + l.sum, 0) }];
  }
  if (parts) { const visits = Math.min(parts, Math.ceil(hours)); lines.push({ k: 'callout', n: visits, sum: visits * CALLOUT }); }
  let bill = lines.reduce((a, l) => a + l.sum, 0);
  // The bill is never trivial and never eats the whole income: a standby fee below, a goodwill discount above.
  const lo = Math.round(gross * C.BILL_MIN), hi = Math.round(gross * C.BILL_MAX);
  if (bill < lo) { lines.push({ k: 'flat', n: 1, sum: lo - bill }); bill = lo; }
  else if (bill > hi) { lines.push({ k: 'discount', n: 1, sum: hi - bill }); bill = hi; }
  return { away: Math.round(awayMs), counted: Math.round(hours * 3600000), gross, lines, bill, net: gross - bill, at: s.time };
}

/** Books the report: the net amount goes to the account (not into the day's ledger), the bill is kept for the finances page. */
export function applyOffline(s: SimState, r: OfflineReport) {
  s.money = Math.round((s.money + r.net) * 100) / 100;
  s.offline = r;
}
