// Building on a shared data center: a sandbox game with its rooms, racks, servers, switches and cabling, ready to
// change and to share again as a remix. Customers, money, awards, robots and megaprojects stay with the original.
// What the showcase does not say, or what does not fit (power strips, cooling, network ports), is sized so that the
// copy runs: a remix should start working, not with a room full of alarms.
import { BATTERY_LEVELS, C, COOL_LEVELS, FIBER_LEVELS, LIQUID_LEVELS, PART_LIST, PDU_LEVELS, SOLAR_LEVELS, UPLINK_LEVELS, UPS_LEVELS, partOf } from './catalog';
import { gpuSlots, postCheck, raidInfo, serverDraw, specs } from './build';
import { fromShowcase } from './showcase';
import { REACTOR_LEVELS } from './moon';
import { newGame } from './sim';
import { FURN_BY_ID, furnBad } from './furn';
import { RACK, REMOTE, ROOM, fiberDev, fiberSite, rackSite, unitsOf } from './world';
import type { CasePart, CpuPart, GpuPart, MbPart, NicPart, PsuPart, RaidLevel, RamPart, Server, SimState, SiteId, SwitchPart } from './types';

/** A Toki creation id as the remix remembers it (anything else is left out). */
const CREATION_ID = /^[A-Za-z0-9_-]{1,64}$/;

const byPrice = <T extends { price: number }>(a: T, b: T) => a.price - b.price;
const partsOf = <T>(kind: string) => PART_LIST.filter((p) => p.kind === kind) as unknown as T[];

/**
 * A standard build for a server of which only case, disks and card count are known (showcases before 8.1): the
 * cheapest board that takes the cards and disks, its cheapest processor and memory, a network card and a power supply
 * that carries it all; RAID and Linux are set up, the service is left to the player.
 */
export function standardBuild(sv: Server): boolean {
  const cs = partOf(sv.case, 'case') as CasePart | undefined;
  if (!cs) return false;
  // Cards that no board fits into this case are left out.
  const boards = partsOf<MbPart>('mb').filter((mb) => mb.minU <= cs.u).sort(byPrice);
  const nGpu = Math.min(sv.gpus.length, Math.max(0, ...boards.map((mb) => Math.min(mb.gpuSlots ?? 0, cs.gpuMax ?? cs.u))));
  const nvme = sv.disks.length > 0 && partOf(sv.disks[0].p, 'disk')?.dtype === 'nvme';
  const cpus = partsOf<CpuPart>('cpu').sort(byPrice), rams = partsOf<RamPart>('ram').sort(byPrice);
  const nic = partsOf<NicPart>('nic').sort(byPrice)[0], psus = partsOf<PsuPart>('psu').sort((a, b) => a.cap - b.cap || a.price - b.price);
  const gpu = partOf('gpu16', 'gpu') ?? partsOf<GpuPart>('gpu').sort(byPrice)[0];
  for (const mb of boards) {
    if (Math.min(mb.gpuSlots ?? 0, cs.gpuMax ?? cs.u) < nGpu) continue;
    const cpu = cpus.find((c) => c.socket === mb.socket), ram = rams.find((r) => r.ramType === mb.ramType);
    if (!cpu || !ram || !nic) continue;
    sv.mb = mb.id; sv.cpus = [cpu.id]; sv.ram = Array(Math.min(2, mb.ramSlots)).fill(ram.id); sv.nic = nic.id;
    if (nvme) sv.disks = sv.disks.slice(0, mb.nvmeSlots);
    sv.gpus = Array(nGpu).fill(gpu.id); sv.gpuH = sv.gpus.map(() => 0 as const);
    const peak = specs(sv).peak;
    sv.psu = psus.find((p) => p.cap >= peak)?.id ?? null;
    const sizes = sv.disks.map((d) => partOf(d.p, 'disk')?.tb ?? 0);
    const order: RaidLevel[] = sizes.length === 1 ? ['single'] : sizes.length === 2 ? ['raid1'] : ['raid10', 'raid5', 'raid0'];
    sv.raid = sizes.length ? order.find((l) => raidInfo(l, sizes).valid) ?? null : null;
    sv.os = sv.raid ? 'linux' : null;
    sv.svc = null;
    if (!postCheck(sv).errors.length && sv.gpus.length <= gpuSlots(sv)) return true;
  }
  sv.mb = null; sv.cpus = []; sv.ram = []; sv.nic = null; sv.psu = null; sv.raid = null; sv.os = null;
  return false;
}

