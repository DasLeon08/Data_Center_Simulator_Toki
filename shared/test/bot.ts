// A simple automatic player for balancing tests. It plays through commands only, like a client would:
// it accepts offers, orders the reference build, assembles, racks, cables and configures servers,
// repairs what breaks and expands when it runs out of space. It is competent but not clever.
import {
  C, COOL_LEVELS, SCENARIO_BY_ID, FIX, PARTS, PDU_LEVELS, RACK, RESEARCH, ROOM, ROOMS, STAGES, LAST_STAGE, UPLINK_LEVELS, UPS_LEVELS,
  AI_MAX, BATTERY_LEVELS, HYDRO_LEVELS, SOLAR_LEVELS, WIND_LEVELS, aiVersion, fiberDev, roomUnlocked, siteOwned,
  goalProgress, maxLoan, osSupports, partOf, postCheck, rackDef, referenceBuild, specs, unitsOf, unmet, unmetShared,
  type Cmd, type Contract, type RefBuild, type Server, type Sim, type SimState,
} from '../src/index';

/** The bot plays the headquarters only: the second site is optional and would change the measured pacing. */
const HQ_ROOMS = ROOMS.filter((d) => d.site === 'hq');

interface Plan { contract: string; build: RefBuild; server: string | null; ordered: boolean; shared?: boolean }

/**
 * Extra skills, off by default so the measured career pacing stays comparable; the scenario runs switch them on.
 * `gpus`: takes GPU cloud offers. `green`: buys solar, batteries and power plants. `sites`: runs servers at this many
 * sites (headquarters included). `ai`: trains the own AI up to `aiVer` and then serves its users. `share`: puts several
 * mail customers on one mail server, as a player would (a mail customer pays for a quarter of a machine).
 */
export interface BotOpts { gpus?: boolean; green?: boolean; sites?: number; ai?: boolean; aiVer?: number; share?: boolean }

/** A server the bot builds for itself (no contract): for a far site or for the own AI. */
interface OwnBuild { why: 'site' | 'ai'; site: string; build: RefBuild; server: string | null; ordered: boolean }

export class Bot {
  plans = new Map<string, Plan>();
  /** Spare parts already on order, so they are not ordered twice. */
  private spareOrdered = new Map<string, number>();
  refused: Record<string, number> = {};
  /** Offers are only accepted while fewer than this many contracts wait for a server. */
  pipeline = 2;
  /** The bot works at the pace of a person: every action keeps it busy for some game minutes. */
  private freeAt = 0;
  /** Game minutes (= real seconds) a practised player needs to assemble, rack, cable and start one server. */
  buildMinutes = 150;
  /** Servers switched off to get through a power cut on the battery. */
  private shed = new Set<string>();

  /** Servers the bot builds for itself. */
  private own: OwnBuild[] = [];

  constructor(readonly sim: Sim, readonly pid = 'p1', readonly opts: BotOpts = {}) {}

  get s(): SimState { return this.sim.s; }

  private cmd(c: Cmd): boolean {
    const ok = this.sim.apply(this.pid, c);
    if (!ok) this.refused[c.c] = (this.refused[c.c] ?? 0) + 1;
    return ok;
  }
  private go(p: { x: number; z: number } | null) {
    if (p) this.sim.apply(this.pid, { c: 'move', x: p.x, z: p.z, yaw: 0, pitch: 0 });
  }
  private goRack(rack: string) { const d = rackDef(rack); if (d) this.go({ x: d.x, z: d.z + (d.dir === 0 ? 1 : -1) }); }
  private hands() { return this.s.players[this.pid].hold; }

  private busy(minutes: number) { this.freeAt = Math.max(this.freeAt, this.s.time) + minutes; }

  /** One round of decisions. Call every few game minutes. */
  tick() {
    const s = this.s;
    const held = this.hands();
    if (held) {
      // A cable that could not be plugged in anywhere goes back, so the bot does not stand frozen with it in hand
      // (and miss a cooling failure next door, as it did in a 40-day run).
      if (held.k !== 'cable') return;
      this.sim.apply(this.pid, { c: 'cableCancel' });
    }
    // Emergencies interrupt whatever the bot is doing.
    this.battery();
    this.repairs();
    this.maintain();
    if (s.time < this.freeAt) return;
    this.unpack();
    if (this.opts.sites) this.farSites();
    // Green power before new customers: a plant bought at the start pays off over the whole game.
    if (this.opts.green) this.greenPower();
    this.expand();
    this.serveContracts();
    this.acceptOffers();
    if (this.opts.ai) this.ownAi();
    this.buildOwn();
    this.research();
    if (s.money < 0 && s.loan < maxLoan(s)) this.cmd({ c: 'loan', a: 'take', n: Math.min(2000, maxLoan(s) - s.loan) });
    if (s.loan > 0 && s.money > 6000 + s.loan * 2) this.cmd({ c: 'loan', a: 'repay', n: Math.ceil(s.loan) });
  }

  // ------------------------------------------------------------------ faults

  private spare(part: string): boolean {
    const s = this.s;
    if ((s.inv[part] ?? 0) > 0) { this.spareOrdered.delete(part); return true; }
    const since = this.spareOrdered.get(part);
    if (since === undefined || s.time - since > 120) {
      if (this.cmd({ c: 'order', parts: { [part]: 1 }, express: true })) this.spareOrdered.set(part, s.time);
    }
    return false;
  }
  private swapIn(part: string, sv: Server) {
    this.busy(6);
    this.go(FIX.bench);
    if (!this.cmd({ c: 'take', part })) return;
    this.go(this.posOf(sv));
    if (!this.cmd({ c: 'swap', server: sv.id })) { this.go(FIX.bench); this.cmd({ c: 'unpack' }); }
  }
  private posOf(sv: Server) {
    if (sv.loc.t === 'rack') { const d = rackDef(sv.loc.rack)!; return { x: d.x, z: d.z }; }
    return FIX.bench;
  }

