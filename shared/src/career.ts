// Research tree, career stages and their goals.
import ACH_DATA from './achievements.json';
import { specs } from './build';
import { C } from './catalog';
import { seasonOf } from './energy';
import { marsOpen } from './mars';
import { moonOpen } from './moon';
import type { Contract, CustSvc, IncidentKind, RoomId, SimState } from './types';
import { ROOM, siteKind } from './world';

/** Borrowed money does not count for goals, challenges and badges. */
export const ownMoney = (s: SimState) => s.money - Math.max(0, s.loan);

export interface ResearchNode { id: string; cost: number; time: number; req: string[]; stage: number }

export const RESEARCH: ResearchNode[] = [
  { id: 'raid5', cost: 400, time: 90, req: [], stage: 2 },
  { id: 'ssd', cost: 600, time: 120, req: [], stage: 2 },
  { id: 'monitor', cost: 700, time: 120, req: [], stage: 3 },
  { id: 'hddBig', cost: 900, time: 150, req: [], stage: 3 },
  { id: 'cpu12', cost: 1400, time: 180, req: [], stage: 3 },
  { id: 'ram32', cost: 1100, time: 150, req: [], stage: 4 },
  { id: 'psuR', cost: 1500, time: 180, req: [], stage: 4 },
  { id: 'pdu2', cost: 1800, time: 180, req: [], stage: 5 },
  { id: 'cool2', cost: 3000, time: 240, req: [], stage: 5 },
  { id: 'nvme', cost: 2800, time: 240, req: ['ssd', 'cpu12'], stage: 6 },
  { id: 'chassis4u', cost: 3500, time: 240, req: ['hddBig'], stage: 6 },
  { id: 'ipmi', cost: 3500, time: 240, req: ['monitor'], stage: 7 },
  { id: 'ups2', cost: 4000, time: 240, req: [], stage: 7 },
  { id: 'net10', cost: 6000, time: 300, req: [], stage: 8 },
  { id: 'ddos', cost: 5000, time: 240, req: [], stage: 8 },
  { id: 'platform2', cost: 12000, time: 360, req: ['cpu12', 'ram32'], stage: 9 },
  { id: 'eff', cost: 9000, time: 300, req: ['psuR'], stage: 10 },
  { id: 'dual', cost: 25000, time: 420, req: ['platform2'], stage: 11 },
  { id: 'contain', cost: 20000, time: 360, req: ['cool2'], stage: 11 },
  { id: 'ram128', cost: 30000, time: 420, req: ['platform2'], stage: 12 },
  { id: 'net25', cost: 40000, time: 480, req: ['net10'], stage: 13 },
  { id: 'cpu64', cost: 60000, time: 600, req: ['dual'], stage: 14 },
  // Robots take over the routine swaps of broken parts; building and wiring stays manual work.
  { id: 'robots', cost: 40000, time: 480, req: ['monitor'], stage: 12 },
  // Security subscription against ransomware and access control against burglars.
  { id: 'security', cost: 6000, time: 300, req: ['monitor'], stage: 8 },
  // Direct liquid cooling per rack: full racks of graphics cards without overheating the room.
  { id: 'liquid', cost: 35000, time: 420, req: ['gpu', 'cool2'], stage: 12 },
  // Solar roofs, batteries, selling waste heat and the energy manager that picks the cheapest electricity.
  { id: 'energy', cost: 4000, time: 240, req: [], stage: 5 },
  // The own AI: graphics cards first, then the software to train and run it, then the big cards.
  { id: 'gpu', cost: 15000, time: 360, req: ['platform2'], stage: 10 },
  { id: 'ai', cost: 25000, time: 420, req: ['gpu'], stage: 11 },
  { id: 'gpu2', cost: 50000, time: 540, req: ['gpu', 'dual'], stage: 13 },
  // Quantum computers: cooled with the know-how of the liquid loops.
  { id: 'quantum', cost: 150000, time: 600, req: ['liquid'], stage: 14 },
  // More graphics cards: a frugal one just for running models, a bridge for training racks, two new generations.
  { id: 'infcard', cost: 40000, time: 420, req: ['ai'], stage: 12 },
  { id: 'cluster', cost: 60000, time: 480, req: ['gpu2'], stage: 14 },
  { id: 'gpu3', cost: 120000, time: 600, req: ['gpu2'], stage: 15 },
  { id: 'gpu4', cost: 260000, time: 720, req: ['gpu3', 'liquid'], stage: 16 },
  // ARM servers: many cores for little power, but a lower clock and Linux only.
  { id: 'arm', cost: 30000, time: 420, req: ['platform2'], stage: 11 },
  { id: 'arm2', cost: 70000, time: 540, req: ['arm', 'dual'], stage: 14 },
  // Storage arrays: a 60-bay case and 24 TB disks, for big storage customers who share one server.
  { id: 'jbod', cost: 45000, time: 480, req: ['chassis4u', 'hddBig'], stage: 12 },
  // 100 Gbit/s: network cards and a switch for racks full of busy servers.
  { id: 'net100', cost: 90000, time: 600, req: ['net25'], stage: 15 },
];
export const RESEARCH_BY_ID: Record<string, ResearchNode> = Object.assign(Object.create(null), Object.fromEntries(RESEARCH.map((r) => [r.id, r])));

