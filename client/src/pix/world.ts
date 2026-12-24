// Everything that changes during play: racks and their devices, loose things, cables, the players and the marks above them.
// Racks are painted into small pictures of their own and only painted again when something in them changed.
import { FIX, MOON, ROOMS, fiberSite, siteAt, partOf, rackDef, rackId, slotFree, unitsOf, type Look, type Server, type SimState, FURN_BY_ID, type Furn } from '@dcs/shared';
import { R, dashRect, line, makeCanvas, tag, type G, type Rect } from './draw';
import { BENCH, BENCH_LIFT, RACK_H, RACK_W, ROUTER, fiberRect, crateRect, partRect, rackLabel, rackRect, serverRect, slotRect, wx, wy } from './geo';
import { JACKETS, LED, PAL, PLAYER_COLORS, blinkOn, cableColor, calmNow, idHash } from './pal';
import type { Prop } from './scene';
import { watchMarks } from './watchmarks';
import { loadAt, loadBox, loadTag, teamFloor, teamMarks } from './team';
import { Life } from './life';
import { findFloor } from './finds';
import { furnAt, furnPic, furnRect } from './furn';
import { settings } from '../settings';
import { BOT_H, TECH_H, arrow, carried, crate, handAt, looseServer, part, qpu, rack, robot, technician, type Carry, type Facing, type RackDevice, type RackLook } from './sprites';

/** The local player as the picture needs it. */
export interface Me { x: number; z: number; facing: Facing; step: number }

/** A rack's picture for each phase of the blinking lights: switching phase only swaps pictures, it paints nothing. */
interface RackPic { rect: Rect; pics: { canvas: HTMLCanvasElement; g: G; key: string }[]; cur: number }
interface Thing { sortY: number; draw: (g: G) => void }
interface Avatar { x: number; z: number; facing: Facing; phase: number; step: number }
interface Bot { x: number; z: number; phase: number }
const BOT_FACING: Facing[] = ['down', 'left', 'up', 'right'];
interface Ping { name: string; col: string; x: number; y: number; until: number }

/** Colours of the three status lights of a server: power, network, alert. */
export function serverLeds(sv: Server, on: boolean): [string, string, string] {
  const pw = sv.pw === 'on' ? LED.green : sv.pw === 'boot' ? (on ? LED.amber : LED.off) : sv.pw === 'down' ? LED.amber : sv.pw === 'fail' ? LED.red : LED.off;
  const net = sv.online ? (sv.q > 0 && on ? LED.blueDim : LED.blue) : LED.off;
  let alert: string = LED.off;
  if (sv.lost || sv.disks.some((d) => d.h === 2) || sv.fanBad || sv.psuBad > 0 || sv.gpuH?.some((h) => h === 2)) alert = on ? LED.red : LED.off;
  else if (sv.disks.some((d) => d.h === 3)) alert = on ? LED.amber : LED.off;
  else if (sv.disks.some((d) => d.h === 1) || sv.fanWarn || sv.psuWarn || sv.gpuH?.some((h) => h === 1)) alert = LED.amber;
  return [pw, net, alert];
}

const facingOf = (yaw: number): Facing => {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  return Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 'right' : 'left') : fz > 0 ? 'down' : 'up';
};

export class WorldView {
  /** The cat, the janitor and the visitors (only in this browser, see life.ts). */
  life = new Life();
  private racks = new Map<string, RackPic>();
  private things: Thing[] = [];
  private slots: Rect[] = [];
  private links: { a: [number, number]; b: [number, number]; col: string; lane: number }[] = [];
  private held: { from: [number, number]; pid: string; col: string }[] = [];
  private carry = new Map<string, Carry>();
  private avatars = new Map<string, Avatar>();
  private bots = new Map<string, Bot>();
  private thief: Bot | null = null;
  private pings: Ping[] = [];
  /** The frame around what the player can use right now, and the spot the tutorial points at (pixels of the world). */
  highlight: Rect | null = null;
  guide: { x: number; y: number } | null = null;
  /** Places a team job sends the player to; the picture shows an arrow to those outside of it. */
  marks: { x: number; y: number }[] = [];

