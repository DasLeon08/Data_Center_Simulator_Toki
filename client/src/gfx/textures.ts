// All textures are painted into canvases at start-up, so the build ships no image files for the 3D world.
import * as THREE from 'three';
import { LOOK, type Look } from './looks';

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  return c;
}

function tex(c: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Deterministic noise so textures look the same on every start. */
function noise(g: CanvasRenderingContext2D, w: number, h: number, amount: number, seed = 1) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < (w * h) / 6; i++) {
    const v = rnd();
    g.fillStyle = v > 0.5 ? `rgba(255,255,255,${amount * rnd()})` : `rgba(0,0,0,${amount * rnd()})`;
    g.fillRect(rnd() * w, rnd() * h, 2, 2);
  }
}

export interface Textures {
  floor: THREE.Texture; floorDark: THREE.Texture; wall: THREE.Texture; ceiling: THREE.Texture; rackFront: THREE.Texture; rackSide: THREE.Texture;
  server: Record<number, THREE.Texture>; sw: THREE.Texture; crate: THREE.Texture; hazard: THREE.Texture; shutter: THREE.Texture; door: THREE.Texture;
  screen: THREE.Texture; metal: THREE.Texture; wood: THREE.Texture; cooler: THREE.Texture; ups: THREE.Texture; router: THREE.Texture; slot: THREE.Texture; part: THREE.Texture;
}