  private repairs() {
    const s = this.s;
    for (const sv of Object.values(s.servers)) {
      if (sv.loc.t !== 'rack') continue;
      // A failed disk is replaced at once; one that only warns is replaced when the array can take it (or is gone anyway).
      const safe = sv.lost || !sv.raid || (specs(sv).tol > 0 && !sv.disks.some((d) => d.h === 3 || d.h === 2));
      const bad = sv.disks.find((d) => d.h === 2) ?? (safe ? sv.disks.find((d) => d.h === 1) : undefined);
      if (bad && this.spare(bad.p)) this.swapIn(bad.p, sv);
      if ((sv.psuBad > 0 || sv.psuWarn) && sv.psu && this.spare(sv.psu)) this.swapIn(sv.psu, sv);
      if ((sv.fanBad || sv.fanWarn) && this.spare('fan')) this.swapIn('fan', sv);
      // A server that went down (heat, power cut, lost array) is started again.
      if (sv.pw === 'off' && sv.contracts.length && sv.hasPw && !this.shed.has(sv.id)) { this.go(this.posOf(sv)); this.cmd({ c: 'power', server: sv.id, on: true }); }
      if (sv.lost && sv.pw === 'on' && !sv.job && sv.disks.every((d) => d.h === 0)) { this.go(this.posOf(sv)); this.cmd({ c: 'setRaid', server: sv.id, level: sv.raid ?? 'raid1' }); }
    }
    for (const r of Object.values(s.rooms)) if (r.owned && (r.coolBad === 1 || r.coolBad === 2) && s.money > C.REPAIR_COST) this.cmd({ c: 'repair', room: r.id });
    for (const r of Object.values(s.racks)) if (r.trip) this.cmd({ c: 'breaker', rack: r.id });
    if (Object.values(s.incidents).some((i) => i.k === 'ddos' && i.ph === 1 && !i.scrub) && !s.infra.ddosSub && s.money > C.SCRUB_PRICE * 2) this.cmd({ c: 'ddos', a: 'scrub' });
    // Ransomware: lock the accounts while it is announced; an encrypted server is restored or set up anew.
    for (const i of Object.values(s.incidents)) if (i.k === 'ransom' && i.ph === 0) this.cmd({ c: 'secure', server: i.target });
    for (const sv of Object.values(s.servers)) if (sv.enc && !this.cmd({ c: 'restore', server: sv.id, how: 'backup' })) this.cmd({ c: 'restore', server: sv.id, how: 'wipe' });
  }

  /** Power cut ahead and the battery too small: the least important servers are shut down until it fits. */
  private battery() {
    const s = this.s;
    const cut = Object.values(s.incidents).some((i) => i.k === 'outage');
    if (!cut) {
      if (this.shed.size && s.power.hq.grid) this.shed.clear();
      return;
    }
    // The battery has to carry the load, and it has to last until the power is back.
    const inc = Object.values(s.incidents).find((i) => i.k === 'outage')!;
    const minutes = (inc.until - Math.max(s.time, inc.at)) * 1.15 + 5;
    const fits = (load: number) => load <= UPS_LEVELS[s.power.hq.ups].cap * 0.9 && load * minutes <= s.power.hq.upsWm;
    if (fits(s.power.hq.itLoad)) return;
    this.sim.apply(this.pid, { c: 'upgrade', what: 'ups' });
    const value = (v: Server) => (v.contracts.length ? v.contracts.reduce((a, id) => a + (s.contracts[id]?.pay ?? 0), 0) : -1);
    const on = Object.values(s.servers).filter((v) => v.pw === 'on' && v.loc.t === 'rack').sort((a, b) => value(a) / Math.max(1, a.draw) - value(b) / Math.max(1, b.draw));
    let load = s.power.hq.itLoad;
    for (const v of on) {
      if (fits(load)) break;
      this.go(this.posOf(v));
      if (this.cmd({ c: 'power', server: v.id, on: false })) { this.shed.add(v.id); load -= v.draw; }
    }
  }

  /** Servers that lost their data or their service are set up again. */
  private maintain() {
    const s = this.s;
    for (const sv of Object.values(s.servers)) {
      const c = sv.contracts.length ? s.contracts[sv.contracts[0]] : null;
      if (!c || sv.loc.t !== 'rack' || sv.pw !== 'on' || sv.job) continue;
      if (sv.raid && !sv.lost && sv.os && sv.svc === c.req.svc) continue;
      if (sv.disks.some((d) => d.h === 2 || d.h === 1)) continue;
      this.go(this.posOf(sv));
      this.busy(2);
      if (!sv.raid || sv.lost) this.cmd({ c: 'setRaid', server: sv.id, level: sv.raid ?? 'raid1' });
      else if (!sv.os) this.cmd({ c: 'installOs', server: sv.id, os: c.req.os ?? 'linux' });
      else this.cmd({ c: 'installSvc', server: sv.id, svc: c.req.svc });
    }
  }

  // ------------------------------------------------------------------ deliveries and building

  private unpack() {
    for (const it of Object.values(this.s.items)) {
      if (it.kind !== 'crate' || it.loc.t !== 'ramp') continue;
      this.go(FIX.rampSpots[it.loc.i]);
      if (!this.cmd({ c: 'grab', id: it.id })) continue;
      this.go(FIX.bench);
      this.cmd({ c: 'unpack' });
      this.busy(8);
    }
  }