  /** Where a cable leaves a device, as a point of the picture. */
  private outlet(s: SimState, dev: string): [number, number] | null {
    if (dev === 'router') return [ROUTER.x + ROUTER.w - 3, ROUTER.y + 2];
    const fs = fiberSite(dev);
    if (fs) { const f = fiberRect(fs); return [f.x + f.w - 3, f.y + 2]; }
    const sv = s.servers[dev];
    const id = dev.startsWith('pdu:') ? dev.slice(4) : sv?.loc.t === 'rack' ? sv.loc.rack : s.switches[dev]?.rack;
    const r = id ? rackRect(id) : null;
    return r ? [r.x + RACK_W - 2, r.y + 2] : null;
  }

  /** Reads the state: which racks look different, where loose things lie, which cables run between racks. */
  sync(s: SimState, on: boolean) {
    const net = new Map<string, string>(), pwr = new Set<string>(), ports = new Map<string, [number, string][]>(), bundle = new Map<string, string[]>();
    const rackOf = (dev: string): string | null => {
      if (dev === 'router' || fiberSite(dev)) return dev;
      const sv = s.servers[dev];
      return sv ? (sv.loc.t === 'rack' ? sv.loc.rack : null) : s.switches[dev]?.rack ?? null;
    };
    this.links = []; this.held = [];
    for (const c of Object.values(s.cables)) {
      const col = cableColor(c);
      if (!c.b) {
        const from = c.hold ? this.outlet(s, c.a.d) : null;
        if (from && c.hold) this.held.push({ from, pid: c.hold, col });
        continue;
      }
      for (const end of [c.a, c.b]) {
        if (c.k === 'pwr') { pwr.add(end.d); continue; }
        net.set(end.d, col);
        if (s.switches[end.d]) { const l = ports.get(end.d) ?? []; l.push([end.p, col]); ports.set(end.d, l); }
      }
      if (c.k !== 'net') continue;
      const ra = rackOf(c.a.d), rb = rackOf(c.b.d);
      if (!ra || !rb || ra === rb) continue;
      const a = this.outlet(s, c.a.d), b = this.outlet(s, c.b.d);
      if (a && b) this.links.push({ a, b, col, lane: idHash(c.id) % 3 });
      for (const r of [ra, rb]) if (r !== 'router' && !fiberSite(r)) { const l = bundle.get(r) ?? []; l.push(col); bundle.set(r, l); }
    }

    // Racks: collect what is in each, then paint those that changed.
    const looks = new Map<string, RackLook>();
    const liveRacks = new Set<string>();
    for (const v of Object.values(s.servers)) if (v.loc.t === 'rack' && v.pw !== 'off') liveRacks.add(v.loc.rack);
    for (const r of Object.values(s.racks)) {
      const d = rackDef(r.id);
      if (!d) continue;
      const live = liveRacks.has(r.id);
      looks.set(r.id, { label: rackLabel(r.id), front: d.dir === 0, liq: !!r.liq, cluster: !!r.cluster, lamp: r.trip ? (on ? LED.red : LED.off) : r.ov > 0 ? LED.amber : live ? LED.green : LED.greenDim, devices: [], bundle: bundle.get(r.id) ?? [] });
    }
    for (const sv of Object.values(s.servers)) {
      if (sv.loc.t !== 'rack') continue;
      looks.get(sv.loc.rack)?.devices.push({ u: sv.loc.u, n: unitsOf(sv.case), sw: false, leds: serverLeds(sv, on), net: net.get(sv.id) ?? null, pwr: pwr.has(sv.id), ...(sv.gpus?.length ? { gpu: sv.gpus.length } : {}) });
    }
    for (const sw of Object.values(s.switches)) {
      const list = (ports.get(sw.id) ?? []).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
      const dev: RackDevice = { u: sw.u, n: 1, sw: true, leds: [sw.hasPw ? LED.green : LED.off, sw.up ? (on ? LED.blue : LED.blueDim) : LED.off], net: null, pwr: pwr.has(sw.id), ports: list };
      looks.get(sw.rack)?.devices.push(dev);
    }
    for (const [id, look] of looks) {
      look.devices.sort((a, b) => a.u - b.u);
      const key = JSON.stringify(look);
      let pic = this.racks.get(id);
      if (!pic) {
        const two = [0, 1].map(() => { const [canvas, g] = makeCanvas(RACK_W + 2, RACK_H + 1); return { canvas, g, key: '' }; });
        pic = { rect: rackRect(id)!, pics: two, cur: 0 };
        this.racks.set(id, pic);
      }
      pic.cur = on ? 1 : 0;
      const p = pic.pics[pic.cur];
      if (p.key === key) continue;
      p.key = key;
      p.g.clearRect(0, 0, RACK_W + 2, RACK_H + 1);
      rack(p.g, 1, 0, look);
    }
    for (const id of [...this.racks.keys()]) if (!looks.has(id)) this.racks.delete(id);

    this.slots = [];
    for (const room of ROOMS) {
      if (!s.rooms[room.id]?.owned) continue;
      room.slots.forEach((sl, i) => { if (!s.call && slotFree(s, rackId(room.id, i))) this.slots.push(slotRect(sl.x, sl.z)); });
    }

    // Loose things, and what the players carry.
    this.things = [];
    this.carry.clear();
    for (const sv of Object.values(s.servers)) {
      const l = sv.loc, units = unitsOf(sv.case);
      if (l.t === 'hand') { this.carry.set(l.p, { kind: 'server', units }); continue; }
      if (l.t !== 'floor' && l.t !== 'bench') continue;
      const p = l.t === 'bench' ? FIX.benchSlots[l.slot] : l;
      if (!p) continue;
      const r = serverRect(p.x, p.z, sv.case, l.t === 'bench' ? BENCH_LIFT : 0), leds = serverLeds(sv, on);
      this.things.push({ sortY: l.t === 'bench' ? BENCH.y + BENCH.h : r.y + r.h, draw: (g) => looseServer(g, r.x, r.y, units, leds) });
    }
    for (const it of Object.values(s.items)) {
      const l = it.loc, flat = !!partOf(it.part, 'switch');
      if (l.t === 'hand') { this.carry.set(l.p, { kind: it.kind === 'crate' ? 'crate' : flat ? 'switch' : 'part' }); continue; }
      const p = l.t === 'floor' ? l : l.t === 'ramp' ? FIX.rampSpots[l.i] : null;
      if (!p) continue;
      if (it.kind === 'crate') { const r = crateRect(p.x, p.z); this.things.push({ sortY: r.y + r.h, draw: (g) => crate(g, r.x, r.y) }); }
      else { const r = partRect(p.x, p.z, flat); this.things.push({ sortY: r.y + r.h, draw: (g) => part(g, r.x, r.y, flat) }); }
    }
    for (const h of this.held) if (!this.carry.has(h.pid)) this.carry.set(h.pid, { kind: 'cable', color: h.col });
  }

