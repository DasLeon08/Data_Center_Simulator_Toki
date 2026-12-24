// Service calls: somebody else's server room does not work, and the player drives there to find out why. The room is a
// small game of its own (about five minutes): a few servers with their services, and faults of the kinds the game knows
// anyway – a pulled cable, a dead power supply, the wrong memory, a RAID that protects nothing. It is done when every
// service runs and nothing is broken any more; the time brings one to three stars, a tip costs some of it.
// Twelve calls are fixed and open one after the other; more are drawn at random. In a normal game a customer rings now
// and then, and whoever drives there is paid in the own data center.
import { postCheck, raidInfo } from './build';
import { calmOpen } from './calm';
import { titleOf } from './career';
import { C, partOf } from './catalog';
import { rnd } from './gen';
import type { CallFault, CallState, CustSvc, FaultKind, Server, SimState } from './types';
import { RACK, rackId } from './world';

export const CALL_LEVELS = 5;
/** Every service has to run this long before the call counts as done. */
export const CALL_HOLD = 3;
/** Share of the par time a tip costs, and the limit for two stars. */
export const CALL_HINT = 0.25, CALL_TWO = 1.7;

const power = (s: SimState, dev: string) => Object.values(s.cables).some((c) => c.k === 'pwr' && !c.hold && (c.a.d === dev || c.b?.d === dev));
const net = (s: SimState, a: string, b?: string) => Object.values(s.cables).some((c) => c.k === 'net' && c.b && (c.a.d === a || c.b.d === a) && (!b || c.a.d === b || c.b.d === b));
const unplug = (s: SimState, dev: string, k: 'pwr' | 'net', other?: string) => { for (const c of Object.values(s.cables)) if (c.k === k && (c.a.d === dev || c.b?.d === dev) && (!other || c.a.d === other || c.b?.d === other)) delete s.cables[c.id]; };
const inRack = (s: SimState, rack: string) => Object.values(s.servers).filter((v) => v.loc.t === 'rack' && v.loc.rack === rack);
const swOf = (s: SimState, rack: string) => Object.values(s.switches).find((w) => w.rack === rack);
/** The service a server is there for: that of its customer. */
const wants = (s: SimState, v: Server) => Object.values(s.contracts).find((c) => c.server === v.id || c.id === 'c' + v.id)?.req.svc;
const boots = (v: Server) => postCheck(v).errors.length === 0;