  /** What the bot builds for a requirement: like a careful player, with a disk to spare unless that costs a lot more. */
  private buildFor(req: Contract['req']): RefBuild | null {
    const done = this.s.research.done;
    const cheap = referenceBuild(req, done);
    if (!cheap || req.tol) return cheap;
    const safe = referenceBuild({ ...req, tol: 1 }, done);
    return safe && safe.price <= cheap.price * 1.6 + 150 ? safe : cheap;
  }

  /** An idle server can take a contract when only the service has to be changed and its system offers it.
   *  Servers for the own AI and the ones the bot is still setting up for itself are not taken. */
  private fits(v: Server, req: Contract['req']): boolean {
    if (v.svc === 'train' || v.svc === 'infer' || this.own.some((o) => o.server === v.id)) return false;
    return unmet(v, req).every((u) => u === 'svc') && (!v.os || osSupports(v.os, req.svc));
  }

  private partsOf(b: RefBuild): Record<string, number> {
    const out: Record<string, number> = {};
    const add = (id: string, n = 1) => { out[id] = (out[id] ?? 0) + n; };
    add(b.case); add(b.mb); add(b.cpu, b.cpus); add(b.ram, b.rams); add(b.disk, b.disks); add(b.psu); add(b.nic);
    if (b.gpu) add(b.gpu, b.gpuN ?? 1);
    return out;
  }

  private serveContracts() {
    const s = this.s;
    for (const id of [...this.plans.keys()]) if (!s.contracts[id]) this.plans.delete(id);
    for (const c of Object.values(s.contracts)) {
      if (c.server) { this.plans.delete(c.id); continue; }
      let plan = this.plans.get(c.id);
      if (!plan) {
        const mate = this.shareable(c.req);
        if (mate) { plan = { contract: c.id, build: null as never, server: mate.id, ordered: true, shared: true }; this.plans.set(c.id, plan); this.advance(plan, c); continue; }
        // A server whose contract ended can take the new one.
        const idle = Object.values(s.servers).find((v) => v.loc.t === 'rack' && !v.contracts.length && v.pw === 'on' && !v.job && ![...this.plans.values()].some((p) => p.server === v.id) && this.fits(v, c.req));
        if (idle) { plan = { contract: c.id, build: null as never, server: idle.id, ordered: true }; this.plans.set(c.id, plan); }
        else {
          const build = this.buildFor(c.req);
          if (!build) continue;
          plan = { contract: c.id, build, server: null, ordered: false };
          this.plans.set(c.id, plan);
        }
      }
      this.advance(plan, c);
    }
  }

  private advance(plan: Plan, c: Contract) {
    const s = this.s;
    if (!plan.server) {
      const need = this.partsOf(plan.build);
      if (!plan.ordered) {
        const cost = Object.entries(need).reduce((a, [p, n]) => a + PARTS[p].price * n, 0) + C.SHIPPING;
        if (cost > s.money && s.loan < maxLoan(s)) this.cmd({ c: 'loan', a: 'take', n: Math.min(maxLoan(s) - s.loan, Math.ceil((cost - s.money) / 500) * 500) });
        if (this.cmd({ c: 'order', parts: need, express: false })) plan.ordered = true;
        return;
      }
      if (Object.entries(need).some(([p, n]) => (s.inv[p] ?? 0) < n)) return;
      const units = unitsOf(plan.build.case);
      const place = this.findPlace(units, plan.build.nic, this.watts(plan.build), c.traffic);
      if (!place) return;
      this.busy(this.buildMinutes);
      this.go(FIX.bench);
      const before = new Set(Object.keys(s.servers));
      if (!this.cmd({ c: 'benchNew', case: plan.build.case, slot: 0 })) return;
      const id = Object.keys(s.servers).find((k) => !before.has(k))!;
      for (const [p, n] of Object.entries(need)) if (p !== plan.build.case) for (let i = 0; i < n; i++) this.cmd({ c: 'benchAdd', server: id, part: p });
      plan.server = id;
      if (postCheck(s.servers[id]).errors.length) throw new Error('bot built a server that does not start: ' + postCheck(s.servers[id]).errors.join(','));
      this.cmd({ c: 'grab', id });
      this.goRack(place.rack);
      this.cmd({ c: 'rackInsert', rack: place.rack, u: place.u });
      this.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
      this.cmd({ c: 'cableEnd', dev: 'pdu:' + place.rack });
      this.cmd({ c: 'cableStart', dev: id, k: 'net' });
      this.goRack(s.switches[place.sw].rack);
      this.cmd({ c: 'cableEnd', dev: place.sw });
      this.goRack(place.rack);
      this.cmd({ c: 'power', server: id, on: true });
      return;
    }
    const sv = s.servers[plan.server];
    if (!sv) { plan.server = null; plan.ordered = false; return; }
    if (sv.job || sv.pw === 'boot') return;
    this.busy(2);
    this.go(this.posOf(sv));
    if (sv.pw !== 'on') { this.cmd({ c: 'power', server: sv.id, on: true }); return; }
    if (!sv.raid) { this.cmd({ c: 'setRaid', server: sv.id, level: plan.build?.raid ?? 'raid1' }); return; }
    if (!sv.os) { this.cmd({ c: 'installOs', server: sv.id, os: c.req.os ?? 'linux' }); return; }
    if (sv.svc !== c.req.svc) { this.cmd({ c: 'installSvc', server: sv.id, svc: c.req.svc }); return; }
    // A shared server that has no room left after all: plan anew.
    if (this.cmd({ c: 'assign', contract: c.id, server: sv.id }) || plan.shared) this.plans.delete(c.id);
  }

