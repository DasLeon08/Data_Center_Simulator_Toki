// A showcase of a data center for sharing on Toki: rooms, racks, servers, cabling between racks, the company's look,
// trophies and a few numbers – not the whole save. Showcases come from other players, so reading one checks
// every value and builds a fresh state only from what is valid.
import { MEGA_BY_ID } from './mega';
import { AI_SERVICES, C, FIBER_LEVELS, OS_LIST, PDU_LEVELS, SERVICES, UPLINK_LEVELS, UPS_LEVELS, partOf } from './catalog';
import { RAID_LEVELS, gpuSlots, postCheck, raidInfo, specs, osSupports } from './build';
import { TITLES } from './career';
import { RACK, ROOM, SITE_IDS, fiberSite, rackDef, unitsOf } from './world';
import { newGame } from './sim';
import { FURN_BY_ID, FURN_MAX } from './furn';
import type { DecoKind, OsId, RaidLevel, RoomId, Server, ServiceId, SimState, SiteId } from './types';

export const SHOWCASE_V = 1;
/** Toki takes at most this many characters of data for one creation. */
export const SHOWCASE_MAX = 100_000;

export interface ShowcaseStats { srv: number; cust: number; rate: number; rep: number; day: number; mode: string; stage: number; rev: number }
export interface Showcase {
  v: number;
  co: { name: string; color: number; logo: number; deco: Record<string, string[]>; title: number };
  rooms: string[];
  ups: Record<string, number>;
  robots: number;
  awards: number[];
  mega: Record<string, number>;
  st: ShowcaseStats;
  /** Furniture (since 13.5): what, room, place, colour, switched off (0/1). */
  fu?: [string, string, number, number, number, number][];
  /** Racks: id, power strip level, liquid cooling level, GPU bridge (0/1). */
  racks: [string, number, number, number][];
  /** Servers: rack, unit, case, name, graphics cards, disks, disk part, running (0/1), and (since 8.1, left out when
   *  space runs short) the build: board, CPU, CPUs, RAM module, modules, power supply, network card, graphics card,
   *  RAID, system, service ('' for none). Older readers take only the first eight. */
  srv: [string, number, string, string, number, number, string, number, ShowcaseBuild?][];
  /** Switches: rack, unit, model. */
  sw: [string, number, string][];
  /** Network lines between racks (or a rack and the router or a fiber end). */
  links: [string, string][];
  /** Since 8.1: cooling level of each owned room, and the levels of the internet line and the fiber. */
  cool?: Record<string, number>;
  net?: [number, number];
}

export type ShowcaseBuild = [string, string, number, string, number, string, string, string, string, string, string];

const DECO: DecoKind[] = ['sign', 'plants', 'logo', 'lights'];

const buildOf = (v: Server): ShowcaseBuild =>
  [v.mb ?? '', v.cpus[0] ?? '', v.cpus.length, v.ram[0] ?? '', v.ram.length, v.psu ?? '', v.nic ?? '', v.gpus[0] ?? '', v.raid ?? '', v.os ?? '', v.svc ?? ''];

/** The rack a network device sits in, or the router or fiber end itself. */
function rackOfDev(s: SimState, dev: string): string | null {
  if (dev === 'router' || fiberSite(dev)) return dev;
  const sv = s.servers[dev];
  if (sv) return sv.loc.t === 'rack' ? sv.loc.rack : null;
  return s.switches[dev]?.rack ?? null;
}

