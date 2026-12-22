// The ship as pixels: planks on the floor, portholes that show the harbour or the open sea, the wheel, the little ship on
// the map, and the picture at the top of its window.
import { HELM, PORT, PORTS, SHIP, atSea, seaRoute, shipAt, type RoomDef, type SimState } from '@dcs/shared';
import { R, tiny, tinyW, type G } from './draw';
import { earth } from './earth';
import { boxRect, wx, wy } from './geo';
import { calmNow } from './pal';
import { MAP_H, MAP_W, toMap } from './worldmap';

const PLANK = ['#6e5136', '#735639', '#6a4d33', '#785b3e'];
/** The deck: long planks with dark joints and a nail here and there, lighter under the lamps. */
export function shipFloor(g: G, r: RoomDef, rnd: () => number, lit: (x: number, y: number) => boolean) {
  const X0 = wx(r.x0), Y0 = wy(r.z0), X1 = wx(r.x1), Y1 = wy(r.z1);
  for (let y = Y0, row = 0; y < Y1; y += 10, row++) {
    let x = X0 - Math.floor(rnd() * 80);
    while (x < X1) {
      const len = 70 + Math.floor(rnd() * 70), a = Math.max(X0, x), b = Math.min(X1, x + len);
      if (b > a) {
        R(g, PLANK[Math.floor(rnd() * PLANK.length)], a, y, b - a, 10);
        R(g, '#4a3523', a, y + 9, b - a, 1); R(g, '#4a3523', b - 1, y, 1, 10);
        for (let i = 0; i < 3; i++) R(g, 'rgba(0,0,0,0.13)', a + Math.floor(rnd() * (b - a)), y + 2 + Math.floor(rnd() * 6), 6 + Math.floor(rnd() * 10), 1);
        R(g, '#3b2a1c', a + 3, y + 3); R(g, '#3b2a1c', b - 5, y + 3);
      }
      x += len;
    }
  }
  for (let y = Y0; y < Y1; y += 10) for (let x = X0; x < X1; x += 10) if (lit(x + 5, y + 5)) R(g, 'rgba(255,236,200,0.09)', x, y, Math.min(10, X1 - x), Math.min(10, Y1 - y));
}

/** How far the ship heaves right now, in pixels: nothing in port, and nothing for whoever wants calm pictures. */
export const heave = (s: SimState, now: number) => (atSea(s) && !calmNow() ? Math.sin(now * 0.9) * 2.4 + Math.sin(now * 0.37) * 1.2 : 0);

/** Where the portholes are: a row along the tall north wall. */
export const holes = (r: RoomDef) => [0.3, 0.44, 0.58, 0.72].map((f) => ({ x: Math.round(wx(r.x0) + (wx(r.x1) - wx(r.x0)) * f), y: wy(r.z0) - 28 }));
/** A round window: the sky of the hour, below it the sea (which rises and falls at sea) or the harbour with its cranes. */
export function porthole(g: G, x: number, y: number, i: number, s: SimState, now: number, sky: number[]) {
  const sea = atSea(s), [r, gr, b] = sky, night = r + gr + b < 200, lift = Math.round(sea ? heave(s, now) : 0);
  R(g, '#8b6b2e', x + 3, y - 1, 16, 24); R(g, '#8b6b2e', x - 1, y + 3, 24, 16); R(g, '#c79b45', x + 4, y, 14, 22); R(g, '#c79b45', x, y + 4, 22, 14); R(g, '#8b6b2e', x + 1, y + 2, 20, 18);
  g.save(); g.beginPath(); g.arc(x + 11, y + 11, 9, 0, Math.PI * 2); g.clip();
  R(g, `rgb(${r},${gr},${b})`, x + 1, y + 1, 20, 20);
  if (sea) {
    const top = y + 12 + lift;
    R(g, night ? '#0f2747' : '#1d5c96', x + 1, top, 20, 14); R(g, night ? '#1e3a5f' : '#3b82c4', x + 1, top, 20, 1);
    const run = calmNow() ? 0 : now * 6;
    for (let k = 0; k < 4; k++) R(g, night ? '#33527a' : '#9fd0f5', x + 1 + Math.floor((k * 7 + i * 5 + run) % 22), top + 2 + k * 2, 4, 1);
  } else {
    R(g, night ? '#111827' : '#5b6673', x + 1, y + 13, 20, 8);
    // A crane and containers on the quay.
    const c = ['#dc2626', '#f59e0b', '#2563eb', '#16a34a'];
    R(g, night ? '#374151' : '#f59e0b', x + 6 + i, y + 5, 1, 9); R(g, night ? '#374151' : '#f59e0b', x + 3 + i, y + 5, 9, 1); R(g, '#6b7280', x + 11 + i, y + 6, 1, 3);
    for (let k = 0; k < 4; k++) R(g, c[(k + i) % 4], x + 2 + k * 5, y + 14 + (k % 2) * 2, 4, 2);
    if (night) for (let k = 0; k < 3; k++) R(g, '#fde68a', x + 4 + k * 6, y + 12);
  }
  g.restore();
  for (const [bx, by] of [[x + 2, y + 5], [x + 19, y + 5], [x + 2, y + 16], [x + 19, y + 16]]) R(g, '#6b4f1d', bx, by);
}

