// The authoritative simulation. It runs unchanged in the browser (solo) and on the server (co-op).
import { canInstall, osSupports, postCheck, raidAlive, raidInfo, rebuildTime, serverDraw, specs, unmetShared } from './build';
import { ACHIEVEMENTS, LAST_STAGE, RESEARCH, RESEARCH_BY_ID, STAGES, faultStage, servedTb, faultsEnabled, goalProgress, roomUnlocked, stageOf } from './career';
import { C, COOL_LEVELS, OS_LIST, PARTS, PDU_LEVELS, SERVICES, UPLINK_LEVELS, UPS_LEVELS, partOf } from './catalog';
import { makeOffer, rnd } from './gen';
import type { Cable, Cmd, Contract, Incident, IncidentKind, Item, Ledger, NewGameOpts, Player, Req, RoomId, Server, SimEvent, SimState, ToastLevel } from './types';
import { FIX, RACK, ROOM, ROOMS, devPos, rackDef, rackId, roomAt, unitsOf, type Vec3 } from './world';

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 64;
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const emptyLedger = (day: number): Ledger => ({ day, inc: 0, power: 0, rent: 0, fees: 0, pen: 0, buy: 0 });

function newServer(id: string, caseId: string, loc: Server['loc']): Server {
  return {
    id, name: 'SRV-' + id.slice(1).padStart(3, '0'), loc, case: caseId, mb: null, cpus: [], ram: [], disks: [], psu: null, nic: null,
    psuBad: 0, psuWarn: false, fanBad: false, fanWarn: false, pw: 'off', t: 0, post: [], warn: [], okOnce: false,
    raid: null, lost: false, os: null, svc: null, job: null, contracts: [], thr: false, dirty: false,
    hasPw: false, online: false, q: 0, draw: 0, temp: C.T_AMBIENT, nf: 1,
  };
}

export function newGame(o: NewGameOpts): SimState {
  const s: SimState = {
    mode: o.mode,
    diff: o.mode === 'tutorial' ? 0 : (o.diff ?? 2),
    rng: (o.seed ?? Math.floor(Math.random() * 2 ** 31)) | 0,
    nid: 1,
    time: 8 * 60,
    money: o.capital ?? (o.mode === 'tutorial' ? 2000 : 2500),
    loan: 0,
    rep: 10,
    stage: 1,
    stats: { earned: 0, built: 0, done: 0, lost: 0, outOk: 0, ddosOk: 0, coolOk: 0, swaps: 0, postFail: 0, cleanAt: 0, premiumDays: 0 },
    ledger: emptyLedger(0),
    ledgerPrev: emptyLedger(-1),
    ach: [],
    inv: {},
    research: { done: [], cur: null },
    infra: { uplink: 0, ups: 0, upsWm: 0, upsOv: 0, upsTrip: false, grid: true, ddosSub: false, wan: 0, load: 0, itLoad: 0 },
    nextInc: 8 * 60 + 600,
    nextOffer: 8 * 60 + 5,
    rate: 0,
    rooms: {}, racks: {}, servers: {}, switches: {}, items: {}, cables: {}, offers: {}, contracts: {}, incidents: {}, orders: {}, players: {},
  };
  for (const r of ROOMS) s.rooms[r.id] = { id: r.id, owned: r.id === 'closet', temp: C.T_AMBIENT, cool: 0, coolBad: 0, fix: 0, heat: 0 };
  const rk = rackId('closet', 0);
  s.racks[rk] = { id: rk, room: 'closet', slot: 0, pdu: 0, trip: false, ov: 0, load: 0 };
  // The first rack comes with a small switch that is already powered.
  const sw = 'w' + s.nid++;
  s.switches[sw] = { id: sw, model: 'sw8', rack: rk, u: RACK.units, hasPw: true, up: false };
  const c1 = 'c' + s.nid++;
  s.cables[c1] = { id: c1, k: 'pwr', a: { d: sw, p: 0 }, b: { d: 'pdu:' + rk, p: 0 }, hold: null };
  if (o.mode !== 'tutorial') {
    const c2 = 'c' + s.nid++;
    s.cables[c2] = { id: c2, k: 'net', a: { d: sw, p: 0 }, b: { d: 'router', p: 0 }, hold: null };
  }
  if (o.mode === 'tutorial') {
    const id = 'o' + s.nid++;
    // The tutorial customer wants a server that survives a disk failure, so the first build already has a RAID 1.
    s.offers[id] = { id, cust: 'Alpen Shop', req: { svc: 'web', cores: 4, ram: 8, tol: 1 }, sla: 0.99, pay: 24, days: 3, traffic: 15, exp: 1e9, tier: 1 };
  } else {
    for (let i = 0; i < 2; i++) { const id = 'o' + s.nid++; s.offers[id] = makeOffer(s, id, { svc: 'web', tier: 1 }); }
  }
  return s;
}

/** Largest loan the bank grants. */
export const maxLoan = (s: SimState) => 2000 * Math.max(1, Math.min(s.stage, LAST_STAGE)) * (s.mode === 'endless' ? 5 : 1);
export const costFactor = (s: SimState) => (s.mode === 'tutorial' ? 0 : s.diff === 3 ? 1.25 : s.diff <= 1 ? 0.8 : 1);
export const slaBudget = (sla: number) => (1 - sla) * C.SLA_WINDOW;
export const availability = (c: Contract) => 1 - c.D / C.SLA_WINDOW;
export const upsRuntime = (s: SimState) => (s.infra.itLoad > 0 ? s.infra.upsWm / s.infra.itLoad : Infinity);

export class Sim {
  s: SimState;
  emit: (ev: SimEvent) => void = () => {};
  private tick = 0;
  private warned = new Set<string>();

  constructor(state: SimState) {
    this.s = state;
  }

  // ---------------------------------------------------------------- helpers