  /** A running mail server with room for one more mailbox customer (with the `share` skill). */
  private shareable(req: Contract['req']): Server | undefined {
    const s = this.s;
    if (!this.opts.share || req.svc !== 'mail') return undefined;
    const planned = [...this.plans.values()];
    return Object.values(s.servers).find((v) => {
      if (v.loc.t !== 'rack' || v.pw !== 'on' || v.job || v.svc !== 'mail' || !v.contracts.length) return false;
      const others = [...v.contracts.map((k) => s.contracts[k]?.req), ...planned.filter((p) => p.server === v.id).map((p) => s.contracts[p.contract]?.req)].filter(Boolean) as Contract['req'][];
      return unmetShared(v, req, others).length === 0;
    });
  }

  // ------------------------------------------------------------------ space, power and network

  private pduUsed(rack: string) { return Object.values(this.s.cables).filter((c) => c.k === 'pwr' && c.b && (c.a.d === 'pdu:' + rack || c.b.d === 'pdu:' + rack)).length; }
  private netUsed(dev: string) { return Object.values(this.s.cables).filter((c) => c.k === 'net' && c.b && (c.a.d === dev || c.b.d === dev)).length; }

  /** Rough peak draw of a build in watts. */
  private watts(b: RefBuild): number {
    const w = (id: string) => PARTS[id]?.watts ?? 0;
    return 20 + w(b.mb) + w(b.cpu) * b.cpus + w(b.ram) * b.rams + w(b.disk) * b.disks + w(b.nic) + (b.gpu ? w(b.gpu) * (b.gpuN ?? 1) : 0);
  }

  /** A rack unit with a free outlet, power and cooling to spare and a switch port in reach. Buys racks and switches as needed. */
  private findPlace(units: number, nic: string, watts: number, traffic: number, dry = false): { rack: string; u: number; sw: string } | null {
    const s = this.s;
    const needMbps = partOf(nic, 'nic')?.mbps ?? 1000;
    // The internet uplink has to carry everything together.
    const net = this.netMap();
    if (net.total + traffic > UPLINK_LEVELS[s.infra.uplink].mbps * 0.75) { if (!dry && s.infra.uplink + 1 < UPLINK_LEVELS.length) this.sim.apply(this.pid, { c: 'upgrade', what: 'uplink' }); return null; }
    // Asking "would there be room?": what is planned but not built yet counts too.
    const planned = dry ? [...this.plans.values()].filter((p) => !p.server && p.build).reduce((a, p) => a + this.watts(p.build), 0) : 0;
    // Heat is planned with every server under full load, not with what the room happens to draw right now.
    const peak: Record<string, number> = {};
    for (const v of Object.values(s.servers)) if (v.loc.t === 'rack') { const r = s.racks[v.loc.rack]?.room; if (r) peak[r] = (peak[r] ?? 0) + specs(v).peak; }
    const cool = (room: SimState['rooms'][string]) => Math.max(room.heat, peak[room.id] ?? 0) + planned + watts <= COOL_LEVELS[room.cool].cap * 0.8;
    // Once there is a battery, the data center only grows as far as it carries through a long power cut.
    if (s.power.hq.ups > 0 && s.power.hq.itLoad + planned + watts > UPS_LEVELS[s.power.hq.ups].cap * 0.8) {
      if (!dry && s.power.hq.ups + 1 < UPS_LEVELS.length) this.sim.apply(this.pid, { c: 'upgrade', what: 'ups' });
      return null;
    }
    if (dry) {
      const places = Object.values(s.racks).filter((r) => ROOM[r.room]?.site === 'hq' && cool(s.rooms[r.room]) && r.load + planned + watts <= PDU_LEVELS[r.pdu].cap * 0.8 && this.pduUsed(r.id) + this.plans.size < PDU_LEVELS[r.pdu].outlets && this.sim.occupied(r.id).filter(Boolean).length + units + this.plans.size * 2 < RACK.units);
      const newRack = HQ_ROOMS.some((d) => s.rooms[d.id].owned && cool(s.rooms[d.id]) && d.slots.some((_, i) => !s.racks[d.id + ':' + i])) && s.money > C.RACK_PRICE + 600;
      // The contracts still waiting for a server need ports and bandwidth too: count them in, or the bot takes on more
      // customers than its network can connect, and they leave when their grace time runs out.
      // A free router port takes a whole new switch; else the free ports of all switches whose link still has room,
      // together, must be more than the waiting contracts, and one of those links must carry their traffic too.
      const waiting = [...this.plans.values()].filter((p) => !p.server && p.build);
      const pend = waiting.length, pendT = waiting.reduce((a, p) => a + (s.contracts[p.contract]?.traffic ?? 0), 0);
      const usable = Object.values(s.switches).filter((w) => w.up && this.linkOk(w.id, traffic, net));
      const freeSw = usable.reduce((a, w) => a + Math.max(0, partOf(w.model, 'switch')!.ports - this.netUsed(w.id)), 0);
      const port = this.netUsed('router') < UPLINK_LEVELS[s.infra.uplink].ports || (freeSw > pend && usable.some((w) => this.netUsed(w.id) < partOf(w.model, 'switch')!.ports && this.linkOk(w.id, traffic + pendT, net)));
      return (places.length || newRack) && port ? { rack: '', u: 0, sw: '' } : null;
    }
    let space = false;
    for (const rack of Object.values(s.racks)) {
      if (ROOM[rack.room]?.site !== 'hq') continue;
      const pdu = PDU_LEVELS[rack.pdu];
      const room = s.rooms[rack.room];
      // Never more heat than the cooling of the room takes away.
      // (At the room's highest cooling level there is nothing to upgrade: asking again only fails.)
      if (!cool(room)) { if (room.cool < ROOM[room.id].maxCool && this.sim.apply(this.pid, { c: 'upgrade', what: 'cool', target: room.id })) this.busy(2); continue; }
      if (this.pduUsed(rack.id) >= pdu.outlets) continue;
      if (rack.load + watts > pdu.cap * 0.8) {
        if (rack.pdu + 1 < PDU_LEVELS.length && s.research.done.includes('pdu2') && s.money > PDU_LEVELS[rack.pdu + 1].price * 2) this.cmd({ c: 'upgrade', what: 'pdu', target: rack.id });
        continue;
      }
      const occ = this.sim.occupied(rack.id);
      let u = -1;
      for (let i = 1; i + units - 1 <= RACK.units; i++) { let free = true; for (let k = 0; k < units; k++) if (occ[i + k]) free = false; if (free) { u = i; break; } }
      if (u < 0) continue;
      space = true;
      const sw = this.switchFor(rack.id, needMbps, traffic, net);
      if (!sw) continue;
      return { rack: rack.id, u, sw };
    }
    // A new rack only helps when space is what is missing, and only in a room that can cool it.
    if (!space) this.buyRack((id) => cool(s.rooms[id]));
    return null;
  }