/** The showcase of a running game. */
export function toShowcase(s: SimState): Showcase {
  const racked = Object.values(s.servers).filter((v) => v.loc.t === 'rack');
  const links = new Set<string>();
  for (const c of Object.values(s.cables)) {
    if (c.k !== 'net' || !c.b) continue;
    const a = rackOfDev(s, c.a.d), b = rackOfDev(s, c.b.d);
    if (!a || !b || a === b) continue;
    links.add(a < b ? a + '|' + b : b + '|' + a);
  }
  const contracts = Object.values(s.contracts);
  return {
    v: SHOWCASE_V,
    co: { name: s.company.name, color: s.company.color, logo: s.company.logo, deco: s.company.deco as Record<string, string[]>, title: s.company.title },
    rooms: Object.values(s.rooms).filter((r) => r.owned).map((r) => r.id),
    ups: Object.fromEntries(SITE_IDS.filter((id) => (s.power[id]?.ups ?? 0) > 0).map((id) => [id, s.power[id].ups])),
    robots: Object.keys(s.robots).length,
    awards: (s.awards ?? []).filter((a) => a.medal > 0).slice(-24).map((a) => (a.k === 'year' ? 4 : a.medal)),
    mega: Object.fromEntries(Object.entries(s.mega ?? {}).map(([id, m]) => [id, m.stage])),
    st: {
      srv: racked.length, cust: contracts.filter((c) => c.up).length, rate: Math.round(s.rate), rep: Math.round(s.rep), day: Math.floor(s.time / C.DAY) + 1,
      mode: s.mode, stage: s.stage, rev: s.revN ? Math.round((s.revSum / s.revN) * 10) : 0,
    },
    ...(Object.keys(s.furn).length ? { fu: Object.values(s.furn).map((f): [string, string, number, number, number, number] => [f.k, f.room, f.x, f.z, f.c, f.off ? 1 : 0]) } : {}),
    racks: Object.values(s.racks).map((r) => [r.id, r.pdu, r.liq ?? 0, r.cluster ? 1 : 0]),
    srv: racked.map((v) => [(v.loc as { rack: string }).rack, (v.loc as { u: number }).u, v.case, v.name.slice(0, 16), v.gpus.length, v.disks.length, v.disks[0]?.p ?? '', v.pw === 'on' ? 1 : 0, buildOf(v)]),
    sw: Object.values(s.switches).map((w) => [w.rack, w.u, w.model]),
    links: [...links].slice(0, 1500).map((x) => x.split('|') as [string, string]),
    cool: Object.fromEntries(Object.values(s.rooms).filter((r) => r.owned).map((r) => [r.id, r.cool])),
    net: [s.infra.uplink, s.infra.fiber],
  };
}

/** The showcase as text for Toki; when it is too big, first the builds of the servers go, then the cabling; null when even that is not enough. */
export function showcaseText(s: SimState): string | null {
  const sc = toShowcase(s);
  let txt = JSON.stringify(sc);
  if (txt.length > SHOWCASE_MAX) { sc.srv = sc.srv.map((e) => e.slice(0, 8) as Showcase['srv'][number]); txt = JSON.stringify(sc); }
  if (txt.length > SHOWCASE_MAX) { sc.links = []; txt = JSON.stringify(sc); }
  return txt.length > SHOWCASE_MAX ? null : txt;
}

const OS_IDS = new Set<string>(OS_LIST.map((o) => o.id));
const SVC_IDS = new Set<string>([...SERVICES, ...AI_SERVICES]);

/**
 * Puts the shared build into a server that has its case, disks and card count: only when every part exists and
 * everything fits and boots. Otherwise the server stays as it was (the caller may give it a standard build).
 */
function applyBuild(sv: Server, raw: unknown): boolean {
  const b = arr(raw, 11);
  if (b.length < 11) return false;
  const [mb, cpu, cpuN, ram, ramN, psu, nic, gpu, raid, os, svc] = b;
  const m = typeof mb === 'string' ? partOf(mb, 'mb') : undefined, cs = partOf(sv.case, 'case');
  if (!m || !cs || m.minU > cs.u) return false;
  const c = typeof cpu === 'string' ? partOf(cpu, 'cpu') : undefined, r = typeof ram === 'string' ? partOf(ram, 'ram') : undefined;
  if (!c || !r || c.socket !== m.socket || r.ramType !== m.ramType) return false;
  const nc = int(cpuN, 1, m.cpuSlots), nr = int(ramN, 1, m.ramSlots);
  if (typeof psu !== 'string' || !partOf(psu, 'psu')) return false;
  const nicOk = nic === '' || (typeof nic === 'string' && !!partOf(nic, 'nic'));
  const g = sv.gpus.length ? (typeof gpu === 'string' ? partOf(gpu, 'gpu') : undefined) : null;
  if (!nicOk || g === undefined) return false;
  const lvl = typeof raid === 'string' && (RAID_LEVELS as string[]).includes(raid) ? (raid as RaidLevel) : null;
  const sys = typeof os === 'string' && OS_IDS.has(os) ? (os as OsId) : null;
  const srv = typeof svc === 'string' && SVC_IDS.has(svc) ? (svc as ServiceId) : null;
  const before = { mb: sv.mb, cpus: sv.cpus, ram: sv.ram, psu: sv.psu, nic: sv.nic, gpus: sv.gpus, raid: sv.raid, os: sv.os, svc: sv.svc };
  sv.mb = m.id; sv.cpus = Array(nc).fill(c.id); sv.ram = Array(nr).fill(r.id); sv.psu = psu; sv.nic = nic === '' ? null : (nic as string);
  sv.gpus = g ? Array(sv.gpus.length).fill(g.id) : [];
  sv.gpuH = sv.gpus.map(() => 0 as const);
  const sp = specs(sv);
  const sizes = sv.disks.map((d) => partOf(d.p, 'disk')?.tb ?? 0);
  sv.raid = lvl && sizes.length && raidInfo(lvl, sizes).valid ? lvl : null;
  sv.os = sv.raid ? sys : null;
  sv.svc = sv.os && srv && osSupports(sv.os, srv) ? srv : null;
  if (sp.bayUsed > sp.bays || sp.nvmeUsed > m.nvmeSlots || sv.gpus.length > gpuSlots(sv) || postCheck(sv).errors.length) {
    Object.assign(sv, before, { gpuH: [] });
    return false;
  }
  return true;
}