interface FaultDef {
  id: FaultKind;
  /** From which level on it happens, and the seconds a practised hand needs for it. */
  lvl: number;
  par: number;
  on: 'srv' | 'rack' | 'room';
  /** Spare parts it needs. */
  parts?: string[];
  /** Broken this way … */
  set: (s: SimState, t: string) => void;
  /** … and repaired when this holds. */
  ok: (s: SimState, t: string) => boolean;
}
const srv = (f: (v: Server, s: SimState) => void) => (s: SimState, t: string) => f(s.servers[t], s);
const okSrv = (f: (v: Server, s: SimState) => boolean) => (s: SimState, t: string) => { const v = s.servers[t]; return !!v && f(v, s); };
export const FAULTS: FaultDef[] = [
  { id: 'off', lvl: 1, par: 12, on: 'srv', set: srv((v) => { v.pw = 'off'; }), ok: okSrv((v) => v.pw === 'on') },
  { id: 'pwr', lvl: 1, par: 22, on: 'srv', set: srv((v, s) => { unplug(s, v.id, 'pwr'); v.pw = 'off'; }), ok: okSrv((v, s) => power(s, v.id)) },
  { id: 'net', lvl: 1, par: 18, on: 'srv', set: srv((v, s) => unplug(s, v.id, 'net')), ok: okSrv((v, s) => net(s, v.id)) },
  { id: 'breaker', lvl: 1, par: 25, on: 'rack', set: (s, t) => { s.racks[t].trip = true; for (const v of inRack(s, t)) v.pw = 'off'; }, ok: (s, t) => !s.racks[t].trip },
  { id: 'psu', lvl: 2, par: 28, on: 'srv', parts: ['psu300'], set: srv((v) => { v.psuBad = 1; v.pw = 'off'; }), ok: okSrv((v) => v.psuBad === 0) },
  { id: 'fan', lvl: 2, par: 20, on: 'srv', parts: ['fan'], set: srv((v) => { v.fanBad = true; }), ok: okSrv((v) => !v.fanBad) },
  { id: 'disk', lvl: 2, par: 22, on: 'srv', parts: ['hdd2'], set: srv((v) => { v.disks[1].h = 2; }), ok: okSrv((v) => !v.disks.some((d) => d.h === 2)) },
  { id: 'uplink', lvl: 2, par: 25, on: 'rack', set: (s, t) => unplug(s, swOf(s, t)!.id, 'net', 'router'), ok: (s, t) => { const w = swOf(s, t); return !!w && w.up; } },
  { id: 'swpwr', lvl: 3, par: 25, on: 'rack', set: (s, t) => { const w = swOf(s, t)!; unplug(s, w.id, 'pwr'); w.hasPw = false; }, ok: (s, t) => { const w = swOf(s, t); return !!w && w.hasPw; } },
  { id: 'svc', lvl: 3, par: 28, on: 'srv', set: srv((v) => { v.svc = v.svc === 'web' ? 'game' : 'web'; }), ok: okSrv((v, s) => v.svc === wants(s, v)) },
  { id: 'os', lvl: 3, par: 45, on: 'srv', set: srv((v) => { v.os = null; v.svc = null; }), ok: okSrv((v, s) => !!v.os && v.svc === wants(s, v)) },
  { id: 'raid0', lvl: 3, par: 60, on: 'srv', set: srv((v) => { v.raid = 'raid0'; }), ok: okSrv((v, s) => !!v.raid && raidInfo(v.raid, v.disks.map((d) => partOf(d.p, 'disk')?.tb ?? 0)).tol >= 1 && v.svc === wants(s, v)) },
  { id: 'noram', lvl: 4, par: 60, on: 'srv', parts: ['ram4_8'], set: srv((v) => { v.ram = []; v.pw = 'fail'; v.post = ['no_ram']; }), ok: okSrv(boots) },
  { id: 'weak', lvl: 4, par: 35, on: 'srv', parts: ['psu800'], set: srv((v) => { Object.assign(v, { case: 'case2u', mb: 'mb_b1', cpus: ['cpu_a16'], ram: ['ram5_32'], gpus: ['gpu48'], gpuH: [0], psu: 'psu300', pw: 'fail', post: ['psu_weak'] }); }), ok: okSrv(boots) },
  { id: 'cooling', lvl: 4, par: 50, on: 'room', set: (s, t) => { const r = s.rooms[t as never] as SimState['rooms'][string]; r.coolBad = 2; r.temp = 37; }, ok: (s, t) => s.rooms[t as never] !== undefined && (s.rooms[t as never] as SimState['rooms'][string]).coolBad === 0 },
  { id: 'hog', lvl: 4, par: 45, on: 'rack', set: (s, t) => { s.racks[t].trip = true; for (const v of inRack(s, t)) v.pw = 'off'; }, ok: (s, t) => !s.racks[t].trip && !inRack(s, t).some((v) => v.pw !== 'off' && v.gpus.length > 1) },
  { id: 'ramtype', lvl: 5, par: 65, on: 'srv', parts: ['ram4_8'], set: srv((v) => { v.ram = ['ram5_32']; v.pw = 'fail'; v.post = ['ram_type']; }), ok: okSrv(boots) },
  { id: 'nocpu', lvl: 5, par: 60, on: 'srv', parts: ['cpu_v4'], set: srv((v) => { v.cpus = []; v.pw = 'fail'; v.post = ['no_cpu']; }), ok: okSrv(boots) },
  { id: 'enc', lvl: 5, par: 45, on: 'srv', set: srv((v) => { v.enc = true; }), ok: okSrv((v) => !v.enc && !!v.os) },
];
export const FAULT: Record<string, FaultDef> = Object.fromEntries(FAULTS.map((f) => [f.id, f]));