  /** Who every device talks to on its way to the router, and how much traffic each of these links carries. */
  private netMap() {
    const s = this.s;
    const adj = new Map<string, string[]>();
    const link = (a: string, b: string) => { (adj.get(a) ?? adj.set(a, []).get(a)!).push(b); };
    for (const c of Object.values(s.cables)) if (c.k === 'net' && c.b) { link(c.a.d, c.b.d); link(c.b.d, c.a.d); }
    const parent = new Map<string, string>();
    const seen = new Set(['router']);
    const queue = ['router'];
    while (queue.length) { const n = queue.shift()!; for (const m of adj.get(n) ?? []) { if (seen.has(m)) continue; seen.add(m); parent.set(m, n); if (s.switches[m]) queue.push(m); } }
    const planned = new Map<string, number>();
    for (const p of this.plans.values()) if (p.server && s.contracts[p.contract]) planned.set(p.server, s.contracts[p.contract].traffic);
    const load = new Map<string, number>();
    let total = 0;
    for (const sv of Object.values(s.servers)) {
      const t = sv.contracts.length ? sv.contracts.reduce((a, id) => a + (s.contracts[id]?.traffic ?? 0), 0) : planned.get(sv.id) ?? 0;
      if (!t) continue;
      total += t;
      for (let n = sv.id; parent.has(n); n = parent.get(n)!) load.set(n, (load.get(n) ?? 0) + t);
    }
    for (const p of this.plans.values()) if (!p.server && s.contracts[p.contract]) total += s.contracts[p.contract].traffic;
    return { parent, load, total };
  }
  private speed(d: string): number {
    return d === 'router' ? Math.max(1000, UPLINK_LEVELS[this.s.infra.uplink].mbps) : partOf(this.s.switches[d]?.model, 'switch')?.mbps ?? 0;
  }
  /** True when every cable from this switch up to the router still has room for the traffic. */
  private linkOk(sw: string, traffic: number, net: ReturnType<Bot['netMap']>): boolean {
    for (let n = sw; net.parent.has(n); n = net.parent.get(n)!) {
      const cap = Math.min(this.speed(n), this.speed(net.parent.get(n)!));
      if ((net.load.get(n) ?? 0) + traffic > cap * 0.7) return false;
    }
    return true;
  }

  /** A switch in this rack with a free port and bandwidth to spare; installs one when there is none. */
  private switchFor(rack: string, mbps: number, traffic: number, net: ReturnType<Bot['netMap']>): string | null {
    const s = this.s;
    // The switch in the same rack first, then one in the same room, then any: a network cable reaches everywhere.
    const room = s.racks[rack].room;
    const near = (w: SimState['switches'][string]) => (w.rack === rack ? 0 : s.racks[w.rack]?.room === room ? 1 : 2);
    const fit = Object.values(s.switches).filter((w) => w.up).sort((a, b) => near(a) - near(b))
      .find((w) => { const p = partOf(w.model, 'switch')!; return p.mbps >= Math.min(mbps, 10000) && this.netUsed(w.id) < p.ports - (near(w) ? 1 : 0) && this.linkOk(w.id, traffic, net); });
    if (fit) return fit.id;
    if (Object.values(s.switches).some((w) => w.rack === rack && !w.up)) return null;
    // Buy and install a switch: fast ones as soon as they are researched.
    const models = Object.values(PARTS).filter((p) => p.kind === 'switch' && (!p.research || s.research.done.includes(p.research)));
    const want = models.filter((p) => partOf(p.id, 'switch')!.mbps >= Math.min(mbps, 10000)).sort((a, b) => a.price - b.price);
    const model = want.find((p) => partOf(p.id, 'switch')!.mbps >= 10000) ?? (s.stage >= 4 ? want.find((p) => partOf(p.id, 'switch')!.ports >= 16) : null) ?? want[0];
    if (!model) return null;
    if (this.pduUsed(rack) >= PDU_LEVELS[s.racks[rack].pdu].outlets) return null;
    // Where does it connect to? The router while it has ports, else a fast switch with room.
    let up: string | null = this.netUsed('router') < UPLINK_LEVELS[s.infra.uplink].ports ? 'router' : null;
    if (!up) up = Object.values(s.switches).filter((w) => w.up && this.speed(w.id) >= 10000 && this.netUsed(w.id) < partOf(w.model, 'switch')!.ports - 1 && this.linkOk(w.id, traffic, net)).sort((a, b) => this.speed(b.id) - this.speed(a.id))[0]?.id ?? null;
    if (!up) { if (s.infra.uplink + 1 < UPLINK_LEVELS.length) this.sim.apply(this.pid, { c: 'upgrade', what: 'uplink' }); return null; }
    if ((s.inv[model.id] ?? 0) < 1) { this.spare(model.id); return null; }
    const before = new Set(Object.keys(s.switches));
    this.go(FIX.bench);
    if (!this.cmd({ c: 'take', part: model.id })) return null;
    this.goRack(rack);
    if (!this.cmd({ c: 'rackInsert', rack, u: RACK.units })) { this.go(FIX.bench); this.cmd({ c: 'unpack' }); return null; }
    const id = Object.keys(s.switches).find((k) => !before.has(k))!;
    this.busy(40);
    this.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
    this.cmd({ c: 'cableEnd', dev: 'pdu:' + rack });
    this.cmd({ c: 'cableStart', dev: id, k: 'net' });
    if (up === 'router') this.go(FIX.router); else this.goRack(s.switches[up].rack);
    this.cmd({ c: 'cableEnd', dev: up });
    return null;
  }

