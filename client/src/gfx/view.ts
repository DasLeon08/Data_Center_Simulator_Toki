// Everything that changes during play: racks, servers, cables, loose items, other players.
// Racks, servers, LEDs and cable segments are instanced so a full hall costs a handful of draw calls.
import * as THREE from 'three';
import { FIX, RACK, ROOMS, face, locPos, partOf, rackDef, rackId, unitY, unitsOf, type Loc, type Server, type SimState } from '@dcs/shared';
import { cableColor, cablePath, pduBox, portPos, type AABB } from './layout';
import { labelTexture, type Textures } from './textures';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), COL = new THREE.Color();
const QY = [new THREE.Quaternion(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)];

/** Instanced mesh that grows when it runs out of room. */
class Inst {
  mesh: THREE.InstancedMesh;
  private n = 0;
  constructor(private parent: THREE.Object3D, private geo: THREE.BufferGeometry, private mat: THREE.Material | THREE.Material[], private colored = false, cap = 64) {
    this.mesh = this.make(cap);
  }
  private make(cap: number) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, cap);
    m.frustumCulled = false;
    m.count = 0;
    if (this.colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.parent.add(m);
    return m;
  }
  begin() { this.n = 0; }
  add(x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, flip = false, color?: number) {
    if (this.n >= this.mesh.instanceMatrix.count) {
      const old = this.mesh;
      this.mesh = this.make(old.instanceMatrix.count * 2);
      this.mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      if (this.colored) (this.mesh.instanceColor!.array as Float32Array).set(old.instanceColor!.array as Float32Array);
      this.parent.remove(old);
      old.dispose();
    }
    M.compose(P.set(x, y, z), QY[flip ? 1 : 0], S.set(sx, sy, sz));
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

interface Avatar { g: THREE.Group; x: number; z: number; yaw: number; name: string; label: THREE.Sprite; carry: THREE.Mesh | null; carryId: string }
interface Ping { sprite: THREE.Sprite; ring: THREE.Mesh; until: number }

export class WorldView {
  group = new THREE.Group();
  /** Attached to the camera: what the local player carries. */
  hand = new THREE.Group();
  private racks: Inst; private servers: Record<number, Inst>; private switches: Inst; private leds: Inst; private pdus: Inst; private cables: Inst; private slots: Inst;
  private loose = new Map<string, THREE.Mesh>();
  private avatars = new Map<string, Avatar>();
  private pings: Ping[] = [];
  private held = new Map<string, THREE.Line>();
  /** Arrow of the tutorial that shows where to go next. */
  private guide: THREE.Sprite | null = null;
  private guideY = 0;
  private highlight: THREE.LineSegments;
  private mats: { serverBody: THREE.Material; crate: THREE.Material; part: THREE.Material };
  private handItem: THREE.Mesh | null = null;
  private handId = '';

  constructor(private tx: Textures, private camera: THREE.Camera) {
    const L = (o: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(o);
    const side = L({ map: tx.rackSide });
    const rackGeo = new THREE.BoxGeometry(RACK.w, RACK.h, RACK.d);
    this.racks = new Inst(this.group, rackGeo, [side, side, L({ color: 0x15181c }), L({ color: 0x15181c }), L({ map: tx.rackFront }), side], false, 8);
    const body = L({ color: 0x2a3037 });
    const face1 = (u: number) => new Inst(this.group, new THREE.BoxGeometry(0.5, u * RACK.uh - 0.008, 0.07), [body, body, body, body, L({ map: tx.server[u] }), body], false, 32);
    this.servers = { 1: face1(1), 2: face1(2), 4: face1(4) };
    this.switches = new Inst(this.group, new THREE.BoxGeometry(0.5, RACK.uh - 0.008, 0.07), [body, body, body, body, L({ map: tx.sw }), body], false, 8);
    this.leds = new Inst(this.group, new THREE.BoxGeometry(0.014, 0.014, 0.01), new THREE.MeshBasicMaterial(), true, 128);
    this.pdus = new Inst(this.group, new THREE.BoxGeometry(0.06, 1.7, 0.07), L({ color: 0x3a4149 }), false, 8);
    this.cables = new Inst(this.group, new THREE.BoxGeometry(1, 1, 1), L({}), true, 128);
    const slotGeo = new THREE.PlaneGeometry(RACK.w, RACK.d).rotateX(-Math.PI / 2);
    this.slots = new Inst(this.group, slotGeo, new THREE.MeshBasicMaterial({ map: tx.slot, transparent: true, depthWrite: false }), false, 16);
    this.mats = { serverBody: body, crate: L({ map: tx.crate }), part: L({ map: tx.part }) };
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this.highlight = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x7dd3fc, depthTest: false, transparent: true, opacity: 0.9 }));
    this.highlight.visible = false;
    this.highlight.renderOrder = 10;
    this.group.add(this.highlight);
    camera.add(this.hand);
    this.hand.position.set(0.26, -0.34, -0.8);
  }

  setHighlight(b: AABB | null) {
    this.highlight.visible = !!b;
    if (!b) return;
    this.highlight.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
    this.highlight.scale.set(b.x1 - b.x0 + 0.02, b.y1 - b.y0 + 0.02, b.z1 - b.z0 + 0.02);
  }

  /** Rebuilds the instanced parts from the state. Cheap enough to run whenever the state changed. */
  sync(s: SimState, me: string, on: boolean) {
    this.racks.begin(); this.pdus.begin(); this.leds.begin(); this.slots.begin(); this.switches.begin(); this.cables.begin();
    for (const u of [1, 2, 4]) this.servers[u].begin();

    for (const r of Object.values(s.racks)) {
      const d = rackDef(r.id);
      if (!d) continue;
      const f = face(d.dir);
      this.racks.add(d.x, RACK.h / 2, d.z - f * 0.01, 1, 1, 0.98, d.dir === 2);
      const pb = pduBox(r.id)!;
      this.pdus.add((pb.x0 + pb.x1) / 2, 1.05, (pb.z0 + pb.z1) / 2);
      this.leds.add((pb.x0 + pb.x1) / 2, 1.95, pb.z0 + (f > 0 ? 0.075 : -0.005), 2, 2, 1, false, r.trip ? (on ? LED.red : LED.off) : r.ov > 0 ? LED.amber : LED.green);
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
      const y = unitY(sv.loc.u, u), zf = d.z + f * (RACK.d / 2 + 0.015);
      this.servers[u].add(d.x, y, zf, 1, 1, 1, d.dir === 2);
      const [a, b, c] = serverLeds(sv, on);
      const ly = y + (u * RACK.uh) / 2 - 0.022, lz = zf + f * 0.037;
      this.leds.add(d.x + f * 0.135, ly, lz, 1, 1, 1, false, a);
      this.leds.add(d.x + f * 0.16, ly, lz, 1, 1, 1, false, b);
      this.leds.add(d.x + f * 0.185, ly, lz, 1, 1, 1, false, c);
    }
    for (const sw of Object.values(s.switches)) {
      const d = rackDef(sw.rack);
      if (!d) continue;
      const f = face(d.dir), y = unitY(sw.u), zf = d.z + f * (RACK.d / 2 + 0.015);
      this.switches.add(d.x, y, zf, 1, 1, 1, d.dir === 2);
      this.leds.add(d.x - f * 0.165, y + 0.022, zf + f * 0.037, 1, 1, 1, false, sw.hasPw ? LED.green : LED.off);
      this.leds.add(d.x - f * 0.14, y + 0.022, zf + f * 0.037, 1, 1, 1, false, sw.up ? (on ? LED.blue : 0x1b5e9c) : LED.off);
    }
    const T = 0.016;
    for (const c of Object.values(s.cables)) {
      const pts = cablePath(s, c);
      const col = cableColor(c);
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1];
        this.cables.add((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.abs(a.x - b.x) + T, Math.abs(a.y - b.y) + T, Math.abs(a.z - b.z) + T, false, col);
      }
      if (pts.length) { const a = pts[0], b = pts[pts.length - 1]; this.cables.add(a.x, a.y, a.z, 0.03, 0.03, 0.03, false, 0xd1d5db); this.cables.add(b.x, b.y, b.z, 0.03, 0.03, 0.03, false, 0xd1d5db); }
    }
    this.racks.end(); this.pdus.end(); this.leds.end(); this.slots.end(); this.switches.end(); this.cables.end();
    for (const u of [1, 2, 4]) this.servers[u].end();
    this.syncLoose(s, me);
    this.syncAvatars(s, me);
    this.syncHeldCables(s);
  }

  private makeLoose(kind: 'server' | 'crate' | 'part', model: string): THREE.Mesh {
    if (kind === 'server') {
      const u = unitsOf(model);
      const b = this.mats.serverBody;
      return new THREE.Mesh(new THREE.BoxGeometry(0.48, u * RACK.uh, 0.7), [b, b, b, b, new THREE.MeshLambertMaterial({ map: this.tx.server[u] }), b]);
    }
    if (kind === 'crate') return new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), this.mats.crate);
    const p = partOf(model, 'switch');
    if (p) { const b = this.mats.serverBody; return new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.3), [b, b, b, b, new THREE.MeshLambertMaterial({ map: this.tx.sw }), b]); }
    return new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.3), this.mats.part);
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
    for (const [id, m] of this.loose) if (!alive.has(id)) { this.group.remove(m); m.geometry.dispose(); this.loose.delete(id); }
    for (const [pid, av] of this.avatars) if (av.carry && !alive.has('carry:' + pid)) { av.g.remove(av.carry); av.carry = null; av.carryId = ''; }
    if (!handId && this.handId) this.clearHand();
  }

  private clearHand() {
    if (this.handItem) { this.hand.remove(this.handItem); this.handItem.geometry.dispose(); }
    this.handItem = null; this.handId = '';
  }

  private syncAvatars(s: SimState, me: string) {
    for (const p of Object.values(s.players)) {
      if (p.id === me) continue;
      let av = this.avatars.get(p.id);
      if (!av) {
        const g = new THREE.Group();
        const col = PLAYER_COLORS[p.col % PLAYER_COLORS.length];
        const bodyM = new THREE.MeshLambertMaterial({ color: col });
        const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.75, 3, 8), bodyM);
        torso.position.y = 0.78;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshLambertMaterial({ color: 0xf1c9a5 }));
        head.position.y = 1.5;
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.08), new THREE.MeshLambertMaterial({ color: 0x1f2933 }));
        visor.position.set(0, 1.52, -0.12);
        g.add(torso, head, visor);
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true }));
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
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: cableColor(c) }));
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
      this.guide = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, opacity: 0.95 }));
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
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: l.tex, depthTest: false, transparent: true }));
    sprite.scale.set(0.2 * l.aspect, 0.2, 1);
    sprite.position.set(x, y + 0.3, z);
    sprite.renderOrder = 11;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.13, 20), new THREE.MeshBasicMaterial({ color: hex, depthTest: false, transparent: true, side: THREE.DoubleSide }));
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