/** Whose room it is: how it looks, and the names of the people who ring. */
export const CALL_THEMES = ['bakery', 'school', 'bike', 'farm', 'cinema', 'dentist', 'radio', 'ski', 'museum', 'fire', 'zoo', 'theatre'] as const;
export type CallTheme = (typeof CALL_THEMES)[number] | 'gym';
const NAMES: Record<CallTheme, string[]> = {
  bakery: ['Huber', 'Rossi', 'Blum'], school: ['Lindenhof', 'Seefeld', 'Birkenau'], bike: ['Keller', 'Novak', 'Speiche'], farm: ['Gerber', 'Moser', 'Sonnhalde'],
  cinema: ['Rex', 'Capitol', 'Scala'], dentist: ['Meier', 'Costa', 'Yilmaz'], radio: ['Welle 7', 'Kanal B', 'Nordlicht'], ski: ['Hochfluh', 'Schwarzsee', 'Gletschi'],
  museum: ['Altstadt', 'Uhrwerk', 'Naturforum'], fire: ['Rheinau', 'Bergtal', 'Oberdorf'], zoo: ['Grünwald', 'Pinguin', 'Savanna'], theatre: ['Lumen', 'Kulisse', 'Mirabel'], gym: [''],
};
/** What a room is there for: its servers get these services, one each. */
const SERVICES: Record<CallTheme, CustSvc[]> = {
  bakery: ['web', 'mail'], school: ['storage', 'web', 'mail'], bike: ['web', 'db', 'mail'], farm: ['db', 'web', 'storage'], cinema: ['web', 'db', 'storage', 'mail'], dentist: ['db', 'mail', 'storage', 'web'],
  radio: ['web', 'storage', 'mail', 'db'], ski: ['web', 'db', 'mail', 'game', 'storage'], museum: ['storage', 'web', 'db', 'mail', 'game'], fire: ['mail', 'db', 'web', 'storage', 'game'], zoo: ['web', 'db', 'storage', 'mail', 'game'], theatre: ['web', 'db', 'mail', 'storage', 'game'], gym: ['db', 'web', 'storage', 'mail'],
};

export interface CallDef { id: string; theme: CallTheme; name: string; lvl: number; /** Kinds of faults; where they strike follows from the seed. */ faults: FaultKind[]; seed: number;
  /** Where each fault strikes, for calls somebody has made: the number of the server or the rack. */ at?: number[] }
/** The fixed calls, each a little harder than the one before. */
export const CALLS: CallDef[] = [
  { id: 'bakery', theme: 'bakery', name: 'Huber', lvl: 1, faults: ['breaker'], seed: 11 },
  { id: 'school', theme: 'school', name: 'Lindenhof', lvl: 1, faults: ['pwr', 'net'], seed: 12 },
  { id: 'bike', theme: 'bike', name: 'Keller', lvl: 2, faults: ['psu', 'off'], seed: 13 },
  { id: 'farm', theme: 'farm', name: 'Gerber', lvl: 2, faults: ['uplink', 'fan'], seed: 14 },
  { id: 'cinema', theme: 'cinema', name: 'Rex', lvl: 3, faults: ['disk', 'svc', 'net'], seed: 15 },
  { id: 'dentist', theme: 'dentist', name: 'Meier', lvl: 3, faults: ['raid0', 'swpwr', 'pwr'], seed: 16 },
  { id: 'radio', theme: 'radio', name: 'Welle 7', lvl: 3, faults: ['os', 'breaker', 'fan'], seed: 17 },
  { id: 'ski', theme: 'ski', name: 'Hochfluh', lvl: 4, faults: ['cooling', 'psu', 'uplink', 'net'], seed: 18 },
  { id: 'museum', theme: 'museum', name: 'Altstadt', lvl: 4, faults: ['hog', 'noram', 'disk', 'svc'], seed: 19 },
  { id: 'fire', theme: 'fire', name: 'Rheinau', lvl: 4, faults: ['weak', 'swpwr', 'raid0', 'pwr'], seed: 20 },
  { id: 'zoo', theme: 'zoo', name: 'Grünwald', lvl: 5, faults: ['cooling', 'ramtype', 'psu', 'breaker', 'os'], seed: 21 },
  { id: 'theatre', theme: 'theatre', name: 'Lumen', lvl: 5, faults: ['enc', 'hog', 'nocpu', 'uplink', 'disk'], seed: 22 },
];
/** The voting machine in the gym, on the evening that decides about the house (see book.ts): only the story sends one there. */
export const GYM_CALL: CallDef = { id: 'gym', theme: 'gym', name: '', lvl: 3, faults: ['breaker', 'net', 'svc', 'psu'], seed: 1986 };
export const CALL_BY_ID: Record<string, CallDef> = Object.fromEntries([...CALLS, GYM_CALL].map((c) => [c.id, c]));

