// Builds the static part of the world from the layout in the shared package: rooms, doors and furniture.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CEILING, DOORS, FIX, RACK, ROOM, ROOMS, face, rackDef, type Box, type DoorDef, type RoomDef, type SimState } from '@dcs/shared';
import { t } from '../i18n';
import { settings } from '../settings';
import { TRAY_Y } from './layout';
import { LOOK, roomCss } from './looks';
import { lit, surf } from './mats';
import { FRONT, faceBox } from './models';
import { COOLER_AT, DOOR_AT, ROUTER_AT, UPS_AT, signTexture, type Textures } from './textures';

export interface Collider { x0: number; z0: number; x1: number; z1: number }

const WALL_T = 0.2;
const DOOR_H = 2.2;
/** How far painted bands and light strips stand out from the wall. */
const BAND_T = 0.012;
const COL = new THREE.Color();
const EMERGENCY = new THREE.Color(0.55, 0.1, 0.08), PANEL = new THREE.Color(LOOK.panel);
const STEEL = 0x7d868f, DARK = 0x2b3138;

// The shade picture: how much room light reaches each spot of the floors (left half) and ceilings (right half).
const SHADE_PX = 16, SHADE_GUT = 4;
const SHADE_W = Math.max(...ROOMS.map((r) => r.x1)) * SHADE_PX + SHADE_GUT * 2, SHADE_H = Math.max(...ROOMS.map((r) => r.z1)) * SHADE_PX + SHADE_GUT * 2;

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

