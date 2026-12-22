import { calmOpen } from './calm';
import { colonyPop, marsCustomers } from './mars';
import { outposts, spaceStars } from './planets';
import { shipServers } from './ship';
import { C } from './catalog';
import { specs } from './build';
import { ROOM, SITE_IDS, rackDef } from './world';
import { ownMoney, servedTb } from './career';
import type { Contract, SimState } from './types';

/** Big extra goals for the late career and endless mode: each pays a reward once. */
export interface Challenge { id: string; need: number; reward: number }

export const CHALLENGES: Challenge[] = [
  { id: 'airack', need: 32, reward: 150000 },
  { id: 'campus128', need: 128, reward: 400000 },
  { id: 'ai5', need: 5, reward: 250000 },
  { id: 'users10k', need: 10000, reward: 150000 },
  { id: 'greenweek', need: 7, reward: 80000 },
  { id: 'servers60', need: 60, reward: 120000 },
  { id: 'contracts40', need: 40, reward: 150000 },
  { id: 'geo10', need: 10, reward: 120000 },
  { id: 'clean30', need: 30, reward: 200000 },
  { id: 'tenders5', need: 5, reward: 100000 },
  { id: 'rush5', need: 5, reward: 60000 },
  { id: 'jobs10', need: 10, reward: 120000 },
  { id: 'robot50', need: 50, reward: 60000 },
  { id: 'daily10', need: 10, reward: 100000 },
  { id: 'spot100k', need: 100000, reward: 80000 },
  { id: 'quantum5', need: 5, reward: 200000 },
  { id: 'stories3', need: 3, reward: 90000 },
  { id: 'green90', need: 90, reward: 150000 },
  { id: 'rep95', need: 95, reward: 100000 },
  { id: 'money10m', need: 10000000, reward: 500000 },
  { id: 'servers150', need: 150, reward: 300000 },
  { id: 'contracts100', need: 100, reward: 350000 },
  { id: 'stories8', need: 8, reward: 250000 },
  { id: 'banks10', need: 10, reward: 200000 },
  { id: 'weather10', need: 10, reward: 150000 },
  { id: 'storage1pb', need: 1000, reward: 250000 },
  { id: 'sites9', need: 9, reward: 400000 },
  { id: 'gold3', need: 3, reward: 200000 },
  { id: 'reviews50', need: 50, reward: 120000 },
  { id: 'mega3', need: 3, reward: 500000 },
  { id: 'stories15', need: 15, reward: 500000 },
  { id: 'goodrev100', need: 100, reward: 200000 },
  { id: 'rush15', need: 15, reward: 150000 },
  { id: 'tenders15', need: 15, reward: 250000 },
  { id: 'daily30', need: 30, reward: 250000 },
  { id: 'quantum25', need: 25, reward: 400000 },
  { id: 'jobs40', need: 40, reward: 300000 },
  { id: 'streams20', need: 20, reward: 180000 },
  { id: 'robot250', need: 250, reward: 150000 },
  { id: 'takeover2', need: 2, reward: 400000 },
  { id: 'servers250', need: 250, reward: 600000 },
  { id: 'contracts150', need: 150, reward: 600000 },
  { id: 'games30', need: 30, reward: 200000 },
  { id: 'mail50', need: 50, reward: 150000 },
  { id: 'gpu100', need: 100, reward: 350000 },
  { id: 'mega8', need: 8, reward: 1000000 },
  { id: 'money25m', need: 25000000, reward: 800000 },
  { id: 'goodrev250', need: 250, reward: 400000 },
  { id: 'banks25', need: 25, reward: 400000 },
  { id: 'greenmonth', need: 30, reward: 400000 },
  { id: 'stories25', need: 25, reward: 800000 },
  { id: 'sites11', need: 11, reward: 600000 },
  { id: 'web50', need: 50, reward: 150000 },
  { id: 'storage5pb', need: 5000, reward: 500000 },
  { id: 'rush30', need: 30, reward: 300000 },
  { id: 'tenders30', need: 30, reward: 500000 },
  { id: 'quantum60', need: 60, reward: 700000 },
  { id: 'jobs100', need: 100, reward: 600000 },
  { id: 'money100m', need: 100000000, reward: 2000000 },
  { id: 'servers400', need: 400, reward: 1000000 },
  { id: 'stories30', need: 30, reward: 1000000 },
  { id: 'sites13', need: 13, reward: 800000 },
  { id: 'contracts250', need: 250, reward: 1000000 },
  { id: 'storage10pb', need: 10000, reward: 800000 },
  { id: 'rush50', need: 50, reward: 500000 },
  { id: 'decided50', need: 50, reward: 300000 },
  { id: 'chapters100', need: 100, reward: 500000 },
  { id: 'goodrev500', need: 500, reward: 700000 },
  { id: 'mega12', need: 12, reward: 2000000 },
  { id: 'daily60', need: 60, reward: 600000 },
  { id: 'stories35', need: 35, reward: 1200000 },
  // There are 138 chapters in all (35 stories), each played once.
  { id: 'chapters130', need: 130, reward: 700000 },
  { id: 'decided100', need: 100, reward: 500000 },
  { id: 'rush75', need: 75, reward: 700000 },
  { id: 'streams40', need: 40, reward: 350000 },
  { id: 'db40', need: 40, reward: 300000 },
  { id: 'backup30', need: 30, reward: 250000 },
  { id: 'weather30', need: 30, reward: 400000 },
  { id: 'goodrev1000', need: 1000, reward: 1200000 },
  { id: 'quantum100', need: 100, reward: 1000000 },
  { id: 'stories40', need: 40, reward: 1500000 },
  { id: 'decided150', need: 150, reward: 700000 },
  { id: 'rush100', need: 100, reward: 900000 },
  { id: 'servers500', need: 500, reward: 1500000 },
  { id: 'contracts300', need: 300, reward: 1500000 },
  { id: 'gpu200', need: 200, reward: 700000 },
  { id: 'money250m', need: 250000000, reward: 4000000 },
  { id: 'goodrev2000', need: 2000, reward: 2000000 },
  { id: 'storage20pb', need: 20000, reward: 1200000 },
  { id: 'quantum200', need: 200, reward: 2000000 },
  { id: 'stories45', need: 45, reward: 1800000 },
  { id: 'chapters170', need: 170, reward: 1200000 },
  { id: 'decided200', need: 200, reward: 900000 },
  { id: 'rush150', need: 150, reward: 1200000 },
  { id: 'mail100', need: 100, reward: 500000 },
  { id: 'games60', need: 60, reward: 600000 },
  { id: 'banks50', need: 50, reward: 1000000 },
  { id: 'tenders50', need: 50, reward: 900000 },
  { id: 'jobs200', need: 200, reward: 1200000 },
  { id: 'mega18', need: 18, reward: 4000000 },
  { id: 'stories50', need: 50, reward: 2200000 },
  { id: 'chapters190', need: 190, reward: 1500000 },
  { id: 'decided250', need: 250, reward: 1100000 },
  { id: 'rush200', need: 200, reward: 1500000 },
  { id: 'web100', need: 100, reward: 500000 },
  { id: 'streams60', need: 60, reward: 900000 },
  { id: 'db60', need: 60, reward: 900000 },
  { id: 'backup50', need: 50, reward: 700000 },
  { id: 'weather50', need: 50, reward: 800000 },
  { id: 'gpu300', need: 300, reward: 1100000 },
  { id: 'stories55', need: 55, reward: 2600000 },
  { id: 'chapters210', need: 210, reward: 1800000 },
  { id: 'decided300', need: 300, reward: 1300000 },
  { id: 'rush250', need: 250, reward: 1800000 },
  { id: 'games100', need: 100, reward: 900000 },
  { id: 'mail150', need: 150, reward: 700000 },
  { id: 'web150', need: 150, reward: 700000 },
  { id: 'goodrev3000', need: 3000, reward: 2500000 },
  { id: 'jobs300', need: 300, reward: 1600000 },
  { id: 'tenders75', need: 75, reward: 1300000 },
  { id: 'stories60', need: 60, reward: 3000000 },
  { id: 'chapters230', need: 230, reward: 2100000 },
  { id: 'decided350', need: 350, reward: 1500000 },
  { id: 'rush300', need: 300, reward: 2100000 },
  { id: 'streams80', need: 80, reward: 1200000 },
  { id: 'db80', need: 80, reward: 1200000 },
  { id: 'backup75', need: 75, reward: 1000000 },
  { id: 'weather75', need: 75, reward: 1100000 },
  { id: 'gpu400', need: 400, reward: 1500000 },
  { id: 'quantum300', need: 300, reward: 2800000 },
  { id: 'stories65', need: 65, reward: 3400000 },
  { id: 'chapters250', need: 250, reward: 2400000 },
  { id: 'decided400', need: 400, reward: 1700000 },
  { id: 'rush350', need: 350, reward: 2400000 },
  { id: 'games150', need: 150, reward: 1200000 },
  { id: 'mail200', need: 200, reward: 900000 },
  { id: 'web200', need: 200, reward: 900000 },
  { id: 'goodrev4000', need: 4000, reward: 3000000 },
  { id: 'jobs400', need: 400, reward: 2000000 },
  { id: 'tenders100', need: 100, reward: 1700000 },
  { id: 'stories70', need: 70, reward: 3800000 },
  { id: 'chapters270', need: 270, reward: 2700000 },
  { id: 'decided450', need: 450, reward: 1900000 },
  { id: 'rush400', need: 400, reward: 2700000 },
  { id: 'streams100', need: 100, reward: 1500000 },
  { id: 'db100', need: 100, reward: 1500000 },
  { id: 'backup100', need: 100, reward: 1300000 },
  { id: 'weather100', need: 100, reward: 1400000 },
  { id: 'gpu500', need: 500, reward: 1900000 },
  { id: 'quantum400', need: 400, reward: 3500000 },
  { id: 'ship5', need: 5, reward: 40000 },
  { id: 'ship25', need: 25, reward: 150000 },
  { id: 'ports11', need: 11, reward: 250000 },
  { id: 'crew20', need: 20, reward: 150000 },
  { id: 'wish50k', need: 50000, reward: 80000 },
  { id: 'wish500k', need: 500000, reward: 400000 },
  { id: 'storms5', need: 5, reward: 120000 },
  { id: 'stormtop', need: 5, reward: 300000 },
  { id: 'outpost3', need: 3, reward: 150000 },
  { id: 'outpost9', need: 9, reward: 800000 },
  { id: 'spacestars15', need: 15, reward: 300000 },
  { id: 'spacestars27', need: 27, reward: 1500000 },
  { id: 'flights15', need: 15, reward: 400000 },
  { id: 'marspop1200', need: 1200, reward: 250000 },
  { id: 'marspop20k', need: 20000, reward: 1000000 },
  { id: 'marscust15', need: 15, reward: 300000 },
];

