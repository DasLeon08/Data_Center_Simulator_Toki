// All textures are painted into canvases at start-up, so the build ships no image files for the 3D world.
// Where the quality asks for it, a second picture holds the height of the surface; it becomes the relief (normal map).
import * as THREE from 'three';
import { RACK } from '@dcs/shared';
import { LOOK, type Look } from './looks';

type Fill = string | CanvasGradient;
/** A pixel rectangle in a picture: left, top, right, bottom. */
export type Rect = readonly [number, number, number, number];

/** Deterministic random numbers, so the textures look the same on every start. */
function rng(seed: number) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

/** Lightens or darkens random blocks of `size` pixels inside a rectangle (given in the picture's own units) by up to `amount`. */
function speckle(c: HTMLCanvasElement, g: CanvasRenderingContext2D, amount: number, seed: number, x: number, y: number, w: number, h: number, size: number) {
  const k = g.getTransform().a || 1;
  const x0 = Math.max(0, Math.round(x * k)), y0 = Math.max(0, Math.round(y * k)), pw = Math.min(c.width - x0, Math.round(w * k)), ph = Math.min(c.height - y0, Math.round(h * k));
  if (pw <= 0 || ph <= 0) return;
  const img = g.getImageData(x0, y0, pw, ph), d = img.data, step = Math.max(1, Math.round(size * k)), max = amount * 255;
  let r = (seed * 2654435761) >>> 0 || 1;
  for (let by = 0; by < ph; by += step) for (let bx = 0; bx < pw; bx += step) {
    // xorshift: quick and good enough for specks.
    r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0;
    if (r & 1) continue;
    const v = (((r >>> 8) & 0xff) / 255) * max * (r & 2 ? 1 : -1);
    for (let yy = by; yy < Math.min(ph, by + step); yy++) for (let xx = bx; xx < Math.min(pw, bx + step); xx++) {
      const i = (yy * pw + xx) * 4;
      d[i] += v; d[i + 1] += v; d[i + 2] += v;
    }
  }
  g.putImageData(img, x0, y0);
}

/** Paints the colour picture and, when relief is wanted, a height picture next to it (white is raised, black is sunk). */
class Paint {
  readonly c: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D;
  readonly hc: HTMLCanvasElement | null;
  readonly hg: CanvasRenderingContext2D | null;

  constructor(readonly w: number, readonly h: number, relief: boolean, scale = 1) {
    const mk = () => {
      const c = document.createElement('canvas');
      c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      // The pixels are read back several times (grain, relief), which is slow on a canvas that lives on the graphics card.
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.scale(scale, scale);
      return { c, g };
    };
    const col = mk();
    this.c = col.c; this.g = col.g;
    const hgt = relief ? mk() : null;
    this.hc = hgt?.c ?? null; this.hg = hgt?.g ?? null;
    if (hgt) { hgt.g.fillStyle = '#808080'; hgt.g.fillRect(0, 0, w, h); }
  }

  private static grey(lift: number) { const v = Math.round(128 + 127 * Math.max(-1, Math.min(1, lift))); return `rgb(${v},${v},${v})`; }

  /** Rectangle, optionally with round corners. `lift` (-1 sunk … 1 raised) also puts it into the relief. */
  rect(x: number, y: number, w: number, h: number, fill: Fill | null, lift?: number, r = 0) {
    const one = (g: CanvasRenderingContext2D | null, f: Fill | null) => {
      if (!g || f === null) return;
      g.fillStyle = f;
      if (r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h);
    };
    one(this.g, fill);
    one(this.hg, lift === undefined ? null : Paint.grey(lift));
  }

  dot(x: number, y: number, r: number, fill: Fill | null, lift?: number) {
    const one = (g: CanvasRenderingContext2D | null, f: Fill | null) => {
      if (!g || f === null) return;
      g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
    };
    one(this.g, fill);
    one(this.hg, lift === undefined ? null : Paint.grey(lift));
  }