/** A small generator of its own, so a call is the same for everybody who gets the same number. */
function dice(seed: number) { let x = (Math.imul(seed | 0, 2654435761) ^ 0x5bd1e995) || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }
/** A random call of a level: somebody, and as many faults as the level says, one of them new at this level. */
export function randomCall(seed: number, lvl: number): CallDef {
  const d = dice(seed + lvl * 7919), theme: CallTheme = CALL_THEMES[Math.floor(d() * CALL_THEMES.length)], name = NAMES[theme][Math.floor(d() * NAMES[theme].length)];
  const n = Math.max(2, lvl), can = FAULTS.filter((f) => f.lvl <= lvl), fresh = can.filter((f) => f.lvl === lvl), out: FaultKind[] = [];
  const take = (list: FaultDef[]) => {
    const free = list.filter((f) => !out.includes(f.id) && !(f.on === 'rack' && out.filter((k) => FAULT[k].on === 'rack').length >= (lvl >= 3 ? 2 : 1)));
    if (free.length) out.push(free[Math.floor(d() * free.length)].id);
  };
  take(fresh);
  while (out.length < n) take(can);
  return { id: 'r' + seed, theme, name, lvl, faults: out, seed };
}

/** The call of the day (`date`: YYYY-MM-DD, the same all over the world): the same room and faults for everybody, easier
 *  on Sundays and hardest on Saturdays. */
export const DAY_LEVELS = [1, 2, 3, 2, 3, 4, 5] as const;
export function dayCall(date: string): { seed: number; lvl: number } {
  let x = 2166136261; for (const c of 'dcs-call-' + date) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  return { seed: 2_000_000 + ((x >>> 0) % 900_000), lvl: DAY_LEVELS[new Date(date + 'T00:00:00Z').getUTCDay()] ?? 2 };
}
/** The day before a date. */
export const dayBefore = (date: string) => new Date(Date.parse(date + 'T00:00:00Z') - 86_400_000).toISOString().slice(0, 10);