/** The series a challenge belongs to: its id without the number at the end (stories3, stories8 … stories50 are one). */
export const chalSeries = (id: string) => id.replace(/\d+[a-z]*$/, '');

/** The steps of a challenge's series, the smallest goal first. */
export function chalSteps(id: string): Challenge[] {
  const k = chalSeries(id);
  return CHALLENGES.filter((c) => chalSeries(c.id) === k).sort((a, b) => a.need - b.need);
}

/** The open challenges worth showing: of each series only the next step not done yet. */
export function chalNext(s: SimState): Challenge[] {
  const seen = new Set<string>(), out: Challenge[] = [];
  for (const c of [...CHALLENGES].sort((a, b) => a.need - b.need)) {
    const k = chalSeries(c.id);
    if (seen.has(k) || s.chal.includes(c.id)) continue;
    seen.add(k);
    out.push(c);
  }
  return out;
}

/** Weather simulations finished: counted from the reviews (every finished contract leaves one). */
const weatherDone = (s: SimState) => s.stats.weather ?? 0;

/** Challenges count in endless mode, and in the career from stage 12 on. */
export function challengesOpen(s: SimState): boolean {
  // Not in the sandbox (everything is free there) and not in scenarios (rewards would skew the race).
  if (s.sandbox || s.scenario) return false;
  return (s.mode === 'endless' && calmOpen(s, 'late')) || (s.mode === 'career' && s.stage >= C.CHAL_STAGE);
}