/** The wheel on its stand, turning a little while the ship is under way. */
export function helm(g: G, s: SimState, now: number) {
  const r = boxRect(HELM, 20), cx = r.x + r.w / 2, cy = r.y + 14, a = atSea(s) && !calmNow() ? Math.sin(now * 0.7) * 0.5 : 0;
  R(g, 'rgba(0,0,0,0.3)', r.x + 4, r.y + r.h - 2, r.w - 8, 3);
  R(g, '#5a4632', cx - 5, r.y + 18, 10, r.h - 18); R(g, '#735c43', cx - 5, r.y + 18, 2, r.h - 18); R(g, '#3f3122', cx - 8, r.y + r.h - 5, 16, 5);
  g.save(); g.translate(cx, cy); g.rotate(a);
  g.strokeStyle = '#a67c52'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#d6a76a'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 12, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#a67c52'; for (let i = 0; i < 8; i++) { g.save(); g.rotate((i * Math.PI) / 4); g.fillRect(-1, -16, 2, 16); g.restore(); }
  g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** The ship on the map: a hull with containers in the company's colour, facing east or west. */
export function shipIcon(g: G, x: number, y: number, col: string, west: boolean) {
  const f = (dx: number, w: number) => (west ? x - dx - w + 1 : x + dx);
  R(g, '#0b0d0f', x - 7, y - 5, 15, 9);
  R(g, '#dc2626', f(-5, 11), y + 1, 11, 1); R(g, '#e5e7eb', f(-6, 13), y, 13, 1); R(g, '#e5e7eb', f(-5, 11), y - 1, 11, 1);
  R(g, col, f(-3, 3), y - 3, 3, 2); R(g, col, f(1, 3), y - 3, 3, 2); R(g, '#f8fafc', f(-5, 1), y - 4, 1, 3);
}

export const SHIP_W = 320, SHIP_H = 72;
/** The picture of the window: the ship along the quay with cranes behind it, or alone on the waves. */
export function shipBanner(g: G, s: SimState, now: number, col: string, port: string, sky: number[]) {
  const sea = !!s.rooms[SHIP]?.owned && atSea(s), [r, gr, b] = sky, night = r + gr + b < 200, run = calmNow() ? 0 : now, up = Math.round(sea ? heave(s, now) : 0), W = SHIP_W, level = 50;
  R(g, `rgb(${r},${gr},${b})`, 0, 0, W, SHIP_H);
  if (night) for (let i = 0; i < 40; i++) R(g, '#cbd5e1', (i * 73) % W, (i * 29) % 34);
  else for (let i = 0; i < 5; i++) { const x = ((i * 83 + run * 3) % (W + 60)) - 50; R(g, 'rgba(255,255,255,0.7)', x, 6 + (i % 3) * 7, 34, 4); R(g, 'rgba(255,255,255,0.7)', x + 7, 3 + (i % 3) * 7, 16, 3); }
  if (!sea) {
    // The skyline of the port and its cranes.
    for (let i = 0; i < 24; i++) { const h = 8 + ((i * 37) % 19); R(g, night ? '#111827' : '#7c8896', i * 14 - 3, level - h, 12, h); if (night || i % 4 === 0) R(g, '#fde68a', i * 14 + 1, level - h + 4, 2, 2); }
    for (const x of [26, 92, 246, 296]) { R(g, '#d97706', x, 14, 3, level - 14); R(g, '#d97706', x + 11, 14, 3, level - 14); R(g, '#d97706', x - 16, 14, 44, 3); R(g, '#92400e', x - 12, 17, 1, 9 + ((x * 7) % 8)); }
    R(g, '#4b5563', 0, level - 2, W, 4);
    tiny(g, port.toUpperCase(), 6, level - 9, '#f8fafc');
  }
  // The hull, the bridge and rows of containers full of servers.
  const y = level - 14 + up;
  R(g, '#1f2937', 96, y + 6, 134, 14); R(g, '#1f2937', 90, y + 6, 8, 8); R(g, '#1f2937', 228, y + 4, 10, 12); R(g, '#dc2626', 98, y + 18, 132, 4); R(g, '#e5e7eb', 94, y + 5, 142, 1);
  R(g, '#e5e7eb', 104, y - 14, 20, 20); R(g, '#38bdf8', 106, y - 11, 16, 4); R(g, '#9ca3af', 110, y - 22, 5, 8); R(g, col, 110, y - 20, 5, 3);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 2 + (i % 3 === 1 ? 1 : 0); k++) { const x = 130 + i * 10, cy = y - 1 - k * 7; R(g, (i + k) % 3 === 0 ? col : (i + k) % 3 === 1 ? '#475569' : '#94a3b8', x, cy, 9, 6); R(g, night || (Math.floor(run * 2) + i + k) % 3 ? '#4ade80' : '#166534', x + 6, cy + 2, 1, 1); R(g, 'rgba(0,0,0,0.25)', x, cy + 5, 9, 1); }
  // Waves in front, faster at sea.
  R(g, night ? '#0f2747' : '#1d5c96', 0, level + 6, W, SHIP_H);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 16; i++) { const x = ((i * 24 + row * 9 + run * (sea ? 22 - row * 4 : 3)) % (W + 20)) - 10; R(g, night ? '#27466e' : '#5aa3dc', W - x, level + 7 + row * 4 + Math.round(Math.sin(run * 1.5 + i) * (sea ? 1 : 0)), 11 - row, 1); }
  if (sea) for (let i = 0; i < 6; i++) R(g, '#dbeafe', 238 + i * 3, level + 6 + (i % 2) + up, 3, 1);
}

