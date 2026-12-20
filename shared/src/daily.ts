// Daily tasks: three small goals each game day, each with a reward, and a bonus for all three.
import { RESEARCH, servedTb, stageOf } from './career';
import { calmOpen } from './calm';
import { specs } from './build';
import { C, COOL_LEVELS, PDU_LEVELS, UPLINK_LEVELS, UPS_LEVELS, aiVersion, partOf } from './catalog';
import { ROOM, rackId } from './world';
import { slotFree } from './quantum';
import { rnd } from './gen';
import type { Daily, DailyKind, DailyTask, SimState } from './types';

/** Daily tasks count in endless mode and in the career from stage 2. */
export function dailyOpen(s: SimState): boolean {
  return (s.mode === 'endless' && calmOpen(s, 'daily')) || (s.mode === 'career' && s.stage >= C.DAILY_STAGE);
}

const running = (s: SimState) => Object.values(s.servers).filter((v) => v.pw === 'on').length;
const serving = (s: SimState) => Object.values(s.contracts).filter((c) => c.up).length;
/** Graphics cards working in running servers. */
const gpusOn = (s: SimState) => Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).gpus : 0), 0);
/** Big customers (tier 3 and up) served at once. */
const midUp = (s: SimState) => Object.values(s.contracts).filter((c) => c.up && (c.tier ?? 1) >= 2).length;
const bigUp = (s: SimState) => Object.values(s.contracts).filter((c) => c.up && (c.tier ?? 1) >= 3).length;
const stock = (s: SimState) => Object.values(s.inv).reduce((a, n) => a + (n > 0 ? n : 0), 0);
/** Decorations bought for the rooms. */
const decoCount = (s: SimState) => Object.values(s.company?.deco ?? {}).reduce((a, l) => a + l.length, 0);
/** The cheapest decoration still missing in an owned room (null when every room has all). */
function cheapestDeco(s: SimState): number | null {
  let best: number | null = null;
  for (const [id, room] of Object.entries(s.rooms)) {
    if (!room.owned) continue;
    const have = s.company?.deco?.[id] ?? [];
    for (const [k, p] of Object.entries(C.DECO_PRICE)) if (!have.includes(k as never) && (best == null || p < best)) best = p;
  }
  return best;
}
/** The services served right now. */
const svcMix = (s: SimState) => new Set(Object.values(s.contracts).filter((c) => c.up).map((c) => c.req.svc));
/** True when an owned room has a free place for a rack (racks cost the same everywhere). */
const rackPlace = (s: SimState) => Object.values(s.rooms).some((r) => r.owned && ROOM[r.id]?.slots.some((_, i) => slotFree(s, rackId(r.id, i))));
/** Customers with an SLA of 99.9 % or more, served now. */
const slaUp = (s: SimState) => Object.values(s.contracts).filter((c) => c.up && c.sla >= 0.999).length;
/** SSDs and NVMe drives in running servers. */
const flashOn = (s: SimState) => Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? v.disks.filter((d) => partOf(d.p, 'disk')?.dtype !== 'hdd').length : 0), 0);
/** GB of RAM and disks in running servers. */
const ramOn = (s: SimState) => Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).ram : 0), 0);
const disksOn = (s: SimState) => Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? v.disks.length : 0), 0);
/** Processor cores in running servers. */
const coresOn = (s: SimState) => Object.values(s.servers).reduce((a, v) => a + (v.pw === 'on' && v.loc.t === 'rack' ? specs(v).cores : 0), 0);

/** The price of the cheapest infrastructure step at the headquarters that could be bought now (null when none is open). */
export function cheapestUpgrade(s: SimState): number | null {
  const cap = stageOf(s), done = (r: string) => s.research.done.includes(r), prices: number[] = [];
  const up = UPLINK_LEVELS[s.infra.uplink + 1];
  if (up && s.infra.uplink + 1 <= cap.uplink) prices.push(up.price);
  const ups = s.power.hq?.ups ?? 0, nu = UPS_LEVELS[ups + 1];
  if (nu && ups + 1 <= cap.ups && (ups + 1 < 3 || done('ups2'))) prices.push(nu.price);
  for (const [id, room] of Object.entries(s.rooms)) {
    const def = ROOM[id], next = room.cool + 1;
    if (room.owned && def?.site === 'hq' && next <= def.maxCool && COOL_LEVELS[next] && next <= cap.cool && (next < 3 || done('cool2'))) prices.push(COOL_LEVELS[next].price);
  }
  for (const rack of Object.values(s.racks)) {
    const next = PDU_LEVELS[rack.pdu + 1];
    if (next && done(next.research ?? 'pdu2')) prices.push(next.price);
  }
  return prices.length ? Math.min(...prices) : null;
}

