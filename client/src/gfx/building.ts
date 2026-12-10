// Builds the static part of the world from the layout in the shared package: rooms, doors and furniture.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CEILING, DOORS, FIX, RACK, ROOM, ROOMS, face, rackDef, type Box, type SimState } from '@dcs/shared';
import { t } from '../i18n';
import { settings } from '../settings';
import { LOOK, roomCss } from './looks';
import { signTexture, type Textures } from './textures';

export interface Collider { x0: number; z0: number; x1: number; z1: number }

const WALL_T = 0.2;
const DOOR_H = 2.2;
/** How far painted bands and light strips stand out from the wall. */
const BAND_T = 0.012;
const COL = new THREE.Color();
const EMERGENCY = new THREE.Color(0.55, 0.1, 0.08), PANEL = new THREE.Color(LOOK.panel);

/** Box geometry with texture coordinates taken from world positions, so touching walls line up. */
function worldBox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, scale = 1): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    if (nx > 0.5) uv.setXY(i, pos.getZ(i) * scale, pos.getY(i) * scale);
    else if (ny > 0.5) uv.setXY(i, pos.getX(i) * scale, pos.getZ(i) * scale);
    else uv.setXY(i, pos.getX(i) * scale, pos.getY(i) * scale);
  }
  return g;
}