/** GPUs running in the AI campus. */
export function campusGpus(s: SimState): number {
  let n = 0;
  for (const sv of Object.values(s.servers)) if (sv.pw === 'on' && sv.loc.t === 'rack' && ROOM[rackDef(sv.loc.rack)?.room ?? '']?.campus) n += specs(sv).gpus;
  return n;
}

/** Most GPUs running in one rack. */
export function gpusInRack(s: SimState): number {
  const per = new Map<string, number>();
  for (const sv of Object.values(s.servers)) {
    if (sv.pw !== 'on' || sv.loc.t !== 'rack') continue;
    per.set(sv.loc.rack, (per.get(sv.loc.rack) ?? 0) + specs(sv).gpus);
  }
  return Math.max(0, ...per.values());
}

/** Numbers several challenges share: worked out once per check of all of them, not once per challenge. */
export type ChalFacts = { serving: Contract[]; on?: number; gpus?: number; tb?: number; mega3?: number; sites?: number; svc?: Record<string, number> };
export const chalFacts = (s: SimState): ChalFacts => ({ serving: Object.values(s.contracts).filter((c) => c.up) });
const svcN = (f: ChalFacts, k: string) => (f.svc ??= f.serving.reduce<Record<string, number>>((m, c) => { m[c.req.svc] = (m[c.req.svc] ?? 0) + 1; return m; }, {}))[k] ?? 0;

