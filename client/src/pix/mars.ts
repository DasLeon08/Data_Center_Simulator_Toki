// Everything that is drawn only for Mars: red sand on the floor, windows onto the domes of the colony (one more with every
// level, and lights in them at night), dust storms, and the picture of the town in its window.
import { COLONY_MAX, type RoomDef, type SimState } from '@dcs/shared';
import { R, type G, type Rect } from './draw';
import { wx, wy } from './geo';
import { calmNow } from './pal';
import { rocket, stars } from './moon';

const SAND = { a: '#8f4427', b: '#97492b', lo: '#7a3820', hi: '#a85735', rim: '#bd6a45', dark: '#692d18' };

/** The floor: red dust carried in from outside, a path of steel plates down the middle. */
export function marsFloor(g: G, r: RoomDef, rnd: () => number, lit: (x: number, y: number) => boolean) {
  const X0 = wx(r.x0), Y0 = wy(r.z0), X1 = wx(r.x1), Y1 = wy(r.z1), W = X1 - X0, H = Y1 - Y0;
  for (let y = Y0; y < Y1; y += 8) for (let x = X0; x < X1; x += 8) { const l = lit(x + 4, y + 4), k = rnd(); R(g, l ? (k < 0.5 ? '#a4532f' : SAND.hi) : k < 0.5 ? SAND.a : SAND.b, x, y, 8, 8); }
  for (let i = 0; i < (W * H) / 80; i++) R(g, rnd() < 0.5 ? SAND.lo : SAND.rim, X0 + Math.floor(rnd() * W), Y0 + Math.floor(rnd() * H));
  for (let i = 0; i < 34; i++) { const x = X0 + 6 + Math.floor(rnd() * (W - 16)), y = Y0 + 30 + Math.floor(rnd() * (H - 40)), w = 2 + Math.floor(rnd() * 4); R(g, SAND.dark, x, y + 1, w + 1, 2); R(g, SAND.rim, x, y - 1, w, 2); }
  // Steel plates to walk on, half blown over.
  const my = Math.round((Y0 + Y1) / 2) - 8;
  for (let x = X0 + 10; x < X1 - 30; x += 22) { R(g, '#5b6470', x, my, 20, 16); R(g, '#79838f', x, my, 20, 1); R(g, '#454d57', x, my + 15, 20, 1); for (const [dx, dy] of [[2, 2], [17, 2], [2, 13], [17, 13]]) R(g, '#39414a', x + dx, my + dy); for (let i = 0; i < 9; i++) R(g, SAND.hi, x + Math.floor(rnd() * 20), my + Math.floor(rnd() * 16)); }
}

/** The Martian sky at a minute of the day: butterscotch by day, a blue glow around the setting sun, dark at night. */
export function marsSky(min: number, storm: boolean): [string, string, boolean] {
  const h = (min % 1440) / 60, night = h < 5.5 || h >= 20.5;
  if (storm) return [night ? '#2a1710' : '#7d4a2c', night ? '#3a2015' : '#9a5c37', night];
  return night ? ['#0b0a14', '#1b1420', true] : h < 7 || h >= 19 ? ['#4a4a63', '#7c94b8', false] : ['#c08a64', '#e3b48c', false];
}
/** The domes of the town: how many, where and how big, from the first hut to the city under glass. */
const DOMES: [number, number][] = [[46, 7], [28, 9], [66, 10], [10, 8], [84, 12], [54, 14], [36, 13], [20, 15], [74, 16]];
const domesAt = (lvl: number) => (lvl <= 0 ? 0 : [1, 2, 4, 5, 7, 9][Math.min(COLONY_MAX, lvl) - 1]);
/** The skyline of the colony in a frame `w` wide whose ground is at `y`. */
function town(g: G, x: number, y: number, w: number, lvl: number, night: boolean, k = 1) {
  for (const [dx, r0] of DOMES.slice(0, domesAt(lvl)).reverse()) {
    const cx = x + Math.round((dx / 92) * w), r = Math.round(r0 * k), ry = Math.round(r * 0.72);
    g.fillStyle = night ? '#334155' : '#dbeafe'; g.beginPath(); g.ellipse(cx, y, r, ry, 0, Math.PI, 0); g.fill();
    g.fillStyle = night ? '#1e293b' : '#93c5fd'; g.beginPath(); g.ellipse(cx, y, r, ry, 0, -1, 0); g.lineTo(cx, y); g.fill();
    // Inside: greenhouses, houses with lights, a tower in the largest.
    for (let i = 0; i < Math.max(1, Math.round(r / 3)); i++) R(g, night ? '#fde68a' : i % 2 ? '#22c55e' : '#f8fafc', cx - r + 3 + i * 5, y - 3, 3, 2);
    if (r > 12 * k) { R(g, night ? '#64748b' : '#f8fafc', cx - 1, y - ry + 3, 3, ry - 3); R(g, '#fde68a', cx, y - ry + 5); }
    R(g, '#64748b', cx - r, y, r * 2, 1);
  }
}