/** Racks and servers of a level. */
export const CALL_SIZE = [{ r: 1, s: 2 }, { r: 1, s: 3 }, { r: 2, s: 4 }, { r: 2, s: 5 }, { r: 2, s: 6 }];
/** Sets up the room of a call: everything runs, then the faults are put in, and the spare parts lie in the store. */
export function applyCall(s: SimState, def: CallDef, make: (id: string, caseId: string, rack: string, u: number) => Server) {
  const d = dice(def.seed * 31 + 7), size = CALL_SIZE[Math.max(0, Math.min(CALL_SIZE.length, def.lvl) - 1)];
  s.diff = 0; s.calm = true; s.calmLvl = 0; s.offers = {}; s.money = 3000; s.rep = 40; s.company.title = titleOf(s.rep); s.time = 9 * 60; s.stats.cleanAt = s.time;
  s.scenario = { id: 'call', until: 1e12, done: false, failed: false };
  s.rooms.closet.cool = 1;
  s.research.done = [...new Set([...s.research.done, 'raid5', 'gpu', 'gpu2', 'platform2', 'dual'])];
  // Whoever is called out works fast: setting up a server takes half the time.
  s.mods.push({ k: 'jobs', v: 2, until: 1e12, from: s.time });
  // One of each common part more than needed, so that not only the right one lies there.
  s.inv = { psu300: 1, psu550: 1, fan: 1, hdd2: 1, ram4_8: 1, cpu_v4: 1, sw8: 1 };
  const cable = (k: 'pwr' | 'net', a: string, ap: number, b: string, bp: number) => { const id = 'c' + s.nid++; s.cables[id] = { id, k, a: { d: a, p: ap }, b: { d: b, p: bp }, hold: null }; };
  const racks = Array.from({ length: size.r }, (_, i) => rackId('closet', i)), svcs = SERVICES[def.theme], used: Record<string, number> = {};
  racks.forEach((rack, r) => {
    let sw = swOf(s, rack)?.id;
    if (!sw) {
      s.racks[rack] = { id: rack, room: 'closet', slot: r, pdu: 0, liq: 0, trip: false, ov: 0, load: 0 };
      sw = 'w' + s.nid++;
      s.switches[sw] = { id: sw, model: 'sw8', rack, u: RACK.units, hasPw: true, up: false };
      cable('pwr', sw, 0, 'pdu:' + rack, 0); cable('net', sw, 0, 'router', r);
    }
  });
  const ids: string[] = [], port: Record<string, number> = {};
  const add = (i: number, name: string, svc: CustSvc | 'backup', customer: boolean) => {
    const rack = racks[i % racks.length], n = (port[rack] = (port[rack] ?? 0) + 1), id = 's' + s.nid++, v = make(id, 'case1u', rack, 1 + n * 3);
    Object.assign(v, { name, mb: 'mb_a1', cpus: ['cpu_v4'], ram: ['ram4_8'], disks: [{ p: 'hdd2', h: 0 }, { p: 'hdd2', h: 0 }], psu: 'psu300', nic: 'nic1', raid: 'raid1', os: 'linux', svc, pw: 'on', okOnce: true, hasPw: true });
    s.servers[id] = v;
    cable('pwr', id, 0, 'pdu:' + rack, n); cable('net', id, 0, swOf(s, rack)!.id, n);
    if (customer) {
      const cid = 'c' + id;
      s.contracts[cid] = { id: cid, cust: def.name, req: { svc: svc as CustSvc, cores: 2, ram: 4, tol: 1 }, sla: 0.9, pay: 1, days: 999, traffic: 5, tier: 1, start: s.time, end: 1e12, server: id, server2: null, grace: 1e12, D: 0, breach: false, earned: 0, ddos: 1, up: true };
      v.contracts.push(cid);
    }
    return id;
  };
  const LABEL: Record<string, string> = { web: 'WEB', mail: 'MAIL', db: 'DATA', storage: 'FILES', game: 'PLAY' };
  for (let i = 0; i < size.s; i++) { const svc = svcs[i % svcs.length], no = (used[svc] = (used[svc] ?? 0) + 1); ids.push(add(i, LABEL[svc] + '-' + no, svc, true)); }
  // Whoever has to get data back needs a backup to get it from.
  if (def.faults.includes('enc')) add(size.s, 'BACKUP', 'backup', false);
  const freeSrv = [...ids], freeRack = [...racks], put: CallFault[] = [];
  const draw = (list: string[]) => list.splice(Math.floor(d() * list.length), 1)[0];
  // Rack and room first: a server that stands in a dark rack is dark in any case.
  for (const [k, at] of def.faults.map((k, i) => [k, def.at?.[i]] as const).sort((a, b) => Number(FAULT[a[0]].on === 'srv') - Number(FAULT[b[0]].on === 'srv'))) {
    const f = FAULT[k], t = f.on === 'room' ? 'closet' : at !== undefined ? (f.on === 'rack' ? racks : ids)[at] : f.on === 'rack' ? draw(freeRack.length ? freeRack : [...racks]) : draw(freeSrv);
    if (!t) continue;
    if (k === 'hog') {
      // Somebody's private machine full of graphics cards hangs on the same power strip.
      const n = (port[t] = (port[t] ?? 0) + 1), id = 's' + s.nid++, v = make(id, 'case4g', t, 14);
      Object.assign(v, { name: 'PRIVAT', mb: 'mb_g8', cpus: ['cpu_a16'], ram: ['ram5_32'], disks: [{ p: 'hdd2', h: 0 }, { p: 'hdd2', h: 0 }], psu: 'psu6500r', gpus: ['gpu80', 'gpu80', 'gpu80', 'gpu80'], gpuH: [0, 0, 0, 0], raid: 'raid1', os: 'linux', okOnce: true });
      s.servers[id] = v;
      cable('pwr', id, 0, 'pdu:' + t, n);
    }
    f.set(s, t);
    for (const p of f.parts ?? []) s.inv[p] = (s.inv[p] ?? 0) + 1;
    put.push({ k, t });
  }
  const par = 35 + size.s * 5 + def.faults.reduce((a, k) => a + FAULT[k].par, 0);
  s.call = { id: def.id, seed: def.seed, lvl: def.lvl, theme: def.theme, name: def.name, faults: put, n: ids.length, start: null, par: Math.round(par / 5) * 5, hints: 0, hint: null, held: 0, done: false, stars: 0, time: 0 };
}

