// The storm watch: a short game for in between. A small data center is there, ready and running; one storm follows the
// other, each a little rougher. While it rages, faults come every few seconds, and every customer who is offline costs
// trust. Between two storms there is a breather and a choice of one improvement out of three. When the trust is gone it
// is over, and the points go to a list of their own on Toki.
import { titleOf } from './career';
import { UPLINK_LEVELS, UPS_LEVELS } from './catalog';
import { rnd } from './gen';
import type { CustSvc, IncidentKind, Server, SimState, SiteId, WatchState } from './types';
import { RACK, rackId } from './world';

/** The breather before a storm, and the one before the first, in game minutes (seconds at normal speed). */
export const WATCH_PREP = 45, WATCH_FIRST = 40;
/** How long the choice waits before chance decides. */
export const WATCH_PICK = 60;
export const watchLen = (n: number) => Math.min(200, 100 + 10 * n);
/** Time between two faults. */
export const watchGap = (n: number) => Math.max(8, 30 - 2.2 * n);
/** How long a power cut lasts, before generators shorten it. */
export const watchCut = (n: number) => Math.min(60, 10 + 3 * n);
/** Trust lost per second while everybody is offline. */
export const watchDrain = (n: number) => 0.55 + 0.1 * n;
/** Trust that comes back after a storm, money for it, and the points for getting through with everybody online. */
export const WATCH_HEAL = 25, WATCH_MONEY = 2500, WATCH_BONUS = 100;
/** Seconds the battery bridges a cut, by how often it was improved. */
export const WATCH_UPS = [14, 26, 40, 60];
/** Power cuts after the first one of a storm: more of them would only be bad luck. */
export const watchCuts = (n: number) => Math.min(3, Math.floor(n / 2));
/** Warning before a fault strikes. */
export const WATCH_LEAD = 8;

/** The improvements: how often each can be picked, and from which storm on it is offered. */
export const WATCH_BOONS: { id: string; max: number; from: number }[] = [
  { id: 'ups', max: 3, from: 1 }, { id: 'diesel', max: 3, from: 1 }, { id: 'auto', max: 1, from: 2 }, { id: 'robot', max: 2, from: 1 },
  { id: 'shoes', max: 2, from: 1 }, { id: 'spare', max: 9, from: 2 }, { id: 'trust', max: 9, from: 1 }, { id: 'cust', max: 3, from: 1 },
  { id: 'filter', max: 1, from: 2 }, { id: 'cool', max: 1, from: 2 }, { id: 'access', max: 1, from: 3 }, { id: 'virus', max: 1, from: 4 },
];
export const WATCH_BOON = Object.fromEntries(WATCH_BOONS.map((b) => [b.id, b]));
/** Trust one gets at once, how much faster one walks, and what a generator takes off a cut. */
export const WATCH_TRUST = 35, WATCH_SHOES = 0.18, WATCH_DIESEL = 0.25;

/** What can go wrong in a storm: something new comes with each of the first ones. */
export function watchKinds(s: SimState): [IncidentKind, number][] {
  const n = s.watch!.n, out: [IncidentKind, number][] = [['disk', 2.5], ['fan', 1.5], ['psu', 3]];
  if (s.watch!.cuts <= watchCuts(n)) out.push(['outage', 2]);
  if (n >= 2) out.push(['ddos', 1.5]);
  if (n >= 3) out.push(['cooling', 1.2]);
  if (n >= 4) out.push(['thief', 1]);
  if (n >= 5) out.push(['ransom', 1]);
  return out;
}

export const watchOn = (s: SimState) => !!s.watch && s.watch.phase !== 'over';
export const watchStorm = (s: SimState) => s.watch?.phase === 'storm';
/** Customers served right now and in all; a slow one counts half. */
export function watchServed(s: SimState): { n: number; of: number } {
  let n = 0, of = 0;
  for (const c of Object.values(s.contracts)) { of++; if (c.up) n += (s.servers[c.server ?? '']?.q ?? 0) >= 0.9 ? 1 : 0.5; }
  return { n, of };
}
/** Points per second for each customer online. */
export const watchPoints = (n: number) => 1 + 0.1 * (n - 1);

/** What the battery can hold: in the storm watch it bridges seconds at the load of the moment, whatever its size. */
export const watchUpsCap = (s: SimState) => Math.round(Math.max(300, s.power.hq.itLoad) * WATCH_UPS[Math.min(WATCH_UPS.length - 1, s.watch?.boons.ups ?? 0)]);
/** How full a site's battery is (0 to 1). */
export function upsShare(s: SimState, site: SiteId): number {
  const p = s.power[site], cap = s.watch && site === 'hq' ? watchUpsCap(s) : UPS_LEVELS[p.ups].wm;
  return cap ? Math.max(0, Math.min(1, p.upsWm / cap)) : 0;
}