  private nid(prefix: string): string {
    return prefix + this.s.nid++;
  }
  private toast(key: string, lvl: ToastLevel, p?: Record<string, string | number>, to?: string) {
    this.emit({ e: 'toast', key, lvl, p, to });
  }
  private sfx(id: string, at?: Vec3 | null) {
    this.emit(at ? { e: 'sfx', id, x: at.x, z: at.z } : { e: 'sfx', id });
  }
  private ach(id: (typeof ACHIEVEMENTS)[number]) {
    if (this.s.ach.includes(id)) return;
    this.s.ach.push(id);
    this.emit({ e: 'ach', id });
  }
  private has(research: string) {
    return this.s.research.done.includes(research);
  }
  private spend(n: number, key: keyof Ledger) {
    this.s.money -= n;
    (this.s.ledger[key] as number) += n;
  }
  private near(pl: Player, pos: Vec3 | null, r = C.REACH): boolean {
    return !!pos && Math.hypot(pl.x - pos.x, pl.z - pos.z) <= r;
  }
  /** Server screens are used at the machine; managing from elsewhere needs the remote management research. */
  private atServer(pl: Player, sv: Server): boolean {
    return this.has('ipmi') || this.near(pl, devPos(this.s, sv.id));
  }
  private cablesOf(dev: string): Cable[] {
    return Object.values(this.s.cables).filter((c) => c.a.d === dev || c.b?.d === dev);
  }
  private removeCables(dev: string) {
    for (const c of this.cablesOf(dev)) this.dropCable(c);
  }
  private dropCable(c: Cable) {
    if (c.hold) { const p = this.s.players[c.hold]; if (p?.hold?.id === c.id) p.hold = null; }
    delete this.s.cables[c.id];
  }
  /** Number of ports of a kind a device offers. */
  portCap(dev: string, k: 'pwr' | 'net'): number {
    const s = this.s;
    if (dev === 'router') return k === 'net' ? UPLINK_LEVELS[s.infra.uplink].ports : 0;
    if (dev.startsWith('pdu:')) { const r = s.racks[dev.slice(4)]; return r && k === 'pwr' ? PDU_LEVELS[r.pdu].outlets : 0; }
    const sv = s.servers[dev];
    if (sv) return sv.loc.t !== 'rack' ? 0 : k === 'pwr' ? 1 : sv.nic ? 1 : 0;
    const sw = s.switches[dev];
    if (sw) return k === 'pwr' ? 1 : (partOf(sw.model, 'switch')?.ports ?? 0);
    return 0;
  }
  private freePort(dev: string, k: 'pwr' | 'net'): number {
    const used = new Set<number>();
    for (const c of this.cablesOf(dev)) if (c.k === k) used.add(c.a.d === dev ? c.a.p : c.b!.p);
    const cap = this.portCap(dev, k);
    for (let i = 0; i < cap; i++) if (!used.has(i)) return i;
    return -1;
  }
  private rackOfDev(dev: string): string | null {
    const sv = this.s.servers[dev];
    if (sv) return sv.loc.t === 'rack' ? sv.loc.rack : null;
    return this.s.switches[dev]?.rack ?? null;
  }
  /** Occupied units of a rack (index 1..units). */
  occupied(rack: string): boolean[] {
    const occ: boolean[] = Array(RACK.units + 1).fill(false);
    for (const sv of Object.values(this.s.servers)) if (sv.loc.t === 'rack' && sv.loc.rack === rack) {
      for (let i = 0; i < unitsOf(sv.case); i++) occ[sv.loc.u + i] = true;
    }
    for (const sw of Object.values(this.s.switches)) if (sw.rack === rack) occ[sw.u] = true;
    return occ;
  }
  private fitUnit(rack: string, want: number, h: number): number {
    const occ = this.occupied(rack);
    const ok = (u: number) => { if (u < 1 || u + h - 1 > RACK.units) return false; for (let i = 0; i < h; i++) if (occ[u + i]) return false; return true; };
    for (let d = 0; d <= RACK.units; d++) { if (ok(want - d)) return want - d; if (ok(want + d)) return want + d; }
    return -1;
  }
  private supply(): boolean {
    const f = this.s.infra;
    return f.grid || (f.ups > 0 && f.upsWm > 0 && !f.upsTrip);
  }
  private feedOf(dev: string): string | null {
    for (const c of this.cablesOf(dev)) if (c.k === 'pwr' && c.b) {
      const other = c.a.d === dev ? c.b.d : c.a.d;
      if (other.startsWith('pdu:')) return other.slice(4);
    }
    return null;
  }
  private powered(dev: string): boolean {
    const rk = this.feedOf(dev);
    const rack = rk ? this.s.racks[rk] : null;
    return !!rack && !rack.trip && this.supply();
  }
  private hasBackup(): boolean {
    return Object.values(this.s.servers).some((v) => v.svc === 'backup' && v.pw === 'on' && v.online && !v.lost);
  }
  private wipe(sv: Server) {
    sv.raid = null; sv.lost = false; sv.os = null; sv.svc = null; sv.job = null;
  }
  private checkArray(sv: Server) {
    if (sv.raid && !sv.lost && !raidAlive(sv.raid, sv.disks)) {
      sv.lost = true; sv.os = null; sv.svc = null; sv.job = null;
      this.toast('t.dataLost', 'bad', { s: sv.name });
      this.sfx('error', devPos(this.s, sv.id));
    }
  }
  /** Power is cut without a clean shutdown. */
  private hardOff(sv: Server, why: string) {
    const wasOn = sv.pw === 'on';
    if (sv.pw === 'off') return;
    sv.pw = 'off'; sv.t = 0; sv.job = null;
    if (wasOn && sv.os) sv.dirty = true;
    this.toast(why, 'bad', { s: sv.name });
    if (wasOn && this.s.mode !== 'tutorial' && rnd(this.s) < 0.05) {
      const ok = sv.disks.filter((d) => d.h === 0);
      if (ok.length) { ok[Math.floor(rnd(this.s) * ok.length)].h = 2; this.toast('t.diskDamaged', 'warn', { s: sv.name }); this.checkArray(sv); }
    }
  }
  private markPost(sv: Server, to?: string) {
    const res = postCheck(sv);
    sv.post = res.errors; sv.warn = res.warnings;
    if (res.errors.length) {
      this.s.stats.postFail++;
      this.ach('boot-fail');
      this.toast('t.postFail', 'warn', { s: sv.name }, to);
      this.sfx('error', devPos(this.s, sv.id));
    } else {
      if (!sv.okOnce) { sv.okOnce = true; this.s.stats.built++; this.ach('first-server'); }
      this.sfx('beep', devPos(this.s, sv.id));
    }
    return res;
  }
  private unassign(sv: Server) {
    for (const id of sv.contracts) { const c = this.s.contracts[id]; if (c) c.server = null; }
    sv.contracts = [];
  }
  /** Takes a contract off its server. */
  private detach(c: Contract) {
    const sv = c.server ? this.s.servers[c.server] : null;
    if (sv) sv.contracts = sv.contracts.filter((id) => id !== c.id);
    c.server = null;
  }
  /** Requirements of the contracts a server serves, without `except`. */
  private reqsOn(sv: Server, except?: string): Req[] {
    return sv.contracts.flatMap((id) => (id !== except && this.s.contracts[id] ? [this.s.contracts[id].req] : []));
  }

  // ---------------------------------------------------------------- players