/** Where the windows of the hall are: three along its tall north wall. */
export const marsPanes = (r: RoomDef): Rect[] => [0.24, 0.46, 0.68].map((f) => ({ x: Math.round(wx(r.x0) + (wx(r.x1) - wx(r.x0)) * f), y: wy(r.z0) - 27, w: 92, h: 22 }));
export function marsPane(g: G, p: Rect, i: number, s: SimState, now: number) {
  const storm = !s.power.mars.grid, [hi, lo, night] = marsSky(s.time, storm), calm = calmNow();
  R(g, '#4b5563', p.x - 2, p.y - 2, p.w + 4, p.h + 4); R(g, '#9ca3af', p.x - 2, p.y - 2, p.w + 4, 1);
  g.save(); g.beginPath(); g.rect(p.x, p.y, p.w, p.h); g.clip();
  R(g, hi, p.x, p.y, p.w, 9); R(g, lo, p.x, p.y + 9, p.w, p.h - 9);
  if (night && !storm) stars(g, p.x, p.y, p.w, p.h - 6, 14, i + 2);
  if (i === 0 && !night && !storm) R(g, '#fffbeb', p.x + 16, p.y + 4, 3, 3);
  // The mesa on the horizon, and the town before it in the middle window.
  for (let x = 0; x < p.w; x++) { const v = Math.sin((x + i * 90) * 0.06) * 2.5 + Math.sin((x + i * 60) * 0.19), h = 4 + Math.round(Math.max(-1.5, v)); R(g, night ? '#2b120a' : '#a8502e', p.x + x, p.y + p.h - h, 1, h); }
  if (i === 1) town(g, p.x, p.y + p.h - 2, p.w, s.mars.lvl, night, 0.95);
  if (storm) for (let k = 0; k < 40; k++) { const x = (k * 37 + (calm ? 0 : now * (60 + (k % 5) * 16))) % (p.w + 12); R(g, k % 3 ? 'rgba(224,150,98,0.6)' : 'rgba(120,66,36,0.7)', p.x + x - 8, p.y + ((k * 13) % p.h), 6, 1); }
  g.restore();
  R(g, '#4b5563', p.x + 45, p.y, 2, p.h);
}

/** The picture at the top of the colony's part of the window. */
export const TOWN_W = 320, TOWN_H = 80;
export function townPic(g: G, s: SimState, now: number) {
  const W = TOWN_W, H = TOWN_H, own = s.rooms.mars?.owned, storm = !!own && !s.power.mars.grid, [hi, lo, night] = marsSky(s.time, storm), gy = 58;
  R(g, hi, 0, 0, W, 26); R(g, lo, 0, 26, W, H - 26);
  if (night && !storm) stars(g, 0, 0, W, gy - 8, 60, 9); else if (!storm) R(g, '#fffbeb', 40, 14, 6, 6);
  for (let x = 0; x < W; x++) { const y = gy - 8 + Math.round(Math.max(-3, Math.sin(x * 0.023) * 7 + Math.sin(x * 0.09) * 1.5)); R(g, night ? '#3a1a0e' : '#a5502f', x, y, 1, H - y); }
  R(g, night ? '#4a2312' : '#b75c37', 0, gy, W, H - gy);
  for (let i = 0; i < 30; i++) R(g, night ? '#2b120a' : '#8f4427', (i * 67) % W, gy + 3 + ((i * 23) % 18), 3 + (i % 3), 1);
  if (own) {
    town(g, 96, gy + 3, 210, s.mars.lvl, night, 1.9);
    // The own hall, white and long, with its lights.
    R(g, '#e5e7eb', 22, gy - 9, 58, 14); R(g, '#ffffff', 22, gy - 9, 58, 2); R(g, '#94a3b8', 22, gy + 4, 58, 1);
    for (let i = 0; i < 7; i++) R(g, night ? '#fde68a' : '#38bdf8', 26 + i * 7, gy - 4, 4, 3);
    R(g, '#4ade80', 75, gy - 5, 2, 2);
  } else rocket(g, 160, gy - 6, 0, false, now, 1.6);
  if (storm) for (let k = 0; k < 110; k++) { const x = (k * 53 + (calmNow() ? 0 : now * (70 + (k % 7) * 18))) % (W + 20); R(g, k % 3 ? 'rgba(224,150,98,0.5)' : 'rgba(120,66,36,0.6)', x - 12, (k * 17) % H, 10, 1); }
}