/** The faults that are repaired. */
export const callFixed = (s: SimState): boolean[] => (s.call?.faults ?? []).map((f) => FAULT[f.k].ok(s, f.t));
/** The services of the customer: which run well right now. */
export const callServices = (s: SimState) => Object.values(s.contracts).map((c) => ({ id: c.id, svc: c.req.svc, up: c.up && (s.servers[c.server ?? '']?.q ?? 0) >= 0.9 }));
/** Time on site so far, with what the tips cost. */
export const callTime = (s: SimState) => { const c = s.call; return !c || c.start === null ? 0 : (c.done ? c.time : s.time - c.start + c.hints * CALL_HINT * c.par); };
export const callStars = (time: number, par: number) => (time <= par ? 3 : time <= par * CALL_TWO ? 2 : 1);
/** Which fault a tip talks about: the first that is still there, with what darkens a whole rack before single servers. */
export function callTip(s: SimState): number {
  const ok = callFixed(s), i = (s.call?.faults ?? []).findIndex((_, k) => !ok[k]);
  return i;
}
/** On a call right now? */
export const callOn = (s: SimState) => !!s.call;

/** A saved call that makes sense. */
export const callValid = (c: CallState | null | undefined) => c === null || (!!c && typeof c === 'object' && Array.isArray(c.faults) && c.faults.every((f) => !!FAULT[f.k]) && ([...CALL_THEMES, 'gym'] as string[]).includes(c.theme) && Number.isFinite(c.par) && Number.isFinite(c.lvl));

// ------------------------------------------------------------------ the phone in a normal game

/** The first call after a day, then one about every two days; it waits half a day for an answer. */
export const RING_FIRST = C.DAY, RING_GAP = 1.6 * C.DAY, RING_SPREAD = 0.8 * C.DAY, RING_TTL = 360, RING_STAGE = 4;
export const newRing = () => ({ ask: true, next: 0, cur: null, n: 0, stars: 0 });
/** Not in the tutorial, sandbox, scenarios and quick rounds, and only once the everyday things are familiar. */
export const ringOpen = (s: SimState) => !s.sandbox && !s.scenario && s.mode !== 'tutorial' && !(s.puzzle && !s.puzzle.done) && (s.mode === 'career' ? s.stage >= RING_STAGE : calmOpen(s, 'events'));
/** Calls grow harder with the ones that went well. */
export const ringLevel = (s: SimState) => Math.max(1, Math.min(CALL_LEVELS, 1 + Math.floor(s.ring.n / 2)));
/** What a call pays: money by level and stars, at least enough for a good server, and reputation. */
export const ringPay = (s: SimState, lvl: number, stars: number) => (stars ? Math.round((Math.max(1000 + 600 * lvl, s.rate * (0.8 + 0.3 * lvl)) * [0, 0.5, 0.8, 1.2][stars]) / 100) * 100 : 0);
export const ringRep = (stars: number) => [0, 0.5, 1, 2][stars] ?? 0;
/** A new call: who rings follows from its number. */
export const newRingCall = (s: SimState) => ({ seed: 1000 + Math.floor(rnd(s) * 1e6), lvl: ringLevel(s), until: s.time + RING_TTL });