/** Only keys an object has itself: a showcase must not reach anything through prototypes («toString», «__proto__»). */
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const RACK_ID = /^[A-Za-z0-9]{1,16}:\d{1,3}$/;
const int = (x: unknown, lo: number, hi: number, dflt = lo) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : dflt);
const str = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, max) : '');
const arr = (x: unknown, max: number): unknown[] => (Array.isArray(x) ? x.slice(0, max) : []);
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});

/**
 * Builds a state to look at from a showcase (text or parsed). Everything unknown or out of range is left out;
 * the answer is null when it is not a showcase at all.
 */
export function fromShowcase(raw: unknown): { s: SimState; st: ShowcaseStats } | null {
  let d: Record<string, unknown>;
  try { d = obj(typeof raw === 'string' ? JSON.parse(raw) : raw); } catch { return null; }
  if (d.v !== SHOWCASE_V) return null;
  const s = newGame({ mode: 'endless', diff: 0, capital: 0, seed: 1 });
  s.switches = {}; s.cables = {}; s.racks = {}; s.items = {}; s.players = {}; s.servers = {}; s.offers = {}; s.robots = {};
  s.events = []; s.incidents = {};
  for (const r of Object.values(s.rooms)) r.owned = false;
  for (const id of arr(d.rooms, 40)) if (typeof id === 'string' && own(s.rooms, id) && own(ROOM, id)) s.rooms[id].owned = true;
  s.rooms.closet.owned = true;
  const cool = obj(d.cool);
  for (const r of Object.values(s.rooms)) if (r.owned && own(cool, r.id)) r.cool = int(cool[r.id], 0, ROOM[r.id].maxCool, 0);
  const net = arr(d.net, 2);
  s.infra.uplink = int(net[0], 0, UPLINK_LEVELS.length - 1, 0);
  s.infra.fiber = int(net[1], 0, FIBER_LEVELS.length - 1, 0);
  const ups = obj(d.ups);
  for (const site of SITE_IDS) if (s.power[site]) s.power[site].ups = own(ups, site) ? int(ups[site], 0, UPS_LEVELS.length - 1, 0) : 0;
  const co = obj(d.co), deco = obj(co.deco);
  s.company = {
    name: str(co.name, 24), color: int(co.color, 0, C.CO_COLORS - 1), logo: int(co.logo, 0, C.CO_LOGOS - 1), title: int(co.title, 0, TITLES.length - 1),
    deco: Object.fromEntries(Object.entries(deco).filter(([room]) => own(ROOM, room)).slice(0, 40)
      .map(([room, list]) => [room, arr(list, 4).filter((k): k is DecoKind => DECO.includes(k as DecoKind))])),
  };
  if (int(d.robots, 0, 99) > 0) s.research.done = ['robots'];
  s.awards = arr(d.awards, 24).map((m, i) => { const n = int(m, 1, 4); return { t: i, k: n === 4 ? 'year' as const : 'season' as const, medal: n === 4 ? 3 : n, score: 0 }; });
  const mega = obj(d.mega);
  s.mega = Object.fromEntries(Object.entries(mega).filter(([id]) => own(MEGA_BY_ID, id)).map(([id, n]) => [id, { stage: int(n, 0, 3), until: null }]));
  // Furniture inside owned rooms only.
  for (const [i, raw] of arr(d.fu, FURN_MAX).entries()) {
    const [k, room, x, z, c, off] = arr(raw, 6);
    if (typeof k !== 'string' || !own(FURN_BY_ID, k) || typeof room !== 'string' || !own(ROOM, room) || !s.rooms[room as RoomId]?.owned || typeof x !== 'number' || typeof z !== 'number' || !Number.isFinite(x) || !Number.isFinite(z)) continue;
    const r = ROOM[room], f = FURN_BY_ID[k];
    s.furn['u' + i] = { id: 'u' + i, k, room: r.id, x: Math.max(r.x0 + f.hx, Math.min(r.x1 - f.hx, x)), z: f.wall ? r.z0 : Math.max(r.z0 + f.hz, Math.min(r.z1 - f.hz, z)), c: int(c, 0, (f.cols ?? 1) - 1), ...(int(off, 0, 1) ? { off: true } : {}) };
  }
  // Racks only on free places of owned rooms.
  for (const r of arr(d.racks, 400)) {
    const [id, pdu, liq, cl] = arr(r, 4);
    if (typeof id !== 'string' || !RACK_ID.test(id) || own(s.racks, id) || !own(ROOM, id.split(':')[0])) continue;
    const def = rackDef(id);
    if (!def || !s.rooms[def.room]?.owned) continue;
    s.racks[id] = { id, room: def.room, slot: def.slot, pdu: int(pdu, 0, PDU_LEVELS.length - 1), liq: int(liq, 0, 3), cluster: int(cl, 0, 1) === 1, trip: false, ov: 0, load: 0 };
  }
  // Every unit of a rack can hold one device.
  const used = new Map<string, boolean[]>();
  const fits = (rack: string, u: number, n: number) => {
    const occ = used.get(rack) ?? Array(RACK.units + 2).fill(false);
    if (u < 1 || u + n - 1 > RACK.units) return false;
    for (let i = u; i < u + n; i++) if (occ[i]) return false;
    for (let i = u; i < u + n; i++) occ[i] = true;
    used.set(rack, occ);
    return true;
  };
  let n = 0;
  const switchOf = new Map<string, string>();
  for (const w of arr(d.sw, 400)) {
    const [rack, u, model] = arr(w, 3);
    if (typeof rack !== 'string' || !own(s.racks, rack) || typeof model !== 'string' || !partOf(model, 'switch') || switchOf.has(rack)) continue;
    const uu = int(u, 1, RACK.units);
    if (!fits(rack, uu, 1)) continue;
    const id = 'w' + n++;
    s.switches[id] = { id, model, rack, u: uu, hasPw: true, up: true };
    switchOf.set(rack, id);
  }
  const cable = (k: 'pwr' | 'net', a: string, b: string, p: number) => { const id = 'c' + n++; s.cables[id] = { id, k, a: { d: a, p: 0 }, b: { d: b, p }, hold: null }; };
  const ports = new Map<string, number>();
  for (const e of arr(d.srv, 3000)) {
    const [rack, u, cs, name, gpus, disks, disk, on, build] = arr(e, 9);
    if (typeof rack !== 'string' || !own(s.racks, rack) || typeof cs !== 'string' || !partOf(cs, 'case')) continue;
    const units = unitsOf(cs), uu = int(u, 1, RACK.units);
    if (!fits(rack, uu, units)) continue;
    const id = 's' + n++, nd = int(disks, 0, partOf(cs, 'case')!.bays), dp = typeof disk === 'string' && partOf(disk, 'disk') ? disk : 'hdd2', run = int(on, 0, 1) === 1;
    const sv: Server = {
      id, name: str(name, 16) || id, loc: { t: 'rack', rack, u: uu }, case: cs, mb: null, cpus: [], ram: [], disks: Array.from({ length: nd }, () => ({ p: dp, h: 0 })),
      psu: null, nic: null, gpus: Array(int(gpus, 0, 8)).fill('gpu16'), gpuH: [], inst: null, psuBad: 0, psuWarn: false, fanBad: false, fanWarn: false,
      pw: run ? 'on' : 'off', t: 0, post: [], warn: [], okOnce: true, raid: null, lost: false, os: null, svc: null, job: null, contracts: [],
      thr: false, dirty: false, hasPw: true, online: run, q: run ? 1 : 0, draw: 0, temp: 24, nf: 1,
    };
    applyBuild(sv, build);
    s.servers[id] = sv;
    cable('pwr', id, 'pdu:' + rack, 0);
    const sw = switchOf.get(rack);
    if (sw) { const p = ports.get(sw) ?? 0; ports.set(sw, p + 1); cable('net', id, sw, p); }
  }
  // Lines between racks: between their switches, or to the router or a fiber end.
  const end = (x: unknown): string | null => (x === 'router' ? 'router' : typeof x === 'string' && fiberSite(x) ? x : typeof x === 'string' ? switchOf.get(x) ?? null : null);
  for (const l of arr(d.links, 1500)) {
    const [a, b] = arr(l, 2), ea = end(a), eb = end(b);
    if (ea && eb && ea !== eb) cable('net', ea, eb, 0);
  }
  const st = obj(d.st);
  return {
    s,
    st: {
      srv: int(st.srv, 0, 1e5), cust: int(st.cust, 0, 1e5), rate: int(st.rate, 0, 1e9), rep: int(st.rep, 0, 100), day: int(st.day, 1, 1e5),
      mode: st.mode === 'career' ? 'career' : 'endless', stage: int(st.stage, 1, 17), rev: int(st.rev, 0, 50),
    },
  };
}

/** Where a visitor starts: inside the first room of the headquarters, near its door. */
export const VISIT_START = { x: 3.5, z: 3.6 };
export const isSiteOwned = (s: SimState, site: SiteId) => Object.values(s.rooms).some((r) => r.owned && ROOM[r.id]?.site === site);
