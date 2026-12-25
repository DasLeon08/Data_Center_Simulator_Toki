// The dark for the night round: everything black but a soft ring around the player, the beam of the torch (walls stop it),
// and the small lights of whatever is running. What waits to be looked at glimmers, wherever it is.
import { ROOM, rackDef, type SimState } from '@dcs/shared';
import type { Collider } from '../colliders';
import { makeCanvas, R, type G } from './draw';
import { rackRect, wx, wy } from './geo';
import { calmNow } from './pal';
import { arrow } from './sprites';

export const BEAM = 5.4, SPREAD = 0.44;
/** How far a ray gets before a wall, in metres; `x`, `z` is where it starts. */
export function reach(x: number, z: number, a: number, walls: Collider[], max = BEAM): number {
  const dx = Math.cos(a), dz = Math.sin(a); let best = max;
  for (const w of walls) {
    let t0 = 0, t1 = best; for (const [p, d, lo, hi] of [[x, dx, w.x0, w.x1], [z, dz, w.z0, w.z1]] as const) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { t1 = -1; break; } continue; } let a0 = (lo - p) / d, a1 = (hi - p) / d; if (a0 > a1) [a0, a1] = [a1, a0]; t0 = Math.max(t0, a0); t1 = Math.min(t1, a1); }
    if (t1 >= t0 && t0 > 0.02 && t0 < best) best = t0;
  }
  // A little into the wall, so that its face is lit.
  return Math.min(max, best + 0.35);
}
export interface TorchView { x: number; z: number; /** Where the beam points (0 is east, a quarter turn south). */ angle: number; spots: { x: number; z: number }[]; now: number }
let mask: [HTMLCanvasElement, G] | null = null;
export function paintDark(g: G, s: SimState, v: TorchView, walls: Collider[], cx: number, cy: number, W: number, H: number) {
  if (!mask || mask[0].width !== W || mask[0].height !== H) mask = makeCanvas(W, H); const [c, m] = mask, calm = calmNow(), px = wx(v.x) - cx, py = wy(v.z) - cy - 9, M = wx(1) - wx(0), MZ = wy(1) - wy(0);
  m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); m.fillStyle = 'rgba(3,6,16,0.94)'; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'destination-out';
  const hole = (x: number, y: number, r: number, a: number) => { if (x < -r || y < -r || x > W + r || y > H + r) return; const q = m.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = q; m.fillRect(x - r, y - r, r * 2, r * 2); };
  // Racks with something running in them, and the glow of a few other things.
  for (const r of Object.values(s.racks)) { const d = rackDef(r.id), q = rackRect(r.id); if (!d || !q || !r.load || ROOM[d.room]?.site !== 'hq') continue; hole(q.x + q.w / 2 - cx, q.y + q.h / 2 - cy, 17, 0.42 + (calm ? 0 : 0.06 * Math.sin(v.now * 3 + q.x))); }
  for (const f of Object.values(s.furn)) if (!f.off && ['aquarium', 'lavalamp', 'arcade', 'moodlamp', 'fireplace', 'xmastree', 'nocwall', 'neon'].includes(f.k)) hole(wx(f.x) - cx, wy(f.z) - cy - 12, 20, 0.5);
  hole(px, py + 2, 24, 0.75);
  // The beam, ray by ray, so that corners throw shadows.
  const n = 36, tip = BEAM * M, path = (): void => { m.beginPath(); m.moveTo(px, py); for (let i = 0; i <= n; i++) { const a = v.angle + (i / n - 0.5) * 2 * SPREAD, r = reach(v.x, v.z, a, walls); m.lineTo(px + Math.cos(a) * r * M, py + Math.sin(a) * r * MZ); } m.closePath(); };
  const q = m.createRadialGradient(px, py, 4, px, py, tip); q.addColorStop(0, 'rgba(0,0,0,0.95)'); q.addColorStop(0.6, 'rgba(0,0,0,0.8)'); q.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = q; path(); m.fill();
  g.drawImage(c, 0, 0);
  // A warm tint inside the beam.
  m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); const w = m.createRadialGradient(px, py, 4, px, py, tip); w.addColorStop(0, 'rgba(255,232,170,0.2)'); w.addColorStop(1, 'rgba(255,232,170,0)'); m.fillStyle = w; path(); m.fill(); g.globalCompositeOperation = 'screen'; g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over';
  // What waits: a small star that breathes; for the nearest one an arrow, when it is out of the picture.
  let near: { x: number; y: number; d: number } | null = null; for (const t of v.spots) { const x = Math.round(wx(t.x) - cx), y = Math.round(wy(t.z) - cy - 8), d = Math.hypot(t.x - v.x, t.z - v.z), k = calm ? 0.8 : 0.55 + 0.45 * Math.sin(v.now * 2.2 + t.x * 3); if (!near || d < near.d) near = { x, y, d }; g.globalAlpha = Math.max(0.25, k); R(g, '#fef9c3', x, y - 2, 1, 5); R(g, '#fef9c3', x - 2, y, 5, 1); if (k > 0.8) { R(g, '#fde68a', x - 1, y - 1); R(g, '#fde68a', x + 1, y - 1); R(g, '#fde68a', x - 1, y + 1); R(g, '#fde68a', x + 1, y + 1); } g.globalAlpha = 1; }
  if (near && (near.x < 0 || near.y < 0 || near.x > W || near.y > H)) { const ex = Math.max(16, Math.min(W - 16, near.x)), ey = Math.max(34, Math.min(H - 20, near.y)), dx = near.x - ex, dy = near.y - ey; g.globalAlpha = 0.75; arrow(g, ex, ey - 4, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'); g.globalAlpha = 1; }
}