  /** Staggered rows of round holes, as in a ventilation grille. */
  holes(x: number, y: number, w: number, h: number, pitch: number, r: number, fill: Fill = '#030405', lift = -1) {
    const dy = pitch * 0.87, rows = Math.max(1, Math.floor((h - 2 * r) / dy) + 1), cols = Math.max(1, Math.floor((w - 2 * r - pitch / 2) / pitch) + 1);
    const ox = x + (w - (cols - 0.5) * pitch) / 2, oy = y + (h - (rows - 1) * dy) / 2;
    const one = (g: CanvasRenderingContext2D | null, f: Fill) => {
      if (!g) return;
      g.fillStyle = f; g.beginPath();
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const cx = ox + i * pitch + (j % 2) * pitch * 0.5, cy = oy + j * dy;
        g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 6.3);
      }
      g.fill();
    };
    one(this.g, fill); one(this.hg, Paint.grey(lift));
  }

  /** A line through points, in both pictures. */
  path(pts: number[][], stroke: string, width: number, lift?: number) {
    const one = (g: CanvasRenderingContext2D | null, s: string | null) => {
      if (!g || s === null) return;
      g.strokeStyle = s; g.lineWidth = width; g.lineJoin = 'round'; g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    one(this.g, stroke); one(this.hg, lift === undefined ? null : Paint.grey(lift));
  }

  text(s: string, x: number, y: number, font: string, fill: string, align: CanvasTextAlign = 'left') {
    const g = this.g;
    g.font = font; g.fillStyle = fill; g.textAlign = align; g.textBaseline = 'middle';
    g.fillText(s, x, y);
  }

  /** Fine random specks in the colour picture. Works on the pixels directly: hundreds of thousands of tiny rectangles would take seconds on a phone. */
  noise(amount: number, seed: number, x = 0, y = 0, w = this.w, h = this.h, size = 2) {
    speckle(this.c, this.g, amount, seed, x, y, w, h, size);
  }

  /** Large soft patches of lighter and darker colour, as on concrete. */
  clouds(count: number, alpha: number, seed: number, rMin = 20, rMax = 90) {
    const rnd = rng(seed), g = this.g;
    for (let i = 0; i < count; i++) {
      const x = rnd() * this.w, y = rnd() * this.h, r = rMin + rnd() * (rMax - rMin), c = rnd() > 0.5 ? '255,255,255' : '0,0,0';
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${c},${alpha * (0.4 + 0.6 * rnd())})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  /** Fine random bumps in the relief, for rough surfaces. */
  grain(amount: number, seed: number, size = 2) {
    if (this.hc && this.hg) speckle(this.hc, this.hg, amount, seed, 0, 0, this.w, this.h, size);
  }

  /** A soft shadow that fades from one edge of a rectangle. */
  fade(x: number, y: number, w: number, h: number, from: 'top' | 'bottom', alpha: number) {
    const g = this.g, gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(from === 'top' ? 0 : 1, `rgba(0,0,0,${alpha})`); gr.addColorStop(from === 'top' ? 1 : 0, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  }

  vgrad(y0: number, y1: number, a: string, b: string): CanvasGradient {
    const gr = this.g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, a); gr.addColorStop(1, b);
    return gr;
  }
}

function tex(c: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Turns the height picture into a normal map (in place). */
function relief(p: Paint, strength: number, repeat: boolean): THREE.CanvasTexture | undefined {
  if (!p.hc || !p.hg) return undefined;
  const w = p.hc.width, h = p.hc.height, k = strength / 255;
  const src = p.hg.getImageData(0, 0, w, h).data;
  const out = p.hg.createImageData(w, h), d = out.data;
  for (let y = 0; y < h; y++) {
    const yu = repeat ? (y + h - 1) % h : Math.max(0, y - 1), yd = repeat ? (y + 1) % h : Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xl = repeat ? (x + w - 1) % w : Math.max(0, x - 1), xr = repeat ? (x + 1) % w : Math.min(w - 1, x + 1);
      const dx = (src[(y * w + xr) * 4] - src[(y * w + xl) * 4]) * k, dy = (src[(yd * w + x) * 4] - src[(yu * w + x) * 4]) * k;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
      // The picture's y runs down, the texture's up.
      d[i] = (-dx * l * 0.5 + 0.5) * 255; d[i + 1] = (dy * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }
  p.hg.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(p.hc);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// ---- Where the parts of a model find their picture -------------------------------------------------------------------------------

/** Rack picture, 1024 × 1024. */
export const RACK_AT = {
  size: [1024, 1024],
  side: [0, 0, 416, 1024], rear: [416, 0, 704, 1024], railL: [704, 0, 768, 1024], railR: [768, 0, 832, 1024],
  top: [832, 0, 1024, 320], post: [842, 338, 1014, 430], dark: [842, 458, 1014, 550], base: [832, 576, 1024, 656], cap: [832, 672, 1024, 712],
} as const;

/** Height of one rack unit on a device front, and of the strip with lid, back and plain patches below the fronts. */
const ROW = 160, BAND = 192;
export const SWITCH_MODELS = ['sw8', 'sw16', 'sw24x', 'sw48x'];
const SERVER_ROWS: Record<number, number> = { 1: 0, 2: ROW, 4: ROW * 3 };

export interface DeviceAt { size: readonly [number, number]; front: Rect; earL: Rect; earR: Rect; lid: Rect; back: Rect; plastic: Rect; sheet: Rect; steel: Rect }
function deviceAt(height: number, y: number, u: number, band: number): DeviceAt {
  const f = ROW * u;
  return {
    size: [1024, height], front: [61, y, 963, y + f], earL: [0, y, 61, y + f], earR: [963, y, 1024, y + f],
    lid: [0, band, 128, band + BAND], back: [128, band, 384, band + 40 * u],
    plastic: [458, band + 10, 630, band + 182], sheet: [650, band + 10, 822, band + 182], steel: [842, band + 10, 1014, band + 182],
  };
}
/** All server sizes share one picture: the fronts below each other, then the strip. */
export const serverAt = (u: number) => deviceAt(ROW * 7 + BAND, SERVER_ROWS[u] ?? 0, u, ROW * 7);
/** All switch models share one picture as well. */
export const switchAt = (model: string) => deviceAt(ROW * 4 + BAND, Math.max(0, SWITCH_MODELS.indexOf(model)) * ROW, 1, ROW * 4);

export const PDU_AT = { size: [64, 1024], front: [0, 0, 46, 1024], body: [52, 8, 62, 1016] } as const;
export const CRATE_AT = { size: [512, 256], side: [0, 0, 256, 256], top: [256, 0, 512, 256] } as const;
export const PART_AT = { size: [256, 256], top: [0, 0, 192, 256], side: [200, 8, 248, 248] } as const;
export const DOOR_AT = { size: [256, 512], leaf: [0, 0, 256, 492], edge: [8, 498, 248, 508] } as const;
export const COOLER_AT = { size: [512, 768], cabinet: [0, 0, 448, 480], split: [0, 512, 448, 768], body: [458, 8, 504, 760] } as const;
export const UPS_AT = { size: [320, 384], front: [0, 0, 256, 384], body: [266, 8, 312, 376] } as const;
export const ROUTER_AT = { size: [512, 320], front: [0, 0, 512, 300], body: [8, 305, 504, 316] } as const;

export interface Textures {
  floor: THREE.Texture; floorDark: THREE.Texture; wall: THREE.Texture; ceiling: THREE.Texture;
  rack: THREE.Texture; server: THREE.Texture; sw: THREE.Texture; pdu: THREE.Texture;
  crate: THREE.Texture; part: THREE.Texture; hazard: THREE.Texture; shutter: THREE.Texture; door: THREE.Texture;
  screen: THREE.Texture; wood: THREE.Texture; cooler: THREE.Texture; ups: THREE.Texture; router: THREE.Texture; slot: THREE.Texture; glow: THREE.Texture;
  /** Relief (normal maps) by name; empty unless the quality asks for it. */
  n: Record<string, THREE.Texture | undefined>;
}

const SANS = "system-ui, 'Segoe UI', Roboto, sans-serif";

/**
 * `relief` also paints the height pictures of racks, devices and the shutter – the things players stand right in front of;
 * floors and walls do without, a relief there costs a lot of drawing time for little to see.
 * `half` paints the large pictures at half size (for weak devices).
 */
export function makeTextures(o: { relief: boolean; half: boolean }, look: Look = LOOK): Textures {
  const S = o.half ? 0.5 : 1;
  const n: Record<string, THREE.Texture | undefined> = {};
  const done = (name: string, p: Paint, repeat = false, strength = 2.5) => { n[name] = relief(p, strength, repeat); return tex(p.c, repeat); };

  // Raised floor: two by two tiles, so scuffs do not repeat on every tile.
  const floor = (() => {
    const p = new Paint(512, 512, false, S), g = p.g, rnd = rng(3);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * 256, y = j * 256;
      p.rect(x, y, 256, 256, look.floorEdge, -0.8);
      p.rect(x + 1.5, y + 1.5, 253, 253, (i + j) % 2 && look.floorAlt ? look.floorAlt : look.floor, 0);
      // Tiles from different batches differ a little in tone.
      g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + rnd() * 0.035})`; g.fillRect(x + 1.5, y + 1.5, 253, 253);
      for (const [cx, cy] of [[9, 9], [247, 9], [9, 247], [247, 247]]) p.dot(x + cx, y + cy, 2.6, look.floorEdge, -0.5);
    }
    p.noise(0.07, 3, 0, 0, 512, 512, 1.5);
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = rnd() * 512, y = rnd() * 512, a = rnd() * 6.3, l = 10 + rnd() * 50;
      g.strokeStyle = rnd() > 0.4 ? `rgba(255,255,255,${0.02 + rnd() * 0.04})` : `rgba(0,0,0,${0.04 + rnd() * 0.06})`;
      g.lineWidth = 0.6 + rnd() * 1.4;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (rnd() - 0.5) * 10, y + Math.sin(a) * l * 0.5 + (rnd() - 0.5) * 10, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    p.grain(0.05, 4);
    return done('floor', p, true, 2);
  })();

  // Sealed concrete for the first room.
  const floorDark = (() => {
    const p = new Paint(256, 256, false);
    p.rect(0, 0, 256, 256, look.floorDark, 0);
    p.clouds(26, 0.07, 9, 14, 70);
    p.noise(0.1, 9);
    p.path([[0, 40], [60, 70], [128, 62], [170, 90], [256, 84]], 'rgba(0,0,0,0.22)', 1, -0.5);
    p.path([[90, 256], [104, 200], [96, 160]], 'rgba(0,0,0,0.16)', 1, -0.4);
    p.grain(0.14, 10);
    return done('floorDark', p, true, 2);
  })();

  // Concrete wall. The picture covers the full height of a room (3 m) and repeats every 3 m along the wall.
  const wall = (() => {
    const p = new Paint(512, 512, false, S), g = p.g, rnd = rng(5);
    p.rect(0, 0, 512, 512, p.vgrad(0, 512, look.wall[0], look.wall[1]), 0);
    p.clouds(44, 0.05, 6, 30, 120);
    p.noise(0.035, 5);
    if (look.wallSeam) {
      // Joints of the formwork panels and the holes its ties left.
      for (const x of [0, 256]) p.rect(x, 0, 2, 512, look.wallSeam, -0.6);
      p.rect(0, 222, 512, 2, look.wallSeam, -0.6);
      for (const x of [64, 192, 320, 448]) for (const y of [110, 300]) {
        g.fillStyle = 'rgba(0,0,0,0.045)'; g.fillRect(x - 2, y, 4, 50 + rnd() * 60);
        p.dot(x, y, 4.5, 'rgba(0,0,0,0.4)', -0.9);
        p.dot(x, y + 1.2, 2.6, 'rgba(0,0,0,0.5)');
      }
    }
    // Less light arrives where wall and ceiling meet.
    p.fade(0, 0, 512, 60, 'top', 0.42);
    p.grain(0.09, 6);
    return done('wall', p, true, 2.2);
  })();

  // Ceiling tiles in their grid.
  const ceiling = (() => {
    const p = new Paint(256, 256, false), g = p.g, rnd = rng(7);
    p.rect(0, 0, 256, 256, look.ceilingEdge, -0.45);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) p.rect(i * 128 + 2.5, j * 128 + 2.5, 123, 123, look.ceiling, 0);
    g.fillStyle = 'rgba(0,0,0,0.2)';
    for (let k = 0; k < 1100; k++) g.fillRect(rnd() * 256, rnd() * 256, 1.4, 1.4);
    p.noise(0.04, 7);
    p.grain(0.06, 8);
    return done('ceiling', p, true, 2);
  })();

  const rack = (() => {
    const p = new Paint(1024, 1024, o.relief, S), g = p.g, coat = '#272c33';
    p.rect(0, 0, 1024, 1024, coat, 0);
    // Side panel: two pressed fields with a latch between them.
    for (const y of [22, 524]) {
      p.rect(22, y, 372, 478, '#15181c', -0.35, 8);
      p.rect(25, y + 3, 366, 472, '#2d333a', 0.2, 6);
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(31, y + 5, 354, 1.5);
    }
    p.rect(194, 501, 28, 22, '#07090b', -0.6, 4);
    for (const [x, y] of [[11, 11], [405, 11], [11, 1013], [405, 1013], [11, 512], [405, 512]]) p.dot(x, y, 4, '#3b4249', 0.5);
    p.fade(0, 880, 416, 144, 'bottom', 0.45);
    // Back door: perforated sheet, handle and hinges.
    p.rect(416, 0, 288, 1024, '#23282e', 0);
    p.rect(432, 16, 256, 992, '#15181c', -0.25, 4);
    p.holes(436, 20, 248, 984, 8.5, 2.7, '#020303', -1);
    p.rect(664, 470, 16, 84, '#343a41', 0.7, 5); p.dot(672, 536, 4, '#0a0c0e', -0.3);
    for (const y of [90, 512, 934]) p.rect(418, y - 22, 9, 44, '#2a3036', 0.5, 2);
    p.fade(416, 880, 288, 144, 'bottom', 0.4);
    // Mounting rails: zinc-plated, square holes for cage nuts, three to a unit. The right one carries the unit numbers.
    const U = 1024 / RACK.units;
    for (const right of [false, true]) {
      const x0 = right ? 768 : 704, rx = right ? x0 : x0 + 35, hole = right ? 9 : 55;
      const zinc = g.createLinearGradient(rx, 0, rx + 29, 0);
      zinc.addColorStop(0, '#565d65'); zinc.addColorStop(0.5, '#737b84'); zinc.addColorStop(1, '#4d545c');
      p.rect(rx, 0, 29, 1024, zinc, 0.25);
      for (let u = 0; u < RACK.units; u++) {
        const y = 1024 - (u + 1) * U;
        p.rect(rx, y, 29, 1, 'rgba(0,0,0,0.4)');
        for (const dy of [8.5, 25.6, 42.7]) p.rect(x0 + hole - 4.5, y + dy - 4.5, 9, 9, '#030405', -1, 1);
        if (right) p.text(String(u + 1), x0 + 47, y + U / 2 + 1, `600 13px ${SANS}`, '#aab2bb', 'center');
      }
    }
    // Roof: air slots at the back, a brush strip where cables enter.
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) p.rect(850 + c * 42, 22 + r * 22, 32, 9, '#050607', -0.8, 4);
    p.rect(852, 236, 152, 40, '#0a0c0e', -0.5, 4);
    g.strokeStyle = 'rgba(125,133,141,0.5)'; g.lineWidth = 1;
    for (let x = 856; x < 1002; x += 3) { g.beginPath(); g.moveTo(x, 239); g.lineTo(x + 1, 273); g.stroke(); }
    for (const [x, y] of [[842, 10], [1014, 10], [842, 310], [1014, 310]]) p.dot(x, y, 3.5, '#3b4249', 0.5);
    // Inside of the rack.
    p.rect(832, 448, 192, 112, '#0e1013', 0);
    // Plinth with an air inlet, and the roof edge with the maker's plate.
    p.rect(832, 568, 192, 96, '#1e2227', 0);
    for (let c = 0; c < 9; c++) p.rect(849 + c * 18, 592, 10, 34, '#040506', -0.8, 3);
    p.fade(832, 612, 192, 52, 'bottom', 0.55);
    p.rect(832, 664, 192, 56, coat, 0);
    p.rect(895, 680, 66, 24, '#0b0d0f', -0.3, 3);
    p.text('RL·' + RACK.units + 'U', 928, 692.5, `700 12px ${SANS}`, '#c3cad1', 'center');
    p.noise(0.025, 21);
    p.grain(0.035, 22);
    return done('rack', p, false, 2.6);
  })();

  // ---- Devices -------------------------------------------------------------------------------------------------------------------

  /** The mounting ears left and right of a front. */
  const ears = (p: Paint, y: number, f: number) => {
    for (const x of [0, 963]) {
      const gr = p.g.createLinearGradient(x, 0, x + 61, 0);
      gr.addColorStop(0, '#7b838b'); gr.addColorStop(0.5, '#a5adb5'); gr.addColorStop(1, '#727a82');
      p.rect(x, y, 61, f, gr, 0);
      for (const sy of [y + 13, y + f - 13]) { p.dot(x + 30.5, sy, 7.5, '#d6dbe0', 0.7); p.rect(x + 25, sy - 1.2, 11, 2.4, '#4f565d', 0.2); }
      p.fade(x, y, 61, 10, 'top', 0.4);
    }
  };

  /** A drive carrier: release lever on the left, perforated front, label and two light pipes. */
  const caddy = (p: Paint, x: number, y: number, w: number, h: number) => {
    const g = p.g;
    p.rect(x, y, w, h, '#060708', -0.7, 4);
    p.rect(x + 2.5, y + 2.5, w - 5, h - 5, p.vgrad(y, y + h, '#3d444c', '#2b3138'), 0.25, 3);
    p.rect(x + 7, y + 7, 21, h - 14, '#525a63', 0.55, 4);
    p.rect(x + 9.5, y + h / 2 - 13, 16, 26, '#c9591c', 0.8, 3);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let k = 0; k < 3; k++) g.fillRect(x + 12, y + h / 2 - 6 + k * 5, 11, 1.5);
    p.holes(x + 34, y + 9, w - 42, h - 44, 8, 2.4);
    const lw = Math.max(14, w - 76);
    p.rect(x + 34, y + h - 28, lw, 16, '#cfd4d9', 0.3, 2);
    g.fillStyle = '#4b5259'; g.fillRect(x + 37, y + h - 24, lw - 7, 2); g.fillRect(x + 37, y + h - 19, (lw - 7) * 0.6, 2);
    p.dot(x + w - 27, y + h - 20, 3.2, '#2f9e55'); p.dot(x + w - 14, y + h - 20, 3.2, '#2b78c2');
  };

  /** The strip below the fronts: lid, back panel and three plain patches (plastic, sheet metal, bright steel). */
  const band = (p: Paint, y: number, body: string, rows: number, seed: number) => {
    const g = p.g, rnd = rng(seed);
    // Lid: zinc-plated sheet with pressed ribs and stickers. The lower edge is the front.
    p.rect(0, y, 128, BAND, '#8d959c', 0);
    for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '40,50,60'},${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * 124, y + rnd() * (BAND - 4), 3 + rnd() * 9, 2 + rnd() * 5); }
    for (const dy of [36, 100]) { p.rect(8, y + dy, 112, 3, 'rgba(0,0,0,0.18)', -0.5, 1.5); p.rect(8, y + dy + 3, 112, 1, 'rgba(255,255,255,0.2)'); }
    p.rect(70, y + 124, 46, 30, '#e9ecef', 0.1, 2);
    g.fillStyle = '#20252a';
    for (let k = 0; k < 11; k++) g.fillRect(74 + k * 3.6, y + 128, 1 + ((k * 7) % 3) * 0.6, 12);
    g.fillRect(74, y + 144, 30, 1.5); g.fillRect(74, y + 148, 20, 1.5);
    p.rect(12, y + 126, 26, 24, '#e3b505', 0.1, 2);
    g.fillStyle = '#1c1c1c'; g.beginPath(); g.moveTo(25, y + 130); g.lineTo(34, y + 146); g.lineTo(16, y + 146); g.fill();
    for (const [sx, sy] of [[6, 6], [122, 6], [6, 186], [122, 186]]) p.dot(sx, y + sy, 2.4, '#5a6168', -0.4);
    // Back, in rows of 40: power supplies and ports first, then slot covers and air holes.
    p.rect(128, y, 256, BAND, '#3a4047', 0);
    for (const x of [134, 190]) {
      p.rect(x, y + 4, 52, 32, '#22272c', 0.25, 2);
      p.holes(x + 3, y + 7, 24, 26, 4.6, 1.5);
      p.rect(x + 31, y + 8, 17, 13, '#040506', -0.7, 2);
      p.rect(x + 31, y + 25, 17, 6, '#c9591c', 0.6, 2);
    }
    p.rect(252, y + 9, 22, 10, '#2a52be', 0.3, 2);
    for (const x of [280, 292]) p.rect(x, y + 10, 9, 6, '#08090a', -0.6, 1);
    for (let k = 0; k < 4; k++) { p.rect(306 + k * 16, y + 7, 13, 11, '#040506', -0.7, 1); p.rect(308 + k * 16, y + 14, 9, 2, '#c9a94e'); }
    p.holes(252, y + 23, 128, 14, 5, 1.6);
    for (let r = 1; r < rows; r++) {
      const ry = y + r * 40;
      p.rect(128, ry, 256, 1, 'rgba(0,0,0,0.35)', -0.4);
      for (let k = 0; k < 4; k++) { p.rect(134 + k * 30, ry + 5, 26, 31, '#9aa2a9', 0.2, 1); p.holes(136 + k * 30, ry + 8, 22, 25, 4.4, 1.3, '#2b3036', -0.6); }
      p.holes(258, ry + 5, 122, 31, 5.4, 1.8);
    }
    p.rect(448, y, 192, BAND, body, 0); p.rect(640, y, 192, BAND, '#858d94', 0); p.rect(832, y, 192, BAND, '#b4bbc2', 0);
  };

  const server = (() => {
    const p = new Paint(1024, ROW * 7 + BAND, o.relief, S);
    for (const u of [1, 2, 4]) {
      const y0 = SERVER_ROWS[u], f = ROW * u;
      ears(p, y0, f);
      p.rect(61, y0, 902, f, '#1d2126', 0);
      p.rect(61, y0, 902, 2.5, '#3d444b'); p.rect(61, y0 + f - 3, 902, 3, '#050607');
      // Drive bays on the left two thirds: one row per unit.
      const rows = u, cols = u === 4 ? 6 : 4, cw = 600 / cols, ch = (f - 16) / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) caddy(p, 79 + c * cw, y0 + 11 + r * ch, cw - 6, ch - 6);
      // Top right: the panel behind the three status lights (the lights themselves are drawn by the world).
      p.rect(752, y0 + 12, 178, 47, '#07090a', -0.25, 7);
      for (const [s, x] of [['PWR', 788.5], ['NET', 839.7], ['ALM', 890.9]] as const) p.text(s, x, y0 + 53.5, `700 8px ${SANS}`, '#7b838c', 'center');
      // Air inlet and name.
      p.holes(694, y0 + 68, 250, f - 68 - 34, 9.5, 3.3);
      p.text(u === 4 ? 'StorVault' : 'RackLine', 696, y0 + f - 15, `italic 800 17px ${SANS}`, '#b8c0c8');
      p.text(u + 'U', 941, y0 + f - 15, `700 13px ${SANS}`, '#7f8891', 'right');
      // The device above keeps some light away.
      p.fade(61, y0, 902, 12, 'top', 0.5);
    }
    band(p, ROW * 7, '#1d2126', 4, 41);
    p.noise(0.02, 31, 0, 0, 1024, ROW * 7);
    return done('server', p, false, 3);
  })();

  const sw = (() => {
    const p = new Paint(1024, ROW * 4 + BAND, o.relief, S);
    const models: [number, string, boolean][] = [[8, '8 × 1G', false], [16, '16 × 1G', false], [24, '24 × 10G', true], [48, '48 × 25G', true]];
    models.forEach(([ports, label, fast], i) => {
      const y0 = i * ROW;
      ears(p, y0, ROW);
      p.rect(61, y0, 902, ROW, p.vgrad(y0, y0 + ROW, '#232c35', '#172028'), 0);
      p.rect(61, y0, 902, 2.5, '#465260'); p.rect(61, y0 + ROW - 3, 902, 3, '#06080a');
      // Left: the panel behind the two status lights, name and console port.
      p.rect(92, y0 + 24, 84, 42, '#07090a', -0.25, 6);
      p.text('NetLine', 80, y0 + 92, `italic 800 17px ${SANS}`, '#8fb4e6');
      p.text(label, 80, y0 + 113, `700 12px ${SANS}`, '#7c8894');
      p.rect(80, y0 + 126, 26, 19, '#030405', -0.7, 2); p.rect(83, y0 + 139, 20, 2.5, '#c9a94e');
      // Ports in two rows; the cables of the world plug in exactly here (see portPos).
      const cols = ports / 2, pitch = Math.min(53.2, 614.4 / (cols - 1)), pw = Math.min(34, pitch - 5);
      for (let c = 0; c < cols; c++) for (const upper of [false, true]) {
        const cx = 512 + (c - (cols - 1) / 2) * pitch, cy = y0 + (upper ? 62 : 90);
        if (fast) p.rect(cx - pw / 2 - 1.5, cy - 12.5, pw + 3, 25, '#8b949c', 0.3, 2);
        p.rect(cx - pw / 2, cy - 11, pw, 22, '#030405', -0.9, 2);
        if (!fast) p.rect(cx - pw / 2 + 3, cy + (upper ? -9 : 6), pw - 6, 3, '#c9a94e');
        p.dot(cx - pw / 2 + 3, cy + (upper ? -16 : 16), 1.8, (c * 7 + (upper ? 3 : 0)) % 5 ? '#39c86a' : '#d9a514');
      }
      p.holes(868, y0 + 22, 80, ROW - 44, 9, 3);
      p.fade(61, y0, 902, 12, 'top', 0.5);
    });
    band(p, ROW * 4, '#19222b', 1, 43);
    p.noise(0.02, 33, 0, 0, 1024, ROW * 4);
    return done('sw', p, false, 3);
  })();

  // Power strip of a rack. Its box is 1.7 m tall.
  const pdu = (() => {
    const p = new Paint(64, 1024, false), g = p.g;
    p.rect(0, 0, 64, 1024, '#101316');
    p.rect(5, 6, 36, 40, '#060809', undefined, 4);
    for (let k = 0; k < 16; k++) {
      const cy = (1.6 - k * 0.1) * (1024 / 1.7);
      p.rect(7, cy - 15, 32, 30, '#040506', undefined, 5);
      g.fillStyle = '#737b84'; g.fillRect(21, cy - 9, 4, 6); g.fillRect(13, cy + 2, 4, 6); g.fillRect(29, cy + 2, 4, 6);
    }
    p.noise(0.03, 51, 0, 0, 46, 1024);
    return tex(p.c);
  })();

  const crate = (() => {
    const p = new Paint(512, 256, false), g = p.g;
    p.rect(0, 0, 512, 256, '#b58d58');
    g.fillStyle = 'rgba(80,55,25,0.07)';
    for (let x = 0; x < 512; x += 5) g.fillRect(x, 0, 1.5, 256);
    p.noise(0.07, 11);
    // Side: tape coming down from the lid, arrows, shipping label.
    p.rect(106, 0, 44, 78, 'rgba(226,208,170,0.82)');
    g.fillStyle = '#2a2018';
    for (const x of [30, 62]) { g.beginPath(); g.moveTo(x, 150); g.lineTo(x + 12, 168); g.lineTo(x + 4, 168); g.lineTo(x + 4, 196); g.lineTo(x - 4, 196); g.lineTo(x - 4, 168); g.lineTo(x - 12, 168); g.fill(); }
    g.fillRect(18, 202, 56, 3);
    p.rect(160, 160, 78, 60, '#f2f2f0', undefined, 2);
    g.fillStyle = '#222';
    for (let k = 0; k < 16; k++) g.fillRect(166 + k * 4.2, 166, 1 + ((k * 5) % 3), 20);
    g.fillRect(166, 194, 58, 3); g.fillRect(166, 202, 40, 3); g.fillRect(166, 210, 50, 3);
    g.strokeStyle = 'rgba(70,50,25,0.5)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 253, 253);
    // Lid: the flaps meet in the middle under a strip of tape.
    g.fillStyle = 'rgba(60,40,20,0.4)'; g.fillRect(256, 127, 256, 2);
    p.rect(256, 106, 256, 44, 'rgba(226,208,170,0.82)');
    g.strokeRect(257.5, 1.5, 253, 253);
    return tex(p.c);
  })();

  const part = (() => {
    const p = new Paint(256, 256, false), g = p.g;
    p.rect(0, 0, 256, 256, '#2b3138');
    p.rect(0, 0, 192, 256, '#343b43');
    p.rect(0, 0, 192, 44, '#e3b505');
    g.fillStyle = '#1c1c1c'; g.fillRect(12, 14, 96, 6); g.fillRect(12, 26, 60, 5);
    p.rect(110, 180, 66, 56, '#eef0f2', undefined, 3);
    g.fillStyle = '#222';
    for (let k = 0; k < 12; k++) g.fillRect(116 + k * 4.4, 187, 1 + ((k * 5) % 3), 22);
    g.fillRect(116, 216, 50, 3); g.fillRect(116, 224, 34, 3);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 189, 253);
    p.noise(0.04, 53);
    return tex(p.c);
  })();

  const hazard = tex((() => {
    const p = new Paint(64, 64, false), g = p.g;
    p.rect(0, 0, 64, 64, '#e3b505');
    g.fillStyle = '#1c1c1c';
    for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 + 64, 64); g.lineTo(i + 64, 64); g.fill(); }
    return p.c;
  })(), true);

  // Roller shutter: one metre of slats.
  const shutter = (() => {
    const p = new Paint(64, 256, o.relief);
    for (let y = 0; y < 256; y += 32) {
      p.rect(0, y, 64, 32, p.vgrad(y, y + 32, '#a3adb7', '#69737d'));
      p.rect(0, y, 64, 9, null, 0.7); p.rect(0, y + 9, 64, 15, null, 0.2); p.rect(0, y + 24, 64, 8, null, -0.7);
      p.rect(0, y + 30, 64, 2, 'rgba(0,0,0,0.4)');
    }
    p.noise(0.04, 55);
    return done('shutter', p, true, 2);
  })();

  // Locked steel door with the padlock plate.
  const door = (() => {
    const p = new Paint(256, 512, false), g = p.g;
    p.rect(0, 0, 256, 512, '#4f5963');
    p.rect(0, 0, 256, 492, p.vgrad(0, 492, '#5c6772', '#4a545e'));
    g.strokeStyle = '#353d46'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 476);
    for (const y of [28, 262]) { p.rect(30, y, 196, 204, '#454e58', undefined, 4); p.rect(34, y + 4, 188, 196, p.vgrad(y, y + 204, '#56616c', '#4d5762'), undefined, 3); }
    p.rect(60, 150, 136, 84, '#e3b505', undefined, 4);
    g.strokeStyle = '#1c1c1c'; g.lineWidth = 7; g.beginPath(); g.arc(128, 184, 15, Math.PI, 0); g.stroke();
    p.rect(108, 184, 40, 32, '#1c1c1c', undefined, 3);
    p.rect(206, 246, 20, 54, '#2b3138', undefined, 4); p.rect(196, 262, 34, 10, '#8f98a1', undefined, 4);
    p.rect(20, 452, 216, 28, '#6d7781');
    p.noise(0.03, 57, 0, 0, 256, 492);
    return tex(p.c);
  })();

  const screen = tex((() => {
    const p = new Paint(512, 384, false), g = p.g;
    p.rect(0, 0, 512, 384, '#06151f');
    p.rect(0, 0, 512, 54, '#ffb400');
    p.text('SHOP', 20, 29, `800 32px ${SANS}`, '#0b0d0f');
    p.text('▮▮▮', 492, 29, `700 18px ${SANS}`, '#0b0d0f', 'right');
    for (let i = 0; i < 5; i++) {
      const y = 70 + i * 60;
      p.rect(18, y, 476, 50, i % 2 ? '#0f2a3a' : '#0b2231', undefined, 4);
      p.rect(28, y + 9, 32, 32, '#16405a', undefined, 4);
      g.fillStyle = '#7dd3fc'; g.fillRect(74, y + 12, 90 + ((i * 53) % 150), 9);
      g.fillStyle = '#3b6a86'; g.fillRect(74, y + 29, 60 + ((i * 31) % 110), 7);
      p.rect(408, y + 12, 72, 26, '#5dff7a', undefined, 4);
    }
    return p.c;
  })());

  // Butcher-block top of the workbench.
  const wood = (() => {
    const p = new Paint(256, 128, false), g = p.g, rnd = rng(61);
    for (let i = 0; i < 8; i++) {
      p.rect(0, i * 16, 256, 16, ['#b98d5b', '#a97f50', '#c0935f', '#a27847'][(i * 3) % 4]);
      g.strokeStyle = 'rgba(70,45,20,0.22)'; g.lineWidth = 1;
      for (let k = 0; k < 3; k++) { const y = i * 16 + 3 + k * 5; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 2 * rnd(), 170, y - 2 * rnd(), 256, y); g.stroke(); }
      g.fillStyle = 'rgba(50,30,10,0.35)'; g.fillRect(0, i * 16, 256, 1);
      g.fillRect(40 + rnd() * 180, i * 16, 1.5, 16);
    }
    p.noise(0.04, 62);
    return tex(p.c, true);
  })();

  const cooler = (() => {
    const p = new Paint(512, 768, false), g = p.g;
    p.rect(0, 0, 512, 768, '#d2d8de');
    // Floor-standing unit: louvres above, door with controls, intake below.
    p.rect(0, 0, 448, 480, p.vgrad(0, 480, '#e1e6ea', '#c6cdd4'));
    p.rect(24, 22, 400, 150, '#1b2026', undefined, 6);
    for (let y = 30; y < 166; y += 13) p.rect(30, y, 388, 8, p.vgrad(y, y + 8, '#8e98a2', '#4d565f'), undefined, 2);
    g.strokeStyle = '#a3acb5'; g.lineWidth = 2; g.strokeRect(24, 190, 198, 200); g.strokeRect(226, 190, 198, 200);
    p.rect(250, 214, 110, 62, '#10151a', undefined, 5);
    p.text('22°', 305, 246, `800 34px ${SANS}`, '#38bdf8', 'center');
    p.dot(384, 232, 6, '#5dff7a'); p.dot(384, 256, 6, '#3a4149');
    p.rect(206, 270, 8, 44, '#6a737c', undefined, 3);
    p.text('FROST·AIR', 44, 222, `800 19px ${SANS}`, '#6a737c');
    p.rect(24, 404, 400, 56, '#1b2026', undefined, 5);
    p.holes(30, 408, 388, 48, 9, 3, '#07090b');
    p.fade(0, 430, 448, 50, 'bottom', 0.3);
    // Wall unit of the first room.
    p.rect(0, 512, 448, 256, p.vgrad(512, 768, '#eef1f4', '#d3d9df'));
    p.rect(20, 690, 408, 44, '#20262c', undefined, 8);
    for (let k = 0; k < 3; k++) p.rect(26, 696 + k * 12, 396, 7, p.vgrad(696 + k * 12, 703 + k * 12, '#aeb7c0', '#5d6670'), undefined, 3);
    p.rect(330, 640, 84, 34, '#10151a', undefined, 5);
    p.text('22°', 372, 658, `800 22px ${SANS}`, '#38bdf8', 'center');
    p.text('FROST·AIR', 28, 656, `800 20px ${SANS}`, '#8a939c');
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 618, 448, 2);
    p.noise(0.025, 63);
    return tex(p.c);
  })();

  const ups = (() => {
    const p = new Paint(320, 384, false);
    p.rect(0, 0, 320, 384, '#30373f');
    p.rect(0, 0, 256, 384, p.vgrad(0, 384, '#39414a', '#272d34'));
    p.rect(28, 26, 200, 96, '#090c0f', undefined, 6);
    for (let i = 0; i < 6; i++) p.rect(42 + i * 24, 44, 17, 42, i < 5 ? '#5dff7a' : '#1f3a27', undefined, 2);
    p.text('ONLINE', 42, 104, `700 13px ${SANS}`, '#5dff7a');
    p.text('UPS', 214, 104, `800 15px ${SANS}`, '#e3b505', 'right');
    p.rect(28, 140, 200, 8, '#e3b505');
    p.holes(28, 164, 200, 150, 10, 3.2, '#07090b');
    p.rect(92, 330, 72, 30, '#12161a', undefined, 4); p.rect(120, 336, 16, 18, '#c9591c', undefined, 3);
    p.fade(0, 320, 256, 64, 'bottom', 0.4);
    p.noise(0.03, 65, 0, 0, 256, 384);
    return tex(p.c);
  })();

  // Uplink cabinet on the wall: twelve ports in a row, where the world plugs its cables in.
  const router = (() => {
    const p = new Paint(512, 320, false), g = p.g;
    p.rect(0, 0, 512, 320, '#12161b');
    p.rect(0, 0, 512, 300, p.vgrad(0, 300, '#1c232b', '#12171d'));
    g.strokeStyle = '#333c46'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 294);
    p.rect(20, 20, 472, 62, '#0a0d10', undefined, 6);
    p.text('UPLINK', 36, 52, `800 30px ${SANS}`, '#ffb400');
    for (let i = 0; i < 5; i++) p.dot(372 + i * 24, 51, 6, i < 3 ? '#5dff7a' : '#2b78c2');
    p.holes(24, 100, 464, 62, 10, 3, '#06080a');
    for (let i = 0; i < 12; i++) {
      const cx = 68 + (376 * i) / 11;
      p.rect(cx - 14, 196, 28, 26, '#030405', undefined, 3);
      p.rect(cx - 10, 214, 20, 3, '#c9a94e');
      p.dot(cx - 9, 188, 2.2, i % 4 ? '#39c86a' : '#d9a514');
    }
    p.text('1', 68, 246, `700 12px ${SANS}`, '#7c8894', 'center'); p.text('12', 444, 246, `700 12px ${SANS}`, '#7c8894', 'center');
    p.noise(0.03, 67, 0, 0, 512, 300);
    return tex(p.c);
  })();

  const slot = tex((() => {
    const p = new Paint(64, 64, false), g = p.g;
    g.strokeStyle = 'rgba(56,189,248,0.9)'; g.lineWidth = 5; g.setLineDash([10, 7]); g.strokeRect(4, 4, 56, 56);
    g.fillStyle = 'rgba(56,189,248,0.9)'; g.fillRect(28, 16, 8, 32); g.fillRect(16, 28, 32, 8);
    return p.c;
  })());

  // Soft round glow around a status light.
  const glow = tex((() => {
    const p = new Paint(64, 64, false), g = p.g, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.34)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.09)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return p.c;
  })());

  return { floor, floorDark, wall, ceiling, rack, server, sw, pdu, crate, part, hazard, shutter, door, screen, wood, cooler, ups, router, slot, glow, n };
}

/** A text label as a texture, for name tags and signs. */
export function labelTexture(text: string, color = '#ffffff', bg = 'rgba(8,14,24,0.75)'): { tex: THREE.CanvasTexture; aspect: number } {
  const pad = 12, font = 'bold 34px system-ui, sans-serif';
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + pad * 2, hgt = 52;
  const c = document.createElement('canvas');
  c.width = w; c.height = hgt;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(0, 0, w, hgt, 12); g.fill();
  g.font = font; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, pad, hgt / 2 + 2);
  return { tex: tex(c), aspect: w / hgt };
}

const signs = new Map<string, THREE.CanvasTexture>();
/** A door sign: dark plate with the room's colour and its name in capitals. Kept, so rebuilding the walls does not paint it again. */
export function signTexture(text: string, color: string): THREE.CanvasTexture {
  const key = color + text;
  let s = signs.get(key);
  if (!s) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 120;
    const g = c.getContext('2d')!, w = 512, h = 120;
    g.fillStyle = '#15181c'; g.fillRect(0, 0, w, h);
    g.fillStyle = color; g.fillRect(0, 0, 26, h);
    g.strokeStyle = '#5d646c'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#f1f5f9'; g.textBaseline = 'middle'; g.textAlign = 'center';
    let size = 62;
    do { g.font = `800 ${size}px ${SANS}`; size -= 4; } while (g.measureText(text).width > w - 80 && size > 20);
    g.fillText(text, w / 2 + 13, h / 2 + 3);
    s = tex(c);
    signs.set(key, s);
  }
  return s;
}
