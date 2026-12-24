// Scenarios: a fixed start, one goal and a deadline – short games with a clear end.
// The sandbox: everything unlocked, plenty of money, no faults – just for building.
import { colonyPop } from './mars';
import { RESEARCH, servedTb, titleOf } from './career';
import { C, partOf } from './catalog';
import { specs } from './build';
import { REMOTE, SITE_IDS, siteOf } from './world';
import type { CustSvc, SimState } from './types';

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
  /** The service of the scenario: this share of the offers asks for it (the rest as usual). With two, each gets half the share. */
  focus?: CustSvc | [CustSvc, CustSvc];
}
export const FOCUS_SHARE = 0.45;

export const SCENARIOS: ScenarioDef[] = [
  { id: 'rush', capital: 8000, diff: 2, days: 3, research: [], need: 320 },
  { id: 'ai', capital: 220000, diff: 2, days: 4, research: ['cpu12', 'platform2', 'dual', 'chassis4u', 'pdu2', 'cool2', 'gpu', 'ai'], need: 1500 },
  { id: 'green', capital: 60000, diff: 1, days: 9, research: ['energy'], need: 80 },
  { id: 'heat', capital: 40000, diff: 2, days: 6, research: ['cool2'], season: 1, need: 16 },
  { id: 'cities', capital: 320000, diff: 1, days: 2, research: ['cpu12', 'platform2', 'monitor', 'robots'], need: 4 },
  // Storage giant: terabytes in use for storage and backup customers.
  { id: 'storage', capital: 120000, diff: 1, days: 6, research: ['raid5', 'hddBig', 'chassis4u', 'jbod', 'net10'], need: 150, focus: 'storage' },
  // Banking centre: several banks at once, with the security subscription already running.
  { id: 'bank', capital: 140000, diff: 2, days: 4, research: ['raid5', 'ssd', 'nvme', 'cpu12', 'ram32', 'platform2', 'psuR', 'security', 'monitor'], need: 11, focus: 'bank' },
  // Weather front: many cores for the weather services.
  { id: 'weather', capital: 160000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'platform2', 'dual', 'arm', 'ram128', 'pdu2', 'cool2'], need: 8, focus: 'weather' },
  // Frugal: three days in a row with the green label (low PUE) while serving many customers.
  { id: 'pue', capital: 60000, diff: 1, days: 6, research: ['cool2', 'contain', 'eff', 'psuR'], need: 4 },
  // GPU cloud: rent out graphics cards to many customers at once.
  { id: 'gpucloud', capital: 220000, diff: 2, days: 5, research: ['cpu12', 'ram32', 'platform2', 'dual', 'chassis4u', 'pdu2', 'cool2', 'gpu'], need: 4, focus: 'gpu' },
  // Streaming festival: many streams at once; the uplink is the bottleneck.
  { id: 'stream', capital: 90000, diff: 1, days: 4, research: ['net10', 'cpu12', 'ram32', 'platform2'], need: 9, focus: 'stream' },
  // Mail provider: many small mail customers at once.
  { id: 'mail', capital: 70000, diff: 1, days: 5, research: ['raid5', 'cpu12'], need: 12, focus: 'mail' },
  // Game server weekend: game servers at once, with more faults.
  { id: 'game', capital: 110000, diff: 2, days: 5, research: ['cpu12', 'ram32', 'net10'], need: 10, focus: 'game' },
  // Database specialist: fast disks and many database customers.
  { id: 'db', capital: 120000, diff: 1, days: 4, research: ['ssd', 'raid5', 'ram32', 'cpu12'], need: 8, focus: 'db' },
  // Revenue hunt: income since the start.
  { id: 'revenue', capital: 150000, diff: 1, days: 6, research: ['cpu12', 'ram32', 'platform2'], need: 100_000 },
  // Backup service: many backup customers at once.
  { id: 'backup', capital: 140000, diff: 1, days: 4, research: ['raid5', 'hddBig'], need: 10, focus: 'backup' },
  // Web host from scratch: little money, many small websites.
  { id: 'webhost', capital: 45000, diff: 1, days: 4, research: [], need: 10, focus: 'web' },
  // Server farm: many servers running at once.
  { id: 'farm', capital: 250000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'platform2', 'chassis4u', 'pdu2', 'cool2'], need: 30 },
  // Good name: reach a high reputation.
  { id: 'reputation', capital: 80000, diff: 1, days: 7, research: ['monitor'], need: 40 },
  // Customers' darling: good reviews (four or five stars) from finished contracts.
  { id: 'reviews', capital: 80000, diff: 1, days: 6, research: [], need: 10 },
  // Full books: many customers at once, whatever they want.
  { id: 'contracts', capital: 150000, diff: 1, days: 4, research: ['cpu12', 'ram32'], need: 20 },
  // Big customers: several demanding customers (tier 3 and up) at once.
  { id: 'bigcust', capital: 200000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'platform2', 'raid5', 'ssd'], need: 5 },
  // Research sprint: finish many research projects.
  { id: 'research', capital: 120000, diff: 1, days: 3, research: [], need: 14 },
  // All-rounder: many different services at once.
  { id: 'mixed', capital: 80000, diff: 1, days: 6, research: [], need: 6 },
  // High performance: a large hourly income.
  // Flood of data: terabytes in use for any customers.
  { id: 'datenflut', capital: 120000, diff: 1, days: 5, research: ['raid5', 'hddBig'], need: 80 },
  // Tight budget: a modest hourly income from very little money, with time.
  { id: 'budget', capital: 6000, diff: 1, days: 4, research: [], need: 300 },
  // Winter business: a big hourly income, starting in winter with its rushes.
  { id: 'winter', capital: 150000, diff: 1, days: 6, research: ['cpu12', 'ram32'], season: 3, need: 800 },
  // Regulars: story chapters finished.
  { id: 'regulars', capital: 100000, diff: 1, days: 8, research: [], need: 3 },
  // Diligent: days with all three daily tasks done.
  { id: 'dailies', capital: 80000, diff: 1, days: 6, research: [], need: 3 },
  { id: 'bigrate', capital: 250000, diff: 1, days: 6, research: ['cpu12', 'ram32', 'platform2', 'chassis4u', 'pdu2'], need: 1500 },
  // Cold start: many customers within two days from little money.
  { id: 'quick', capital: 30000, diff: 1, days: 2, research: [], need: 10 },
  // Always on: customers with an SLA of 99.9 % or more at once.
  { id: 'sla', capital: 120000, diff: 1, days: 6, research: ['raid5', 'psuR', 'monitor', 'ssd'], need: 5 },
  // Core power: processor cores in running servers.
  { id: 'cores', capital: 150000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'platform2', 'dual'], need: 220 },
  // Lean cores: customers served by ARM servers.
  { id: 'arm', capital: 150000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'platform2', 'arm', 'ram128'], need: 8, focus: 'weather' },
  // GPU farm: graphics cards working in running servers, with GPU customers to rent them to.
  { id: 'gpufarm', capital: 300000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'platform2', 'dual', 'chassis4u', 'pdu2', 'cool2', 'gpu'], need: 16, focus: 'gpu' },
  // Data highway: the traffic of all customers together, in Mbit/s.
  { id: 'traffic', capital: 150000, diff: 1, days: 6, research: ['net10', 'cpu12', 'ram32', 'platform2'], need: 4000, focus: 'stream' },
  // Without a mistake: many customers, the last two days without an SLA breach.
  { id: 'flawless', capital: 100000, diff: 1, days: 6, research: ['raid5', 'monitor', 'psuR'], need: 13 },
  // Media house: streaming and game servers side by side.
  { id: 'media', capital: 120000, diff: 1, days: 5, research: ['net10', 'cpu12', 'ram32'], need: 4 },
  // Disk farm: disks in running servers, with storage customers to fill them.
  { id: 'disks', capital: 150000, diff: 1, days: 5, research: ['raid5', 'hddBig', 'chassis4u'], need: 100, focus: 'storage' },
  // Reliable supplier: contracts fulfilled to their end.
  { id: 'deliver', capital: 80000, diff: 1, days: 6, research: ['cpu12', 'ram32'], need: 10 },
  // Medium-sized customers: tier 2 and up, which come with a better reputation.
  { id: 'midsize', capital: 120000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'raid5'], need: 12 },
  // Record day: income within one game day.
  { id: 'recordday', capital: 120000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'raid5'], need: 17000 },
  // Long-term customers: contracts of five days or more, served at once.
  { id: 'longterm', capital: 120000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'raid5'], need: 9 },
  // Top customers: tier 4 and up, which only come to a data center with a very good name.
  { id: 'tier4', capital: 250000, diff: 1, days: 6, research: ['cpu12', 'ram32', 'raid5', 'platform2', 'dual', 'ssd'], need: 3 },
  // Flash storage: SSDs and NVMe drives in running servers.
  { id: 'flash', capital: 150000, diff: 1, days: 6, research: ['ssd', 'nvme', 'cpu12', 'ram32', 'raid5'], need: 32, focus: 'db' },
  // Small businesses: websites and mailboxes side by side, from little money.
  { id: 'smallbiz', capital: 70000, diff: 1, days: 5, research: ['raid5', 'cpu12'], need: 6, focus: ['web', 'mail'] },
  // Data vault: databases and backups side by side.
  { id: 'datasafe', capital: 130000, diff: 1, days: 5, research: ['raid5', 'ssd', 'cpu12', 'ram32', 'hddBig'], need: 5, focus: ['db', 'backup'] },
  // Online shops: websites and their databases side by side.
  { id: 'webshop', capital: 130000, diff: 1, days: 4, research: ['ssd', 'raid5', 'ram32', 'cpu12'], need: 5, focus: ['web', 'db'] },
  // Archive centre: storage and backups side by side.
  { id: 'archives', capital: 130000, diff: 1, days: 5, research: ['raid5', 'hddBig', 'chassis4u', 'jbod'], need: 6, focus: ['storage', 'backup'] },
  // Five-star house: reviews with five stars (a contract fulfilled without a slip).
  { id: 'fivestar', capital: 120000, diff: 1, days: 6, research: ['cpu12', 'ram32', 'raid5', 'monitor'], need: 8 },
  // Densely packed: racks with many running servers each, which asks for power strips and cooling.
  { id: 'dense', capital: 200000, diff: 1, days: 5, research: ['cpu12', 'ram32', 'pdu2', 'cool2'], need: 3 },
  // Memory: GB of RAM in running servers, with databases that need it.
  { id: 'memory', capital: 150000, diff: 1, days: 6, research: ['cpu12', 'ram32', 'platform2', 'dual', 'ram128'], need: 1200, focus: 'db' },
  // The red town: the base on Mars is there from the start, and its colony wants to grow.
  { id: 'redtown', capital: 150000, diff: 1, days: 4, research: ['cpu12', 'ram32', 'raid5', 'hddBig'], need: 1200 },
  // The trader: the ship is there from the start, and only what the ports pay extra counts.
  { id: 'trader', capital: 180000, diff: 1, days: 7, research: ['cpu12', 'ram32', 'raid5', 'ssd'], need: 5000 },
];
/** Customers the frugal scenario needs while its green days count. */
export const PUE_CUST = 8;
/** Days without an SLA breach the heat scenario needs. */
export const HEAT_CLEAN = 3;
/** Disk types that count as flash storage. */
const FLASH = new Set(['ssd', 'nvme']);
/** Running servers a rack needs to count as densely packed. */
export const DENSE_SERVERS = 10;
/** Contract length (game days) that counts as long-term. */
export const LONG_DAYS = 5;
/** Days without an SLA breach the flawless scenario needs. */
export const FLAWLESS_DAYS = 2;
/** Customers served the green scenario needs. */
export const GREEN_CUST = 20;
export const SCENARIO_BY_ID: Record<string, ScenarioDef> = Object.fromEntries(SCENARIOS.map((x) => [x.id, x]));