export type Goal =
  | { k: 'built'; n: number }
  | { k: 'contracts'; n: number }
  | { k: 'earned'; n: number }
  | { k: 'rep'; n: number }
  | { k: 'servers'; n: number }
  | { k: 'racks'; n: number }
  | { k: 'room'; id: RoomId }
  | { k: 'research'; n: number }
  | { k: 'rate'; n: number }
  | { k: 'cool'; n: number }
  | { k: 'ups'; n: number }
  | { k: 'uplink'; n: number }
  | { k: 'outOk'; n: number }
  | { k: 'ddosOk'; n: number }
  | { k: 'sla'; n: number }
  | { k: 'tb'; n: number }
  | { k: 'clean'; days: number; n: number }
  | { k: 'money'; n: number };

export interface Stage {
  goals: Goal[];
  reward: number;
  /** Highest offer tier. */
  tier: number;
  /** Fault kind that starts in this stage. */
  fault?: IncidentKind;
  /** Room that becomes purchasable. */
  room?: RoomId;
  /** Services customers start asking for. */
  svc?: CustSvc[];
  cool: number;
  ups: number;
  uplink: number;
}

/** Index 0 is stage 1. */
export const STAGES: Stage[] = [
  { goals: [{ k: 'built', n: 1 }, { k: 'contracts', n: 1 }], reward: 500, tier: 1, svc: ['web'], cool: 1, ups: 0, uplink: 0 },
  { goals: [{ k: 'contracts', n: 2 }, { k: 'earned', n: 1500 }], reward: 800, tier: 1, fault: 'disk', svc: ['storage', 'backup'], cool: 1, ups: 0, uplink: 0 },
  { goals: [{ k: 'research', n: 2 }, { k: 'contracts', n: 3 }, { k: 'rep', n: 16 }], reward: 1000, tier: 2, fault: 'psu', svc: ['db'], cool: 1, ups: 0, uplink: 0 },
  { goals: [{ k: 'servers', n: 5 }, { k: 'racks', n: 2 }, { k: 'cool', n: 1 }], reward: 1500, tier: 2, fault: 'fan', svc: ['game'], cool: 2, ups: 0, uplink: 1 },
  { goals: [{ k: 'room', id: 'roomA' }, { k: 'contracts', n: 6 }, { k: 'rate', n: 150 }], reward: 3000, tier: 3, fault: 'cooling', room: 'roomA', svc: ['mail'], cool: 2, ups: 0, uplink: 1 },
  { goals: [{ k: 'cool', n: 2 }, { k: 'research', n: 5 }, { k: 'earned', n: 30000 }], reward: 3000, tier: 3, cool: 3, ups: 0, uplink: 1 },
  { goals: [{ k: 'ups', n: 1 }, { k: 'contracts', n: 9 }, { k: 'rep', n: 36 }], reward: 4000, tier: 3, svc: ['stream'], cool: 3, ups: 1, uplink: 1 },
  { goals: [{ k: 'outOk', n: 1 }, { k: 'uplink', n: 1 }, { k: 'servers', n: 10 }], reward: 5000, tier: 4, fault: 'outage', cool: 3, ups: 2, uplink: 1 },
  { goals: [{ k: 'ddosOk', n: 1 }, { k: 'rate', n: 600 }, { k: 'rep', n: 55 }], reward: 8000, tier: 4, fault: 'ddos', cool: 3, ups: 2, uplink: 2 },
  { goals: [{ k: 'room', id: 'roomB' }, { k: 'contracts', n: 14 }, { k: 'research', n: 10 }], reward: 12000, tier: 5, room: 'roomB', cool: 4, ups: 3, uplink: 2 },
  { goals: [{ k: 'sla', n: 3 }, { k: 'rep', n: 70 }, { k: 'earned', n: 250000 }], reward: 15000, tier: 5, cool: 4, ups: 3, uplink: 2 },
  { goals: [{ k: 'tb', n: 150 }, { k: 'servers', n: 18 }], reward: 20000, tier: 5, cool: 4, ups: 3, uplink: 3 },
  { goals: [{ k: 'rate', n: 2500 }, { k: 'racks', n: 12 }, { k: 'research', n: 16 }], reward: 30000, tier: 6, cool: 4, ups: 4, uplink: 3 },
  { goals: [{ k: 'room', id: 'hall' }, { k: 'contracts', n: 24 }], reward: 50000, tier: 6, room: 'hall', cool: 5, ups: 5, uplink: 4 },
  { goals: [{ k: 'clean', days: 3, n: 15 }, { k: 'rep', n: 90 }], reward: 60000, tier: 6, room: 'dc2', cool: 5, ups: 6, uplink: 4 },
  { goals: [{ k: 'servers', n: 32 }, { k: 'rate', n: 7000 }, { k: 'money', n: 600000 }], reward: 100000, tier: 6, room: 'dc2hall', cool: 5, ups: 7, uplink: 4 },
];
export const LAST_STAGE = STAGES.length;
/** The clean-days goal counts the good days among this many recent days (a bad day no longer wipes them all). */
export const CLEAN_WINDOW = 5;