/** Adds the second texture coordinates that place a floor (0) or a ceiling (1) in the shade picture. */
function shaded(g: THREE.BufferGeometry, half: 0 | 1): THREE.BufferGeometry {
  const pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (half * SHADE_W + SHADE_GUT + pos.getX(i) * SHADE_PX) / (SHADE_W * 2);
    uv[i * 2 + 1] = 1 - (SHADE_GUT + pos.getZ(i) * SHADE_PX) / SHADE_H;
  }
  g.setAttribute('uv1', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** A box in one colour (stored per corner), for painted bands, steel parts and light strips. `low` darkens the lower corners. */
function colorBox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number, low = 1): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  COL.setHex(color);
  const pos = g.attributes.position, n = pos.count, c = new Float32Array(n * 3), mid = (y0 + y1) / 2;
  for (let i = 0; i < n; i++) {
    const k = pos.getY(i) < mid ? low : 1;
    c[i * 3] = COL.r * k; c[i * 3 + 1] = COL.g * k; c[i * 3 + 2] = COL.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

interface Side { axis: 'x' | 'z'; at: number; lo: number; hi: number; inward: number }
const sidesOf = (r: RoomDef): Side[] => [
  { axis: 'z', at: r.z0, lo: r.x0, hi: r.x1, inward: 1 }, { axis: 'z', at: r.z1, lo: r.x0, hi: r.x1, inward: -1 },
  { axis: 'x', at: r.x0, lo: r.z0, hi: r.z1, inward: 1 }, { axis: 'x', at: r.x1, lo: r.z0, hi: r.z1, inward: -1 },
];
const doorsOn = (side: Side, id: string): DoorDef[] => DOORS.filter((d) => d.axis === side.axis && d.at === side.at && (d.a === id || d.b === id)).sort((a, b) => a.from - b.from);

/** Middle points of the ceiling lamps of a room: a loose grid. */
function lamps(r: RoomDef): [number, number][] {
  const nx = Math.max(1, Math.round((r.x1 - r.x0) / 3.5)), nz = Math.max(1, Math.round((r.z1 - r.z0) / 3.5)), out: [number, number][] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push([r.x0 + ((i + 0.5) * (r.x1 - r.x0)) / nx, r.z0 + ((j + 0.5) * (r.z1 - r.z0)) / nz]);
  return out;
}

/** The rows of rack places of a room: places that share a line and a direction. */
function rackRows(r: RoomDef): { z: number; dir: number; x0: number; x1: number }[] {
  const rows = new Map<string, { z: number; dir: number; x0: number; x1: number }>();
  for (const sl of r.slots) {
    const k = sl.z + '|' + sl.dir, row = rows.get(k);
    if (row) { row.x0 = Math.min(row.x0, sl.x); row.x1 = Math.max(row.x1, sl.x); } else rows.set(k, { z: sl.z, dir: sl.dir, x0: sl.x, x1: sl.x });
  }
  return [...rows.values()];
}

export class Building {
  group = new THREE.Group();
  colliders: Collider[] = [];
  private layoutSig = '';
  private colliderSig = '';
  private mats: Record<string, THREE.Material>;
  private shadeCanvas = document.createElement('canvas');
  private shade: THREE.CanvasTexture;

  constructor(tx: Textures) {
    this.shadeCanvas.width = SHADE_W * 2; this.shadeCanvas.height = SHADE_H;
    this.shade = new THREE.CanvasTexture(this.shadeCanvas);
    this.shade.channel = 1;
    const sh = this.shade, n = tx.n;
    tx.wood.repeat.set(1, 2);
    this.mats = {
      wall: surf({ map: tx.wall, normalMap: n.wall, rough: 0.92 }),
      floor: surf({ map: tx.floor, normalMap: n.floor, aoMap: sh, rough: 0.3 }),
      floorDark: surf({ map: tx.floorDark, normalMap: n.floorDark, aoMap: sh, rough: 0.8 }),
      ceiling: surf({ map: tx.ceiling, normalMap: n.ceiling, aoMap: sh, rough: 0.95 }),
      wood: surf({ map: tx.wood, rough: 0.55 }),
      light: lit({ color: LOOK.panel }), glow: lit({ vertexColors: true }),
      trim: surf({ vertexColors: true, rough: 0.6, metal: 0.1 }),
      door: surf({ map: tx.door, rough: 0.5, metal: 0.4 }),
      hazard: surf({ map: tx.hazard, transparent: true, opacity: 0.6, rough: 0.7 }),
      shutter: surf({ map: tx.shutter, normalMap: n.shutter, rough: 0.45, metal: 0.6 }),
      cooler: surf({ map: tx.cooler, rough: 0.5, metal: 0.1 }), ups: surf({ map: tx.ups, rough: 0.5, metal: 0.3 }), router: surf({ map: tx.router, rough: 0.5, metal: 0.3 }),
      screen: lit({ map: tx.screen }),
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
    this.paintShade(s, owned);
    return true;
  }

  private staticColliders: Collider[] = [];

  /** Frees everything this building made. Textures belong to the renderer and stay, except the shade picture. */
  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      // Door signs have a material of their own.
      if (m.material && !Object.values(this.mats).includes(m.material as THREE.Material)) (m.material as THREE.Material).dispose();
    });
    for (const m of Object.values(this.mats)) m.dispose();
    this.shade.dispose();
  }

  /** Ceiling light panels and light strips: 1 bright, 0 dim red emergency light. */
  setLights(m: number) {
    (this.mats.light as THREE.MeshBasicMaterial).color.copy(EMERGENCY).lerp(PANEL, m);
    (this.mats.glow as THREE.MeshBasicMaterial).color.setScalar(0.2 + 0.8 * m);
  }

  /**
   * Paints where the room light falls: bright below the lamps, darker in the corners and around everything that stands
   * on the floor. Floors and ceilings read it as their shading, so soft shadows cost one texture look-up and no extra drawing.
   */
  private paintShade(s: SimState, owned: string[]) {
    const g = this.shadeCanvas.getContext('2d')!;
    const grey = (v: number) => { const n = Math.round(255 * v); return `rgb(${n},${n},${n})`; };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#000'; g.fillRect(0, 0, SHADE_W * 2, SHADE_H);
    for (const half of [0, 1]) {
      g.setTransform(SHADE_PX, 0, 0, SHADE_PX, half * SHADE_W + SHADE_GUT, SHADE_GUT);
      for (const id of owned) {
        const r = ROOM[id];
        g.save();
        g.beginPath(); g.rect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0); g.clip();
        g.fillStyle = grey(half ? 0.74 : 0.68); g.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
        // A pool of light under every lamp; on the ceiling only a small halo around it.
        g.globalCompositeOperation = 'lighter';
        for (const [cx, cz] of lamps(r)) {
          g.save(); g.translate(cx, cz); g.scale(1.35, 1);
          const rad = half ? 1.3 : 2.5, gr = g.createRadialGradient(0, 0, 0.08, 0, 0, rad);
          gr.addColorStop(0, grey(half ? 0.26 : 0.32)); gr.addColorStop(1, '#000');
          g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
          g.restore();
        }
        g.globalCompositeOperation = 'source-over';
        // Corners between wall and floor get less light; doorways stay open.
        const D = 0.7;
        for (const side of sidesOf(r)) {
          const edge = side.axis === 'z' ? g.createLinearGradient(0, side.at, 0, side.at + side.inward * D) : g.createLinearGradient(side.at, 0, side.at + side.inward * D, 0);
          edge.addColorStop(0, 'rgba(0,0,0,0.6)'); edge.addColorStop(0.35, 'rgba(0,0,0,0.22)'); edge.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = edge;
          let cur = side.lo;
          const run = (a: number, b: number) => { if (b > a) { if (side.axis === 'z') g.fillRect(a, Math.min(side.at, side.at + side.inward * D), b - a, D); else g.fillRect(Math.min(side.at, side.at + side.inward * D), a, D, b - a); } };
          for (const d of half ? [] : doorsOn(side, id)) { run(cur, d.from); cur = d.to; }
          run(cur, side.hi);
        }
        if (!half) {
          // Soft shadows where racks and furniture meet the floor.
          g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 0.34 * SHADE_PX; g.fillStyle = '#000';
          for (const rk of Object.values(s.racks)) {
            const d = rackDef(rk.id);
            if (!d || d.room !== id) continue;
            const f = face(d.dir), z0 = d.z - f * RACK.d / 2, z1 = d.z + f * FRONT;
            g.fillRect(d.x - RACK.w / 2, Math.min(z0, z1), RACK.w, Math.abs(z1 - z0));
          }
          for (const c of r.coolers) if (c.y - c.hy < 0.5) g.fillRect(c.x - c.hx, c.z - c.hz, c.hx * 2, c.hz * 2);
          if (id === 'closet') {
            const b = FIX.bench, u = FIX.ups, tm = FIX.terminal;
            g.shadowColor = 'rgba(0,0,0,0.5)';
            g.fillRect(b.x - b.hx, 0, b.hx * 2, b.z + b.hz);
            g.shadowColor = 'rgba(0,0,0,0.8)';
            g.fillRect(tm.x - 0.25, 0, 0.5, tm.z + 0.2);
            if (s.infra.ups > 0) g.fillRect(u.x - u.hx, u.z - u.hz, u.hx * 2, u.hz * 2);
          }
          g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)';
        }
        g.restore();
      }
    }
    this.shade.needsUpdate = true;
  }

  private rebuild(s: SimState, owned: string[]) {
    for (const c of [...this.group.children]) {
      this.group.remove(c);
      (c as THREE.Mesh).geometry?.dispose();
    }
    this.staticColliders = [];
    const walls: THREE.BufferGeometry[] = [], floors: THREE.BufferGeometry[] = [], floorsDark: THREE.BufferGeometry[] = [], ceilings: THREE.BufferGeometry[] = [], lights: THREE.BufferGeometry[] = [];
    const trims: THREE.BufferGeometry[] = [], glows: THREE.BufferGeometry[] = [];
    const isOwned = (id: string) => owned.includes(id);
    const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; this.group.add(m); return m; };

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
        // The painted lower wall gets darker towards the floor, where less light arrives.
        const low = !bd.glow && bd.y0 < 0.5 && bd.y1 - bd.y0 > 0.3 ? 0.62 : 1;
        (bd.glow ? glows : trims).push(axis === 'x' ? colorBox(f0, b0, a, f1, b1, b, c, low) : colorBox(a, b0, f0, b, b1, f1, c, low));
      }
    };

    for (const id of owned) {
      const r = ROOM[id];
      const col = LOOK.room[id] ?? 0x94a3b8;
      (id === 'closet' ? floorsDark : floors).push(shaded(worldBox(r.x0, -0.1, r.z0, r.x1, 0, r.z1, id === 'closet' ? 0.5 : 1 / 1.2), 0));
      ceilings.push(shaded(worldBox(r.x0, CEILING, r.z0, r.x1, CEILING + 0.1, r.z1, 1 / 1.2), 1));
      for (const row of rackRows(r)) {
        const f = face(row.dir), x0 = row.x0 - RACK.w / 2, x1 = row.x1 + RACK.w / 2, front = row.z + f * RACK.d / 2;
        // A line on the floor in front of each row of racks.
        if (LOOK.aisle) {
          const c = LOOK.aisle.color === 'room' ? col : LOOK.aisle.color, zf = front + f * 0.3;
          (LOOK.aisle.glow ? glows : trims).push(colorBox(x0 - 0.15, 0.002, zf - 0.035, x1 + 0.15, 0.009, zf + 0.035, c));
        }
        // A ladder tray above the fronts carries the cables between racks; rods hang it from the ceiling.
        const za = front + f * 0.02, zb = front + f * 0.24, z0 = Math.min(za, zb), z1 = Math.max(za, zb);
        const tx0 = x0 - 0.35, tx1 = x1 + 0.35;
        for (const z of [z0, z1 - 0.015]) trims.push(colorBox(tx0, TRAY_Y - 0.01, z, tx1, TRAY_Y + 0.035, z + 0.015, STEEL));
        for (let x = tx0 + 0.1; x < tx1 - 0.05; x += 0.3) trims.push(colorBox(x, TRAY_Y - 0.008, z0 + 0.015, x + 0.02, TRAY_Y, z1 - 0.015, STEEL));
        const rods = Math.max(2, Math.round((tx1 - tx0) / 2.6) + 1);
        for (let i = 0; i < rods; i++) {
          const x = tx0 + 0.08 + ((tx1 - tx0 - 0.16) * i) / (rods - 1);
          for (const z of [z0 + 0.0035, z1 - 0.0115]) trims.push(colorBox(x - 0.004, TRAY_Y + 0.035, z, x + 0.004, CEILING, z + 0.008, STEEL));
        }
      }
      // Ceiling lamps: a dark housing with a bright lens.
      for (const [cx, cz] of lamps(r)) {
        trims.push(colorBox(cx - 0.65, CEILING - 0.05, cz - 0.19, cx + 0.65, CEILING, cz + 0.19, 0x4a5159));
        lights.push(worldBox(cx - 0.6, CEILING - 0.06, cz - 0.14, cx + 0.6, CEILING - 0.045, cz + 0.14));
      }
      for (const side of sidesOf(r)) {
        let cur = side.lo;
        for (const d of doorsOn(side, id)) {
          wallSeg(side.axis, side.at, side.inward, col, cur, d.from);
          wallSeg(side.axis, side.at, side.inward, col, d.from, d.to, DOOR_H, CEILING, false);
          const other = d.a === id ? d.b : d.a;
          if (!isOwned(other)) this.lockedDoor(d);
          this.doorSign(side, (d.from + d.to) / 2, other, trims);
          cur = d.to;
        }
        wallSeg(side.axis, side.at, side.inward, col, cur, side.hi);
      }
      for (const c of r.coolers) {
        // Floor units show their front to the room; the unit of the first room hangs on the east wall.
        const split = c.y - c.hy > 1, front = split ? COOLER_AT.split : COOLER_AT.cabinet;
        const east = id === 'closet' || c.x > (r.x0 + r.x1) / 2;
        mesh(faceBox(COOLER_AT.size, c, east ? { all: COOLER_AT.body, nx: front } : { all: COOLER_AT.body, px: front }), this.mats.cooler);
        if (!split) this.staticColliders.push({ x0: c.x - c.hx, x1: c.x + c.hx, z0: c.z - c.hz, z1: c.z + c.hz });
      }
    }
    // Steel frames around the doorways.
    for (const d of DOORS) {
      if (!isOwned(d.a) && !isOwned(d.b)) continue;
      const w = WALL_T / 2 + 0.03, J = 0.05;
      const bar = (a0: number, a1: number, y0: number, y1: number) => trims.push(d.axis === 'x' ? colorBox(d.at - w, y0, a0, d.at + w, y1, a1, DARK) : colorBox(a0, y0, d.at - w, a1, y1, d.at + w, DARK));
      bar(d.from, d.from + J, 0, DOOR_H); bar(d.to - J, d.to, 0, DOOR_H); bar(d.from + J, d.to - J, DOOR_H - J, DOOR_H);
    }
    this.furniture(s, trims);
    const add = (list: THREE.BufferGeometry[], mat: THREE.Material) => {
      if (!list.length) return;
      mesh(mergeGeometries(list), mat);
      list.forEach((g) => g.dispose());
    };
    add(walls, this.mats.wall); add(floors, this.mats.floor); add(floorsDark, this.mats.floorDark); add(ceilings, this.mats.ceiling); add(lights, this.mats.light);
    add(trims, this.mats.trim); add(glows, this.mats.glow);
  }

  /** A sign above a door that names the room behind it. */
  private doorSign(side: Side, mid: number, room: string, trims: THREE.BufferGeometry[]) {
    const W = 1.1, H = 0.26, T = 0.02, y = 2.44;
    const a = side.at + side.inward * (WALL_T / 2 + BAND_T), b = a + side.inward * T;
    trims.push(side.axis === 'x' ? colorBox(Math.min(a, b), y - H / 2, mid - W / 2, Math.max(a, b), y + H / 2, mid + W / 2, 0x15181c) : colorBox(mid - W / 2, y - H / 2, Math.min(a, b), mid + W / 2, y + H / 2, Math.max(a, b), 0x15181c));
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, H - 0.03), lit({ map: signTexture(t('room.' + room).toUpperCase(), roomCss(room)) }));
    const off = b + side.inward * 0.002;
    plate.position.set(side.axis === 'x' ? off : mid, y, side.axis === 'x' ? mid : off);
    plate.rotation.y = side.axis === 'x' ? (side.inward * Math.PI) / 2 : side.inward > 0 ? 0 : Math.PI;
    this.group.add(plate);
  }

  private lockedDoor(d: DoorDef) {
    const b: Box = d.axis === 'x' ? { x: d.at, y: DOOR_H / 2, z: (d.from + d.to) / 2, hx: 0.06, hy: DOOR_H / 2, hz: (d.to - d.from) / 2 } : { x: (d.from + d.to) / 2, y: DOOR_H / 2, z: d.at, hx: (d.to - d.from) / 2, hy: DOOR_H / 2, hz: 0.06 };
    const leaf = DOOR_AT.leaf, edge = DOOR_AT.edge;
    this.group.add(new THREE.Mesh(faceBox(DOOR_AT.size, b, d.axis === 'x' ? { all: edge, px: leaf, nx: leaf } : { all: edge, pz: leaf, nz: leaf }), this.mats.door));
    this.staticColliders.push({ x0: b.x - Math.max(b.hx, 0.1), x1: b.x + Math.max(b.hx, 0.1), z0: b.z - Math.max(b.hz, 0.1), z1: b.z + Math.max(b.hz, 0.1) });
  }

  private furniture(s: SimState, trims: THREE.BufferGeometry[]) {
    const g = this.group;
    /** A plain part around a centre. */
    const part = (x: number, y: number, z: number, w: number, h: number, d: number, color: number) => trims.push(colorBox(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, color));
    // Workbench: butcher-block top with an anti-static mat, a steel frame, and a board with bins for the parts store.
    const b = FIX.bench, top = FIX.benchTop;
    g.add(new THREE.Mesh(worldBox(b.x - b.hx, top - 0.045, b.z - b.hz, b.x + b.hx, top, b.z + b.hz), this.mats.wood));
    part(b.x, top + 0.002, b.z + 0.02, b.hx * 2 - 0.5, 0.004, b.hz * 2 - 0.2, 0x1f6f78);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) part(b.x + sx * (b.hx - 0.05), (top - 0.045) / 2, b.z + sz * (b.hz - 0.05), 0.05, top - 0.045, 0.05, STEEL);
      part(b.x + sx * (b.hx - 0.05), 0.2, b.z, 0.04, 0.04, b.hz * 2 - 0.15, STEEL);
    }
    part(b.x, top - 0.085, b.z + b.hz - 0.05, b.hx * 2 - 0.15, 0.08, 0.03, STEEL);
    part(b.x, 0.25, b.z, b.hx * 2 - 0.16, 0.03, b.hz * 2 - 0.16, 0x626b74);
    part(b.x, 1.55, 0.125, b.hx * 2, 1.1, 0.03, 0x8b6f47);
    const binCols = [0xd9534f, 0xf0ad4e, 0x5bc0de, 0x5cb85c, 0x9b59b6, 0x95a5a6];
    for (let i = 0; i < 12; i++) {
      const x = b.x - b.hx + 0.25 + (i % 6) * 0.38, y = 1.3 + Math.floor(i / 6) * 0.4;
      part(x, y, 0.235, 0.3, 0.2, 0.19, binCols[i % 6]);
      part(x, y + 0.035, 0.335, 0.26, 0.11, 0.012, 0x14171a);
      part(x, y - 0.06, 0.333, 0.1, 0.04, 0.01, 0xeef0f2);
    }
    this.staticColliders.push({ x0: b.x - b.hx, x1: b.x + b.hx, z0: 0, z1: b.z + b.hz });
    // Shop terminal: a screen in its case on a post.
    const tm = FIX.terminal;
    part(tm.x, 0.5, tm.z, 0.1, 1.0, 0.1, DARK);
    part(tm.x, 0.025, tm.z + 0.08, 0.5, 0.05, 0.4, DARK);
    part(tm.x, tm.y, tm.z, tm.hx * 2, tm.hy * 2, tm.hz * 2, 0x1b2026);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(tm.hx * 2 - 0.06, tm.hy * 2 - 0.06), this.mats.screen);
    screen.position.set(tm.x, tm.y, tm.z + tm.hz + 0.002);
    g.add(screen);
    this.staticColliders.push({ x0: tm.x - 0.3, x1: tm.x + 0.3, z0: 0, z1: tm.z + 0.3 });
    // Uplink cabinet on the south wall.
    g.add(new THREE.Mesh(faceBox(ROUTER_AT.size, FIX.router, { all: ROUTER_AT.body, nz: ROUTER_AT.front }), this.mats.router));
    // UPS or its marked place.
    const u = FIX.ups;
    if (s.infra.ups > 0) {
      g.add(new THREE.Mesh(faceBox(UPS_AT.size, u, { all: UPS_AT.body, nz: UPS_AT.front }), this.mats.ups));
      this.staticColliders.push({ x0: u.x - u.hx, x1: u.x + u.hx, z0: u.z - u.hz, z1: u.z + u.hz });
    } else {
      g.add(new THREE.Mesh(worldBox(u.x - u.hx, 0.002, u.z - u.hz, u.x + u.hx, 0.011, u.z + u.hz, 2), this.mats.hazard));
    }
    // Loading ramp: a roller shutter in the west wall between two guide rails, and a marked floor zone.
    const rd = FIX.rampDoor, wx = WALL_T / 2 + BAND_T;
    g.add(new THREE.Mesh(worldBox(wx, 0, rd.from, wx + 0.03, 2.6, rd.to, 1), this.mats.shutter));
    for (const z of [rd.from - 0.08, rd.to]) trims.push(colorBox(wx, 0, z, wx + 0.07, 2.6, z + 0.08, DARK));
    trims.push(colorBox(wx, 2.6, rd.from - 0.08, wx + 0.22, 2.9, rd.to + 0.08, DARK));
    g.add(new THREE.Mesh(worldBox(0.3, 0.004, rd.from, 2.4, 0.012, rd.to, 1.2), this.mats.hazard));
  }
}