/** Scenarios whose goal is an amount of money. */
export const MONEY_GOAL = new Set(['revenue', 'trader']);

/** The scenario's progress toward its goal right now. */
export function scenarioProgress(s: SimState): { cur: number; need: number; done: boolean } | null {
  const sc = s.scenario, d = sc?.own ? { id: sc.own.goal, need: sc.own.need, research: [] as string[] } : sc ? SCENARIO_BY_ID[sc.id] : null;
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
    case 'storage': cur = Math.floor(servedTb(s, serving.filter((c) => c.req.svc === 'storage' || c.req.svc === 'backup'))); break;
    case 'bank': case 'weather': case 'stream': case 'mail': case 'game': case 'db': cur = serving.filter((c) => c.req.svc === d.id).length; break;
    // Of one's own making: customers of the chosen service.
    case 'svc': cur = serving.filter((c) => c.req.svc === sc.own?.focus).length; break;
    case 'revenue': cur = Math.floor(s.stats.earned); break;
    case 'backup': cur = serving.filter((c) => c.req.svc === 'backup').length; break;
    case 'webhost': cur = serving.filter((c) => c.req.svc === 'web').length; break;
    case 'farm': cur = Object.values(s.servers).filter((v) => v.pw === 'on' && v.loc.t === 'rack').length; break;
    case 'reputation': cur = Math.floor(s.rep); break;
    case 'reviews': cur = s.stats.goodRev ?? 0; break;
    case 'contracts': cur = serving.length; break;
    case 'bigcust': cur = serving.filter((c) => (c.tier ?? 1) >= 3).length; break;
    case 'research': cur = s.research.done.filter((r) => !d.research.includes(r)).length; break;
    case 'mixed': cur = new Set(serving.map((c) => c.req.svc)).size; break;
    case 'bigrate': case 'budget': case 'winter': cur = Math.floor(s.rate); break;
    case 'datenflut': cur = Math.floor(servedTb(s, serving)); break;
    case 'regulars': cur = s.stats.chapters ?? 0; break;
    case 'dailies': cur = s.stats.dailies ?? 0; break;
    case 'gpucloud': cur = serving.filter((c) => c.req.svc === 'gpu').length; break;
    // Green-label days in a row, counted only while enough customers are served.
    case 'pue': cur = serving.length >= PUE_CUST ? s.stats.greenRun : 0; break;
    case 'quick': cur = serving.length; break;
    case 'gpufarm': cur = Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).gpus : 0), 0); break;
    case 'traffic': cur = Math.floor(s.infra.wan ?? 0); break;
    case 'flawless': cur = s.time - s.stats.cleanAt >= FLAWLESS_DAYS * C.DAY ? serving.length : 0; break;
    // The smaller of the two: so many of each.
    case 'media': cur = Math.min(serving.filter((c) => c.req.svc === 'stream').length, serving.filter((c) => c.req.svc === 'game').length); break;
    case 'sla': cur = serving.filter((c) => c.sla >= 0.999).length; break;
    case 'disks': cur = Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? v.disks.length : 0), 0); break;
    case 'deliver': cur = s.stats.done ?? 0; break;
    case 'tier4': cur = serving.filter((c) => (c.tier ?? 1) >= 4).length; break;
    case 'flash': cur = Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? v.disks.filter((d) => FLASH.has(partOf(d.p, 'disk')?.dtype ?? '')).length : 0), 0); break;
    case 'smallbiz': cur = Math.min(serving.filter((c) => c.req.svc === 'web').length, serving.filter((c) => c.req.svc === 'mail').length); break;
    case 'datasafe': cur = Math.min(serving.filter((c) => c.req.svc === 'db').length, serving.filter((c) => c.req.svc === 'backup').length); break;
    case 'webshop': cur = Math.min(serving.filter((c) => c.req.svc === 'web').length, serving.filter((c) => c.req.svc === 'db').length); break;
    case 'archives': cur = Math.min(serving.filter((c) => c.req.svc === 'storage').length, serving.filter((c) => c.req.svc === 'backup').length); break;
    case 'fivestar': cur = s.stats.fiveRev ?? 0; break;
    case 'redtown': cur = colonyPop(s); break;
    case 'trader': cur = Math.floor(s.stats.wish ?? 0); break;
    case 'dense': {
      const per = new Map<string, number>();
      for (const v of Object.values(s.servers)) if (v.pw === 'on' && v.loc.t === 'rack') per.set(v.loc.rack, (per.get(v.loc.rack) ?? 0) + 1);
      cur = [...per.values()].filter((n) => n >= DENSE_SERVERS).length;
      break;
    }
    case 'midsize': cur = serving.filter((c) => (c.tier ?? 1) >= 2).length; break;
    // Today's income so far: the goal is met the moment one day gets there.
    case 'recordday': cur = Math.floor(s.ledger.inc); break;
    case 'longterm': cur = serving.filter((c) => c.days >= LONG_DAYS).length; break;
    case 'memory': cur = Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).ram : 0), 0); break;
    case 'cores': cur = Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).cores : 0), 0); break;
    // Customers whose server has an ARM board.
    case 'arm': cur = serving.filter((c) => partOf(s.servers[c.server ?? '']?.mb, 'mb')?.socket === 'ARM1').length; break;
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
    // The title that goes with the reputation, without a message at the start.
    s.company.title = titleOf(s.rep);
    return;
  }
  const d = scenario ? SCENARIO_BY_ID[scenario] : null;
  if (!d) return;
  s.money = d.capital;
  s.diff = d.diff;
  for (const r of d.research) if (!s.research.done.includes(r)) s.research.done.push(r);
  // Banks only come with the security subscription: it runs from the start.
  if (d.id === 'bank') s.security.sub = true;
  if (d.id === 'redtown') { s.rooms.mars.owned = true; s.rooms.mars.cool = 1; s.infra.fiber = Math.max(1, s.infra.fiber); }
  if (d.id === 'trader') { s.rooms.schiff.owned = true; s.infra.fiber = Math.max(1, s.infra.fiber); }
  if (d.season) s.time += d.season * C.SEASON_DAYS * C.DAY;
  // Clean days count from the start of the scenario, not from the start of the calendar.
  s.stats.cleanAt = s.time;
  s.ledger.day = Math.floor(s.time / C.DAY);
  s.scenario = { id: d.id, until: s.time + d.days * C.DAY, done: false, failed: false };
}

/** A far site counts for the cities scenario too (re-exported for the client's goal text). */
export const scenarioSites = () => REMOTE.length + 1;