  private buyRack(ok: (room: string) => boolean = () => true): boolean {
    const s = this.s;
    if (s.money < C.RACK_PRICE + 300) return false;
    for (const def of HQ_ROOMS) {
      if (!s.rooms[def.id].owned || !ok(def.id)) continue;
      for (let i = 0; i < def.slots.length; i++) if (!s.racks[def.id + ':' + i]) return this.cmd({ c: 'buyRack', room: def.id, slot: i });
    }
    return false;
  }

  // ------------------------------------------------------------------ business

  private acceptOffers() {
    const s = this.s;
    const waiting = Object.values(s.contracts).filter((c) => !c.server).length;
    if (waiting >= this.pipeline) return;
    const idle = (o: SimState['offers'][string]) => !!this.shareable(o.req) || Object.values(s.servers).some((v) => v.loc.t === 'rack' && !v.contracts.length && v.pw === 'on' && ![...this.plans.values()].some((p) => p.server === v.id) && this.fits(v, o.req));
    // Without the GPU skill the bot leaves GPU cloud offers to human players, and geo-redundant ones always: it builds
    // one server per contract, and such a customer on one site alone runs into its SLA and leaves.
    const offers = Object.values(s.offers).filter((o) => (this.opts.gpus || !o.req.gpus) && !o.geo).map((o) => ({ o, b: this.buildFor(o.req) })).filter((x) => x.b && x.o.exp > s.time + 30 && (idle(x.o) || this.findPlace(unitsOf(x.b.case), x.b.nic, this.watts(x.b), x.o.traffic, true)));
    // What pays best for its price comes first, unless the stage asks for something specific.
    const goals = s.mode === 'career' && s.stage <= LAST_STAGE ? STAGES[s.stage - 1].goals.filter((g) => !goalProgress(s, g).done).map((g) => g.k) : [];
    // A scenario with a service of its own: those customers first.
    // With two (a scenario that asks for both at once), the one with fewer customers so far a little more.
    const focus = s.scenario ? SCENARIO_BY_ID[s.scenario.id]?.focus ?? s.scenario.focus : undefined;
    const fs: string[] = focus == null ? [] : Array.isArray(focus) ? focus : [focus];
    const have = (svc: string) => Object.values(s.contracts).filter((c) => c.req.svc === svc).length;
    const fewest = fs.length > 1 ? Math.min(...fs.map(have)) : 0;
    const svcWant = (svc: string) => (fs.includes(svc) ? 5 + (fs.length > 1 && have(svc) <= fewest ? 2 : 0) : 0);
    const want = (o: SimState['offers'][string]) => (goals.includes('tb') ? (o.req.tb ?? 0) / 20 : 0) + (goals.includes('sla') && o.sla >= 0.999 ? 5 : 0) + svcWant(o.req.svc);
    offers.sort((a, b) => want(b.o) + b.o.pay / b.b!.price - (want(a.o) + a.o.pay / a.b!.price));
    const best = offers[0];
    if (!best) return;
    // Affordable with what is there plus (for the first servers) the credit line; later a reserve stays in the bank.
    const budget = (Object.keys(s.servers).length < 3 ? s.money + (maxLoan(s) - s.loan) : s.money - 300) - this.aiReserve();
    if (best.b!.price * 1.3 + 100 > budget) return;
    this.cmd({ c: 'accept', offer: best.o.id });
    this.busy(2);
  }

  // ------------------------------------------------------------------ extra skills (scenarios)

  /** The next green power purchase. Only power used as it comes counts as green (sun while it shines, own plants day
   *  and night; a battery's stored power does not), so a high share needs a plant first; solar comes on top. */
  private greenNext(): { what: 'solar' | 'battery' | 'hydro' | 'wind'; price: number } | null {
    const s = this.s;
    if (!this.opts.green || !s.research.done.includes('energy')) return null;
    const pw = s.power.hq;
    const solar = SOLAR_LEVELS[pw.solar + 1], bat = BATTERY_LEVELS[pw.battery + 1];
    const hydro = HYDRO_LEVELS[s.plant.hydro + 1], wind = WIND_LEVELS[s.plant.wind + 1];
    if (hydro && s.plant.hydro === 0) return { what: 'hydro', price: hydro.price };
    if (solar) return { what: 'solar', price: solar.price };
    if (wind) return { what: 'wind', price: wind.price };
    if (bat) return { what: 'battery', price: bat.price };
    return null;
  }

  /** Green power, bought as soon as the money is there (the business keeps that much back for it). */
  private greenPower() {
    const next = this.greenNext();
    if (!next || this.s.money < next.price + 800) return;
    this.cmd(next.what === 'solar' || next.what === 'battery' ? { c: 'energy', what: next.what, site: 'hq' } : { c: 'energy', what: next.what });
  }

  /** True while the bot still wants servers at more sites than it has. */
  private sitesMissing(): boolean {
    const s = this.s, want = this.opts.sites ?? 0;
    return want > 1 && ROOMS.filter((r) => r.site !== 'hq' && r.id === r.site && s.rooms[r.id].owned).length + 1 < want;
  }