/** The switch models from small to large: a full switch is swapped for the next one with more ports. */
const SWITCHES = partsOf<SwitchPart>('switch').sort((a, b) => a.ports - b.ports || a.mbps - b.mbps || a.price - b.price);

/**
 * A new sandbox game built after a showcase (text or parsed), or null when it is none. `from`: the id of the shared
 * data center, kept for sharing the remix.
 */
export function remixGame(raw: unknown, o: { seed?: number; from?: string | null } = {}): SimState | null {
  const got = fromShowcase(raw);
  if (!got) return null;
  const v = got.s;
  const s = newGame({ mode: 'endless', sandbox: true, seed: o.seed });
  s.servers = {}; s.switches = {}; s.cables = {}; s.racks = {};
  if (typeof o.from === 'string' && CREATION_ID.test(o.from)) s.remixOf = o.from;
  s.company = { ...s.company, color: v.company.color, logo: v.company.logo, deco: v.company.deco };
  const nid = (p: string) => p + s.nid++;

  // Rooms with their cooling; remote sites come with their fiber line.
  for (const r of Object.values(v.rooms)) {
    if (!r.owned || !s.rooms[r.id]) continue;
    const room = s.rooms[r.id], def = ROOM[r.id];
    room.owned = true; room.temp = C.T_AMBIENT; room.cool = Math.min(def.maxCool, r.cool);
    if (def.campus) room.cool = Math.max(room.cool, C.CAMPUS_COOL);
    if (def.site !== 'hq') s.infra.fiber = Math.max(1, s.infra.fiber);
    // A copied moon base comes with everything it needs to run through the night.
    if (def.moon) { s.moon.reactor = REACTOR_LEVELS.length - 1; s.moon.shield = true; s.power.mond.solar = SOLAR_LEVELS.length - 1; s.power.mond.battery = BATTERY_LEVELS.length - 1; s.power.mond.bat = BATTERY_LEVELS[s.power.mond.battery].kwh; }
  }
  s.infra.uplink = Math.max(s.infra.uplink, v.infra.uplink);
  s.infra.fiber = Math.max(s.infra.fiber, v.infra.fiber);
  for (const site of Object.keys(s.power) as SiteId[]) {
    const ups = v.power[site]?.ups ?? 0;
    s.power[site].ups = ups; s.power[site].upsWm = UPS_LEVELS[ups]?.wm ?? 0;
  }
  for (const r of Object.values(v.racks)) s.racks[r.id] = { ...r, trip: false, ov: 0, load: 0 };

  // Devices under new ids, in the order of their racks and units.
  const swOf = new Map<string, string>(), swByRack = new Map<string, string>();
  for (const w of Object.values(v.switches)) {
    const id = nid('w');
    s.switches[id] = { id, model: w.model, rack: w.rack, u: w.u, hasPw: false, up: false };
    swOf.set(w.id, id); swByRack.set(w.rack, id);
  }
  const want = new Map<string, boolean>();
  const at = (x: Server) => x.loc as { rack: string; u: number };
  const servers = Object.values(v.servers).sort((a, b) => at(a).rack.localeCompare(at(b).rack) || at(a).u - at(b).u);
  for (const src of servers) {
    const id = nid('s');
    const sv: Server = { ...src, id, disks: src.disks.map((d) => ({ ...d })), gpus: [...src.gpus], gpuH: src.gpus.map(() => 0 as const), cpus: [...src.cpus], ram: [...src.ram], contracts: [], post: [], warn: [], job: null, pw: 'off', online: false, hasPw: false, q: 0, draw: 0, t: 0, okOnce: false, temp: C.T_AMBIENT };
    const ok = sv.mb ? !postCheck(sv).errors.length : standardBuild(sv);
    s.servers[id] = sv;
    want.set(id, ok && src.pw === 'on');
  }

  // Power: every device to the strip of its rack; a strip that is too small for them is the next larger one.
  const draw = (sv: Server) => serverDraw({ ...sv, pw: 'on' }, 1);
  const rackW: Record<string, number> = {};
  for (const r of Object.values(s.racks)) {
    const sws = Object.values(s.switches).filter((w) => w.rack === r.id);
    const svs = Object.values(s.servers).filter((sv) => sv.loc.t === 'rack' && sv.loc.rack === r.id);
    const peak = sws.reduce((a, w) => a + (partOf(w.model, 'switch')?.watts ?? 0), 0) + svs.reduce((a, sv) => a + (want.get(sv.id) ? draw(sv) : 0), 0);
    let lvl = r.pdu;
    while (lvl < PDU_LEVELS.length - 1 && (PDU_LEVELS[lvl].outlets < sws.length + svs.length || PDU_LEVELS[lvl].cap < peak * 1.1)) lvl++;
    r.pdu = lvl;
    let outlet = 0, w = 0;
    for (const dev of [...sws.map((x) => x.id), ...svs.map((x) => x.id)]) {
      if (outlet >= PDU_LEVELS[lvl].outlets) { want.set(dev, false); continue; }
      const sv = s.servers[dev];
      const add = sv ? (want.get(dev) ? draw(sv) : 0) : partOf(s.switches[dev].model, 'switch')?.watts ?? 0;
      if (sv && w + add > PDU_LEVELS[lvl].cap) want.set(dev, false);
      else w += add;
      const c = nid('c');
      s.cables[c] = { id: c, k: 'pwr', a: { d: dev, p: 0 }, b: { d: 'pdu:' + r.id, p: outlet++ }, hold: null };
    }
    rackW[r.id] = w;
  }

  // Network ports: a full switch becomes a larger model, a full router or fiber end a higher level.
  const used = new Map<string, number>();
  const cap = (dev: string) => (dev === 'router' ? UPLINK_LEVELS[s.infra.uplink].ports : fiberSite(dev) ? FIBER_LEVELS[s.infra.fiber]?.ports ?? 0 : partOf(s.switches[dev]?.model, 'switch')?.ports ?? 0);
  const grow = (dev: string): boolean => {
    if (dev === 'router') { if (s.infra.uplink >= UPLINK_LEVELS.length - 1) return false; s.infra.uplink++; return true; }
    if (fiberSite(dev)) { if (s.infra.fiber >= FIBER_LEVELS.length - 1) return false; s.infra.fiber++; return true; }
    const w = s.switches[dev], next = w && SWITCHES.find((m) => m.ports > cap(dev) && m.mbps >= (partOf(w.model, 'switch')?.mbps ?? 0));
    if (!next) return false;
    w.model = next.id;
    return true;
  };
  const port = (dev: string): number => {
    const p = used.get(dev) ?? 0;
    while (p >= cap(dev)) if (!grow(dev)) return -1;
    used.set(dev, p + 1);
    return p;
  };
  const siteOfDev = (dev: string): SiteId | null => (dev === 'router' ? 'hq' : fiberSite(dev) ?? (s.switches[dev] ? rackSite(s.switches[dev].rack) : null));
  const linked = new Set<string>();
  const link = (a: string, b: string): boolean => {
    const key = a < b ? a + '|' + b : b + '|' + a;
    if (a === b || linked.has(key) || siteOfDev(a) !== siteOfDev(b)) return false;
    const pa = port(a);
    if (pa < 0) return false;
    const pb = port(b);
    if (pb < 0) { used.set(a, pa); return false; }
    const c = nid('c');
    s.cables[c] = { id: c, k: 'net', a: { d: a, p: pa }, b: { d: b, p: pb }, hold: null };
    linked.add(key);
    return true;
  };
  // The lines between racks of the original.
  const mapEnd = (d: string) => (d === 'router' || fiberSite(d) ? d : swOf.get(d) ?? null);
  for (const c of Object.values(v.cables)) {
    if (c.k !== 'net' || !c.b || v.servers[c.a.d] || v.servers[c.b.d]) continue;
    const a = mapEnd(c.a.d), b = mapEnd(c.b.d);
    if (a && b) link(a, b);
  }
  // A rack with servers but without a switch gets one in a free unit.
  for (const r of Object.values(s.racks)) {
    if (swByRack.has(r.id)) continue;
    const svs = Object.values(s.servers).filter((sv) => sv.loc.t === 'rack' && sv.loc.rack === r.id);
    if (!svs.some((sv) => sv.nic)) continue;
    const occ = Array(RACK.units + 2).fill(false);
    for (const sv of svs) if (sv.loc.t === 'rack') for (let i = 0; i < unitsOf(sv.case); i++) occ[sv.loc.u + i] = true;
    let u = RACK.units;
    while (u >= 1 && occ[u]) u--;
    if (u < 1) continue;
    const id = nid('w');
    s.switches[id] = { id, model: SWITCHES[0].id, rack: r.id, u, hasPw: false, up: false };
    swByRack.set(r.id, id);
    const pdu = 'pdu:' + r.id, outs = Object.values(s.cables).filter((c) => c.k === 'pwr' && c.b?.d === pdu).length;
    const w = partOf(SWITCHES[0].id, 'switch')?.watts ?? 0;
    while (r.pdu < PDU_LEVELS.length - 1 && (PDU_LEVELS[r.pdu].outlets <= outs || PDU_LEVELS[r.pdu].cap < (rackW[r.id] ?? 0) + w)) r.pdu++;
    if (outs < PDU_LEVELS[r.pdu].outlets) { const c = nid('c'); s.cables[c] = { id: c, k: 'pwr', a: { d: id, p: 0 }, b: { d: pdu, p: outs }, hold: null }; rackW[r.id] = (rackW[r.id] ?? 0) + w; }
  }
  // Servers to the switch of their rack (or of the nearest rack at the same site).
  for (const sv of Object.values(s.servers)) {
    if (sv.loc.t !== 'rack' || !sv.nic) continue;
    const rack = sv.loc.rack, site = rackSite(rack);
    const options = [swByRack.get(rack), ...Object.values(s.switches).filter((w) => rackSite(w.rack) === site).map((w) => w.id)].filter((x): x is string => !!x);
    for (const w of options) {
      const p = port(w);
      if (p < 0) continue;
      const c = nid('c');
      s.cables[c] = { id: c, k: 'net', a: { d: sv.id, p: 0 }, b: { d: w, p }, hold: null };
      break;
    }
  }
  // Every switch must reach the internet: one that does not is joined to the router or fiber end of its site, or to
  // a switch there that does.
  for (let pass = 0; pass < 3; pass++) {
    const reach = reached(s);
    for (const w of Object.values(s.switches)) {
      if (reach.has(w.id)) continue;
      const site = rackSite(w.rack), root = site === 'hq' ? 'router' : fiberDev(site);
      if (link(w.id, root)) { reach.add(w.id); continue; }
      const via = Object.values(s.switches).find((x) => x.id !== w.id && reach.has(x.id) && rackSite(x.rack) === site && link(w.id, x.id));
      if (via) reach.add(w.id);
    }
  }

  // Cooling: liquid for racks whose heat the room cannot take, then the room's cooling for the rest.
  for (const sv of Object.values(s.servers)) if (want.get(sv.id)) { sv.pw = 'on'; sv.okOnce = true; }
  for (const room of Object.values(s.rooms)) {
    const def = ROOM[room.id];
    if (!room.owned || def.water) continue;
    const racks = Object.values(s.racks).filter((r) => r.room === room.id);
    const heatOf = () => racks.reduce((a, r) => a + Math.max(0, (rackW[r.id] ?? 0) - (LIQUID_LEVELS[r.liq ?? 0]?.cap ?? 0)), 0);
    const capOf = (lvl: number) => COOL_LEVELS[lvl].cap * 0.75;
    const left = (r: (typeof racks)[number]) => (rackW[r.id] ?? 0) - LIQUID_LEVELS[r.liq ?? 0].cap;
    while (heatOf() > capOf(def.maxCool)) {
      const r = racks.filter((x) => (x.liq ?? 0) < LIQUID_LEVELS.length - 1 && left(x) > 0).sort((a, b) => left(b) - left(a))[0];
      if (!r) break;
      r.liq = (r.liq ?? 0) + 1;
    }
    const heat = heatOf();
    while (room.cool < def.maxCool && capOf(room.cool) < heat) room.cool++;
  }
  // The furniture comes along where it can really stand.
  for (const f of Object.values(v.furn)) if (!furnBad(s, f.k, f.x, f.z + (FURN_BY_ID[f.k].wall ? 0.5 : 0))) { const id = nid('u'); s.furn[id] = { ...f, id }; }
  return s;
}

/** Devices that reach the router (remote sites through their fiber line). */
function reached(s: SimState): Set<string> {
  const adj = new Map<string, string[]>();
  const add = (a: string, b: string) => { (adj.get(a) ?? adj.set(a, []).get(a)!).push(b); };
  for (const c of Object.values(s.cables)) if (c.k === 'net' && c.b) { add(c.a.d, c.b.d); add(c.b.d, c.a.d); }
  for (const site of REMOTE) if (s.infra.fiber > 0) { add('router', fiberDev(site)); add(fiberDev(site), 'router'); }
  const seen = new Set(['router']), queue = ['router'];
  while (queue.length) {
    const n = queue.shift()!;
    for (const m of adj.get(n) ?? []) if (!seen.has(m)) { seen.add(m); if (!s.servers[m]) queue.push(m); }
  }
  return seen;
}