/** Three improvements to choose from, drawn from those still to be had. */
export function watchOffer(s: SimState): string[] {
  const w = s.watch!, left = WATCH_BOONS.filter((b) => (w.boons[b.id] ?? 0) < b.max && w.n >= b.from).map((b) => b.id), out: string[] = [];
  while (out.length < 3 && left.length) out.push(left.splice(Math.floor(rnd(s) * left.length), 1)[0]);
  return out;
}

const CUSTS = ['Alpen Shop', 'Berg Post', 'Pixel Film', 'Nova Spiele', 'Kiosk 24', 'See Radio', 'Velo Kurier', 'Stern Apotheke', 'Wetter Eck', 'Tal Bank', 'Funk Taxi', 'Bild Archiv', 'Quell Wasser', 'Turm Uhren', 'Markt Halle', 'Nacht Zug', 'Fluss Druck', 'Wald Hotel', 'Blitz Pizza', 'Hafen Bar', 'Mond Kino'];
const SVC: CustSvc[] = ['web', 'mail', 'game'];
/** One more customer on the server with the fewest. */
export function watchCustomer(s: SimState) {
  const v = Object.values(s.servers).sort((a, b) => a.contracts.length - b.contracts.length || a.id.localeCompare(b.id, 'en', { numeric: true }))[0];
  if (!v) return;
  const id = 'k' + s.nid++, no = Object.keys(s.contracts).length;
  s.contracts[id] = {
    id, cust: CUSTS[no % CUSTS.length], req: { svc: v.svc as CustSvc, cores: 1, ram: 1 }, sla: 0.9, pay: 20, days: 999, traffic: Math.round(UPLINK_LEVELS[1].mbps / 20), tier: 1,
    start: s.time, end: 1e9, server: v.id, server2: null, grace: 1e12, D: 0, breach: false, earned: 0, ddos: 1, up: false,
  };
  v.contracts.push(id);
}

/** Sets up the data center of the storm watch: three racks in two rooms, nine servers, twelve customers, some spares. */
export function applyWatch(s: SimState, make: (id: string, caseId: string, rack: string, u: number) => Server) {
  // Chance faults stay off: the storm brings its own.
  s.diff = 0; s.calm = true; s.calmLvl = 0; s.offers = {}; s.money = 4000; s.rep = 40; s.company.title = titleOf(s.rep); s.time = 18 * 60; s.stats.cleanAt = s.time;
  s.scenario = { id: 'watch', until: 1e12, done: false, failed: false };
  s.rooms.roomA.owned = true; s.rooms.roomA.cool = 1; s.rooms.closet.cool = 1;
  s.infra.uplink = 1;
  s.power.hq.ups = 1; s.power.hq.upsWm = 1e5;
  s.inv = { hdd2: 8, psu300: 4, fan: 5 };
  const cable = (k: 'pwr' | 'net', a: string, ap: number, b: string, bp: number) => { const id = 'c' + s.nid++; s.cables[id] = { id, k, a: { d: a, p: ap }, b: { d: b, p: bp }, hold: null }; };
  [rackId('closet', 0), rackId('roomA', 0), rackId('roomA', 2)].forEach((rack, r) => {
    let sw = Object.values(s.switches).find((x) => x.rack === rack)?.id;
    if (!sw) {
      const [room, slot] = rack.split(':');
      s.racks[rack] = { id: rack, room: room as never, slot: Number(slot), pdu: 0, liq: 0, trip: false, ov: 0, load: 0 };
      sw = 'w' + s.nid++;
      s.switches[sw] = { id: sw, model: 'sw8', rack, u: RACK.units, hasPw: true, up: false };
      cable('pwr', sw, 0, 'pdu:' + rack, 0); cable('net', sw, 0, 'router', r);
    }
    for (let i = 0; i < 3; i++) {
      const id = 's' + s.nid++, v = make(id, 'case1u', rack, 2 + i * 3);
      Object.assign(v, { mb: 'mb_a1', cpus: ['cpu_v4'], ram: ['ram4_8'], disks: [{ p: 'hdd2', h: 0 }, { p: 'hdd2', h: 0 }], psu: 'psu300', nic: 'nic1', raid: 'raid1', os: 'linux', svc: SVC[(r + i) % 3], pw: 'on', okOnce: true, hasPw: true });
      s.servers[id] = v;
      cable('pwr', id, 0, 'pdu:' + rack, i + 1); cable('net', id, 0, sw, i + 1);
    }
  });
  for (let i = 0; i < 12; i++) watchCustomer(s);
  s.watch = { n: 1, phase: 'prep', at: s.time, until: s.time + WATCH_FIRST, trust: 100, score: 0, next: 0, boons: {}, offer: [], sum: 0, cnt: 0, cuts: 0 };
}

/** A saved storm watch that makes sense. */
export const watchValid = (w: WatchState | null | undefined) => w === null || (!!w && typeof w === 'object' && ['prep', 'storm', 'over'].includes(w.phase) && Number.isFinite(w.n) && Number.isFinite(w.trust) && Number.isFinite(w.score) && !!w.boons && Array.isArray(w.offer) && w.offer.every((id) => !!WATCH_BOON[id]));