export function makeTextures(look: Look = LOOK): Textures {
  // One tile, or two by two tiles in alternating colours when the look has a second floor colour.
  const n = look.floorAlt ? 2 : 1;
  const floor = tex(canvas(128 * n, 128 * n, (g) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = i * 128, y = j * 128, w = 128, h = 128;
      g.fillStyle = (i + j) % 2 ? look.floorAlt : look.floor; g.fillRect(x, y, w, h);
      g.strokeStyle = look.floorEdge; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = look.floorEdge;
      for (const [cx, cy] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) { g.beginPath(); g.arc(x + cx, y + cy, 2.5, 0, 7); g.fill(); }
    }
    noise(g, 128 * n, 128 * n, 0.06, 3);
  }), true);
  const floorDark = tex(canvas(128, 128, (g, w, h) => {
    g.fillStyle = look.floorDark; g.fillRect(0, 0, w, h);
    noise(g, w, h, 0.12, 9);
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, 40); g.lineTo(60, 70); g.lineTo(128, 62); g.stroke();
  }), true);
  // The wall texture covers the full height of a room (3 m) and repeats every 3 m along the wall.
  const wall = tex(canvas(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, look.wall[0]); gr.addColorStop(1, look.wall[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    noise(g, w, h, 0.03, 5);
    if (look.wallSeam) { g.fillStyle = look.wallSeam; g.fillRect(0, 0, 2, h); g.fillRect(w / 2, 0, 2, h); }
  }), true);
  const ceiling = tex(canvas(128, 128, (g, w, h) => {
    g.fillStyle = look.ceiling; g.fillRect(0, 0, w, h);
    noise(g, w, h, 0.05, 7);
    g.strokeStyle = look.ceilingEdge; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
  }), true);
  const rackFront = tex(canvas(128, 512, (g, w, h) => {
    g.fillStyle = '#0d1013'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#23282e'; g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h); g.fillRect(0, 0, w, 14); g.fillRect(0, h - 16, w, 16);
    g.fillStyle = '#050607';
    for (let y = 20; y < h - 20; y += 7.5) { g.fillRect(3, y, 3, 3); g.fillRect(w - 6, y, 3, 3); }
  }));
  const rackSide = tex(canvas(128, 256, (g, w, h) => {
    g.fillStyle = '#1b1f24'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#101317';
    for (let y = 16; y < h - 16; y += 8) for (let x = 14 + ((y / 8) % 2) * 4; x < w - 12; x += 8) g.fillRect(x, y, 3, 3);
    g.strokeStyle = '#2c333b'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  }));
  const serverFace = (u: number) => tex(canvas(512, 48 * u, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5b636d'); gr.addColorStop(1, '#3c434b');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#22272d'; g.fillRect(0, 0, 26, h); g.fillRect(w - 26, 0, 26, h);
    g.fillStyle = '#8b949e'; g.fillRect(8, 6, 9, h - 12); g.fillRect(w - 17, 6, 9, h - 12);
    // Drive bays on the left two thirds, ventilation on the right.
    const rows = u, cols = u === 4 ? 6 : 4;
    const bw = 300 / cols, bh = (h - 8) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = 76 + c * bw, y = 4 + r * bh;
      g.fillStyle = '#15191d'; g.fillRect(x, y, bw - 4, bh - 4);
      g.fillStyle = '#2f363e'; g.fillRect(x + 3, y + 3, bw - 22, bh - 10);
      g.fillStyle = '#0a0c0e';
      for (let i = 0; i < 6; i++) g.fillRect(x + 6 + i * ((bw - 30) / 6), y + 6, 2, bh - 16);
    }
    g.fillStyle = '#14181c';
    for (let y = 8; y < h - 6; y += 6) for (let x = 392; x < w - 36; x += 7) g.fillRect(x + ((y / 6) % 2) * 3, y, 3, 3);
    g.fillStyle = '#c9d1d9'; g.font = 'bold 13px sans-serif'; g.fillText(u + 'U', 36, h / 2 + 12);
  }));
  const sw = tex(canvas(512, 48, (g, w, h) => {
    g.fillStyle = '#1d2630'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0e1318'; g.fillRect(0, 0, 22, h); g.fillRect(w - 22, 0, 22, h);
    for (let i = 0; i < 24; i++) {
      const x = 70 + (i % 12) * 34, y = 6 + Math.floor(i / 12) * 19;
      g.fillStyle = '#05070a'; g.fillRect(x, y, 26, 15);
      g.fillStyle = '#d6b656'; g.fillRect(x + 3, y + 10, 20, 3);
    }
    g.fillStyle = '#58a6ff'; g.font = 'bold 12px sans-serif'; g.fillText('SW', 32, 30);
  }));
  const crate = tex(canvas(128, 128, (g, w, h) => {
    g.fillStyle = '#b08a55'; g.fillRect(0, 0, w, h);
    noise(g, w, h, 0.09, 11);
    g.fillStyle = '#c9a877'; g.fillRect(0, 54, w, 20);
    g.strokeStyle = '#7d6138'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#f2f2f2'; g.fillRect(74, 84, 40, 28);
    g.fillStyle = '#222'; g.fillRect(79, 90, 30, 3); g.fillRect(79, 97, 22, 3); g.fillRect(79, 104, 26, 3);
  }));
  const hazard = tex(canvas(64, 64, (g, w, h) => {
    g.fillStyle = '#e3b505'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1c1c1c';
    for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 + 64, 64); g.lineTo(i + 64, 64); g.fill(); }
  }), true);
  const shutter = tex(canvas(64, 128, (g, w, h) => {
    for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#7b858f' : '#8d97a1'; g.fillRect(0, y, w, 8); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y + 7, w, 1); }
  }), true);
  const door = tex(canvas(128, 256, (g, w, h) => {
    g.fillStyle = '#56606b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3a424b'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#e3b505'; g.fillRect(24, 84, 80, 44);
    g.fillStyle = '#1c1c1c'; g.beginPath(); g.arc(64, 100, 9, Math.PI, 0); g.lineWidth = 4; g.strokeStyle = '#1c1c1c'; g.stroke(); g.fillRect(52, 100, 24, 18);
    g.fillStyle = '#2b3138'; g.fillRect(100, 140, 12, 30);
  }));
  const screen = tex(canvas(256, 192, (g, w, h) => {
    g.fillStyle = '#071a2b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0f3554'; g.fillRect(0, 0, w, 30);
    g.fillStyle = '#7dd3fc'; g.font = 'bold 20px sans-serif'; g.fillText('SHOP', 12, 22);
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#12314b' : '#0e2a41'; g.fillRect(12, 42 + i * 28, w - 24, 22); g.fillStyle = '#38bdf8'; g.fillRect(18, 48 + i * 28, 40 + ((i * 37) % 90), 10); g.fillStyle = '#22c55e'; g.fillRect(w - 60, 48 + i * 28, 36, 10); }
  }));
  const metal = tex(canvas(64, 64, (g, w, h) => { g.fillStyle = '#7a838d'; g.fillRect(0, 0, w, h); noise(g, w, h, 0.08, 13); }), true);
  const wood = tex(canvas(128, 64, (g, w, h) => {
    g.fillStyle = '#a57c4f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,45,20,0.35)';
    for (let y = 4; y < h; y += 7) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + 3, 80, y - 3, 128, y + 1); g.stroke(); }
  }), true);
  const cooler = tex(canvas(128, 256, (g, w, h) => {
    g.fillStyle = '#dfe5ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9aa4ae';
    for (let y = 24; y < 130; y += 9) g.fillRect(14, y, w - 28, 4);
    g.fillStyle = '#1f2933'; g.fillRect(34, 150, 60, 34);
    g.fillStyle = '#38bdf8'; g.font = 'bold 18px sans-serif'; g.fillText('22°', 46, 174);
    g.strokeStyle = '#a7b0b9'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
  }));
  const ups = tex(canvas(128, 192, (g, w, h) => {
    g.fillStyle = '#20252b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0c1014'; g.fillRect(20, 20, w - 40, 50);
    g.fillStyle = '#22c55e'; for (let i = 0; i < 5; i++) g.fillRect(28 + i * 16, 30, 11, 30);
    g.fillStyle = '#39424c'; for (let y = 90; y < h - 14; y += 8) g.fillRect(16, y, w - 32, 3);
    g.fillStyle = '#e3b505'; g.font = 'bold 16px sans-serif'; g.fillText('UPS', 46, 86);
  }));
  const router = tex(canvas(256, 128, (g, w, h) => {
    g.fillStyle = '#111827'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#334155'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#38bdf8'; g.font = 'bold 22px sans-serif'; g.fillText('UPLINK', 16, 34);
    for (let i = 0; i < 12; i++) { g.fillStyle = '#020617'; g.fillRect(16 + (i % 6) * 38, 52 + Math.floor(i / 6) * 32, 30, 22); g.fillStyle = '#d6b656'; g.fillRect(20 + (i % 6) * 38, 68 + Math.floor(i / 6) * 32, 22, 3); }
  }));
  const slot = tex(canvas(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(56,189,248,0.9)'; g.lineWidth = 5; g.setLineDash([10, 7]); g.strokeRect(4, 4, w - 8, h - 8);
    g.fillStyle = 'rgba(56,189,248,0.9)'; g.fillRect(28, 16, 8, 32); g.fillRect(16, 28, 32, 8);
  }));
  const part = tex(canvas(64, 64, (g, w, h) => {
    g.fillStyle = '#39424c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f2933'; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#9aa4ae'; g.fillRect(12, 12, w - 24, 8);
    g.fillStyle = '#22c55e'; g.fillRect(12, 46, 6, 6);
  }));
  return { floor, floorDark, wall, ceiling, rackFront, rackSide, server: { 1: serverFace(1), 2: serverFace(2), 4: serverFace(4) }, sw, crate, hazard, shutter, door, screen, metal, wood, cooler, ups, router, slot, part };
}