// ------------------------------------------------------------------ the chart

/** A course as a line on the map; where it crosses the date line it leaves on one side and comes back on the other. */
export function seaLine(g: G, path: [number, number][], col: string, dash: number[] = []) {
  g.save(); g.strokeStyle = col; g.lineWidth = 1; g.setLineDash(dash); g.beginPath();
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = toMap(...path[i - 1]), [x1, y1] = toMap(...path[i]);
    const wrap = Math.abs(x1 - x0) > MAP_W / 2 ? (x1 < x0 ? MAP_W : -MAP_W) : 0;
    g.moveTo(x0 + 0.5, y0 + 0.5); g.lineTo(x1 + wrap + 0.5, y1 + 0.5);
    if (wrap) { g.moveTo(x0 - wrap + 0.5, y0 + 0.5); g.lineTo(x1 + 0.5, y1 + 0.5); }
  }
  g.stroke(); g.restore();
}
/** Is the ship heading west right now? In port it looks east. */
export function westward(s: SimState): boolean {
  const sh = s.ship;
  if (!sh?.from) return false;
  const now = shipAt(s), soon = shipAt({ ...s, time: Math.min(sh.eta, s.time + 5) } as SimState), d = soon[1] - now[1];
  return Math.abs(d) > 180 ? d > 0 : d < 0;
}
/** The chart of the ship's window: the lanes from where it lies, the ports with what they are worth, the course picked,
 *  and the ship itself. `good` are the ports that look for customers who are on board. */
export function shipChart(g: G, s: SimState, sel: string, good: Set<string>, col: string, name: (id: string) => string) {
  g.drawImage(earth(), 0, 0);
  const sh = s.ship, sea = atSea(s);
  if (!sea) for (const p of PORTS) if (p.id !== sh.port) seaLine(g, seaRoute(sh.port, p.id).path, 'rgba(148,197,233,0.35)', [1, 3]);
  if (sea) seaLine(g, seaRoute(sh.from!, sh.port).path, '#38bdf8', [2, 2]);
  else if (PORT[sel] && sel !== sh.port) seaLine(g, seaRoute(sh.port, sel).path, '#facc15', [3, 2]);
  const [sx, sy] = toMap(...shipAt(s)), taken: [number, number, number, number][] = [[sx - 8, sy - 6, 17, 11]];
  for (const p of PORTS) { const [x, y] = toMap(...p.at); taken.push([x - 3, y - 3, 7, 7]); }
  const free = (r: [number, number, number, number]) => r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= MAP_W && r[1] + r[3] <= MAP_H && !taken.some((o) => r[0] < o[0] + o[2] && o[0] < r[0] + r[2] && r[1] < o[1] + o[3] && o[1] < r[1] + r[3]);
  for (const p of PORTS) {
    const [x, y] = toMap(...p.at), on = p.id === sel, c = good.has(p.id) ? '#4ade80' : '#e5e7eb', text = name(p.id), w = tinyW(text);
    if (on) R(g, '#facc15', x - 4, y - 4, 9, 9);
    R(g, '#0b0d0f', x - 3, y - 3, 7, 7); R(g, c, x - 2, y - 2, 5, 5); R(g, '#0b0d0f', x, y, 1, 1);
    for (const [lx, ly] of [[x + 6, y - 2], [x - w - 5, y - 2], [x - Math.round(w / 2), y + 6], [x - Math.round(w / 2), y - 10]]) {
      const r: [number, number, number, number] = [lx - 1, ly - 1, w + 2, 7];
      if (!free(r)) continue;
      taken.push(r); R(g, 'rgba(11,13,15,0.75)', lx - 1, ly - 1, w + 2, 7); tiny(g, text, lx, ly, c);
      break;
    }
  }
  shipIcon(g, sx, sy, col, westward(s));
}
/** The port nearest to a point of the chart, or null when none is near. */
export function portAt(px: number, py: number): string | null {
  const hit = PORTS.map((p) => { const [x, y] = toMap(...p.at); return { id: p.id, d: Math.hypot(x - px, y - py) }; }).sort((a, b) => a.d - b.d)[0];
  return hit.d < 12 ? hit.id : null;
}