/** Stage data for the current state (endless mode: everything unlocked). */
export function stageOf(s: SimState): Stage {
  if (s.mode !== 'career') return { goals: [], reward: 0, tier: 6, cool: 5, ups: 7, uplink: 4 };
  return STAGES[Math.min(s.stage, LAST_STAGE) - 1];
}

export function roomUnlocked(s: SimState, room0: RoomId): boolean {
  // The moon has conditions of its own in every kind of game.
  if (room0 === 'mond') return moonOpen(s);
  if (room0 === 'mars') return marsOpen(s);
  if (s.mode !== 'career') return s.mode === 'endless';
  if (room0 === 'schiff') return s.stage >= C.SHIP_STAGE;
  // A twin opens with the first site of its kind.
  const room = (ROOM[room0]?.site && ROOM[room0].id === ROOM[room0].site ? siteKind(ROOM[room0].site) : room0) as RoomId;
  // The AI campus comes at the very end of the career.
  if (room === 'campus') return s.stage >= C.CAMPUS_STAGE;
  if (room === 'office') return s.stage >= C.OFFICE_STAGE;
  // The far sites in the north and the south come at the end of the career.
  if (room === 'nord' || room === 'sued' || room === 'arktis' || room === 'tropen') return s.stage >= C.FAR_STAGE;
  if (room === 'see') return s.stage >= C.SEE_STAGE;
  if (room === 'stadt') return s.stage >= C.CITY_STAGE;
  if (room === 'bunker') return s.stage >= C.BUNKER_STAGE;
  if (room === 'island' || room === 'wueste' || room === 'hafen' || room === 'alpen') return s.stage >= C.FAR2_STAGE;
  for (let i = 0; i < Math.min(s.stage, LAST_STAGE); i++) if (STAGES[i].room === room) return true;
  return room === 'closet';
}

export function servicesUnlocked(s: SimState): CustSvc[] {
  if (s.mode === 'tutorial') return ['web'];
  const out: CustSvc[] = s.mode === 'endless' ? ['web', 'db', 'storage', 'backup', 'game', 'mail', 'stream'] : [];
  if (s.mode === 'career') for (let i = 0; i < Math.min(s.stage, LAST_STAGE); i++) out.push(...(STAGES[i].svc ?? []));
  // Customers rent graphics cards once the data center can build GPU servers.
  if (s.research.done.includes('gpu')) out.push('gpu');
  // Weather simulations need the big platform; banks fast disks and the security subscription.
  const late = (n: number) => s.mode === 'endless' || s.stage >= n;
  if (late(C.WEATHER_STAGE) && s.research.done.includes('platform2')) out.push('weather');
  if (late(C.BANK_STAGE) && s.research.done.includes('ssd') && s.security?.sub) out.push('bank');
  return out;
}

/** Stage used to decide which faults occur and how often. */
export function faultStage(s: SimState): number {
  if (s.mode === 'career') return Math.min(s.stage, LAST_STAGE);
  if (s.mode === 'tutorial') return 0;
  const n = Object.values(s.servers).filter((v) => v.pw === 'on').length;
  return n >= 25 ? 16 : n >= 15 ? 12 : n >= 10 ? 9 : n >= 8 ? 8 : n >= 5 ? 5 : n >= 3 ? 4 : n >= 1 ? 2 : 0;
}