  addPlayer(pid: string, name: string): Player {
    const s = this.s;
    let p = s.players[pid];
    const clean = String(name || 'Tech').replace(/[<>&"']/g, '').slice(0, 16) || 'Tech';
    if (p) { p.on = true; p.name = clean; }
    else {
      const used = new Set(Object.values(s.players).map((q) => q.col));
      let col = 0;
      while (used.has(col)) col++;
      const n = Object.keys(s.players).length;
      p = s.players[pid] = { id: pid, name: clean, col, x: FIX.spawn.x + (n % 2) * 0.8, z: FIX.spawn.z + Math.floor(n / 2) * 0.8, yaw: 0, pitch: 0, on: true, hold: null };
    }
    const online = Object.values(s.players).filter((q) => q.on).length;
    if (online >= 2) this.ach('coop');
    if (online >= 4) this.ach('full-house');
    return p;
  }

  /** A player lost the connection: what they carried is put down. */
  dropPlayer(pid: string) {
    const p = this.s.players[pid];
    if (!p) return;
    this.release(p);
    p.on = false;
  }
  removePlayer(pid: string) {
    this.dropPlayer(pid);
    delete this.s.players[pid];
  }
  private release(p: Player) {
    const h = p.hold;
    if (!h) return;
    const room = roomAt(p.x, p.z);
    const at = room && this.s.rooms[room.id].owned ? { x: p.x, z: p.z } : FIX.spawn;
    const loc = { t: 'floor' as const, x: r2(at.x), z: r2(at.z), r: 0 };
    if (h.k === 'server' && this.s.servers[h.id]) this.s.servers[h.id].loc = loc;
    if (h.k === 'item' && this.s.items[h.id]) this.s.items[h.id].loc = loc;
    if (h.k === 'cable' && this.s.cables[h.id]) delete this.s.cables[h.id];
    p.hold = null;
  }

  // ---------------------------------------------------------------- commands

  /** Applies a player input. Invalid input is rejected with a message for that player. */
  apply(pid: string, cmd: Cmd): boolean {
    const pl = this.s.players[pid];
    if (!pl || !cmd || typeof cmd !== 'object') return false;
    // Ids come from clients: only plain tokens that cannot name inherited object properties.
    for (const [k, v] of Object.entries(cmd)) {
      if (typeof v === 'string' && k !== 'name' && (!/^[A-Za-z0-9_:]{1,40}$/.test(v) || v in Object.prototype)) return false;
    }
    try {
      const err = this.exec(pl, cmd);
      if (err) { this.toast('r.' + err, 'warn', undefined, pid); return false; }
      return true;
    } catch {
      return false;
    }
  }

  private exec(pl: Player, cmd: Cmd): string | void {
    const s = this.s;
    switch (cmd.c) {
      case 'move': {
        if (!num(cmd.x) || !num(cmd.z) || !num(cmd.yaw) || !num(cmd.pitch)) return;
        pl.x = r2(Math.max(-2, Math.min(32, cmd.x))); pl.z = r2(Math.max(-2, Math.min(24, cmd.z)));
        pl.yaw = r2(cmd.yaw); pl.pitch = r2(cmd.pitch);
        return;
      }
      case 'ping': {
        if (!num(cmd.x) || !num(cmd.y) || !num(cmd.z)) return;
        this.emit({ e: 'ping', pid: pl.id, x: r2(cmd.x), y: r2(cmd.y), z: r2(cmd.z) });
        return;
      }
      case 'grab': {
        if (pl.hold) return 'hands_full';
        if (!str(cmd.id)) return 'gone';
        const pos = devPos(s, cmd.id);
        const sv = s.servers[cmd.id];
        if (sv) {
          if (sv.loc.t === 'hand') return 'taken';
          if (!this.near(pl, pos)) return 'too_far';
          if (sv.loc.t === 'rack') { if (sv.pw !== 'off') return 'power_off_first'; this.removeCables(sv.id); }
          sv.loc = { t: 'hand', p: pl.id }; pl.hold = { k: 'server', id: sv.id };
          this.sfx('grab', pos);
          return;
        }
        const it = s.items[cmd.id];
        if (it) {
          if (it.loc.t === 'hand') return 'taken';
          if (!this.near(pl, pos)) return 'too_far';
          it.loc = { t: 'hand', p: pl.id }; pl.hold = { k: 'item', id: it.id };
          this.sfx('grab', pos);
          return;
        }
        const sw = s.switches[cmd.id];
        if (sw) {
          if (!this.near(pl, pos)) return 'too_far';
          this.removeCables(sw.id);
          delete s.switches[sw.id];
          const id = this.nid('i');
          s.items[id] = { id, kind: 'part', part: sw.model, loc: { t: 'hand', p: pl.id } };
          pl.hold = { k: 'item', id };
          this.sfx('grab', pos);
          return;
        }
        return 'gone';
      }
      case 'drop': {
        const h = pl.hold;
        if (!h) return;
        if (h.k === 'cable') { const c = s.cables[h.id]; if (c) this.dropCable(c); pl.hold = null; return; }
        if (!num(cmd.x) || !num(cmd.z)) return 'bad_spot';
        const room = roomAt(cmd.x, cmd.z);
        if (!room || !s.rooms[room.id].owned || Math.hypot(cmd.x - pl.x, cmd.z - pl.z) > 4) return 'bad_spot';
        const x = Math.max(room.x0 + 0.4, Math.min(room.x1 - 0.4, cmd.x));
        const z = Math.max(room.z0 + 0.4, Math.min(room.z1 - 0.4, cmd.z));
        const loc = { t: 'floor' as const, x: r2(x), z: r2(z), r: num(cmd.r) ? r2(cmd.r) : 0 };
        if (h.k === 'server') s.servers[h.id].loc = loc; else s.items[h.id].loc = loc;
        pl.hold = null;
        this.sfx('drop', { x, y: 0, z });
        return;
      }
      case 'unpack': {
        const h = pl.hold;
        if (!h || h.k !== 'item') return 'nothing_to_unpack';
        if (!this.near(pl, FIX.bench)) return 'too_far';
        const it = s.items[h.id];
        if (it.kind === 'crate') for (const [p, n] of Object.entries(it.parts ?? {})) s.inv[p] = (s.inv[p] ?? 0) + n;
        else if (it.part) s.inv[it.part] = (s.inv[it.part] ?? 0) + 1;
        delete s.items[it.id];
        pl.hold = null;
        this.sfx('unpack', FIX.bench);
        return;
      }
      case 'benchPlace': {
        const h = pl.hold;
        if (!h || h.k !== 'server') return 'need_server';
        if (!this.near(pl, FIX.bench)) return 'too_far';
        const slot = this.freeBench(cmd.slot);
        if (slot < 0) return 'bench_full';
        s.servers[h.id].loc = { t: 'bench', slot };
        pl.hold = null;
        this.sfx('drop', FIX.bench);
        return;
      }
      case 'benchNew': {
        if (!partOf(cmd.case, 'case') || !(s.inv[cmd.case] > 0)) return 'no_part';
        const slot = this.freeBench(cmd.slot);
        if (slot < 0) return 'bench_full';
        s.inv[cmd.case]--;
        const id = this.nid('s');
        s.servers[id] = newServer(id, cmd.case, { t: 'bench', slot });
        this.sfx('click', FIX.bench);
        return;
      }
      case 'benchAdd': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        const p = PARTS[cmd.part];
        if (!p || !(s.inv[cmd.part] > 0)) return 'no_part';
        const err = canInstall(sv, cmd.part);
        if (err) return 'bench_' + err;
        s.inv[cmd.part]--;
        if (p.kind === 'mb') sv.mb = p.id;
        else if (p.kind === 'cpu') sv.cpus.push(p.id);
        else if (p.kind === 'ram') sv.ram.push(p.id);
        else if (p.kind === 'disk') { sv.disks.push({ p: p.id, h: 0 }); this.wipe(sv); }
        else if (p.kind === 'psu') { sv.psu = p.id; sv.psuBad = 0; sv.psuWarn = false; }
        else if (p.kind === 'nic') sv.nic = p.id;
        sv.post = []; sv.warn = [];
        this.sfx('click', FIX.bench);
        return;
      }
      case 'benchRemove': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        const back = (id: string | null) => { if (id) s.inv[id] = (s.inv[id] ?? 0) + 1; };
        const i = num(cmd.i) ? Math.floor(cmd.i) : 0;
        if (cmd.kind === 'cpu') back(sv.cpus.splice(i, 1)[0] ?? null);
        else if (cmd.kind === 'ram') back(sv.ram.splice(i, 1)[0] ?? null);
        else if (cmd.kind === 'nic') { back(sv.nic); sv.nic = null; }
        else if (cmd.kind === 'psu') { if (sv.psuBad === 0) back(sv.psu); sv.psu = null; sv.psuBad = 0; sv.psuWarn = false; }
        else if (cmd.kind === 'disk') { const d = sv.disks.splice(i, 1)[0]; if (d && d.h !== 2) back(d.p); this.wipe(sv); }
        else if (cmd.kind === 'mb') {
          back(sv.mb); sv.mb = null;
          sv.cpus.forEach(back); sv.cpus = [];
          sv.ram.forEach(back); sv.ram = [];
          back(sv.nic); sv.nic = null;
          const keep = sv.disks.filter((d) => partOf(d.p, 'disk')?.dtype !== 'nvme');
          if (keep.length !== sv.disks.length) { sv.disks.forEach((d) => { if (!keep.includes(d) && d.h !== 2) back(d.p); }); sv.disks = keep; this.wipe(sv); }
        }
        sv.post = []; sv.warn = [];
        this.sfx('click', FIX.bench);
        return;
      }
      case 'benchTest': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        const res = this.markPost(sv, pl.id);
        if (!res.errors.length) this.toast('t.postOk', 'good', { s: sv.name }, pl.id);
        return;
      }
      case 'scrap': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'bench') return 'not_on_bench';
        const back = (id: string | null) => { if (id) s.inv[id] = (s.inv[id] ?? 0) + 1; };
        back(sv.case); back(sv.mb); sv.cpus.forEach(back); sv.ram.forEach(back); back(sv.nic);
        if (sv.psuBad === 0) back(sv.psu);
        sv.disks.forEach((d) => { if (d.h !== 2) back(d.p); });
        this.unassign(sv);
        delete s.servers[sv.id];
        return;
      }
      case 'sell': {
        const p = PARTS[cmd.part];
        const n = num(cmd.n) ? Math.floor(cmd.n) : 0;
        if (!p || n < 1 || !(s.inv[cmd.part] >= n)) return 'no_part';
        s.inv[cmd.part] -= n;
        s.money += Math.round(p.price * 0.5 * n);
        this.sfx('cash');
        return;
      }
      case 'take': {
        if (pl.hold) return 'hands_full';
        const p = PARTS[cmd.part];
        if (!p || !['disk', 'psu', 'fan', 'switch'].includes(p.kind)) return 'no_part';
        if (!(s.inv[cmd.part] > 0)) return 'no_part';
        if (!this.near(pl, FIX.bench)) return 'too_far';
        s.inv[cmd.part]--;
        const id = this.nid('i');
        s.items[id] = { id, kind: 'part', part: p.id, loc: { t: 'hand', p: pl.id } };
        pl.hold = { k: 'item', id };
        this.sfx('grab', FIX.bench);
        return;
      }
      case 'rackInsert': {
        const h = pl.hold;
        const rack = s.racks[cmd.rack];
        if (!h || !rack) return 'need_device';
        if (!num(cmd.u)) return 'no_space';
        const d = rackDef(rack.id)!;
        if (!this.near(pl, { x: d.x, y: 0, z: d.z })) return 'too_far';
        if (h.k === 'server') {
          const sv = s.servers[h.id];
          const u = this.fitUnit(rack.id, Math.floor(cmd.u), unitsOf(sv.case));
          if (u < 0) return 'no_space';
          sv.loc = { t: 'rack', rack: rack.id, u };
          pl.hold = null;
        } else if (h.k === 'item' && partOf(s.items[h.id]?.part, 'switch')) {
          const u = this.fitUnit(rack.id, Math.floor(cmd.u), 1);
          if (u < 0) return 'no_space';
          const id = this.nid('w');
          s.switches[id] = { id, model: s.items[h.id].part!, rack: rack.id, u, hasPw: false, up: false };
          delete s.items[h.id];
          pl.hold = null;
        } else return 'need_device';
        this.sfx('rack', { x: d.x, y: 0, z: d.z });
        return;
      }
      case 'cableStart': {
        if (pl.hold) return 'hands_full';
        if (!str(cmd.dev) || (cmd.k !== 'pwr' && cmd.k !== 'net')) return 'bad_port';
        const pos = devPos(s, cmd.dev);
        if (!this.near(pl, pos)) return 'too_far';
        if (this.portCap(cmd.dev, cmd.k) < 1) return cmd.k === 'net' && s.servers[cmd.dev] ? 'no_nic' : 'bad_port';
        const p = this.freePort(cmd.dev, cmd.k);
        if (p < 0) return 'no_free_port';
        const id = this.nid('c');
        s.cables[id] = { id, k: cmd.k, a: { d: cmd.dev, p }, b: null, hold: pl.id };
        pl.hold = { k: 'cable', id };
        this.sfx('plug', pos);
        return;
      }
      case 'cableEnd': {
        const h = pl.hold;
        const c = h?.k === 'cable' ? s.cables[h.id] : null;
        if (!c) return 'need_cable';
        if (!str(cmd.dev) || cmd.dev === c.a.d) return 'bad_port';
        const pos = devPos(s, cmd.dev);
        if (!this.near(pl, pos)) return 'too_far';
        const a = c.a.d, b = cmd.dev;
        if (this.portCap(b, c.k) < 1) return c.k === 'net' && s.servers[b] ? 'no_nic' : 'bad_port';
        if (c.k === 'pwr') {
          const pdu = a.startsWith('pdu:') ? a : b.startsWith('pdu:') ? b : null;
          const dev = pdu === a ? b : a;
          if (!pdu || dev.startsWith('pdu:')) return 'pwr_needs_pdu';
          if (this.rackOfDev(dev) !== pdu.slice(4)) return 'cable_short';
        } else {
          const kind = (d: string) => (d === 'router' ? 'R' : s.servers[d] ? 'S' : 'W');
          const pair = kind(a) + kind(b);
          if (pair === 'SS' || pair === 'RR') return 'bad_link';
          if (Object.values(s.cables).some((x) => x.k === 'net' && x.b && ((x.a.d === a && x.b.d === b) || (x.a.d === b && x.b.d === a)))) return 'already_linked';
        }
        const p = this.freePort(b, c.k);
        if (p < 0) return 'no_free_port';
        c.b = { d: b, p }; c.hold = null; pl.hold = null;
        this.sfx('plug', pos);
        return;
      }
      case 'cableCancel': {
        if (pl.hold?.k === 'cable') { const c = s.cables[pl.hold.id]; if (c) this.dropCable(c); pl.hold = null; }
        return;
      }
      case 'unplug': {
        const c = s.cables[cmd.cable];
        if (!c) return 'gone';
        if (c.hold) return 'taken';
        if (!this.near(pl, devPos(s, c.a.d)) && !(c.b && this.near(pl, devPos(s, c.b.d)))) return 'too_far';
        this.sfx('plug', devPos(s, c.a.d));
        delete s.cables[c.id];
        return;
      }
      case 'power': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.loc.t !== 'rack') return 'not_in_rack';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (cmd.on) {
          if (sv.pw !== 'off') return;
          if (!this.powered(sv.id)) return 'no_power';
          sv.pw = 'boot'; sv.t = C.BOOT + (sv.dirty ? C.FSCK : 0); sv.post = []; sv.warn = [];
          this.sfx('click', devPos(s, sv.id));
        } else {
          if (sv.pw === 'off' || sv.pw === 'down') return;
          if (cmd.force || sv.pw !== 'on') { if (sv.pw === 'on' && sv.os) sv.dirty = true; sv.pw = 'off'; sv.t = 0; sv.job = null; }
          else { sv.pw = 'down'; sv.t = C.SHUTDOWN; sv.job = null; }
          this.sfx('click', devPos(s, sv.id));
        }
        return;
      }
      case 'setRaid': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.pw !== 'on') return 'not_running';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (sv.job) return 'busy';
        if ((cmd.level === 'raid5' || cmd.level === 'raid10') && !this.has('raid5')) return 'need_research';
        const info = raidInfo(cmd.level, sv.disks.map((d) => partOf(d.p, 'disk')?.tb ?? 0));
        if (!info || !info.valid) return 'raid_disks';
        if (sv.disks.some((d) => d.h >= 2)) return 'raid_bad_disk';
        sv.raid = null; sv.lost = false; sv.os = null; sv.svc = null;
        sv.job = { k: 'raid', v: cmd.level, left: C.JOB_RAID, total: C.JOB_RAID };
        return;
      }
      case 'installOs': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.pw !== 'on') return 'not_running';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (sv.job) return 'busy';
        if (!sv.raid || sv.lost) return 'need_raid';
        const os = OS_LIST.find((o) => o.id === cmd.os);
        if (!os) return 'bad_choice';
        if (os.price > s.money) return 'no_money';
        if (os.price) this.spend(os.price, 'buy');
        const t = Math.round(C.JOB_OS * (this.hasBackup() ? 0.5 : 1));
        sv.os = null; sv.svc = null;
        sv.job = { k: 'os', v: os.id, left: t, total: t };
        return;
      }
      case 'installSvc': {
        const sv = s.servers[cmd.server];
        if (!sv || sv.pw !== 'on') return 'not_running';
        if (!this.atServer(pl, sv)) return 'need_ipmi';
        if (sv.job) return 'busy';
        if (!sv.os || sv.lost) return 'need_os';
        if (!SERVICES.includes(cmd.svc) || !osSupports(sv.os, cmd.svc)) return 'os_no_svc';
        const t = Math.round(C.JOB_SVC * (this.hasBackup() ? 0.5 : 1));
        sv.svc = null;
        sv.job = { k: 'svc', v: cmd.svc, left: t, total: t };
        return;
      }
      case 'throttle': {
        const sv = s.servers[cmd.server];
        if (sv) sv.thr = !!cmd.on;
        return;
      }
      case 'name': {
        const sv = s.servers[cmd.server];
        if (sv && typeof cmd.name === 'string') sv.name = cmd.name.replace(/[<>&"']/g, '').trim().slice(0, 14) || sv.name;
        return;
      }
      case 'swap': {
        const h = pl.hold;
        const sv = s.servers[cmd.server];
        const it = h?.k === 'item' ? s.items[h.id] : null;
        const p = it?.part ? PARTS[it.part] : null;
        if (!sv || !it || !p) return 'need_spare';
        if (!this.near(pl, devPos(s, sv.id))) return 'too_far';
        if (p.kind === 'fan') {
          if (!sv.fanBad && !sv.fanWarn) return 'nothing_to_swap';
          sv.fanBad = false; sv.fanWarn = false;
        } else if (p.kind === 'psu') {
          if (sv.psuBad === 0 && !sv.psuWarn && sv.pw !== 'off') return 'nothing_to_swap';
          sv.psu = p.id; sv.psuBad = 0; sv.psuWarn = false;
        } else if (p.kind === 'disk') {
          let i = num(cmd.i) ? Math.floor(cmd.i) : sv.disks.findIndex((d) => d.h === 2);
          if (i < 0) i = sv.disks.findIndex((d) => d.h === 1);
          const old = sv.disks[i];
          const oldP = old ? partOf(old.p, 'disk') : null;
          if (!old || !oldP || old.h === 0 || old.h === 3) return 'nothing_to_swap';
          if ((p.dtype === 'nvme') !== (oldP.dtype === 'nvme')) return 'swap_type';
          if (sv.raid && !sv.lost && p.tb < oldP.tb) return 'swap_small';
          const live = !!sv.raid && !sv.lost;
          sv.disks[i] = live ? { p: p.id, h: 3, rb: rebuildTime(p.id) } : { p: p.id, h: 0 };
          if (live) this.checkArray(sv);
          if (sv.pw === 'on' && !sv.lost) { s.stats.swaps++; this.ach('hot-swap'); }
        } else return 'need_spare';
        delete s.items[it.id];
        pl.hold = null;
        this.sfx('click', devPos(s, sv.id));
        this.toast('t.swapped', 'good', { s: sv.name }, pl.id);
        return;
      }
      case 'order': {
        if (!cmd.parts || typeof cmd.parts !== 'object') return 'bad_order';
        let cost = 0, count = 0;
        const parts: Record<string, number> = {};
        for (const [id, n] of Object.entries(cmd.parts)) {
          const p = PARTS[id];
          if (!p || !num(n) || n < 1 || n > 99) return 'bad_order';
          if (p.research && !this.has(p.research)) return 'need_research';
          parts[id] = Math.floor(n); cost += p.price * Math.floor(n); count += Math.floor(n);
        }
        if (!count || count > 200) return 'bad_order';
        cost += cmd.express ? Math.max(60, Math.round(cost * 0.12)) : C.SHIPPING;
        if (cost > s.money) return 'no_money';
        this.spend(cost, 'buy');
        const id = this.nid('d');
        const fast = s.mode === 'tutorial' ? 8 : cmd.express ? C.DELIVERY_EXPRESS : C.DELIVERY;
        s.orders[id] = { id, parts, eta: s.time + fast };
        this.sfx('cash');
        this.toast('t.ordered', 'info', { t: fast });
        return;
      }
      case 'accept': {
        const o = s.offers[cmd.offer];
        if (!o) return 'gone';
        const id = this.nid('k');
        const sv = o.renew ? s.servers[o.renew] : null;
        s.contracts[id] = {
          id, cust: o.cust, req: o.req, sla: o.sla, pay: o.pay, days: o.days, traffic: o.traffic, tier: o.tier,
          start: s.time, end: s.time + o.days * C.DAY, server: null, grace: s.time + C.GRACE, D: 0, breach: false, earned: 0, ddos: 1, up: false,
        };
        delete s.offers[o.id];
        if (sv && !unmetShared(sv, o.req, this.reqsOn(sv)).length) { sv.contracts.push(id); s.contracts[id].server = sv.id; }
        this.toast('t.accepted', 'good', { c: o.cust });
        this.emit({ e: 'save' });
        return;
      }
      case 'decline': {
        delete s.offers[cmd.offer];
        return;
      }
      case 'assign': {
        const c = s.contracts[cmd.contract];
        if (!c) return 'gone';
        if (cmd.server === null) { this.detach(c); return; }
        const sv = s.servers[cmd.server];
        if (!sv) return 'gone';
        if (c.server === sv.id) return;
        // A server serves several contracts, as long as each fits and together they fit into its cores, RAM and storage.
        const miss = unmetShared(sv, c.req, this.reqsOn(sv));
        if (miss.length) return 'req_' + miss[0];
        this.detach(c);
        c.server = sv.id; sv.contracts.push(c.id);
        this.toast('t.assigned', 'good', { s: sv.name, c: c.cust });
        return;
      }
      case 'cancel': {
        const c = s.contracts[cmd.contract];
        if (!c) return 'gone';
        this.endContract(c);
        const pen = Math.round(c.pay * 12);
        this.spend(pen, 'pen');
        s.rep = Math.max(0, s.rep - 2);
        this.toast('t.cancelled', 'warn', { c: c.cust, n: pen });
        return;
      }
      case 'research': {
        const n = RESEARCH_BY_ID[cmd.id];
        if (!n || this.has(n.id)) return 'bad_choice';
        if (s.research.cur) return 'research_busy';
        if (s.mode === 'career' && s.stage < n.stage) return 'need_stage';
        if (n.req.some((r) => !this.has(r))) return 'need_research';
        if (n.cost > s.money) return 'no_money';
        this.spend(n.cost, 'buy');
        s.research.cur = { id: n.id, left: n.time };
        return;
      }
      case 'buyRoom': {
        const def = ROOM[cmd.room];
        const room = s.rooms[cmd.room];
        if (!def || !room || room.owned) return 'bad_choice';
        if (!roomUnlocked(s, def.id)) return 'need_stage';
        if (def.price > s.money) return 'no_money';
        this.spend(def.price, 'buy');
        room.owned = true; room.temp = C.T_AMBIENT;
        if (def.id === 'hall') this.ach('the-hall');
        this.toast('t.roomBought', 'good');
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'buyRack': {
        const def = ROOM[cmd.room];
        if (!def || !s.rooms[cmd.room]?.owned) return 'bad_choice';
        const slot = num(cmd.slot) ? Math.floor(cmd.slot) : -1;
        const id = rackId(def.id, slot);
        if (!def.slots[slot] || s.racks[id]) return 'bad_choice';
        if (C.RACK_PRICE > s.money) return 'no_money';
        this.spend(C.RACK_PRICE, 'buy');
        s.racks[id] = { id, room: def.id, slot, pdu: 0, trip: false, ov: 0, load: 0 };
        this.sfx('cash');
        return;
      }
      case 'upgrade': {
        const cap = stageOf(s);
        if (cmd.what === 'cool') {
          const room = s.rooms[cmd.target ?? ''];
          const def = ROOM[cmd.target ?? ''];
          if (!room?.owned || !def) return 'bad_choice';
          const next = room.cool + 1;
          if (next > def.maxCool || !COOL_LEVELS[next]) return 'max_level';
          if (next > cap.cool) return 'need_stage';
          if (next >= 3 && !this.has('cool2')) return 'need_research';
          if (COOL_LEVELS[next].price > s.money) return 'no_money';
          this.spend(COOL_LEVELS[next].price, 'buy');
          room.cool = next;
        } else if (cmd.what === 'ups') {
          const next = s.infra.ups + 1;
          if (!UPS_LEVELS[next]) return 'max_level';
          if (next > cap.ups) return 'need_stage';
          if (next >= 3 && !this.has('ups2')) return 'need_research';
          if (UPS_LEVELS[next].price > s.money) return 'no_money';
          this.spend(UPS_LEVELS[next].price, 'buy');
          s.infra.ups = next; s.infra.upsWm = UPS_LEVELS[next].wm;
        } else if (cmd.what === 'uplink') {
          const next = s.infra.uplink + 1;
          if (!UPLINK_LEVELS[next]) return 'max_level';
          if (next > cap.uplink) return 'need_stage';
          if (UPLINK_LEVELS[next].price > s.money) return 'no_money';
          this.spend(UPLINK_LEVELS[next].price, 'buy');
          s.infra.uplink = next;
        } else if (cmd.what === 'pdu') {
          const rack = s.racks[cmd.target ?? ''];
          if (!rack) return 'bad_choice';
          const next = rack.pdu + 1;
          if (!PDU_LEVELS[next]) return 'max_level';
          if (!this.has('pdu2')) return 'need_research';
          if (PDU_LEVELS[next].price > s.money) return 'no_money';
          this.spend(PDU_LEVELS[next].price, 'buy');
          rack.pdu = next;
        } else return 'bad_choice';
        this.sfx('cash');
        this.emit({ e: 'save' });
        return;
      }
      case 'ddos': {
        if (cmd.a === 'sub') { if (!this.has('ddos')) return 'need_research'; s.infra.ddosSub = true; }
        else if (cmd.a === 'unsub') s.infra.ddosSub = false;
        else if (cmd.a === 'scrub') {
          const inc = Object.values(s.incidents).find((i) => i.k === 'ddos' && !i.scrub);
          if (!inc) return 'bad_choice';
          if (C.SCRUB_PRICE > s.money) return 'no_money';
          this.spend(C.SCRUB_PRICE, 'fees');
          inc.scrub = true;
          this.toast('t.scrubOn', 'good');
        }
        return;
      }
      case 'repair': {
        const room = s.rooms[cmd.room];
        if (!room || !room.owned || room.coolBad === 0 || room.coolBad === 3) return 'nothing_to_repair';
        this.spend(C.REPAIR_COST, 'fees');
        if (room.coolBad === 1) { room.coolBad = 0; this.toast('t.coolServiced', 'good'); }
        else { room.coolBad = 3; room.fix = C.REPAIR_TIME; this.toast('t.coolRepair', 'info', { t: C.REPAIR_TIME }); }
        return;
      }
      case 'breaker': {
        const rack = s.racks[cmd.rack];
        if (!rack || !rack.trip) return;
        rack.trip = false; rack.ov = 0;
        this.sfx('click');
        return;
      }
      case 'loan': {
        const n = num(cmd.n) ? Math.floor(cmd.n) : 0;
        if (n <= 0) return 'bad_choice';
        if (cmd.a === 'take') {
          if (s.loan + n > maxLoan(s)) return 'loan_max';
          s.loan += n; s.money += n;
        } else {
          const pay = Math.min(n, Math.ceil(s.loan), Math.floor(s.money));
          if (pay <= 0) return 'no_money';
          s.loan = Math.max(0, s.loan - pay); s.money -= pay;
        }
        this.sfx('cash');
        return;
      }
      default:
        return 'bad_choice';
    }
  }

  private freeBench(want: number): number {
    const used = new Set<number>();
    for (const sv of Object.values(this.s.servers)) if (sv.loc.t === 'bench') used.add(sv.loc.slot);
    const n = FIX.benchSlots.length;
    if (num(want) && want >= 0 && want < n && !used.has(Math.floor(want))) return Math.floor(want);
    for (let i = 0; i < n; i++) if (!used.has(i)) return i;
    return -1;
  }

  private endContract(c: Contract) {
    this.detach(c);
    for (const inc of Object.values(this.s.incidents)) if (inc.k === 'ddos' && inc.target === c.id) delete this.s.incidents[inc.id];
    delete this.s.contracts[c.id];
  }

  // ---------------------------------------------------------------- simulation step

  /** Advances the simulation by dt game minutes. */
  step(dt: number) {
    const s = this.s;
    s.time += dt;
    this.tick++;
    this.stepDeliveries();
    this.stepResearch(dt);
    this.stepServers(dt);
    this.stepPower(dt);
    this.stepNetwork();
    this.stepThermal(dt);
    this.stepContracts(dt);
    this.stepCosts(dt);
    this.stepIncidents();
    this.stepOffers();
    if (this.tick % 8 === 0) this.stepProgress();
    const day = Math.floor(s.time / C.DAY);
    if (day > s.ledger.day) {
      s.ledgerPrev = s.ledger;
      s.ledger = emptyLedger(day);
      if (s.loan > 0) s.loan = Math.round(s.loan * 1.03);
      this.emit({ e: 'save' });
    }
  }

  private stepDeliveries() {
    const s = this.s;
    for (const o of Object.values(s.orders)) {
      if (s.time < o.eta) continue;
      const used = new Set<number>();
      for (const it of Object.values(s.items)) if (it.loc.t === 'ramp') used.add(it.loc.i);
      let spot = -1;
      for (let i = 0; i < C.RAMP_SPOTS; i++) if (!used.has(i)) { spot = i; break; }
      if (spot < 0) {
        if (!this.warned.has('ramp')) { this.warned.add('ramp'); this.toast('t.rampFull', 'warn'); }
        continue;
      }
      this.warned.delete('ramp');
      const id = this.nid('i');
      s.items[id] = { id, kind: 'crate', parts: o.parts, loc: { t: 'ramp', i: spot } };
      delete s.orders[o.id];
      this.toast('t.delivered', 'info');
      this.sfx('delivery', FIX.rampSpots[spot] ? { ...FIX.rampSpots[spot], y: 0 } : null);
    }
  }

  private stepResearch(dt: number) {
    const cur = this.s.research.cur;
    if (!cur) return;
    cur.left -= dt;
    if (cur.left > 0) return;
    this.s.research.done.push(cur.id);
    this.s.research.cur = null;
    this.toast('t.researchDone', 'good', { r: cur.id });
    this.sfx('good');
    if (this.s.research.done.length >= RESEARCH.length) this.ach('research-all');
    this.emit({ e: 'save' });
  }

  private stepServers(dt: number) {
    for (const sv of Object.values(this.s.servers)) {
      if (sv.pw === 'boot') {
        sv.t -= dt;
        if (sv.t <= 0) {
          const res = this.markPost(sv);
          sv.pw = res.errors.length ? 'fail' : 'on';
          sv.t = 0;
          if (!res.errors.length) sv.dirty = false;
        }
      } else if (sv.pw === 'down') {
        sv.t -= dt;
        if (sv.t <= 0) { sv.pw = 'off'; sv.t = 0; sv.dirty = false; }
      } else if (sv.pw === 'on') {
        const job = sv.job;
        if (job) {
          job.left = r2(job.left - dt);
          if (job.left <= 0) {
            sv.job = null;
            if (job.k === 'raid') { sv.raid = job.v as Server['raid']; sv.lost = false; if (job.v !== 'single' && job.v !== 'raid0') this.ach('first-raid'); }
            else if (job.k === 'os') sv.os = job.v as Server['os'];
            else sv.svc = job.v as Server['svc'];
            this.sfx('beep', devPos(this.s, sv.id));
          }
        }
        for (const d of sv.disks) if (d.h === 3) {
          d.rb = r2((d.rb ?? 0) - dt);
          if (d.rb <= 0) { d.h = 0; delete d.rb; this.toast('t.rebuilt', 'good', { s: sv.name }); }
        }
      }
    }
  }

  private stepPower(dt: number) {
    const s = this.s;
    const f = s.infra;
    const supply = this.supply();
    const eff = this.has('eff') ? 0.88 : 1;
    const feed = new Map<string, string>();
    for (const c of Object.values(s.cables)) if (c.k === 'pwr' && c.b) {
      const pdu = c.a.d.startsWith('pdu:') ? c.a.d : c.b.d;
      feed.set(pdu === c.a.d ? c.b.d : c.a.d, pdu.slice(4));
    }
    for (const r of Object.values(s.racks)) r.load = 0;
    const live = (dev: string) => { const r = s.racks[feed.get(dev) ?? '']; return !!r && !r.trip && supply; };
    for (const sv of Object.values(s.servers)) {
      sv.hasPw = sv.loc.t === 'rack' && live(sv.id);
      if (!sv.hasPw && sv.pw !== 'off') {
        this.hardOff(sv, 't.powerLost');
        if (!f.grid) for (const inc of Object.values(s.incidents)) if (inc.k === 'outage' && inc.ph === 1) inc.hurt = true;
      }
      const serving = sv.pw === 'on' && sv.contracts.some((id) => s.contracts[id]?.up);
      sv.draw = sv.hasPw ? serverDraw(sv, sv.pw === 'on' ? (serving ? 1 : 0.2) : sv.pw === 'boot' ? 0.5 : 0.1, eff) : 0;
      if (sv.hasPw) s.racks[feed.get(sv.id)!].load += sv.draw;
    }
    for (const sw of Object.values(s.switches)) {
      sw.hasPw = live(sw.id);
      if (sw.hasPw) s.racks[feed.get(sw.id)!].load += partOf(sw.model, 'switch')?.watts ?? 0;
    }
    let it = 0;
    for (const r of Object.values(s.racks)) {
      const cap = PDU_LEVELS[r.pdu].cap;
      if (r.trip) { r.load = 0; continue; }
      if (r.load > cap) {
        if (r.ov === 0) { this.toast('t.pduOver', 'warn', { r: r.id, t: C.PDU_TRIP_AFTER }); this.sfx('alarm'); }
        r.ov = r2(r.ov + dt);
        if (r.ov >= C.PDU_TRIP_AFTER) { r.trip = true; r.ov = 0; this.toast('t.pduTrip', 'bad', { r: r.id }); this.sfx('trip'); }
      } else r.ov = 0;
      it += r.load;
    }
    f.itLoad = Math.round(it);
    const ups = UPS_LEVELS[f.ups];
    if (!f.grid) {
      if (f.ups > 0 && !f.upsTrip && f.upsWm > 0) {
        f.upsWm = Math.max(0, Math.round(f.upsWm - it * dt));
        if (it > ups.cap) {
          if (f.upsOv === 0) this.toast('t.upsOver', 'bad', { t: C.UPS_TRIP_AFTER });
          f.upsOv = r2(f.upsOv + dt);
          if (f.upsOv >= C.UPS_TRIP_AFTER) { f.upsTrip = true; this.toast('t.upsTrip', 'bad'); this.sfx('trip'); }
        } else f.upsOv = 0;
        if (f.upsWm <= 0) this.toast('t.upsEmpty', 'bad');
      }
    } else {
      f.upsTrip = false; f.upsOv = 0;
      if (f.upsWm < ups.wm) f.upsWm = Math.min(ups.wm, Math.round(f.upsWm + ups.cap * 0.6 * dt));
    }
  }

  private stepNetwork() {
    const s = this.s;
    const adj = new Map<string, { to: string; cable: string }[]>();
    const link = (a: string, b: string, cable: string) => { (adj.get(a) ?? adj.set(a, []).get(a)!).push({ to: b, cable }); };
    for (const c of Object.values(s.cables)) if (c.k === 'net' && c.b) { link(c.a.d, c.b.d, c.id); link(c.b.d, c.a.d, c.id); }
    const via = new Map<string, { parent: string; cable: string }>();
    const seen = new Set<string>(['router']);
    const queue = ['router'];
    while (queue.length) {
      const n = queue.shift()!;
      for (const e of adj.get(n) ?? []) {
        if (seen.has(e.to)) continue;
        seen.add(e.to);
        via.set(e.to, { parent: n, cable: e.cable });
        const sw = s.switches[e.to];
        if (sw && sw.hasPw) queue.push(e.to);
      }
    }
    for (const sw of Object.values(s.switches)) sw.up = sw.hasPw && seen.has(sw.id);
    const speed = (d: string) => (d === 'router' ? Math.max(1000, UPLINK_LEVELS[s.infra.uplink].mbps) : s.servers[d] ? (partOf(s.servers[d].nic, 'nic')?.mbps ?? 0) : (partOf(s.switches[d]?.model, 'switch')?.mbps ?? 0));
    const load = new Map<string, number>();
    const demand = new Map<string, number>();
    let total = 0;
    for (const sv of Object.values(s.servers)) {
      sv.online = sv.pw === 'on' && !!sv.nic && seen.has(sv.id);
      if (!sv.online) continue;
      // All contracts of a server share its network card and the path to the router.
      let d = 0;
      for (const id of sv.contracts) {
        const c = s.contracts[id];
        if (c && this.ready(sv, c)) d += c.traffic * (c.ddos > 1 && !sv.thr ? c.ddos : 1);
      }
      if (!d) continue;
      demand.set(sv.id, d);
      total += d;
      for (let n = sv.id; via.has(n); n = via.get(n)!.parent) load.set(via.get(n)!.cable, (load.get(via.get(n)!.cable) ?? 0) + d);
    }
    const wanF = total > 0 ? Math.min(1, UPLINK_LEVELS[s.infra.uplink].mbps / total) : 1;
    s.infra.wan = Math.round(total);
    for (const sv of Object.values(s.servers)) {
      let nf = wanF;
      if (demand.has(sv.id)) for (let n = sv.id; via.has(n); n = via.get(n)!.parent) {
        const e = via.get(n)!;
        const cap = Math.min(speed(n), speed(e.parent));
        const l = load.get(e.cable) ?? 0;
        if (l > cap) nf = Math.min(nf, cap / l);
      }
      sv.nf = r2(nf);
    }
  }

  /**
   * Is the server ready to serve the contract? Contracts are served in the order they were assigned: when parts
   * were taken out later and the server no longer has enough for all, the last ones go without.
   */
  private ready(sv: Server, c: Contract): boolean {
    if (sv.pw !== 'on' || sv.job || !sv.os || !sv.svc || !sv.raid || sv.lost) return false;
    const i = sv.contracts.indexOf(c.id);
    const before = sv.contracts.slice(0, Math.max(0, i)).flatMap((id) => (this.s.contracts[id] ? [this.s.contracts[id].req] : []));
    return unmetShared(sv, c.req, before).length === 0;
  }

  private stepThermal(dt: number) {
    const s = this.s;
    const heat: Record<string, number> = {};
    for (const sv of Object.values(s.servers)) if (sv.loc.t === 'rack' && sv.draw) { const r = s.racks[sv.loc.rack]; if (r) heat[r.room] = (heat[r.room] ?? 0) + sv.draw; }
    for (const sw of Object.values(s.switches)) if (sw.hasPw) { const r = s.racks[sw.rack]; if (r) heat[r.room] = (heat[r.room] ?? 0) + (partOf(sw.model, 'switch')?.watts ?? 0); }
    let coolEl = 0;
    for (const room of Object.values(s.rooms)) {
      if (!room.owned) continue;
      const def = ROOM[room.id];
      const h = heat[room.id] ?? 0;
      if (room.coolBad === 3) { room.fix = r2(room.fix - dt); if (room.fix <= 0) { room.coolBad = 0; room.fix = 0; this.toast('t.coolFixed', 'good'); } }
      let cap = COOL_LEVELS[room.cool].cap * (this.has('contain') ? 1.3 : 1);
      if (room.coolBad >= 2) cap = 0;
      else if (!s.infra.grid) cap *= C.COOL_EMERGENCY;
      const cool = Math.min(cap, Math.max(0, h + (room.temp - C.T_AMBIENT) * def.loss * 5));
      coolEl += cool / C.COP;
      const dT = ((h - cool - (room.temp - C.T_AMBIENT) * def.loss) / (def.cth + h * C.CTH_PER_W)) * dt;
      room.temp = Math.round(Math.max(10, Math.min(90, room.temp + dT)) * 1000) / 1000;
      room.heat = Math.round(h);
      const hot = room.temp >= 32;
      if (hot && !this.warned.has('hot:' + room.id)) { this.warned.add('hot:' + room.id); this.toast('t.roomHot', 'warn', { room: room.id, t: Math.round(room.temp) }); this.sfx('alarm'); }
      if (!hot && room.temp < 29) this.warned.delete('hot:' + room.id);
    }
    s.infra.load = Math.round(s.infra.itLoad + (s.infra.grid ? coolEl : 0));
    for (const sv of Object.values(s.servers)) {
      const rack = sv.loc.t === 'rack' ? s.racks[sv.loc.rack] : null;
      const base = rack ? s.rooms[rack.room].temp : C.T_AMBIENT;
      sv.temp = r1(base + (sv.pw !== 'off' ? 2 + (sv.fanBad ? C.FAN_PENALTY : 0) : 0));
      if (sv.pw !== 'off' && sv.temp >= C.T_SHUTDOWN) {
        this.hardOff(sv, 't.thermalOff');
        if (rack) for (const inc of Object.values(s.incidents)) if (inc.k === 'cooling' && inc.target === rack.room) inc.hurt = true;
      }
    }
  }

  private stepContracts(dt: number) {
    const s = this.s;
    let rate = 0;
    const decay = Math.exp(-dt / C.SLA_WINDOW);
    // Quality per contract; a server shows the worst of its contracts.
    const quality = new Map<string, number>();
    for (const sv of Object.values(s.servers)) {
      if (sv.contracts.some((id) => !s.contracts[id])) sv.contracts = sv.contracts.filter((id) => s.contracts[id]);
      let worst = sv.contracts.length ? 1 : 0;
      for (const id of sv.contracts) {
        const c = s.contracts[id];
        let q = 0;
        if (sv.online && this.ready(sv, c)) q = r2(Math.min(sv.nf, sv.temp >= C.T_THROTTLE ? 0.6 : 1, sv.thr && c.ddos > 1 ? 0.6 : 1));
        quality.set(id, q);
        worst = Math.min(worst, q);
      }
      sv.q = r2(worst);
    }
    for (const c of Object.values(s.contracts)) {
      const sv = c.server ? s.servers[c.server] : null;
      if (c.server && !sv?.contracts.includes(c.id)) c.server = null;
      const q = c.server ? quality.get(c.id) ?? 0 : 0;
      const wasUp = c.up;
      c.up = q >= 0.5;
      if (c.up && !wasUp) { this.ach('first-contract'); c.grace = 0; }
      if (q > 0) {
        const hourly = c.pay * (q >= 0.9 ? 1 : q) * (c.breach ? 0.5 : 1);
        const inc = (hourly * dt) / 60;
        s.money += inc; s.ledger.inc += inc; s.stats.earned += inc; c.earned = r2(c.earned + inc);
        rate += hourly;
      }
      if (s.time >= c.grace) c.D += (q >= 0.9 ? 0 : 1 - q) * dt;
      c.D = Math.round(c.D * decay * 1000) / 1000;
      const budget = slaBudget(c.sla);
      const breach = c.D > budget;
      if (breach && !c.breach) {
        const pen = Math.round(c.pay * 6);
        this.spend(pen, 'pen');
        s.rep = Math.max(0, s.rep - 2);
        s.stats.cleanAt = s.time;
        this.toast('t.breach', 'bad', { c: c.cust, n: pen });
        this.sfx('alarm');
        this.hurtDdos();
      } else if (!breach && c.breach) this.toast('t.breachOver', 'good', { c: c.cust });
      c.breach = breach;
      if (breach) s.rep = Math.max(0, s.rep - (dt / C.DAY) * 4);
      else if (c.up) s.rep = Math.min(100, s.rep + (dt / C.DAY) * 0.9 * (1 - s.rep / 108));
      if (c.D > budget * 3 + 45) {
        const pen = Math.round(c.pay * 24);
        this.spend(pen, 'pen');
        s.rep = Math.max(0, s.rep - 4 - c.tier);
        s.stats.lost++;
        this.endContract(c);
        this.toast('t.lost', 'bad', { c: c.cust, n: pen });
        this.hurtDdos();
        this.emit({ e: 'save' });
        continue;
      }
      if (s.time >= c.end) {
        const bonus = Math.round(c.pay * 24 * c.days * 0.08);
        s.money += bonus; s.ledger.inc += bonus; s.stats.earned += bonus; s.stats.done++;
        if (!c.breach) s.rep = Math.min(100, s.rep + 1 + c.tier * 0.4);
        const server = c.server;
        this.endContract(c);
        this.toast('t.completed', 'good', { c: c.cust, n: bonus });
        this.sfx('good');
        if (!c.breach && s.mode !== 'tutorial') {
          const id = this.nid('o');
          s.offers[id] = { id, cust: c.cust, req: c.req, sla: c.sla, pay: Math.round(c.pay * 1.06), days: c.days, traffic: c.traffic, exp: s.time + 600, tier: c.tier, renew: server ?? undefined };
        }
        this.emit({ e: 'save' });
      }
    }
    s.rate = r1(rate);
    s.rep = r2(s.rep);
    s.money = r2(s.money);
  }

  private hurtDdos() {
    for (const inc of Object.values(this.s.incidents)) if (inc.k === 'ddos' && inc.ph === 1) inc.hurt = true;
  }

  private stepCosts(dt: number) {
    const s = this.s;
    const f = costFactor(s);
    if (!f) return;
    const power = (s.infra.load / 1000) * (C.KWH / 60) * dt * f;
    let rent = 0;
    for (const r of Object.values(s.rooms)) if (r.owned) rent += ROOM[r.id].rent;
    rent = (rent / C.DAY) * dt * f;
    const fees = ((UPLINK_LEVELS[s.infra.uplink].fee + (s.infra.ddosSub ? C.DDOS_SUB_FEE : 0)) / C.DAY) * dt * f;
    s.ledger.power += power; s.ledger.rent += rent; s.ledger.fees += fees;
    s.money = r2(s.money - power - rent - fees);
  }

  // ---------------------------------------------------------------- incidents

  private stepIncidents() {
    const s = this.s;
    for (const inc of Object.values(s.incidents)) {
      if (inc.ph === 0) { if (s.time >= inc.at) this.activate(inc); }
      else this.runIncident(inc);
    }
    if (s.diff === 0 || s.mode === 'tutorial' || s.time < s.nextInc) return;
    const serving = Object.values(s.contracts).some((c) => c.up);
    if (!serving) { s.nextInc = s.time + 120; return; }
    const kind = this.chooseIncident();
    if (!kind) { s.nextInc = s.time + 90; return; }
    this.spawnIncident(kind);
    const st = faultStage(s);
    // Normal: a fault about every 12 real minutes early on, every 5 at the end of the career.
    const base = s.diff === 1 ? 800 : s.diff === 3 ? 380 : 560;
    const stageF = 1.3 - 0.75 * Math.min(1, Math.max(0, (st - 2) / 14));
    s.nextInc = Math.round(s.time + base * stageF * (0.7 + rnd(s) * 0.6));
  }

  private targetsFor(k: IncidentKind): string[] {
    const s = this.s;
    const busy = new Set(Object.values(s.incidents).filter((i) => i.k === k).map((i) => i.target));
    const running = Object.values(s.servers).filter((v) => v.pw === 'on' && v.loc.t === 'rack' && !busy.has(v.id));
    switch (k) {
      case 'disk': return running.filter((v) => v.disks.some((d) => d.h === 0) && !v.disks.some((d) => d.h === 1)).map((v) => v.id);
      case 'psu': return running.filter((v) => v.psu && !v.psuWarn && v.psuBad === 0).map((v) => v.id);
      case 'fan': return running.filter((v) => !v.fanBad && !v.fanWarn).map((v) => v.id);
      case 'outage': return s.infra.grid && !busy.size ? ['grid'] : [];
      case 'cooling': return Object.values(s.rooms).filter((r) => r.owned && r.coolBad === 0 && r.heat > 0 && !busy.has(r.id)).map((r) => r.id);
      case 'ddos': return Object.values(s.contracts).filter((c) => c.up && c.req.svc !== 'backup' && c.req.svc !== 'storage' && !busy.has(c.id)).map((c) => c.id);
    }
  }

  private chooseIncident(): IncidentKind | null {
    const s = this.s;
    const major = (k: IncidentKind) => k === 'outage' || k === 'cooling' || k === 'ddos';
    const active = Object.values(s.incidents);
    const majors = active.filter((i) => major(i.k)).length;
    const minors = active.length - majors;
    const hard = s.diff === 3 ? 1 : 0;
    const weights: Record<IncidentKind, number> = { disk: 4, psu: 1.5, fan: 2, cooling: 1.3, outage: 1.2, ddos: 1.5 };
    const options = faultsEnabled(s).filter((k) => (major(k) ? majors < 1 + hard : minors < 2 + hard) && this.targetsFor(k).length > 0);
    if (!options.length) return null;
    const fresh = options.find((k) => !s.ach.includes('seen:' + k));
    if (fresh) return fresh;
    let roll = rnd(s) * options.reduce((a, k) => a + weights[k], 0);
    for (const k of options) { roll -= weights[k]; if (roll <= 0) return k; }
    return options[0];
  }

  /** Starts an incident with a warning phase. Also used by tests. */
  spawnIncident(k: IncidentKind, target?: string, lead?: number): Incident | null {
    const s = this.s;
    const targets = target ? [target] : this.targetsFor(k);
    if (!targets.length) return null;
    const t = targets[Math.floor(rnd(s) * targets.length)];
    const warnFor = lead ?? (s.diff === 3 ? 80 : 120) + (this.has('monitor') ? 60 : 0);
    const st = faultStage(s);
    const inc: Incident = { id: this.nid('x'), k, target: t, n: 0, at: s.time + warnFor, until: 0, ph: 0, scrub: false, hurt: false };
    if (!s.ach.includes('seen:' + k)) s.ach.push('seen:' + k);
    const sv = s.servers[t];
    if (k === 'disk') {
      const idx = sv.disks.map((d, i) => (d.h === 0 ? i : -1)).filter((i) => i >= 0);
      inc.n = idx[Math.floor(rnd(s) * idx.length)];
      sv.disks[inc.n].h = 1;
      this.toast('i.diskWarn', 'warn', { s: sv.name, n: inc.n + 1, t: warnFor });
    } else if (k === 'psu') { sv.psuWarn = true; this.toast('i.psuWarn', 'warn', { s: sv.name, t: warnFor }); }
    else if (k === 'fan') { sv.fanWarn = true; this.toast('i.fanWarn', 'warn', { s: sv.name, t: warnFor }); }
    else if (k === 'outage') {
      // One to a little over three hours: a battery sized for the load bridges it, an overloaded one does not.
      inc.until = inc.at + 60 + Math.round(rnd(s) * (60 + st * 5));
      this.toast('i.outageWarn', 'warn', { t: warnFor });
      // Fair warning when the battery cannot carry what is running: there is still time to shut servers down.
      const ups = UPS_LEVELS[s.infra.ups];
      if (s.infra.ups > 0 && s.infra.itLoad > ups.cap) this.toast('i.upsSmall', 'bad', { l: Math.round(s.infra.itLoad), c: ups.cap });
      else if (s.infra.ups === 0) this.toast('i.upsNone', 'warn');
      if (s.infra.ups > 0) for (const room of Object.values(s.rooms)) {
        const cap = COOL_LEVELS[room.cool].cap * (this.has('contain') ? 1.3 : 1) * C.COOL_EMERGENCY;
        if (room.owned && room.heat > cap) this.toast('i.coolEmergency', 'warn', { room: room.id, h: room.heat, c: Math.round(cap) });
      }
    } else if (k === 'cooling') { s.rooms[t].coolBad = 1; this.toast('i.coolWarn', 'warn', { room: t, t: warnFor }); }
    else if (k === 'ddos') {
      inc.n = Math.round(6 + rnd(s) * (4 + st * 0.5));
      inc.until = inc.at + 150 + Math.round(rnd(s) * 150);
      this.toast('i.ddosWarn', 'warn', { c: s.contracts[t]?.cust ?? '', t: warnFor });
    }
    s.incidents[inc.id] = inc;
    this.sfx('warn');
    return inc;
  }

  private activate(inc: Incident) {
    const s = this.s;
    inc.ph = 1;
    const sv = s.servers[inc.target];
    const end = () => { delete s.incidents[inc.id]; };
    switch (inc.k) {
      case 'disk': {
        const d = sv?.disks[inc.n];
        if (!sv || !d || d.h !== 1) { if (sv) this.toast('i.avoided', 'good', { s: sv.name }); return end(); }
        d.h = 2;
        this.toast('i.diskFail', 'bad', { s: sv.name, n: inc.n + 1 });
        this.sfx('error', devPos(s, sv.id));
        this.checkArray(sv);
        return end();
      }
      case 'psu': {
        if (!sv || !sv.psuWarn) { if (sv) this.toast('i.avoided', 'good', { s: sv.name }); return end(); }
        sv.psuWarn = false; sv.psuBad++;
        const redundant = partOf(sv.psu, 'psu')?.redundant && sv.psuBad < 2;
        if (redundant) this.toast('i.psuDegraded', 'warn', { s: sv.name });
        else this.hardOff(sv, 'i.psuFail');
        this.sfx('error', devPos(s, sv.id));
        return end();
      }
      case 'fan': {
        if (!sv || !sv.fanWarn) { if (sv) this.toast('i.avoided', 'good', { s: sv.name }); return end(); }
        sv.fanWarn = false; sv.fanBad = true;
        this.toast('i.fanFail', 'bad', { s: sv.name });
        this.sfx('error', devPos(s, sv.id));
        return end();
      }
      case 'outage':
        s.infra.grid = false;
        this.toast('i.outage', 'bad', { t: Math.round(inc.until - s.time) });
        this.sfx('alarm');
        return;
      case 'cooling': {
        const room = s.rooms[inc.target];
        if (!room || room.coolBad !== 1) { this.toast('i.coolAvoided', 'good'); return end(); }
        room.coolBad = 2;
        this.toast('i.coolFail', 'bad', { room: room.id });
        this.sfx('alarm');
        return;
      }
      case 'ddos':
        if (!s.contracts[inc.target]) return end();
        this.toast('i.ddos', 'bad', { c: s.contracts[inc.target].cust });
        this.sfx('alarm');
        return;
    }
  }

  private runIncident(inc: Incident) {
    const s = this.s;
    if (inc.k === 'outage') {
      if (s.time < inc.until) return;
      s.infra.grid = true;
      if (!inc.hurt) { s.stats.outOk++; this.ach('first-outage'); }
      this.toast('i.outageOver', 'good');
      delete s.incidents[inc.id];
    } else if (inc.k === 'cooling') {
      const room = s.rooms[inc.target];
      if (room && room.coolBad !== 0) return;
      if (!inc.hurt) { s.stats.coolOk++; this.ach('cool-head'); }
      delete s.incidents[inc.id];
    } else if (inc.k === 'ddos') {
      const c = s.contracts[inc.target];
      if (!c) { delete s.incidents[inc.id]; return; }
      if (s.time >= inc.until) {
        c.ddos = 1;
        if (!inc.hurt) { s.stats.ddosOk++; this.ach('ddos-survived'); }
        this.toast('i.ddosOver', 'good', { c: c.cust });
        delete s.incidents[inc.id];
        return;
      }
      c.ddos = s.infra.ddosSub || inc.scrub ? r2(1 + (inc.n - 1) * 0.04) : inc.n;
    } else delete s.incidents[inc.id];
  }

  // ---------------------------------------------------------------- offers, career, achievements

  private stepOffers() {
    const s = this.s;
    for (const o of Object.values(s.offers)) if (s.time >= o.exp) delete s.offers[o.id];
    if (s.mode === 'tutorial' || s.time < s.nextOffer) return;
    const open = Object.values(s.offers).filter((o) => !o.renew).length;
    const max = Math.min(7, 3 + Math.floor(s.rep / 25));
    if (open < max) { const id = this.nid('o'); s.offers[id] = makeOffer(s, id); if (open === 0) this.sfx('offer'); }
    s.nextOffer = Math.round(s.time + (open === 0 ? 15 : 40 + rnd(s) * 50));
  }

  private stepProgress() {
    const s = this.s;
    if (s.mode === 'career' && s.stage <= LAST_STAGE) {
      const st = STAGES[s.stage - 1];
      if (st.goals.every((g) => goalProgress(s, g).done)) {
        s.money += st.reward; s.ledger.inc += st.reward;
        const n = s.stage;
        s.stage++;
        if (n === 3) this.ach('stage-3');
        if (n === 6) this.ach('stage-6');
        if (n === 9) this.ach('stage-9');
        if (n === 12) this.ach('stage-12');
        if (n === LAST_STAGE) this.ach('career-done');
        this.emit({ e: 'stage', n: s.stage });
        this.sfx('good');
        this.emit({ e: 'save' });
      }
    }
    if (s.rep >= 50) this.ach('rep-50');
    if (s.rep >= 90) this.ach('rep-90');
    if (s.money >= 1e6) this.ach('millionaire');
    const serving = Object.values(s.contracts).filter((c) => c.up);
    if (serving.length >= 10) this.ach('ten-contracts');
    if (serving.length >= 5 && s.time - s.stats.cleanAt >= 7 * C.DAY) this.ach('clean-week');
    if (!s.ach.includes('storage-100')) {
      if (servedTb(s, serving) >= 100) this.ach('storage-100');
    }
    if (!s.ach.includes('full-rack')) for (const r of Object.keys(s.racks)) if (this.occupied(r).slice(1).every(Boolean)) this.ach('full-rack');
  }
}

/** Rooms a player may walk in, for clients and tests. */
export function ownedRooms(s: SimState): RoomId[] {
  return Object.values(s.rooms).filter((r) => r.owned).map((r) => r.id);
}