/** A text label as a texture, for name tags and signs. */
export function labelTexture(text: string, color = '#ffffff', bg = 'rgba(8,14,24,0.75)'): { tex: THREE.CanvasTexture; aspect: number } {
  const pad = 12, font = 'bold 34px system-ui, sans-serif';
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + pad * 2, hgt = 52;
  const c = canvas(w, hgt, (g) => {
    g.fillStyle = bg;
    g.beginPath(); g.roundRect(0, 0, w, hgt, 12); g.fill();
    g.font = font; g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, pad, hgt / 2 + 2);
  });
  return { tex: tex(c), aspect: w / hgt };
}

const signs = new Map<string, THREE.CanvasTexture>();
/** A door sign: dark plate with the room's colour and its name in capitals. Kept, so rebuilding the walls does not paint it again. */
export function signTexture(text: string, color: string): THREE.CanvasTexture {
  const key = color + text;
  let s = signs.get(key);
  if (!s) {
    s = tex(canvas(512, 120, (g, w, h) => {
      g.fillStyle = '#15181c'; g.fillRect(0, 0, w, h);
      g.fillStyle = color; g.fillRect(0, 0, 26, h);
      g.strokeStyle = '#5d646c'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
      g.fillStyle = '#f1f5f9'; g.textBaseline = 'middle'; g.textAlign = 'center';
      let size = 62;
      do { g.font = `800 ${size}px system-ui, 'Segoe UI', Roboto, sans-serif`; size -= 4; } while (g.measureText(text).width > w - 80 && size > 20);
      g.fillText(text, w / 2 + 13, h / 2 + 3);
    }));
    signs.set(key, s);
  }
  return s;
}
