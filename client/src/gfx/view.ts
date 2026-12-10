// Everything that changes during play: racks, servers, cables, loose items, other players.
// Racks, servers, LEDs and cable segments are instanced so a full hall costs a handful of draw calls.
import * as THREE from 'three';
import { FIX, RACK, ROOMS, face, locPos, partOf, rackDef, rackId, unitY, unitsOf, type Loc, type Server, type SimState } from '@dcs/shared';
import { cableColor, cablePath, portOut, portPos, type AABB } from './layout';
import { lit, surf, tier } from './mats';
import { EAR, FRONT, avatarFigure, crateGeometry, looseServerGeometry, looseSwitchGeometry, partGeometry, pduGeometry, rackGeometry, serverGeometry, switchGeometry } from './models';
import { SWITCH_MODELS, labelTexture, type Textures } from './textures';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), D = new THREE.Vector3(), COL = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
const QY = [new THREE.Quaternion(), new THREE.Quaternion().setFromAxisAngle(UP, Math.PI)];

/** Instanced mesh that grows when it runs out of room. */
class Inst {
  mesh: THREE.InstancedMesh;
  private n = 0;
  /** `order` decides what is drawn first: things in front go first, so what they hide need not be shaded. */
  constructor(private parent: THREE.Object3D, private geo: THREE.BufferGeometry, private mat: THREE.Material | THREE.Material[], private colored = false, cap = 64, private order = 0) {
    this.mesh = this.make(cap);
  }
  private make(cap: number) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, cap);
    m.frustumCulled = false;
    m.renderOrder = this.order;
    m.count = 0;
    if (this.colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.parent.add(m);
    return m;
  }
  begin() { this.n = 0; }
  /** Adds one copy; `turn` is either "turned round to face north" or any rotation. */
  add(x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, turn: boolean | THREE.Quaternion = false, color?: number) {
    if (this.n >= this.mesh.instanceMatrix.count) {
      const old = this.mesh;
      this.mesh = this.make(old.instanceMatrix.count * 2);
      this.mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      if (this.colored) (this.mesh.instanceColor!.array as Float32Array).set(old.instanceColor!.array as Float32Array);
      this.parent.remove(old);
      old.dispose();
    }
    M.compose(P.set(x, y, z), turn === true ? QY[1] : turn === false ? QY[0] : turn, S.set(sx, sy, sz));
    this.mesh.setMatrixAt(this.n, M);
    if (color !== undefined) this.mesh.setColorAt(this.n, COL.setHex(color));
    this.n++;
  }
  end() {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

export const PLAYER_COLORS = [0x38bdf8, 0xf97316, 0x22c55e, 0xe879f9];
const LED = { off: 0x1a1d21, green: 0x22ff66, amber: 0xffb020, red: 0xff3030, blue: 0x38a8ff };
/** Thickness of network and power cables. */
const NET_T = 0.011, PWR_T = 0.015;

interface Avatar { g: THREE.Group; x: number; z: number; yaw: number; name: string; label: THREE.Sprite; carry: THREE.Mesh | null; carryId: string }
interface Ping { sprite: THREE.Sprite; ring: THREE.Mesh; until: number }

export class WorldView {
  group = new THREE.Group();
  /** Attached to the camera: what the local player carries. */
  hand = new THREE.Group();
  private racks: Inst; private servers: Record<number, Inst>; private switches: Record<string, Inst>; private leds: Inst; private glow: Inst | null; private pdus: Inst;
  private cables: Inst; private joints: Inst; private plugs: Inst; private slots: Inst;
  private loose = new Map<string, THREE.Mesh>();
  private avatars = new Map<string, Avatar>();
  private pings: Ping[] = [];
  private held = new Map<string, THREE.Line>();
  /** Arrow of the tutorial that shows where to go next, and the spot it points at. */
  private guide: THREE.Sprite | null = null;
  guidePos: { x: number; y: number; z: number } | null = null;
  private guideY = 0;
  private highlight: THREE.LineSegments;
  private mats: { server: THREE.Material; sw: THREE.Material; crate: THREE.Material; part: THREE.Material };
  /** Shapes of things that lie around. They are shared, so they are never disposed. */
  private shapes: { server: Record<number, THREE.BufferGeometry>; sw: Record<string, THREE.BufferGeometry>; crate: THREE.BufferGeometry; part: THREE.BufferGeometry };
  private handItem: THREE.Mesh | null = null;
  private handId = '';

  constructor(tx: Textures, private camera: THREE.Camera) {
    const server = surf({ map: tx.server, normalMap: tx.n.server, rough: 0.5, metal: 0.2 });
    const sw = surf({ map: tx.sw, normalMap: tx.n.sw, rough: 0.5, metal: 0.2 });
    this.racks = new Inst(this.group, rackGeometry(), surf({ map: tx.rack, normalMap: tx.n.rack, rough: 0.5, metal: 0.15 }), false, 8, -2);
    this.servers = Object.fromEntries([1, 2, 4].map((u) => [u, new Inst(this.group, serverGeometry(u), server, false, 32, -4)]));
    this.switches = Object.fromEntries(SWITCH_MODELS.map((m) => [m, new Inst(this.group, switchGeometry(m), sw, false, 8, -4)]));
    this.leds = new Inst(this.group, new THREE.BoxGeometry(0.012, 0.012, 0.006), lit({}), true, 128);
    this.glow = tier.fx ? new Inst(this.group, new THREE.PlaneGeometry(0.06, 0.06), lit({ map: tx.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), true, 128) : null;
    this.pdus = new Inst(this.group, pduGeometry(), surf({ map: tx.pdu, rough: 0.6 }), false, 8, -3);
    // Cables are thin tubes along their path, with a bead at every bend and a plug at every port.
    const jacket = surf({ rough: 0.6 });
    this.cables = new Inst(this.group, new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true), jacket, true, 128, -3);
    this.joints = new Inst(this.group, new THREE.OctahedronGeometry(0.6, 0), jacket, true, 128, -3);
    this.plugs = new Inst(this.group, new THREE.BoxGeometry(1, 1, 1), surf({ rough: 0.45 }), true, 64);
    const slotGeo = new THREE.PlaneGeometry(RACK.w, RACK.d).rotateX(-Math.PI / 2);
    this.slots = new Inst(this.group, slotGeo, lit({ map: tx.slot, transparent: true, depthWrite: false }), false, 16);
    this.mats = { server, sw, crate: surf({ map: tx.crate, rough: 0.95 }), part: surf({ map: tx.part, rough: 0.8 }) };
    this.shapes = {
      server: Object.fromEntries([1, 2, 4].map((u) => [u, looseServerGeometry(u)])),
      sw: Object.fromEntries(SWITCH_MODELS.map((m) => [m, looseSwitchGeometry(m)])),
      crate: crateGeometry(), part: partGeometry(),
    };
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this.highlight = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x7dd3fc, depthTest: false, transparent: true, opacity: 0.9, toneMapped: false }));
    this.highlight.visible = false;
    this.highlight.renderOrder = 10;
    this.group.add(this.highlight);
    camera.add(this.hand);
    this.hand.position.set(0.26, -0.34, -0.8);
  }

  /** Frees everything this view made. Textures belong to the renderer and stay. */
  dispose() {
    this.camera.remove(this.hand);
    const done = new Set<unknown>();
    const free = (x: { dispose(): void } | null | undefined) => { if (x && !done.has(x)) { done.add(x); x.dispose(); } };
    for (const root of [this.group, this.hand]) root.traverse((o) => {
      const m = o as THREE.Mesh;
      free(m.geometry);
      for (const mat of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) free(mat);
      if (o instanceof THREE.Sprite) free(o.material.map);
    });
    for (const g of [...Object.values(this.shapes.server), ...Object.values(this.shapes.sw), this.shapes.crate, this.shapes.part]) free(g);
  }

  setHighlight(b: AABB | null) {
    this.highlight.visible = !!b;
    if (!b) return;
    this.highlight.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    this.highlight.scale.set(b.x1 - b.x0 + 0.02, b.y1 - b.y0 + 0.02, b.z1 - b.z0 + 0.02);
  }

  /** One status light, with its glow when it is on. `f` is the side the rack faces. */
  private led(x: number, y: number, z: number, f: number, color: number, size = 1) {
    this.leds.add(x, y, z, size, size, 1, false, color);
    if (this.glow && color !== LED.off) this.glow.add(x, y, z + f * 0.005, size, size, 1, f < 0, color);
  }

  /** Rebuilds the instanced parts from the state. Cheap enough to run whenever the state changed. */
  sync(s: SimState, me: string, on: boolean) {
    const all = [this.racks, this.pdus, this.leds, this.slots, this.cables, this.joints, this.plugs, ...Object.values(this.servers), ...Object.values(this.switches)];
    if (this.glow) all.push(this.glow);
    for (const i of all) i.begin();

    for (const r of Object.values(s.racks)) {
      const d = rackDef(r.id);
      if (!d) continue;
      const f = face(d.dir), px = d.x - f * 0.261;
      this.racks.add(d.x, 0, d.z, 1, 1, 1, d.dir === 2);
      this.pdus.add(px, 1.05, d.z + f * (RACK.d / 2 + 0.035), 1, 1, 1, d.dir === 2);
      this.led(px, 1.865, d.z + f * (RACK.d / 2 + 0.072), f, r.trip ? (on ? LED.red : LED.off) : r.ov > 0 ? LED.amber : LED.green, 1.6);
    }
    for (const room of ROOMS) {
      if (!s.rooms[room.id]?.owned) continue;
      room.slots.forEach((sl, i) => { if (!s.racks[rackId(room.id, i)]) this.slots.add(sl.x, 0.012, sl.z); });
    }
    for (const sv of Object.values(s.servers)) {
      if (sv.loc.t !== 'rack') continue;
      const d = rackDef(sv.loc.rack);
      if (!d) continue;
      const f = face(d.dir), u = unitsOf(sv.case);
      const y = unitY(sv.loc.u, u);
      (this.servers[u] ?? this.servers[1]).add(d.x, y, d.z + f * EAR, 1, 1, 1, d.dir === 2);
      const [a, b, c] = serverLeds(sv, on);
      const ly = y + (u * RACK.uh) / 2 - 0.022, lz = d.z + f * (FRONT + 0.002);
      this.led(d.x + f * 0.135, ly, lz, f, a);
      this.led(d.x + f * 0.16, ly, lz, f, b);
      this.led(d.x + f * 0.185, ly, lz, f, c);
    }
    for (const sw of Object.values(s.switches)) {
      const d = rackDef(sw.rack);
      if (!d) continue;
      const f = face(d.dir), y = unitY(sw.u), lz = d.z + f * (FRONT + 0.002);
      (this.switches[sw.model] ?? this.switches.sw24x).add(d.x, y, d.z + f * EAR, 1, 1, 1, d.dir === 2);
      this.led(d.x - f * 0.195, y + 0.018, lz, f, sw.hasPw ? LED.green : LED.off);
      this.led(d.x - f * 0.175, y + 0.018, lz, f, sw.up ? (on ? LED.blue : 0x1b5e9c) : LED.off);
    }
    for (const c of Object.values(s.cables)) {
      const pts = cablePath(s, c);
      if (pts.length < 2) continue;
      const col = cableColor(c), T = c.k === 'pwr' ? PWR_T : NET_T;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1];
        const len = D.set(b.x - a.x, b.y - a.y, b.z - a.z).length();
        if (len < 1e-4) continue;
        this.cables.add((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, T, len, T, Q.setFromUnitVectors(UP, D.divideScalar(len)), col);
        if (i > 0) this.joints.add(a.x, a.y, a.z, T, T, T, false, col);
      }
      // A plug reaches from the port back into the front of the device.
      for (const [end, at] of [[c.a, pts[0]], [c.b!, pts[pts.length - 1]]] as const) {
        if (end.d.startsWith('pdu:')) continue;
        const out = portOut(s, end);
        if (out) this.plugs.add(at.x, at.y, at.z - out * 0.016, T + 0.006, T + 0.003, 0.038, false, c.k === 'pwr' ? 0x15181c : 0xd1d5db);
      }
    }
    for (const i of all) i.end();
    this.syncLoose(s, me);
    this.syncAvatars(s, me);
    this.syncHeldCables(s);
  }

  private makeLoose(kind: 'server' | 'crate' | 'part', model: string): THREE.Mesh {
    if (kind === 'server') return new THREE.Mesh(this.shapes.server[unitsOf(model)] ?? this.shapes.server[1], this.mats.server);
    if (kind === 'crate') return new THREE.Mesh(this.shapes.crate, this.mats.crate);
    if (partOf(model, 'switch')) return new THREE.Mesh(this.shapes.sw[model] ?? this.shapes.sw.sw24x, this.mats.sw);
    return new THREE.Mesh(this.shapes.part, this.mats.part);
  }

  private place(m: THREE.Mesh, s: SimState, loc: Loc, h: number, hy: number) {
    if (loc.t === 'floor') { m.position.set(loc.x, hy, loc.z); m.rotation.set(0, loc.r, 0); }
    else if (loc.t === 'bench') { const p = locPos(s, loc, h)!; m.position.set(p.x, FIX.benchTop + hy, p.z); m.rotation.set(0, 0, 0); }
    else if (loc.t === 'ramp') { const p = FIX.rampSpots[loc.i] ?? FIX.rampSpots[0]; m.position.set(p.x, hy, p.z); m.rotation.set(0, 0.15 * ((loc.i % 3) - 1), 0); }
  }

  private syncLoose(s: SimState, me: string) {
    const alive = new Set<string>();
    let handId = '';
    const each = (id: string, kind: 'server' | 'crate' | 'part', model: string, loc: Loc, hy: number) => {
      if (loc.t === 'rack') return;
      if (loc.t === 'hand') {
        if (loc.p === me) { handId = id; if (this.handId !== id) { this.clearHand(); this.handItem = this.makeLoose(kind, model); this.handItem.rotation.set(0.1, kind === 'server' ? Math.PI : 0.5, 0); this.handItem.scale.setScalar(kind === 'crate' ? 0.75 : 0.9); this.hand.add(this.handItem); this.handId = id; } }
        else { const av = this.avatars.get(loc.p); if (av && av.carryId !== id) { if (av.carry) av.g.remove(av.carry); av.carry = this.makeLoose(kind, model); av.carry.position.set(0, 1.05, -0.45); av.g.add(av.carry); av.carryId = id; } alive.add('carry:' + loc.p); }
        return;
      }
      alive.add(id);
      let m = this.loose.get(id);
      if (!m) { m = this.makeLoose(kind, model); this.loose.set(id, m); this.group.add(m); }
      this.place(m, s, loc, 1, hy);
    };
    for (const sv of Object.values(s.servers)) each(sv.id, 'server', sv.case, sv.loc, (unitsOf(sv.case) * RACK.uh) / 2);
    for (const it of Object.values(s.items)) each(it.id, it.kind, it.part ?? '', it.loc, it.kind === 'crate' ? 0.25 : 0.04);
    for (const [id, m] of this.loose) if (!alive.has(id)) { this.group.remove(m); this.loose.delete(id); }
    for (const [pid, av] of this.avatars) if (av.carry && !alive.has('carry:' + pid)) { av.g.remove(av.carry); av.carry = null; av.carryId = ''; }
    if (!handId && this.handId) this.clearHand();
  }

  private clearHand() {
    if (this.handItem) this.hand.remove(this.handItem);
    this.handItem = null; this.handId = '';
  }

  private syncAvatars(s: SimState, me: string) {
    for (const p of Object.values(s.players)) {
      if (p.id === me) continue;
      let av = this.avatars.get(p.id);
      if (!av) {
        const g = avatarFigure(PLAYER_COLORS[p.col % PLAYER_COLORS.length], surf);
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, toneMapped: false }));
        label.position.y = 1.95;
        label.renderOrder = 9;
        g.add(label);
        g.position.set(p.x, 0, p.z);
        this.group.add(g);
        av = { g, x: p.x, z: p.z, yaw: p.yaw, name: '', label, carry: null, carryId: '' };
        this.avatars.set(p.id, av);
      }
      if (av.name !== p.name) {
        av.name = p.name;
        const l = labelTexture(p.name, '#' + PLAYER_COLORS[p.col % PLAYER_COLORS.length].toString(16).padStart(6, '0'));
        av.label.material.map?.dispose();
        av.label.material.map = l.tex;
        av.label.material.needsUpdate = true;
        av.label.scale.set(0.22 * l.aspect, 0.22, 1);
      }
      av.x = p.x; av.z = p.z; av.yaw = p.yaw;
      av.g.visible = p.on;
    }
    for (const [id, av] of this.avatars) if (!s.players[id]) { this.group.remove(av.g); this.avatars.delete(id); }
  }

  private syncHeldCables(s: SimState) {
    const alive = new Set<string>();
    for (const c of Object.values(s.cables)) {
      if (c.b || !c.hold) continue;
      alive.add(c.id);
      if (!this.held.has(c.id)) {
        const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3));
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: cableColor(c), toneMapped: false }));
        line.frustumCulled = false;
        this.held.set(c.id, line);
        this.group.add(line);
      }
    }
    for (const [id, l] of this.held) if (!alive.has(id)) { this.group.remove(l); l.geometry.dispose(); this.held.delete(id); }
  }

  /** Per-frame work: smooth other players, loose cable ends, pings. */
  frame(s: SimState, me: string, dt: number, now: number) {
    const k = 1 - Math.exp(-dt * 12);
    for (const [id, av] of this.avatars) {
      const p = s.players[id];
      if (p) { av.x = p.x; av.z = p.z; av.yaw = p.yaw; }
      av.g.position.x += (av.x - av.g.position.x) * k;
      av.g.position.z += (av.z - av.g.position.z) * k;
      let d = av.yaw - av.g.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      av.g.rotation.y += d * k;
    }
    for (const [id, line] of this.held) {
      const c = s.cables[id];
      const a = c ? portPos(s, c.a, c.k) : null;
      if (!c || !a) continue;
      if (c.hold === me) this.hand.getWorldPosition(P); else { const av = this.avatars.get(c.hold ?? ''); if (!av) continue; P.set(av.g.position.x - Math.sin(av.g.rotation.y) * 0.35, 1.1, av.g.position.z - Math.cos(av.g.rotation.y) * 0.35); }
      // A hanging cable: a few points along a sagging curve.
      const arr = line.geometry.attributes.position.array as Float32Array;
      const sag = Math.min(0.5, Math.hypot(P.x - a.x, P.z - a.z) * 0.18);
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        arr[i * 3] = a.x + (P.x - a.x) * t;
        arr[i * 3 + 1] = a.y + (P.y - a.y) * t - Math.sin(t * Math.PI) * sag;
        arr[i * 3 + 2] = a.z + (P.z - a.z) * t;
      }
      line.geometry.attributes.position.needsUpdate = true;
    }
    for (let i = this.pings.length - 1; i >= 0; i--) {
      const p = this.pings[i];
      const left = p.until - now;
      if (left <= 0) { this.group.remove(p.sprite, p.ring); p.sprite.material.map?.dispose(); this.pings.splice(i, 1); continue; }
      const pulse = 1 + 0.25 * Math.sin(now * 8);
      p.ring.scale.setScalar(pulse);
      p.ring.quaternion.copy(this.camera.quaternion);
      (p.ring.material as THREE.Material).opacity = Math.min(1, left);
      p.sprite.material.opacity = Math.min(1, left);
    }
    if (this.handItem) this.handItem.position.y = Math.sin(now * 2.2) * 0.008;
    if (this.guide?.visible) this.guide.position.y = this.guideY + 0.07 * Math.sin(now * 4);
  }

  /** Shows a bouncing arrow above a spot, or hides it. It is drawn through walls so it can always be found. */
  setGuide(p: { x: number; y: number; z: number } | null) {
    this.guidePos = p;
    if (!p) { if (this.guide) this.guide.visible = false; return; }
    if (!this.guide) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d')!;
      g.fillStyle = '#38bdf8'; g.strokeStyle = '#04121d'; g.lineWidth = 4; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(22, 6); g.lineTo(42, 6); g.lineTo(42, 30); g.lineTo(56, 30); g.lineTo(32, 58); g.lineTo(8, 30); g.lineTo(22, 30); g.closePath();
      g.fill(); g.stroke();
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.guide = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, opacity: 0.95, toneMapped: false }));
      this.guide.scale.set(0.34, 0.34, 1);
      this.guide.renderOrder = 12;
      this.group.add(this.guide);
    }
    this.guide.visible = true;
    this.guide.position.set(p.x, p.y, p.z);
    this.guideY = p.y;
  }

  /** Shows a marker where a player pointed. */
  ping(name: string, col: number, x: number, y: number, z: number, now: number) {
    const hex = PLAYER_COLORS[col % PLAYER_COLORS.length];
    const l = labelTexture('◉ ' + name, '#' + hex.toString(16).padStart(6, '0'));
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: l.tex, depthTest: false, transparent: true, toneMapped: false }));
    sprite.scale.set(0.2 * l.aspect, 0.2, 1);
    sprite.position.set(x, y + 0.3, z);
    sprite.renderOrder = 11;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.13, 20), lit({ color: hex, depthTest: false, transparent: true, side: THREE.DoubleSide }));
    ring.position.set(x, y, z);
    ring.renderOrder = 11;
    this.group.add(sprite, ring);
    this.pings.push({ sprite, ring, until: now + 6 });
  }
}

/** Colours of the three status lights of a server: power, network, alert. */
function serverLeds(sv: Server, on: boolean): [number, number, number] {
  const pw = sv.pw === 'on' ? LED.green : sv.pw === 'boot' ? (on ? LED.amber : LED.off) : sv.pw === 'down' ? LED.amber : sv.pw === 'fail' ? LED.red : LED.off;
  const net = sv.online ? (sv.q > 0 && on ? 0x1b5e9c : LED.blue) : LED.off;
  let alert = LED.off;
  if (sv.lost || sv.disks.some((d) => d.h === 2) || sv.fanBad || sv.psuBad > 0) alert = on ? LED.red : LED.off;
  else if (sv.disks.some((d) => d.h === 3)) alert = on ? LED.amber : LED.off;
  else if (sv.disks.some((d) => d.h === 1) || sv.fanWarn || sv.psuWarn) alert = LED.amber;
  return [pw, net, alert];
}