export function faultsEnabled(s: SimState): IncidentKind[] {
  const st = faultStage(s);
  const out: IncidentKind[] = [];
  for (let i = 0; i < st && i < STAGES.length; i++) { const f = STAGES[i].fault; if (f) out.push(f); }
  // Construction work on the fiber only threatens a player who has a second site.
  if (s.rooms.dc2?.owned && s.infra.fiber > 0) out.push('fiber');
  // Burglars and ransomware come with a bigger data center (and have their own protection to research).
  if (st >= 8) out.push('thief');
  if (st >= 9) out.push('ransom');
  // The two dangers of space, for whoever has built there.
  if (s.rooms.mond?.owned) out.push('flare', 'meteor');
  // Heat waves come in summer, once the data center has grown a little.
  if (st >= 7 && seasonOf(s.time) === 1) out.push('heat');
  // Graphics cards fail like disks, once there are any.
  if (out.includes('disk') && Object.values(s.servers).some((v) => v.gpus?.length)) out.push('gpu');
  return out;
}

/** Usable storage of the servers that serve the given contracts; a server with several contracts counts once. */
export function servedTb(s: SimState, serving: Contract[]): number {
  let tb = 0;
  for (const id of new Set(serving.map((c) => c.server ?? c.server2))) if (id && s.servers[id]) tb += specs(s.servers[id]).tb;
  return tb;
}

/** Current value and target of a goal. */
export function goalProgress(s: SimState, g: Goal): { cur: number; need: number; done: boolean } {
  const serving = Object.values(s.contracts).filter((c) => c.up);
  let cur = 0;
  let need = 'n' in g ? g.n : 1;
  switch (g.k) {
    case 'built': cur = s.stats.built; break;
    case 'contracts': cur = serving.length; break;
    case 'earned': cur = Math.floor(s.stats.earned); break;
    case 'rep': cur = Math.floor(s.rep); break;
    case 'servers': cur = Object.values(s.servers).filter((v) => v.pw === 'on').length; break;
    case 'racks': cur = Object.keys(s.racks).length; break;
    case 'room': cur = s.rooms[g.id]?.owned ? 1 : 0; break;
    case 'research': cur = s.research.done.length; break;
    case 'rate': cur = Math.floor(s.rate); break;
    case 'cool': cur = Math.max(...Object.values(s.rooms).map((r) => (r.owned ? r.cool : 0))); break;
    case 'ups': cur = Math.max(...Object.values(s.power).map((p) => p.ups)); break;
    case 'uplink': cur = s.infra.uplink; break;
    case 'outOk': cur = s.stats.outOk; break;
    case 'ddosOk': cur = s.stats.ddosOk; break;
    case 'sla': cur = serving.filter((c) => c.sla >= 0.999).length; break;
    case 'tb': cur = Math.floor(servedTb(s, serving)); break;
    // Finished days in a row with at most one SLA breach: one slip in a big data center does not undo days of work.
    case 'clean': need = g.days; cur = serving.length >= g.n ? s.stats.goodDays ?? 0 : 0; break;
    case 'money': cur = Math.floor(ownMoney(s)); break;
  }
  return { cur: Math.min(cur, need), need, done: cur >= need };
}

/** Titles of the company by reputation: from the backyard tinkerer to the hyperscaler. */
export const TITLES = [0, 20, 40, 60, 80, 95];
export const titleOf = (rep: number) => TITLES.reduce((a, n, i) => (rep >= n ? i : a), 0);

export const ACHIEVEMENTS = [
  'first-server', 'boot-fail', 'first-contract', 'first-raid', 'hot-swap', 'first-outage', 'ddos-survived', 'cool-head',
  'full-rack', 'tutorial-done', 'coop', 'full-house', 'rep-50', 'rep-90', 'millionaire', 'stage-3', 'stage-6', 'stage-9',
  'stage-12', 'career-done', 'research-all', 'clean-week', 'the-hall', 'ten-contracts', 'storage-100',
  'second-site', 'robot-swap', 'geo-saved', 'ai-trained', 'ai-crowd',
] as const;

/** Names and descriptions of the achievements; the same data goes into toki.json. */
export interface AchievementInfo { id: string; icon: string; name: string; name_de: string; description: string; description_de: string }
export const ACHIEVEMENT_INFO: AchievementInfo[] = ACH_DATA;