  /** Far sites: buys the cheapest open ones until servers run at the wanted number of sites. */
  private farSites() {
    const s = this.s, want = this.opts.sites ?? 1;
    const running = (site: string) => Object.values(s.servers).some((v) => v.pw === 'on' && v.loc.t === 'rack' && ROOM[s.racks[v.loc.rack]?.room ?? '']?.site === site);
    const owned = ROOMS.filter((r) => r.site !== 'hq' && r.id === r.site && s.rooms[r.id].owned);
    if (owned.length + 1 < want) {
      const next = ROOMS.filter((r) => r.site !== 'hq' && r.id === r.site && !s.rooms[r.id].owned && roomUnlocked(s, r.id)).sort((a, b) => a.price - b.price)[0];
      if (next && s.money > next.price + 4000) this.cmd({ c: 'buyRoom', room: next.id });
    }
    for (const r of owned) {
      if (running(r.site) || this.own.some((o) => o.why === 'site' && o.site === r.site)) continue;
      const build = referenceBuild({ svc: 'web', cores: 2, ram: 4, tb: 1 }, s.research.done);
      if (build) this.own.push({ why: 'site', site: r.site, build, server: null, ordered: false });
    }
  }

  /** Money kept back for what the bot saves for: the next green power purchase and the AI's training runs. */
  private aiReserve(): number {
    const ai = this.s.ai, target = Math.min(AI_MAX, this.opts.aiVer ?? 3);
    const green = this.greenNext();
    // Green power is bought from what is there, not saved for: the customers pay for it.
    void green;
    if (!this.opts.ai) return 0;
    let sum = 0;
    for (let v = (ai.run?.v ?? ai.ver) + 1; v <= target; v++) sum += aiVersion(v)?.cost ?? 0;
    return sum;
  }

  /** The own AI: training servers with graphics cards, one version after the other; from the first version on one
   *  server already serves users (and earns), the other trains on; at the target version all of them serve. */
  private ownAi() {
    const s = this.s, ai = s.ai, target = Math.min(AI_MAX, this.opts.aiVer ?? 3);
    if (!s.research.done.includes('ai')) return;
    const mine = Object.values(s.servers).filter((v) => v.gpus.length && (v.svc === 'train' || v.svc === 'infer'));
    const building = this.own.filter((o) => o.why === 'ai').length;
    // Two strong training servers to start with; more cards later for the users.
    const want = ai.ver >= target ? 3 : 2;
    if (mine.length + building < want) {
      const vram = aiVersion(target)?.vram ?? 16;
      const build = referenceBuild({ svc: 'train', cores: 8, ram: 32, tb: 1, gpus: 4, vram }, s.research.done) ?? referenceBuild({ svc: 'train', cores: 8, ram: 32, tb: 1, gpus: 2, vram }, s.research.done);
      if (build && s.money > build.price * 1.15) this.own.push({ why: 'ai', site: 'hq', build, server: null, ordered: false });
    }
    // Train the next version while there is one to train and the money for it.
    const next = aiVersion(ai.ver + 1);
    if (!ai.run && ai.ver < target && next && s.money > next.cost + 2000 && mine.some((v) => v.svc === 'train' && v.pw === 'on' && !v.job)) this.cmd({ c: 'aiTrain' });
    // A newer version goes live as soon as it is trained (the first one does so by itself).
    if (ai.ver > ai.live) this.cmd({ c: 'aiDeploy', v: ai.ver });
    // Roles: at the target every server serves; before that the first one trains and the others serve the live version.
    const ready = mine.filter((v) => !v.job && v.pw === 'on').sort((a, b) => a.id.localeCompare(b.id));
    ready.forEach((v, i) => {
      const role = ai.ver >= target && !ai.run ? 'infer' : i === 0 || !ai.live ? 'train' : 'infer';
      if (v.svc !== role) { this.go(this.posOf(v)); this.cmd({ c: 'installSvc', server: v.id, svc: role }); }
    });
  }

  /** Builds, places and sets up the servers the bot wants for itself (far sites, own AI). */
  private buildOwn() {
    const s = this.s;
    for (const o of [...this.own]) {
      if (o.server) {
        const sv = s.servers[o.server];
        if (!sv) { this.own.splice(this.own.indexOf(o), 1); continue; }
        if (sv.job || sv.pw === 'boot') continue;
        this.go(this.posOf(sv));
        if (sv.pw !== 'on') { this.cmd({ c: 'power', server: sv.id, on: true }); continue; }
        if (!sv.raid) { this.cmd({ c: 'setRaid', server: sv.id, level: o.build.raid ?? 'raid1' }); continue; }
        if (!sv.os) { this.cmd({ c: 'installOs', server: sv.id, os: 'linux' }); continue; }
        if (!sv.svc) { this.cmd({ c: 'installSvc', server: sv.id, svc: o.why === 'ai' ? (s.ai.ver >= Math.min(AI_MAX, this.opts.aiVer ?? 3) ? 'infer' : 'train') : 'web' }); continue; }
        this.own.splice(this.own.indexOf(o), 1);
        continue;
      }
      const need = this.partsOf(o.build);
      if (!o.ordered) {
        const cost = Object.entries(need).reduce((a, [p, n]) => a + PARTS[p].price * n, 0) + C.SHIPPING;
        if (cost > s.money) continue;
        if (this.cmd({ c: 'order', parts: need, express: false })) o.ordered = true;
        continue;
      }
      if (Object.entries(need).some(([p, n]) => (s.inv[p] ?? 0) < n)) continue;
      // Where it goes: a rack at its far site (bought if needed), cabled to that site's fiber; else a place at home.
      let rack = '', u = 0, net = '';
      if (o.why === 'site') {
        const room = ROOM[o.site];
        rack = Object.keys(s.racks).find((id) => s.racks[id].room === room.id) ?? '';
        if (!rack) { if (s.money > C.RACK_PRICE) this.cmd({ c: 'buyRack', room: room.id, slot: 0 }); continue; }
        const occ = this.sim.occupied(rack);
        const units = unitsOf(o.build.case);
        for (let i = 1; i + units - 1 <= RACK.units && !u; i++) { let free = true; for (let k = 0; k < units; k++) if (occ[i + k]) free = false; if (free) u = i; }
        if (!u) continue;
        net = fiberDev(o.site as never);
      } else {
        const place = this.findPlace(unitsOf(o.build.case), o.build.nic, this.watts(o.build), 0);
        if (!place) continue;
        rack = place.rack; u = place.u; net = place.sw;
      }
      this.busy(this.buildMinutes);
      this.go(FIX.bench);
      const before = new Set(Object.keys(s.servers));
      if (!this.cmd({ c: 'benchNew', case: o.build.case, slot: 0 })) continue;
      const id = Object.keys(s.servers).find((k) => !before.has(k))!;
      for (const [p, n] of Object.entries(need)) if (p !== o.build.case) for (let i = 0; i < n; i++) this.cmd({ c: 'benchAdd', server: id, part: p });
      o.server = id;
      this.cmd({ c: 'grab', id });
      this.goRack(rack);
      this.cmd({ c: 'rackInsert', rack, u });
      this.cmd({ c: 'cableStart', dev: id, k: 'pwr' });
      this.cmd({ c: 'cableEnd', dev: 'pdu:' + rack });
      this.cmd({ c: 'cableStart', dev: id, k: 'net' });
      if (o.why === 'site') this.cmd({ c: 'cableEnd', dev: net }); else { this.goRack(s.switches[net].rack); this.cmd({ c: 'cableEnd', dev: net }); }
      this.goRack(rack);
      this.cmd({ c: 'power', server: id, on: true });
      return;
    }
  }

