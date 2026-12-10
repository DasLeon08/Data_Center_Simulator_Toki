// The shapes of the things in the world. Each model is a handful of boxes merged into one piece that takes all its
// faces from a single picture, so a rack or a server still costs one draw call however many parts it has.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RACK } from '@dcs/shared';
import { CRATE_AT, PART_AT, PDU_AT, RACK_AT, serverAt, switchAt, type DeviceAt, type Rect } from './textures';

/** Distance of the mounting rails from the middle of a rack, towards its front. Devices are screwed on here. */
export const EAR = 0.48;
/** How far the front of a device stands out from the rails. The rack's frame ends in the same plane. */
export const BEZEL = 0.05;
/** Front plane of the devices in a rack, measured from its middle. */
export const FRONT = EAR + BEZEL;

/** Which picture rectangle each face of a box shows; faces that are not named take `all`. */
export interface Faces { all: Rect; px?: Rect; nx?: Rect; py?: Rect; ny?: Rect; pz?: Rect; nz?: Rect }

/** A box between two corners whose faces show rectangles of one picture. */
export function abox(size: readonly [number, number], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, f: Faces): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const uv = g.attributes.uv;
  // BoxGeometry lists its faces as +x, -x, +y, -y, +z, -z with four corners each.
  [f.px, f.nx, f.py, f.ny, f.pz, f.nz].forEach((face, i) => {
    const r = face ?? f.all;
    for (let k = i * 4; k < i * 4 + 4; k++) uv.setXY(k, (r[0] + (r[2] - r[0]) * uv.getX(k)) / size[0], 1 - (r[1] + (r[3] - r[1]) * (1 - uv.getY(k))) / size[1]);
  });
  return g;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return g;
}

/** An open rack: plinth, roof, side panels, back door and the two front rails. Stands on y = 0, front towards +z. */
export function rackGeometry(): THREE.BufferGeometry {
  const A = RACK_AT, s = A.size, w = RACK.w / 2, back = -RACK.d / 2;
  const y0 = RACK.u0, y1 = RACK.u0 + RACK.units * RACK.uh;
  return merge([
    abox(s, -w, 0, back, w, y0, FRONT, { all: A.post, pz: A.base, py: A.dark }),
    abox(s, -w, y1, back, w, RACK.h, FRONT, { all: A.post, pz: A.cap, py: A.top, ny: A.dark }),
    abox(s, -w, y0, back, -w + 0.02, y1, FRONT, { all: A.post, nx: A.side, px: A.dark }),
    abox(s, w - 0.02, y0, back, w, y1, FRONT, { all: A.post, px: A.side, nx: A.dark }),
    abox(s, -w + 0.02, y0, back, w - 0.02, y1, back + 0.02, { all: A.post, nz: A.rear, pz: A.dark }),
    abox(s, -w + 0.02, y0, EAR - 0.04, -0.225, y1, EAR, { all: A.post, pz: A.railL, px: A.dark }),
    abox(s, 0.225, y0, EAR - 0.04, w - 0.02, y1, EAR, { all: A.post, pz: A.railR, nx: A.dark }),
  ]);
}

/**
 * A rack-mounted device: chassis, front bezel, the two ears it is screwed on with, and handles.
 * x across, y centred, z = 0 at the ears, the front towards +z.
 */
function deviceGeometry(at: DeviceAt, units: number, depth: number, handles: boolean): THREE.BufferGeometry {
  const h = (units * RACK.uh - 0.008) / 2, s = at.size;
  const parts = [
    abox(s, -0.22, -h + 0.003, -depth, 0.22, h - 0.003, 0, { all: at.sheet, py: at.lid, nz: at.back }),
    abox(s, -0.22, -h, 0, 0.22, h, BEZEL, { all: at.plastic, pz: at.front }),
    abox(s, -0.25, -h, 0, -0.22, h, 0.004, { all: at.sheet, pz: at.earL }),
    abox(s, 0.22, -h, 0, 0.25, h, 0.004, { all: at.sheet, pz: at.earR }),
  ];
  if (handles) {
    const hh = Math.min(h * 0.6, 0.06);
    for (const x of [-0.235, 0.235]) parts.push(abox(s, x - 0.006, -hh, 0.004, x + 0.006, hh, 0.032, { all: at.steel }));
  }
  return merge(parts);
}