  /** Per-frame work: the other players glide to where the game says they are, and walk while they do. */
  frame(s: SimState, me: string, dt: number) {
    if (settings.life && !s.call) this.life.update(s, dt); else this.life.rest();
    const k = 1 - Math.exp(-dt * 12);
    for (const p of Object.values(s.players)) {
      if (p.id === me) continue;
      let av = this.avatars.get(p.id);
      if (!av) { av = { x: p.x, z: p.z, facing: facingOf(p.yaw), phase: 0, step: 0 }; this.avatars.set(p.id, av); }
      const dx = (p.x - av.x) * k, dz = (p.z - av.z) * k, moved = Math.hypot(dx, dz);
      av.x += dx; av.z += dz;
      av.facing = facingOf(p.yaw);
      if (moved > dt * 0.4) { av.phase += moved * 3.2; av.step = 1 + (Math.floor(av.phase) % 2); } else av.step = 0;
    }
    for (const id of [...this.avatars.keys()]) if (!s.players[id]) this.avatars.delete(id);
    // Robots glide the same way; their tracks turn with the distance they cover.
    for (const r of Object.values(s.robots ?? {})) {
      let b = this.bots.get(r.id);
      if (!b) { b = { x: r.x, z: r.z, phase: 0 }; this.bots.set(r.id, b); }
      // A robot that was moved far (a new robot, a loaded game) jumps there.
      if (Math.hypot(r.x - b.x, r.z - b.z) > 3) { b.x = r.x; b.z = r.z; }
      const dx = (r.x - b.x) * k, dz = (r.z - b.z) * k;
      b.x += dx; b.z += dz;
      b.phase += Math.hypot(dx, dz) * 14;
      if (r.task?.ph === 'work') b.phase += dt * 1.5;
    }
    for (const id of [...this.bots.keys()]) if (!s.robots?.[id]) this.bots.delete(id);
    const b = s.intruder;
    if (!b) this.thief = null;
    else {
      const th = (this.thief ??= { x: b.x, z: b.z, phase: 0 });
      const dx = (b.x - th.x) * k, dz = (b.z - th.z) * k;
      th.x += dx; th.z += dz; th.phase += Math.hypot(dx, dz) * 3.2;
    }
  }