/** The counter a task watches; progress is its rise since the task was made. */
function counter(s: SimState, k: DailyKind): number {
  switch (k) {
    case 'swap': return (s.stats.fixes ?? 0) + (s.stats.rswaps ?? 0);
    case 'accept': return s.stats.accepted ?? 0;
    case 'build': return s.stats.built;
    case 'research': return s.research.done.length;
    case 'sell': return s.stats.sold ?? 0;
    // The time of the last SLA breach: the day stays clean while it does not change.
    case 'clean': return s.stats.cleanAt;
    case 'review': return s.stats.goodRev ?? 0;
    case 'job': return s.stats.jobs;
    case 'quantum': return s.stats.qjobs ?? 0;
    case 'rush': return s.stats.rushes ?? 0;
    case 'tender': return s.stats.tenders ?? 0;
    case 'mega': return s.stats.megaDone ?? 0;
    case 'chapter': return s.stats.chapters ?? 0;
    case 'spot': return s.spot?.total ?? 0;
    case 'finish': return s.stats.done ?? 0;
    case 'upgrade': return s.stats.upgrades ?? 0;
    case 'rep': return Math.floor(s.rep);
    case 'deco': return decoCount(s);
    case 'rack': return Object.keys(s.racks).length;
    default: return 0;
  }
}

/** Current progress of a task. */
export function dailyProgress(s: SimState, d: Daily, task: DailyTask): { cur: number; need: number; done: boolean } {
  if (task.done) return { cur: task.need, need: task.need, done: true };
  let cur = 0;
  switch (task.k) {
    case 'earn': cur = Math.floor(s.ledger.day === d.day ? s.ledger.inc : 0); break;
    case 'ai': cur = Math.floor(s.ai.users); break;
    case 'online': cur = running(s); break;
    case 'serve': cur = serving(s); break;
    case 'rate': cur = Math.floor(s.rate); break;
    // Today's share so far: `greenShare` is yesterday's, decided only at midnight.
    case 'green': cur = greenToday(s); break;
    case 'tb': cur = Math.floor(servedTb(s, Object.values(s.contracts).filter((c) => c.up))); break;
    case 'gpus': cur = gpusOn(s); break;
    case 'big': cur = bigUp(s); break;
    case 'traffic': cur = Math.floor(s.infra.wan ?? 0); break;
    case 'cores': cur = coresOn(s); break;
    case 'ram': cur = ramOn(s); break;
    case 'disks': cur = disksOn(s); break;
    case 'mid': cur = midUp(s); break;
    case 'stock': cur = stock(s); break;
    case 'mix': cur = svcMix(s).size; break;
    case 'sla': cur = slaUp(s); break;
    case 'flash': cur = flashOn(s); break;
    // Reputation gained since the morning.
    case 'rep': cur = Math.floor(s.rep) - task.base; break;
    case 'spot': cur = Math.floor(counter(s, 'spot') - task.base); break;
    // A clean day is decided at midnight; until then it shows whether it still holds.
    case 'clean': cur = 0; break;
    default: cur = counter(s, task.k) - task.base;
  }
  return { cur: Math.max(0, Math.min(cur, task.need)), need: task.need, done: cur >= task.need };
}

/** The share of green power today so far, in percent (the same sum that decides `greenShare` at midnight). */
export function greenToday(s: SimState): number {
  const e = s.energy, total = (e?.it ?? 0) + (e?.cool ?? 0);
  return total > 0.01 ? Math.min(100, Math.round(((e.solarKwh + e.plantKwh) / total) * 100)) : 0;
}

/** True while a clean-day task can still succeed. */
export const cleanHolds = (s: SimState, task: DailyTask) => s.stats.cleanAt === task.base;