export const SERVER_DEPTH = 0.7, SWITCH_DEPTH = 0.3;
export const serverGeometry = (units: number) => deviceGeometry(serverAt(units), units, SERVER_DEPTH, true);
export const switchGeometry = (model: string) => deviceGeometry(switchAt(model), 1, SWITCH_DEPTH, false);

/** The same shapes centred, for devices that lie around or are carried. */
export const looseServerGeometry = (units: number) => serverGeometry(units).translate(0, 0, (SERVER_DEPTH - BEZEL) / 2);
export const looseSwitchGeometry = (model: string) => switchGeometry(model).translate(0, 0, (SWITCH_DEPTH - BEZEL) / 2);

/** Power strip beside the left rail: centred, the outlets towards +z. */
export function pduGeometry(): THREE.BufferGeometry {
  return abox(PDU_AT.size, -0.018, -0.85, -0.035, 0.018, 0.85, 0.035, { all: PDU_AT.body, pz: PDU_AT.front });
}

export function crateGeometry(): THREE.BufferGeometry {
  return abox(CRATE_AT.size, -0.3, -0.25, -0.3, 0.3, 0.25, 0.3, { all: CRATE_AT.side, py: CRATE_AT.top });
}

export function partGeometry(): THREE.BufferGeometry {
  return abox(PART_AT.size, -0.11, -0.035, -0.15, 0.11, 0.035, 0.15, { all: PART_AT.side, py: PART_AT.top });
}

/** A box that shows a picture on some faces and plain body colour on the rest, around a centre with half extents. */
export function faceBox(size: readonly [number, number], b: { x: number; y: number; z: number; hx: number; hy: number; hz: number }, f: Faces): THREE.BufferGeometry {
  return abox(size, b.x - b.hx, b.y - b.hy, b.z - b.hz, b.x + b.hx, b.y + b.hy, b.z + b.hz, f);
}

/** A simple figure for another player: boots, legs, jacket in the player's colour, arms, head and hard hat. */
export function avatarFigure(color: number, shade: (o: { color: number; rough?: number }) => THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const jacket = shade({ color, rough: 0.8 }), dark = shade({ color: 0x232830, rough: 0.9 }), skin = shade({ color: 0xe9bf9b, rough: 0.7 });
  const leg = new THREE.CylinderGeometry(0.075, 0.065, 0.78, 8), arm = new THREE.CylinderGeometry(0.052, 0.045, 0.56, 8);
  for (const sx of [-1, 1]) {
    add(leg, dark, sx * 0.095, 0.43, 0);
    add(new THREE.BoxGeometry(0.11, 0.07, 0.24), dark, sx * 0.095, 0.035, -0.04);
    add(arm, jacket, sx * 0.25, 1.1, 0).rotation.z = sx * 0.12;
    add(new THREE.SphereGeometry(0.05, 8, 6), skin, sx * 0.285, 0.8, 0);
  }
  add(new THREE.CylinderGeometry(0.19, 0.165, 0.6, 10), jacket, 0, 1.1, 0).scale.z = 0.62;
  // Reflective stripes make the figure easy to spot between the racks.
  add(new THREE.CylinderGeometry(0.184, 0.18, 0.05, 10), shade({ color: 0xe8edf2, rough: 0.4 }), 0, 0.98, 0).scale.z = 0.64;
  add(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 8), skin, 0, 1.44, 0);
  add(new THREE.SphereGeometry(0.115, 12, 10), skin, 0, 1.56, 0);
  add(new THREE.BoxGeometry(0.17, 0.045, 0.06), dark, 0, 1.575, -0.085);
  const hat = shade({ color: 0xf2f4f6, rough: 0.35 });
  add(new THREE.SphereGeometry(0.128, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.6, 0);
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.014, 12), hat, 0, 1.605, -0.02);
  return g;
}