  private prints: { x: number; y: number }[] = [];
  private lastPrint = new Map<string, { x: number; y: number; step: number }>();
  /** A footprint whenever the other foot comes down. */
  private print(id: string, x: number, y: number, step: number) {
    const l = this.lastPrint.get(id);
    if (l && (l.step === step || Math.hypot(l.x - x, l.y - y) < 7)) return;
    this.lastPrint.set(id, { x, y, step });
    this.prints.push({ x: Math.round(x) + (step === 1 ? -4 : 2), y: Math.round(y) });
    if (this.prints.length > 160) this.prints.shift();
  }

  /** Furniture: the piece being set up right now, and when each was last used (seconds of the picture's clock). */
  ghost: { k: string; c: number; x: number; z: number; ok: boolean; id?: string } | null = null;
  furnUsed = new Map<string, number>();

  /** Shows a marker where a player pointed. */
  ping(name: string, col: number, x: number, z: number, now: number) {
    this.pings.push({ name, col: PLAYER_COLORS[col % PLAYER_COLORS.length], x: wx(x), y: wy(z), until: now + 6 });
  }

  /** Set while a photo is taken: no marks, names and free places, and these figures stand among the rest. */
  photo: { extras: [number, () => void][] } | null = null;

  /** Paints the moving part of the world. The canvas is already shifted to the camera. */
  draw(g: G, s: SimState, meId: string, me: Me | null, props: Prop[], now: number, vis?: Rect) {
    // What lies outside the picture (or at another site) is not painted at all.
    const out = (x: number, y: number, w: number, h: number) => !!vis && (x > vis.x + vis.w || y > vis.y + vis.h || x + w < vis.x || y + h < vis.y);
    // On the floor: free rack places.
    for (const r of this.photo ? [] : this.slots) {
      if (out(r.x, r.y, r.w, r.h)) continue;
      g.globalAlpha = 0.1; R(g, PAL.stripe, r.x + 1, r.y + 1, r.w - 2, r.h - 2); g.globalAlpha = 1;
      dashRect(g, PAL.line, r, 0, 3);
      R(g, PAL.line, r.x + r.w / 2 - 3, r.y + r.h / 2, 7, 1); R(g, PAL.line, r.x + r.w / 2, r.y + r.h / 2 - 3, 1, 7);
    }
    // Marks of a team job, and where everybody is as they are seen.
    const at = (id: string) => (id === meId && me ? { x: me.x, z: me.z } : this.avatars.get(id) ?? null);
    teamFloor(g, s, now, at);
    this.marks = this.photo ? [] : s.watch ? watchMarks(s) : teamMarks(s, meId, at);
    // Footprints on the moon: nothing blows them away, only the oldest ones go.
    for (const p of this.prints) { R(g, 'rgba(40,42,48,0.55)', p.x, p.y, 2, 3); R(g, 'rgba(160,162,168,0.45)', p.x, p.y + 3, 2, 1); }
    // Furniture: carpets lie on the floor, the rest stands or hangs with everything else.
    const furn = s.call ? [] : Object.values(s.furn ?? {});
    const piece = (f: Furn) => furnAt(g, f, s, now, this.furnUsed.get(f.id) ?? -1e9), seen = (f: Furn) => { const r = furnRect(f); return f.id !== this.ghost?.id && !out(r.x - 24, r.y - 16, r.w + 48, r.h + 24); };
    for (const f of furn) if (FURN_BY_ID[f.k]?.flat && seen(f)) piece(f);
    // Everything that stands up, from the back of the picture to the front.
    const list: [number, () => void][] = [];
    for (const f of furn) { const d = FURN_BY_ID[f.k]; if (d && !d.flat && seen(f)) list.push([d.wall ? wy(f.z) : wy(f.z + d.hz), () => piece(f)]); }
    const old = s.call ? null : s.finds?.cur; if (old && !out(wx(old.x) - 12, wy(old.z) - 20, 24, 24)) list.push([wy(old.z) + 1, () => findFloor(g, old, wx(old.x), wy(old.z), now, calmNow())]);
    for (const p of props) list.push([p.sortY, () => p.draw(g, s, now)]);
    for (const r of this.racks.values()) if (!out(r.rect.x - 1, r.rect.y, RACK_W + 2, RACK_H + 1)) list.push([r.rect.y + r.rect.h, () => g.drawImage(r.pics[r.cur].canvas, r.rect.x - 1, r.rect.y)]);
    // Loose things are small: their foot point tells well enough whether they can be seen.
    for (const th of this.things) if (!vis || (th.sortY > vis.y - 8 && th.sortY < vis.y + vis.h + 60)) list.push([th.sortY, () => th.draw(g)]);
    for (const q of Object.values(s.qpus ?? {})) {
      const r = rackRect(q.id);
      if (!r) continue;
      const look = { cold: q.cold, powered: q.draw > 0, run: !!q.job, blink: blinkOn(now) };
      list.push([r.y + r.h, () => qpu(g, r.x - 1, r.y, look)]);
    }
    const hands = new Map<string, [number, number]>();
    const person = (id: string, x: number, z: number, facing: Facing, step: number, col: number, look?: Look | null) => {
      // On the moon everybody wears a suit and hops along, leaving prints in the dust.
      const moon = siteAt(x, z) === MOON, air = moon && step && !calmNow() ? Math.round(Math.abs(Math.sin(now * 5.5)) * 6) : 0;
      if (moon && step) this.print(id, wx(x), wy(z), step);
      const fx = wx(x) - 7, fy = wy(z) - TECH_H + 3 - air;
      hands.set(id, handAt(fx, fy, facing));
      list.push([fy + air + TECH_H, () => {
        const c = this.carry.get(id), jacket = look && look.jacket >= 0 ? JACKETS[look.jacket] ?? PLAYER_COLORS[col % PLAYER_COLORS.length] : PLAYER_COLORS[col % PLAYER_COLORS.length];
        if (c && facing === 'up') carried(g, fx, fy, facing, c);
        technician(g, fx, fy, facing, step, jacket, undefined, look?.head, moon ? 'suit' : look?.wear, air);
        if (c && facing !== 'up') carried(g, fx, fy, facing, c);
      }]);
    };
    for (const r of Object.values(s.robots ?? {})) {
      const b = this.bots.get(r.id) ?? { x: r.x, z: r.z, phase: 0 };
      const bx = wx(b.x) - 7, by = wy(b.z) - BOT_H + 3, busy = !!r.task;
      const look = { facing: BOT_FACING[r.f] ?? 'down', phase: b.phase, work: r.task?.ph === 'work', part: !!r.part, on: r.on, blink: busy && blinkOn(now, 3) };
      list.push([by + BOT_H, () => robot(g, bx, by, look)]);
    }
    // A burglar: dark clothes, a cap instead of the hard hat, a bag once they have taken something.
    const b = s.intruder;
    if (b && this.thief) {
      const th = this.thief, fx = wx(th.x) - 7, fy = wy(th.z) - TECH_H + 3, facing = BOT_FACING[b.f] ?? 'down';
      const moving = b.path.length > 0, step = moving ? 1 + (Math.floor(th.phase) % 2) : 0;
      list.push([fy + TECH_H, () => {
        technician(g, fx, fy, facing, step, '#1b1f27', '#2c323b');
        R(g, '#0b0d0f', fx + 2, fy, 10, 4); R(g, '#2a2f37', fx + 2, fy + 3, 10, 1);
        if (b.ph === 'out' && b.t < 0) { R(g, '#3b3226', fx + (facing === 'left' ? -2 : 10), fy + 10, 6, 6); R(g, '#5a4a36', fx + (facing === 'left' ? -2 : 10), fy + 10, 6, 1); }
        if (b.ph !== 'out' && blinkOn(now, 3)) tag(g, '!', fx + 7, fy - 12, '#f87171');
      }]);
    }
    if (this.photo) list.push(...this.photo.extras);
    for (const p of Object.values(s.players)) {
      if (p.id === meId && me) person(p.id, me.x, me.z, me.facing, me.step, p.col, p.look);
      else if (p.on) { const av = this.avatars.get(p.id); if (av) person(p.id, av.x, av.z, av.facing, av.step, p.col, p.look); }
    }
    if (settings.life && !s.call) for (const it of this.life.items(g)) list.push(it);
    // The heavy load between the two who carry it.
    const load = loadAt(s, at), held = s.team?.cur?.hold?.length ?? 0;
    if (load) list.push([wy(load.z) + 5, () => { loadBox(g, wx(load.x), wy(load.z), held); loadTag(g, load, held); }]);
    list.sort((a, b) => a[0] - b[0]);
    for (const [, f] of list) f();

    // Above everything: cables under the ceiling, cables in a hand, frames, names and markers.
    g.globalAlpha = 0.85;
    for (const l of this.links) {
      const m = Math.min(l.a[1], l.b[1]) - 4 - l.lane * 2;
      if (out(Math.min(l.a[0], l.b[0]), m, Math.abs(l.a[0] - l.b[0]) + 1, Math.max(l.a[1], l.b[1]) - m + 1)) continue;
      line(g, l.col, l.a[0], l.a[1], l.a[0], m); line(g, l.col, l.a[0], m, l.b[0], m); line(g, l.col, l.b[0], m, l.b[0], l.b[1]);
    }
    g.globalAlpha = 1;
    for (const h of this.held) {
      const to = hands.get(h.pid);
      if (!to) continue;
      // A hanging cable: a few points along a sagging curve.
      const sag = Math.min(14, Math.hypot(to[0] - h.from[0], to[1] - h.from[1]) * 0.18);
      let px = h.from[0], py = h.from[1];
      for (let i = 1; i <= 8; i++) {
        const k = i / 8, x = h.from[0] + (to[0] - h.from[0]) * k, y = h.from[1] + (to[1] - h.from[1]) * k + Math.sin(k * Math.PI) * sag;
        line(g, h.col, px, py, x, y);
        px = x; py = y;
      }
    }
    // The piece being set up: where it would stand, green where it can and red where it cannot.
    const gh = this.ghost;
    if (gh) {
      const r = furnRect(gh), d = FURN_BY_ID[gh.k], col = gh.ok ? '#4ade80' : '#f87171';
      if (!d.wall) { const b: Rect = { x: wx(gh.x - d.hx), y: wy(gh.z - d.hz), w: Math.round(d.hx * 80), h: Math.round(d.hz * 80) }; g.globalAlpha = 0.25; R(g, col, b.x, b.y, b.w, b.h); g.globalAlpha = 1; dashRect(g, col, b, now * 8, 3); }
      g.globalAlpha = gh.ok ? 0.85 : 0.45; furnPic(g, gh.k, r.x, r.y, { c: gh.c, now, s }); g.globalAlpha = 1;
      if (d.wall) dashRect(g, col, { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 }, now * 8, 3);
    }
    if (this.photo) return;
    if (this.highlight) {
      const r = this.highlight, o = { x: r.x - 2, y: r.y - 2, w: r.w + 4, h: r.h + 4 };
      dashRect(g, '#0b0d0f', { x: o.x + 1, y: o.y + 1, w: o.w, h: o.h }, now * 10, 3);
      dashRect(g, '#ffffff', o, now * 10, 3);
    }
    for (const p of Object.values(s.players)) {
      if (p.id === meId || !p.on || !p.name) continue;
      const av = this.avatars.get(p.id);
      if (av) tag(g, p.name, wx(av.x), wy(av.z) - TECH_H - 12, PLAYER_COLORS[p.col % PLAYER_COLORS.length]);
    }
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const p = this.pings[i], left = p.until - now;
      if (left <= 0) { this.pings.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, left);
      const r = 5 + Math.round(2 * Math.sin(now * 8) + 2);
      dashRect(g, p.col, { x: p.x - r, y: p.y - r, w: r * 2 + 1, h: r * 2 + 1 }, now * 12, 2);
      R(g, p.col, p.x - 1, p.y - 1, 3, 3);
      tag(g, p.name, p.x, p.y - r - 15, p.col);
      g.globalAlpha = 1;
    }
    if (this.guide) arrow(g, this.guide.x, this.guide.y - 12 + Math.round(2 * Math.sin(now * 5)));
  }
}
