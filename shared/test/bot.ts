// A simple automatic player for balancing tests. It plays through commands only, like a client would:
// it accepts offers, orders the reference build, assembles, racks, cables and configures servers,
// repairs what breaks and expands when it runs out of space. It is competent but not clever.
import {
  C, COOL_LEVELS, SCENARIO_BY_ID, FIX, PARTS, PDU_LEVELS, RACK, RESEARCH, ROOM, ROOMS, STAGES, LAST_STAGE, UPLINK_LEVELS, UPS_LEVELS,
  goalProgress, maxLoan, osSupports, partOf, postCheck, rackDef, referenceBuild, specs, unitsOf, unmet,
  type Cmd, type Contract, type RefBuild, type Server, type Sim, type SimState,
} from '../src/index';

/** The bot plays the headquarters only: the second site is optional and would change the measured pacing. */
const HQ_ROOMS = ROOMS.filter((d) => d.site === 'hq');

interface Plan { contract: string; build: RefBuild; server: string | null; ordered: boolean }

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

  constructor(readonly sim: Sim, readonly pid = 'p1') {}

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
    if (this.hands()) return;
    // Emergencies interrupt whatever the bot is doing.
    this.battery();
    this.repairs();
    this.maintain();
    if (s.time < this.freeAt) return;
    this.unpack();
    this.expand();
    this.serveContracts();
    this.acceptOffers();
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

  /** An idle server can take a contract when only the service has to be changed and its system offers it. */
  private fits(v: Server, req: Contract['req']): boolean {
    return unmet(v, req).every((u) => u === 'svc') && (!v.os || osSupports(v.os, req.svc));
  }

  private partsOf(b: RefBuild): Record<string, number> {
    const out: Record<string, number> = {};
    const add = (id: string, n = 1) => { out[id] = (out[id] ?? 0) + n; };
    add(b.case); add(b.mb); add(b.cpu, b.cpus); add(b.ram, b.rams); add(b.disk, b.disks); add(b.psu); add(b.nic);
    return out;
  }

  private serveContracts() {
    const s = this.s;
    for (const id of [...this.plans.keys()]) if (!s.contracts[id]) this.plans.delete(id);
    for (const c of Object.values(s.contracts)) {
      if (c.server) { this.plans.delete(c.id); continue; }
      let plan = this.plans.get(c.id);
      if (!plan) {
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
    if (this.cmd({ c: 'assign', contract: c.id, server: sv.id })) this.plans.delete(c.id);
  }

  // ------------------------------------------------------------------ space, power and network

  private pduUsed(rack: string) { return Object.values(this.s.cables).filter((c) => c.k === 'pwr' && c.b && (c.a.d === 'pdu:' + rack || c.b.d === 'pdu:' + rack)).length; }
  private netUsed(dev: string) { return Object.values(this.s.cables).filter((c) => c.k === 'net' && c.b && (c.a.d === dev || c.b.d === dev)).length; }

  /** Rough peak draw of a build in watts. */
  private watts(b: RefBuild): number {
    const w = (id: string) => PARTS[id]?.watts ?? 0;
    return 20 + w(b.mb) + w(b.cpu) * b.cpus + w(b.ram) * b.rams + w(b.disk) * b.disks + w(b.nic);
  }

  /** A rack unit with a free outlet, power and cooling to spare and a switch port in reach. Buys racks and switches as needed. */
  private findPlace(units: number, nic: string, watts: number, traffic: number, dry = false): { rack: string; u: number; sw: string } | null {
    const s = this.s;
    const needMbps = partOf(nic, 'nic')?.mbps ?? 1000;
    // The internet uplink has to carry everything together.
    const net = this.netMap();
    if (net.total + traffic > UPLINK_LEVELS[s.infra.uplink].mbps * 0.75) { if (!dry) this.sim.apply(this.pid, { c: 'upgrade', what: 'uplink' }); return null; }
    // Asking "would there be room?": what is planned but not built yet counts too.
    const planned = dry ? [...this.plans.values()].filter((p) => !p.server && p.build).reduce((a, p) => a + this.watts(p.build), 0) : 0;
    // Heat is planned with every server under full load, not with what the room happens to draw right now.
    const peak: Record<string, number> = {};
    for (const v of Object.values(s.servers)) if (v.loc.t === 'rack') { const r = s.racks[v.loc.rack]?.room; if (r) peak[r] = (peak[r] ?? 0) + specs(v).peak; }
    const cool = (room: SimState['rooms'][string]) => Math.max(room.heat, peak[room.id] ?? 0) + planned + watts <= COOL_LEVELS[room.cool].cap * 0.8;
    // Once there is a battery, the data center only grows as far as it carries through a long power cut.
    if (s.power.hq.ups > 0 && s.power.hq.itLoad + planned + watts > UPS_LEVELS[s.power.hq.ups].cap * 0.8) {
      if (!dry) this.sim.apply(this.pid, { c: 'upgrade', what: 'ups' });
      return null;
    }
    if (dry) {
      const places = Object.values(s.racks).filter((r) => cool(s.rooms[r.room]) && r.load + planned + watts <= PDU_LEVELS[r.pdu].cap * 0.8 && this.pduUsed(r.id) + this.plans.size < PDU_LEVELS[r.pdu].outlets && this.sim.occupied(r.id).filter(Boolean).length + units + this.plans.size * 2 < RACK.units);
      const newRack = HQ_ROOMS.some((d) => s.rooms[d.id].owned && cool(s.rooms[d.id]) && d.slots.some((_, i) => !s.racks[d.id + ':' + i])) && s.money > C.RACK_PRICE + 600;
      const port = this.netUsed('router') < UPLINK_LEVELS[s.infra.uplink].ports || Object.values(s.switches).some((w) => w.up && this.netUsed(w.id) < partOf(w.model, 'switch')!.ports && this.linkOk(w.id, traffic, net));
      return (places.length || newRack) && port ? { rack: '', u: 0, sw: '' } : null;
    }
    let space = false;
    for (const rack of Object.values(s.racks)) {
      const pdu = PDU_LEVELS[rack.pdu];
      const room = s.rooms[rack.room];
      // Never more heat than the cooling of the room takes away.
      if (!cool(room)) { if (this.sim.apply(this.pid, { c: 'upgrade', what: 'cool', target: room.id })) this.busy(2); continue; }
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
    if (!up) { this.sim.apply(this.pid, { c: 'upgrade', what: 'uplink' }); return null; }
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
    const idle = (o: SimState['offers'][string]) => Object.values(s.servers).some((v) => v.loc.t === 'rack' && !v.contracts.length && v.pw === 'on' && ![...this.plans.values()].some((p) => p.server === v.id) && this.fits(v, o.req));
    // The bot does not build graphics cards: GPU cloud offers are left to human players.
    const offers = Object.values(s.offers).filter((o) => !o.req.gpus).map((o) => ({ o, b: this.buildFor(o.req) })).filter((x) => x.b && x.o.exp > s.time + 30 && (idle(x.o) || this.findPlace(unitsOf(x.b.case), x.b.nic, this.watts(x.b), x.o.traffic, true)));
    // What pays best for its price comes first, unless the stage asks for something specific.
    const goals = s.mode === 'career' && s.stage <= LAST_STAGE ? STAGES[s.stage - 1].goals.filter((g) => !goalProgress(s, g).done).map((g) => g.k) : [];
    // A scenario with a service of its own: those customers first.
    const focus = s.scenario ? SCENARIO_BY_ID[s.scenario.id]?.focus : undefined;
    const want = (o: SimState['offers'][string]) => (goals.includes('tb') ? (o.req.tb ?? 0) / 20 : 0) + (goals.includes('sla') && o.sla >= 0.999 ? 5 : 0) + (focus && o.req.svc === focus ? 5 : 0);
    offers.sort((a, b) => want(b.o) + b.o.pay / b.b!.price - (want(a.o) + a.o.pay / a.b!.price));
    const best = offers[0];
    if (!best) return;
    // Affordable with what is there plus (for the first servers) the credit line; later a reserve stays in the bank.
    const budget = Object.keys(s.servers).length < 3 ? s.money + (maxLoan(s) - s.loan) : s.money - 300;
    if (best.b!.price * 1.3 + 100 > budget) return;
    this.cmd({ c: 'accept', offer: best.o.id });
    this.busy(2);
  }

  private research() {
    const s = this.s;
    if (s.research.cur) return;
    const open = RESEARCH.filter((r) => !s.research.done.includes(r.id) && r.req.every((q) => s.research.done.includes(q)) && (s.mode !== 'career' || r.stage <= s.stage) && r.cost <= s.money * 0.35);
    open.sort((a, b) => a.cost - b.cost);
    if (open[0]) this.cmd({ c: 'research', id: open[0].id });
  }

  private expand() {
    const s = this.s;
    for (const def of HQ_ROOMS) {
      const r = s.rooms[def.id];
      if (!r.owned) { if (s.money > def.price * 1.4 && (s.mode !== 'career' || STAGES.slice(0, s.stage).some((st) => st.room === def.id))) this.cmd({ c: 'buyRoom', room: def.id }); continue; }
      const cap = COOL_LEVELS[r.cool].cap;
      const next = COOL_LEVELS[r.cool + 1];
      if (next && r.cool < def.maxCool && (r.heat > cap * 0.7 || r.temp > 27) && s.money > next.price * 1.3) this.sim.apply(this.pid, { c: 'upgrade', what: 'cool', target: def.id });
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