/** Today's three tasks, drawn from what makes sense for this data center. */
export function makeDaily(s: SimState, day: number): Daily {
  const pool: [DailyKind, number][] = [];
  const on = running(s);
  const yesterday = s.ledgerPrev?.inc ?? 0;
  pool.push(['earn', Math.max(300, Math.round(Math.max(yesterday * 1.05, s.rate * 18) / 50) * 50)]);
  pool.push(['accept', 1 + Math.floor(rnd(s) * 3)]);
  pool.push(['build', 1]);
  pool.push(['online', on + 1 + Math.floor(rnd(s) * 2)]);
  if (on >= 8 && s.diff > 0) pool.push(['swap', 1]);
  if (RESEARCH.some((r) => !s.research.done.includes(r.id) && r.req.every((q) => s.research.done.includes(q)) && (s.mode !== 'career' || r.stage <= s.stage))) pool.push(['research', 1]);
  if (stock(s) >= 2) pool.push(['sell', 2]);
  if (serving(s) >= 2) pool.push(['clean', 1]);
  // More AI users: only up to what the live version can draw with a slightly better reputation.
  const live = aiVersion(s.ai.live), users = Math.round(s.ai.users * 1.15 + 20);
  if (live && users <= live.demand * (0.4 + (0.6 * Math.min(100, s.rep + 5)) / 100)) pool.push(['ai', users]);
  const up = serving(s);
  if (up >= 3) pool.push(['serve', up + 1 + Math.floor(rnd(s) * 2)]);
  if (s.rate >= 30) pool.push(['rate', Math.max(Math.floor(s.rate) + 10, Math.ceil((s.rate * 1.12) / 10) * 10)]);
  // Only what can end today, before midnight (at midnight the tasks are replaced before anything else happens).
  const end = (day + 1) * C.DAY;
  const today = (t: number | null | undefined) => t != null && t > s.time && t < end;
  // A good review needs a contract that ends today.
  if (Object.values(s.contracts).some((c) => c.up && today(c.end))) pool.push(['review', 1]);
  // A training or quantum job that the machines can finish before midnight (with some room).
  const left = (end - s.time) * 0.8;
  if (s.ai.jobs.some((j) => (j.need - j.done) / Math.max(1, s.ai.tf) <= left)) pool.push(['job', 1]);
  if (Object.keys(s.qpus ?? {}).length > 0 && s.quantum.jobs.some((j) => j.need - j.done <= left)) pool.push(['quantum', 1]);
  const green = s.energy?.greenShare ?? 0;
  if (green >= 10 && green < 95) pool.push(['green', Math.min(100, Math.ceil((green + 10) / 5) * 5)]);
  // A rush that ends today, a tender due today, a megaproject stage that finishes today.
  if ((s.events ?? []).some((e) => today(e.until))) pool.push(['rush', 1]);
  if (Object.values(s.tenders ?? {}).some((tn) => !tn.done && today(tn.due))) pool.push(['tender', 1]);
  if (Object.values(s.mega ?? {}).some((m) => today(m.until))) pool.push(['mega', 1]);
  const tb = Math.floor(servedTb(s, Object.values(s.contracts).filter((c) => c.up)));
  if (tb >= 5) pool.push(['tb', Math.ceil((tb * 1.15) / 5) * 5]);
  if (Object.values(s.contracts).some((c) => c.story && c.up && today(c.end))) pool.push(['chapter', 1]);
  // The spot market rents out by itself: half a day of its current income.
  if (s.spot?.on && (s.spot.inc ?? 0) > 0) pool.push(['spot', Math.max(100, Math.ceil((s.spot.inc * 12) / 50) * 50)]);
  const g = gpusOn(s);
  if (g >= 2) pool.push(['gpus', g + 2]);
  const big = bigUp(s);
  if (big >= 1 || Object.values(s.offers).some((o) => (o.tier ?? 1) >= 3)) pool.push(['big', big + 1]);
  // Two contracts that end today, fulfilled; more traffic than now (more customers or busier ones).
  if (Object.values(s.contracts).filter((c) => c.up && today(c.end)).length >= 2) pool.push(['finish', 2]);
  const wan = s.infra.wan ?? 0;
  if (wan >= 100) pool.push(['traffic', Math.ceil((wan * 1.15) / 50) * 50]);
  // More processor cores at work; one infrastructure step, when one is open and costs at most a third of the cash.
  const cores = coresOn(s);
  if (cores >= 16) pool.push(['cores', Math.ceil((cores * 1.1) / 8) * 8]);
  // More memory and more disks at work, like the cores: a tenth more, rounded.
  const ram = ramOn(s), disks = disksOn(s);
  if (ram >= 64) pool.push(['ram', Math.ceil((ram * 1.1) / 32) * 32]);
  if (disks >= 10) pool.push(['disks', Math.ceil(disks * 1.1) + 1]);
  // One more customer of tier 2 and up (when there are such or offers for them); two points of reputation, when
  // contracts end today and leave reviews.
  const mid = midUp(s);
  if (mid >= 1 || Object.values(s.offers).some((o) => (o.tier ?? 1) >= 2)) pool.push(['mid', mid + 1]);
  if (s.rep <= 95 && Object.values(s.contracts).filter((c) => c.up && today(c.end)).length >= 2) pool.push(['rep', 2]);
  // Three spare parts more in the store (ordered in time, they arrive the same day); a decoration for a room.
  if (on >= 4 && s.money > 3000) pool.push(['stock', stock(s) + 3]);
  const deco = cheapestDeco(s);
  if (deco != null && deco <= s.money / 3) pool.push(['deco', 1]);
  // One more service at the same time (when an offer brings a new one); a new rack, when a room has room for it.
  const mix = svcMix(s);
  if (mix.size >= 2 && Object.values(s.offers).some((o) => !mix.has(o.req.svc))) pool.push(['mix', mix.size + 1]);
  if (Object.keys(s.racks).length >= 2 && s.money > C.RACK_PRICE * 3 && rackPlace(s)) pool.push(['rack', 1]);
  // One more customer with a strict SLA (when there are such or offers for them); two more flash drives at work.
  const sla = slaUp(s);
  if (sla >= 1 || Object.values(s.offers).some((o) => o.sla >= 0.999)) pool.push(['sla', sla + 1]);
  const flash = flashOn(s);
  if (flash >= 2) pool.push(['flash', flash + 2]);
  const step = cheapestUpgrade(s);
  if (step != null && step <= s.money / 3) pool.push(['upgrade', 1]);
  const tasks: DailyTask[] = [];
  while (tasks.length < 3 && pool.length) {
    const [k, need] = pool.splice(Math.floor(rnd(s) * pool.length), 1)[0];
    tasks.push({ k, need, base: counter(s, k), done: false });
  }
  const rate = Math.max(s.rate, yesterday / 24, 20);
  return { day, tasks, reward: Math.max(200, Math.round(rate / 10) * 10), all: false };
}