export function chalProgress(s: SimState, ch: Challenge, f: ChalFacts = chalFacts(s)): { cur: number; need: number; done: boolean } {
  const serving = f.serving;
  let cur = 0;
  switch (ch.id) {
    case 'ship5': case 'ship25': cur = s.ship.trips; break;
    case 'ports11': cur = s.rooms.schiff.owned ? s.ship.seen.length : 0; break;
    case 'crew20': { const ids = new Set(shipServers(s).map((v) => v.id)); cur = serving.filter((c) => c.server && ids.has(c.server)).length; break; }
    case 'wish50k': case 'wish500k': cur = Math.floor(s.stats.wish ?? 0); break;
    case 'outpost3': case 'outpost9': cur = outposts(s); break;
    case 'spacestars15': case 'spacestars27': cur = spaceStars(s); break;
    case 'flights15': cur = s.space.n; break;
    case 'marspop1200': case 'marspop20k': cur = s.rooms.mars.owned ? colonyPop(s) : 0; break;
    case 'marscust15': cur = s.rooms.mars.owned ? marsCustomers(s) : 0; break;
    case 'storms5': cur = s.storm.n; break;
    case 'stormtop': cur = s.storm.lvl; break;
    case 'airack': cur = gpusInRack(s); break;
    case 'campus128': cur = campusGpus(s); break;
    case 'ai5': cur = s.ai.ver; break;
    case 'users10k': cur = Math.floor(s.ai.users); break;
    case 'greenweek': cur = s.stats.greenRun ?? 0; break;
    case 'servers60': cur = (f.on ??= Object.values(s.servers).filter((v) => v.pw === 'on').length); break;
    case 'contracts40': cur = serving.length; break;
    case 'geo10': cur = serving.filter((c) => c.geo && !!c.server && !!c.server2 && !!s.servers[c.server]?.online && !!s.servers[c.server2]?.online).length; break;
    case 'clean30': cur = serving.length >= 20 ? Math.floor((s.time - s.stats.cleanAt) / C.DAY) : 0; break;
    case 'tenders5': cur = s.stats.tenders ?? 0; break;
    case 'rush5': cur = s.stats.rushes ?? 0; break;
    case 'jobs10': cur = s.stats.jobs ?? 0; break;
    case 'robot50': cur = s.stats.rswaps ?? 0; break;
    case 'daily10': cur = s.stats.dailies ?? 0; break;
    case 'spot100k': cur = Math.floor(s.spot?.total ?? 0); break;
    case 'quantum5': cur = s.stats.qjobs ?? 0; break;
    case 'stories3': cur = s.stats.stories ?? 0; break;
    case 'green90': cur = s.energy?.greenShare ?? 0; break;
    case 'rep95': cur = Math.floor(s.rep); break;
    case 'money10m': cur = Math.floor(ownMoney(s)); break;
    case 'servers150': cur = (f.on ??= Object.values(s.servers).filter((v) => v.pw === 'on').length); break;
    case 'contracts100': cur = serving.length; break;
    case 'stories8': cur = s.stats.stories ?? 0; break;
    case 'banks10': cur = svcN(f, 'bank'); break;
    case 'weather10': cur = weatherDone(s); break;
    case 'storage1pb': cur = Math.floor(f.tb ??= servedTb(s, serving)); break;
    case 'sites9': cur = (f.sites ??= SITE_IDS.filter((id) => Object.values(s.rooms).some((r) => r.owned && ROOM[r.id]?.site === id)).length); break;
    case 'gold3': cur = (s.awards ?? []).filter((a) => a.k === 'season' && a.medal === 3).length; break;
    case 'reviews50': cur = s.revN ?? 0; break;
    case 'mega3': cur = (f.mega3 ??= Object.values(s.mega ?? {}).filter((m) => m.stage >= 3).length); break;
    case 'stories15': cur = s.stats.stories ?? 0; break;
    case 'goodrev100': cur = s.stats.goodRev ?? 0; break;
    case 'rush15': cur = s.stats.rushes ?? 0; break;
    case 'tenders15': cur = s.stats.tenders ?? 0; break;
    case 'daily30': cur = s.stats.dailies ?? 0; break;
    case 'quantum25': cur = s.stats.qjobs ?? 0; break;
    case 'jobs40': cur = s.stats.jobs ?? 0; break;
    case 'streams20': cur = svcN(f, 'stream'); break;
    case 'robot250': cur = s.stats.rswaps ?? 0; break;
    case 'takeover2': cur = s.subs?.length ?? 0; break;
    case 'servers250': cur = (f.on ??= Object.values(s.servers).filter((v) => v.pw === 'on').length); break;
    case 'contracts150': cur = serving.length; break;
    case 'games30': cur = svcN(f, 'game'); break;
    case 'mail50': cur = svcN(f, 'mail'); break;
    case 'gpu100': cur = (f.gpus ??= Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).gpus : 0), 0)); break;
    case 'mega8': cur = (f.mega3 ??= Object.values(s.mega ?? {}).filter((m) => m.stage >= 3).length); break;
    case 'money25m': cur = Math.floor(ownMoney(s)); break;
    case 'goodrev250': cur = s.stats.goodRev ?? 0; break;
    case 'banks25': cur = svcN(f, 'bank'); break;
    case 'greenmonth': cur = s.stats.greenRun ?? 0; break;
    case 'stories25': cur = s.stats.stories ?? 0; break;
    case 'sites11': cur = (f.sites ??= SITE_IDS.filter((id) => Object.values(s.rooms).some((r) => r.owned && ROOM[r.id]?.site === id)).length); break;
    case 'web50': cur = svcN(f, 'web'); break;
    case 'storage5pb': cur = Math.floor(f.tb ??= servedTb(s, serving)); break;
    case 'rush30': cur = s.stats.rushes ?? 0; break;
    case 'tenders30': cur = s.stats.tenders ?? 0; break;
    case 'quantum60': cur = s.stats.qjobs ?? 0; break;
    case 'jobs100': cur = s.stats.jobs ?? 0; break;
    case 'money100m': cur = Math.floor(ownMoney(s)); break;
    case 'servers400': cur = (f.on ??= Object.values(s.servers).filter((v) => v.pw === 'on').length); break;
    case 'stories30': cur = s.stats.stories ?? 0; break;
    case 'sites13': cur = (f.sites ??= SITE_IDS.filter((id) => Object.values(s.rooms).some((r) => r.owned && ROOM[r.id]?.site === id)).length); break;
    case 'contracts250': cur = serving.length; break;
    case 'storage10pb': cur = Math.floor(f.tb ??= servedTb(s, serving)); break;
    case 'rush50': cur = s.stats.rushes ?? 0; break;
    case 'decided50': cur = s.stats.decided ?? 0; break;
    case 'chapters100': cur = s.stats.chapters ?? 0; break;
    case 'goodrev500': cur = s.stats.goodRev ?? 0; break;
    case 'mega12': cur = (f.mega3 ??= Object.values(s.mega ?? {}).filter((m) => m.stage >= 3).length); break;
    case 'daily60': cur = s.stats.dailies ?? 0; break;
    case 'stories35': cur = s.stats.stories ?? 0; break;
    case 'chapters130': cur = s.stats.chapters ?? 0; break;
    case 'decided100': cur = s.stats.decided ?? 0; break;
    case 'rush75': cur = s.stats.rushes ?? 0; break;
    case 'streams40': cur = svcN(f, 'stream'); break;
    case 'db40': cur = svcN(f, 'db'); break;
    case 'backup30': cur = svcN(f, 'backup'); break;
    case 'weather30': cur = weatherDone(s); break;
    case 'goodrev1000': cur = s.stats.goodRev ?? 0; break;
    case 'quantum100': cur = s.stats.qjobs ?? 0; break;
    case 'stories40': cur = s.stats.stories ?? 0; break;
    case 'decided150': cur = s.stats.decided ?? 0; break;
    case 'rush100': cur = s.stats.rushes ?? 0; break;
    case 'servers500': cur = (f.on ??= Object.values(s.servers).filter((v) => v.pw === 'on').length); break;
    case 'contracts300': cur = serving.length; break;
    case 'gpu200': cur = (f.gpus ??= Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).gpus : 0), 0)); break;
    case 'money250m': cur = Math.floor(ownMoney(s)); break;
    case 'goodrev2000': cur = s.stats.goodRev ?? 0; break;
    case 'storage20pb': cur = Math.floor(f.tb ??= servedTb(s, serving)); break;
    case 'quantum200': cur = s.stats.qjobs ?? 0; break;
    case 'stories45': cur = s.stats.stories ?? 0; break;
    case 'chapters170': cur = s.stats.chapters ?? 0; break;
    case 'decided200': cur = s.stats.decided ?? 0; break;
    case 'rush150': cur = s.stats.rushes ?? 0; break;
    case 'mail100': cur = svcN(f, 'mail'); break;
    case 'games60': cur = svcN(f, 'game'); break;
    case 'banks50': cur = svcN(f, 'bank'); break;
    case 'tenders50': cur = s.stats.tenders ?? 0; break;
    case 'jobs200': cur = s.stats.jobs ?? 0; break;
    case 'mega18': cur = (f.mega3 ??= Object.values(s.mega ?? {}).filter((m) => m.stage >= 3).length); break;
    case 'stories50': cur = s.stats.stories ?? 0; break;
    case 'chapters190': cur = s.stats.chapters ?? 0; break;
    case 'decided250': cur = s.stats.decided ?? 0; break;
    case 'rush200': cur = s.stats.rushes ?? 0; break;
    case 'web100': cur = svcN(f, 'web'); break;
    case 'streams60': cur = svcN(f, 'stream'); break;
    case 'db60': cur = svcN(f, 'db'); break;
    case 'backup50': cur = svcN(f, 'backup'); break;
    case 'weather50': cur = weatherDone(s); break;
    case 'stories65': cur = s.stats.stories ?? 0; break;
    case 'chapters250': cur = s.stats.chapters ?? 0; break;
    case 'decided400': cur = s.stats.decided ?? 0; break;
    case 'rush350': cur = s.stats.rushes ?? 0; break;
    case 'games150': cur = svcN(f, 'game'); break;
    case 'mail200': cur = svcN(f, 'mail'); break;
    case 'web200': cur = svcN(f, 'web'); break;
    case 'goodrev4000': cur = s.stats.goodRev ?? 0; break;
    case 'jobs400': cur = s.stats.jobs ?? 0; break;
    case 'tenders100': cur = s.stats.tenders ?? 0; break;
    case 'stories60': cur = s.stats.stories ?? 0; break;
    case 'chapters230': cur = s.stats.chapters ?? 0; break;
    case 'decided350': cur = s.stats.decided ?? 0; break;
    case 'rush300': cur = s.stats.rushes ?? 0; break;
    case 'streams80': cur = svcN(f, 'stream'); break;
    case 'db80': cur = svcN(f, 'db'); break;
    case 'backup75': cur = svcN(f, 'backup'); break;
    case 'weather75': cur = weatherDone(s); break;
    case 'gpu400': cur = (f.gpus ??= Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).gpus : 0), 0)); break;
    case 'quantum300': cur = s.stats.qjobs ?? 0; break;
    case 'stories70': cur = s.stats.stories ?? 0; break;
    case 'chapters270': cur = s.stats.chapters ?? 0; break;
    case 'decided450': cur = s.stats.decided ?? 0; break;
    case 'rush400': cur = s.stats.rushes ?? 0; break;
    case 'streams100': cur = svcN(f, 'stream'); break;
    case 'db100': cur = svcN(f, 'db'); break;
    case 'backup100': cur = svcN(f, 'backup'); break;
    case 'weather100': cur = weatherDone(s); break;
    case 'gpu500': cur = (f.gpus ??= Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).gpus : 0), 0)); break;
    case 'quantum400': cur = s.stats.qjobs ?? 0; break;
    case 'stories55': cur = s.stats.stories ?? 0; break;
    case 'chapters210': cur = s.stats.chapters ?? 0; break;
    case 'decided300': cur = s.stats.decided ?? 0; break;
    case 'rush250': cur = s.stats.rushes ?? 0; break;
    case 'games100': cur = svcN(f, 'game'); break;
    case 'mail150': cur = svcN(f, 'mail'); break;
    case 'web150': cur = svcN(f, 'web'); break;
    case 'goodrev3000': cur = s.stats.goodRev ?? 0; break;
    case 'jobs300': cur = s.stats.jobs ?? 0; break;
    case 'tenders75': cur = s.stats.tenders ?? 0; break;
    case 'gpu300': cur = (f.gpus ??= Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).gpus : 0), 0)); break;
  }
  return { cur: Math.max(0, Math.min(cur, ch.need)), need: ch.need, done: cur >= ch.need };
}