/** A box in one colour (stored per corner), for painted bands, floor markings and light strips. */
function colorBox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  COL.setHex(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = COL.r; c[i * 3 + 1] = COL.g; c[i * 3 + 2] = COL.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

function faceBox(b: Box, face: number, tex: THREE.Texture, body: number): THREE.Mesh {
  const side = new THREE.MeshLambertMaterial({ color: body });
  const mats = Array.from({ length: 6 }, (_, i) => (i === face ? new THREE.MeshLambertMaterial({ map: tex }) : side));
  const m = new THREE.Mesh(new THREE.BoxGeometry(b.hx * 2, b.hy * 2, b.hz * 2), mats);
  m.position.set(b.x, b.y, b.z);
  return m;
}

export class Building {
  group = new THREE.Group();
  colliders: Collider[] = [];
  private layoutSig = '';
  private colliderSig = '';
  private mats: Record<string, THREE.Material>;

  constructor(private tx: Textures) {
    const L = (map: THREE.Texture, color = 0xffffff) => new THREE.MeshLambertMaterial({ map, color });
    this.mats = {
      wall: L(tx.wall), floor: L(tx.floor), floorDark: L(tx.floorDark), ceiling: L(tx.ceiling), metal: L(tx.metal), wood: L(tx.wood),
      light: new THREE.MeshBasicMaterial({ color: LOOK.panel }), door: L(tx.door), hazard: L(tx.hazard), shutter: L(tx.shutter),
      trim: new THREE.MeshLambertMaterial({ vertexColors: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      signSide: new THREE.MeshLambertMaterial({ color: 0x15181c }),
    };
  }

  /** Rebuilds geometry and colliders when the layout changed. Returns true when colliders changed. */
  sync(s: SimState): boolean {
    const owned = ROOMS.filter((r) => s.rooms[r.id]?.owned).map((r) => r.id);
    // The door signs carry text, so a change of language rebuilds the rooms too.
    const layout = owned.join(',') + '|' + (s.infra.ups > 0 ? 1 : 0) + '|' + settings.lang;
    if (layout !== this.layoutSig) { this.layoutSig = layout; this.rebuild(s, owned); }
    const col = layout + '|' + Object.keys(s.racks).sort().join(',');
    if (col === this.colliderSig) return false;
    this.colliderSig = col;
    this.colliders = [...this.staticColliders];
    for (const id of Object.keys(s.racks)) {
      const d = rackDef(id);
      if (d) this.colliders.push({ x0: d.x - RACK.w / 2, x1: d.x + RACK.w / 2, z0: d.z - RACK.d / 2, z1: d.z + RACK.d / 2 });
    }
    return true;
  }

  private staticColliders: Collider[] = [];

  /** Ceiling light panels and light strips: 1 bright, 0 dim red emergency light. */
  setLights(m: number) {
    (this.mats.light as THREE.MeshBasicMaterial).color.copy(EMERGENCY).lerp(PANEL, m);
    (this.mats.glow as THREE.MeshBasicMaterial).color.setScalar(0.2 + 0.8 * m);
  }

  private rebuild(s: SimState, owned: string[]) {
    for (const c of [...this.group.children]) {
      this.group.remove(c);
      const m = c as THREE.Mesh;
      m.geometry?.dispose();
    }
    this.staticColliders = [];
    const walls: THREE.BufferGeometry[] = [], floors: THREE.BufferGeometry[] = [], floorsDark: THREE.BufferGeometry[] = [], ceilings: THREE.BufferGeometry[] = [], lights: THREE.BufferGeometry[] = [];
    const trims: THREE.BufferGeometry[] = [], glows: THREE.BufferGeometry[] = [];
    const isOwned = (id: string) => owned.includes(id);

    // Every room builds the half of the wall that faces it, so each side can carry the colours of its own room.
    const wallSeg = (axis: 'x' | 'z', at: number, inward: number, col: number, a: number, b: number, y0 = 0, y1 = CEILING, solid = true) => {
      if (b - a < 0.01) return;
      const h = WALL_T / 2, f = at + inward * h;
      const lo = Math.min(at, f), hi = Math.max(at, f);
      walls.push(axis === 'x' ? worldBox(lo, y0, a, hi, y1, b, 1 / 3) : worldBox(a, y0, lo, b, y1, hi, 1 / 3));
      if (solid) this.staticColliders.push(axis === 'x' ? { x0: at - h, x1: at + h, z0: a, z1: b } : { x0: a, x1: b, z0: at - h, z1: at + h });
      const f0 = Math.min(f, f + inward * BAND_T), f1 = Math.max(f, f + inward * BAND_T);
      for (const bd of LOOK.bands) {
        const b0 = Math.max(bd.y0, y0), b1 = Math.min(bd.y1, y1);
        if (b1 - b0 < 0.005) continue;
        const c = bd.color === 'room' ? col : bd.color;
        (bd.glow ? glows : trims).push(axis === 'x' ? colorBox(f0, b0, a, f1, b1, b, c) : colorBox(a, b0, f0, b, b1, f1, c));
      }
    };

    for (const id of owned) {
      const r = ROOM[id];
      const col = LOOK.room[id] ?? 0x94a3b8;
      const tiles = (1 / 0.6) / (LOOK.floorAlt ? 2 : 1);
      (id === 'closet' ? floorsDark : floors).push(worldBox(r.x0, -0.1, r.z0, r.x1, 0, r.z1, id === 'closet' ? 0.5 : tiles));
      // A line on the floor in front of each row of racks.
      if (LOOK.aisle) {
        const rows = new Map<string, { z: number; dir: number; x0: number; x1: number }>();
        for (const sl of r.slots) {
          const k = sl.z + '|' + sl.dir, row = rows.get(k);
          if (row) { row.x0 = Math.min(row.x0, sl.x); row.x1 = Math.max(row.x1, sl.x); } else rows.set(k, { z: sl.z, dir: sl.dir, x0: sl.x, x1: sl.x });
        }
        const c = LOOK.aisle.color === 'room' ? col : LOOK.aisle.color;
        for (const row of rows.values()) {
          const zf = row.z + face(row.dir) * (RACK.d / 2 + 0.3);
          (LOOK.aisle.glow ? glows : trims).push(colorBox(row.x0 - RACK.w / 2 - 0.15, 0.002, zf - 0.035, row.x1 + RACK.w / 2 + 0.15, 0.009, zf + 0.035, c));
        }
      }
      ceilings.push(worldBox(r.x0, CEILING, r.z0, r.x1, CEILING + 0.1, r.z1, 1 / 1.2));
      // Light panels in a loose grid.
      const nx = Math.max(1, Math.round((r.x1 - r.x0) / 3.5)), nz = Math.max(1, Math.round((r.z1 - r.z0) / 3.5));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const cx = r.x0 + ((i + 0.5) * (r.x1 - r.x0)) / nx, cz = r.z0 + ((j + 0.5) * (r.z1 - r.z0)) / nz;
        lights.push(worldBox(cx - 0.6, CEILING - 0.03, cz - 0.15, cx + 0.6, CEILING + 0.01, cz + 0.15));
      }
      const sides: { axis: 'x' | 'z'; at: number; lo: number; hi: number; inward: number }[] = [
        { axis: 'z', at: r.z0, lo: r.x0, hi: r.x1, inward: 1 }, { axis: 'z', at: r.z1, lo: r.x0, hi: r.x1, inward: -1 },
        { axis: 'x', at: r.x0, lo: r.z0, hi: r.z1, inward: 1 }, { axis: 'x', at: r.x1, lo: r.z0, hi: r.z1, inward: -1 },
      ];
      for (const side of sides) {
        const doors = DOORS.filter((d) => d.axis === side.axis && d.at === side.at && (d.a === id || d.b === id)).sort((a, b) => a.from - b.from);
        let cur = side.lo;
        for (const d of doors) {
          wallSeg(side.axis, side.at, side.inward, col, cur, d.from);
          wallSeg(side.axis, side.at, side.inward, col, d.from, d.to, DOOR_H, CEILING, false);
          const other = d.a === id ? d.b : d.a;
          if (!isOwned(other)) this.lockedDoor(d.axis, d.at, d.from, d.to, other);
          this.doorSign(d.axis, d.at, side.inward, (d.from + d.to) / 2, other);
          cur = d.to;
        }
        wallSeg(side.axis, side.at, side.inward, col, cur, side.hi);
      }
      for (const c of r.coolers) {
        const face = id === 'closet' ? 1 : c.x > (r.x0 + r.x1) / 2 ? 1 : 0;
        const m = faceBox(c, face, this.tx.cooler, 0xd5dbe1);
        this.group.add(m);
        if (c.y - c.hy < 1) this.staticColliders.push({ x0: c.x - c.hx, x1: c.x + c.hx, z0: c.z - c.hz, z1: c.z + c.hz });
      }
    }
    const add = (list: THREE.BufferGeometry[], mat: THREE.Material) => {
      if (!list.length) return;
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.matrixAutoUpdate = false;
      this.group.add(m);
      list.forEach((g) => g.dispose());
    };
    add(walls, this.mats.wall); add(floors, this.mats.floor); add(floorsDark, this.mats.floorDark); add(ceilings, this.mats.ceiling); add(lights, this.mats.light);
    add(trims, this.mats.trim); add(glows, this.mats.glow);
    this.furniture(s);
  }

  /** A sign above a door that names the room behind it. */
  private doorSign(axis: 'x' | 'z', at: number, inward: number, mid: number, room: string) {
    const W = 1.1, H = 0.26, T = 0.02;
    const face = axis === 'x' ? (inward > 0 ? 0 : 1) : (inward > 0 ? 4 : 5);
    const side = this.mats.signSide;
    const front = new THREE.MeshBasicMaterial({ map: signTexture(t('room.' + room).toUpperCase(), roomCss(room)) });
    const m = new THREE.Mesh(axis === 'x' ? new THREE.BoxGeometry(T, H, W) : new THREE.BoxGeometry(W, H, T), Array.from({ length: 6 }, (_, i) => (i === face ? front : side)));
    const off = at + inward * (WALL_T / 2 + BAND_T + T / 2);
    m.position.set(axis === 'x' ? off : mid, 2.44, axis === 'x' ? mid : off);
    this.group.add(m);
  }

  private lockedDoor(axis: 'x' | 'z', at: number, from: number, to: number, room: string) {
    const b: Box = axis === 'x' ? { x: at, y: DOOR_H / 2, z: (from + to) / 2, hx: 0.06, hy: DOOR_H / 2, hz: (to - from) / 2 } : { x: (from + to) / 2, y: DOOR_H / 2, z: at, hx: (to - from) / 2, hy: DOOR_H / 2, hz: 0.06 };
    const side = new THREE.MeshLambertMaterial({ color: 0x4b545e });
    const front = new THREE.MeshLambertMaterial({ map: this.tx.door });
    const mats = axis === 'x' ? [front, front, side, side, side, side] : [side, side, side, side, front, front];
    const m = new THREE.Mesh(new THREE.BoxGeometry(b.hx * 2, b.hy * 2, b.hz * 2), mats);
    m.position.set(b.x, b.y, b.z);
    m.userData.door = room;
    this.group.add(m);
    this.staticColliders.push({ x0: b.x - Math.max(b.hx, 0.1), x1: b.x + Math.max(b.hx, 0.1), z0: b.z - Math.max(b.hz, 0.1), z1: b.z + Math.max(b.hz, 0.1) });
  }

  private furniture(s: SimState) {
    const g = this.group;
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    const dark = new THREE.MeshLambertMaterial({ color: 0x2b3138 });
    // Workbench with a shelf for the parts store.
    const b = FIX.bench;
    box(b.x, FIX.benchTop - 0.03, b.z, b.hx * 2, 0.06, b.hz * 2, this.mats.wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(b.x + sx * (b.hx - 0.06), (FIX.benchTop - 0.06) / 2, b.z + sz * (b.hz - 0.06), 0.06, FIX.benchTop - 0.06, 0.06, this.mats.metal);
    box(b.x, 0.25, b.z, b.hx * 2 - 0.2, 0.04, b.hz * 2 - 0.1, this.mats.metal);
    box(b.x, 1.55, 0.14, b.hx * 2, 1.1, 0.04, new THREE.MeshLambertMaterial({ color: 0x8b6f47 }));
    const binCols = [0xd9534f, 0xf0ad4e, 0x5bc0de, 0x5cb85c, 0x9b59b6, 0x95a5a6];
    for (let i = 0; i < 12; i++) box(b.x - b.hx + 0.25 + (i % 6) * 0.38, 1.3 + Math.floor(i / 6) * 0.4, 0.24, 0.3, 0.2, 0.18, new THREE.MeshLambertMaterial({ color: binCols[i % 6] }));
    this.staticColliders.push({ x0: b.x - b.hx, x1: b.x + b.hx, z0: 0, z1: b.z + b.hz });
    // Shop terminal.
    const t = FIX.terminal;
    box(t.x, 0.5, t.z, 0.12, 1.0, 0.12, dark);
    box(t.x, 0.03, t.z + 0.1, 0.5, 0.06, 0.4, dark);
    const screen = faceBox(t, 4, this.tx.screen, 0x1b2026);
    (screen.material as THREE.Material[])[4] = new THREE.MeshBasicMaterial({ map: this.tx.screen });
    g.add(screen);
    this.staticColliders.push({ x0: t.x - 0.3, x1: t.x + 0.3, z0: 0, z1: t.z + 0.3 });
    // Uplink router on the south wall.
    g.add(faceBox(FIX.router, 5, this.tx.router, 0x111827));
    // UPS or its marked place.
    const u = FIX.ups;
    if (s.infra.ups > 0) {
      g.add(faceBox(u, 5, this.tx.ups, 0x20252b));
      this.staticColliders.push({ x0: u.x - u.hx, x1: u.x + u.hx, z0: u.z - u.hz, z1: u.z + u.hz });
    } else {
      const m = box(u.x, 0.006, u.z, u.hx * 2, 0.01, u.hz * 2, this.mats.hazard);
      m.userData.ghost = true;
    }
    // Loading ramp: shutter in the west wall and a marked floor zone.
    const rd = FIX.rampDoor;
    const sh = new THREE.Mesh(worldBox(WALL_T / 2, 0, rd.from, WALL_T / 2 + 0.03, 2.6, rd.to, 1), this.mats.shutter);
    g.add(sh);
    const zone = new THREE.Mesh(worldBox(0.3, 0.004, rd.from, 2.4, 0.012, rd.to, 1.2), new THREE.MeshLambertMaterial({ map: this.tx.hazard, transparent: true, opacity: 0.55 }));
    g.add(zone);
  }
}