  private research() {
    const s = this.s;
    if (s.research.cur) return;
    const open = RESEARCH.filter((r) => !s.research.done.includes(r.id) && r.req.every((q) => s.research.done.includes(q)) && (s.mode !== 'career' || r.stage <= s.stage) && r.cost <= (s.money - this.aiReserve()) * 0.35);
    open.sort((a, b) => a.cost - b.cost);
    if (open[0]) this.cmd({ c: 'research', id: open[0].id });
  }

  private expand() {
    const s = this.s;
    for (const def of HQ_ROOMS) {
      const r = s.rooms[def.id];
      if (!r.owned) { if (!this.sitesMissing() && s.money - this.aiReserve() > def.price * 1.4 && (s.mode !== 'career' || STAGES.slice(0, s.stage).some((st) => st.room === def.id))) this.cmd({ c: 'buyRoom', room: def.id }); continue; }
      const cap = COOL_LEVELS[r.cool].cap;
      const next = COOL_LEVELS[r.cool + 1];
      // Ahead of need: room for one more big server, else no offer looks placeable and nothing ever gets upgraded.
      if (next && r.cool < def.maxCool && (r.heat + 400 > cap * 0.8 || r.temp > 27) && s.money > next.price * 1.3) this.sim.apply(this.pid, { c: 'upgrade', what: 'cool', target: def.id });
    }
    // The same for the power strips of the racks at home.
    if (s.research.done.includes('pdu2')) for (const rack of Object.values(s.racks)) {
      const next = PDU_LEVELS[rack.pdu + 1];
      if (next && ROOM[rack.room]?.site === 'hq' && rack.load + 400 > PDU_LEVELS[rack.pdu].cap * 0.8 && s.money > next.price * 2) this.cmd({ c: 'upgrade', what: 'pdu', target: rack.id });
    }
    const ups = UPS_LEVELS[s.power.hq.ups + 1];
    if (ups && (s.power.hq.ups === 0 || s.power.hq.itLoad > UPS_LEVELS[s.power.hq.ups].cap * 0.7) && s.money > ups.price * 2) this.cmd({ c: 'upgrade', what: 'ups' });
    const link = UPLINK_LEVELS[s.infra.uplink + 1];
    if (link && (s.infra.wan > UPLINK_LEVELS[s.infra.uplink].mbps * 0.6 || this.netUsed('router') >= UPLINK_LEVELS[s.infra.uplink].ports) && s.money > link.price * 1.5) this.cmd({ c: 'upgrade', what: 'uplink' });
    // Goals of the stage that only cost money.
    if (s.mode === 'career' && s.stage <= LAST_STAGE) for (const g of STAGES[s.stage - 1].goals) {
      if (g.k === 'racks' && Object.keys(s.racks).length < g.n) this.buyRack();
      if (g.k === 'cool' && s.money > 1500 && !HQ_ROOMS.some((d) => s.rooms[d.id].owned && s.rooms[d.id].cool >= g.n)) { const def = HQ_ROOMS.filter((d) => s.rooms[d.id].owned && d.maxCool >= g.n).pop(); if (def) this.cmd({ c: 'upgrade', what: 'cool', target: def.id }); }
      if (g.k === 'ups' && s.power.hq.ups < g.n && ups && s.money > ups.price + 500) this.cmd({ c: 'upgrade', what: 'ups' });
      if (g.k === 'uplink' && s.infra.uplink < g.n && link && s.money > link.price + 500) this.cmd({ c: 'upgrade', what: 'uplink' });
      if (g.k === 'room' && !s.rooms[g.id].owned && s.money > ROOM[g.id].price + 1000) this.cmd({ c: 'buyRoom', room: g.id });
    }
  }
}

/** Capacity in TB of everything that serves a contract (for the log). */
export const servedTb = (s: SimState) => Object.values(s.contracts).reduce((a, c) => a + (c.up && c.server && s.servers[c.server] ? specs(s.servers[c.server]).tb : 0), 0);
