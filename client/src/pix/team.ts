// What the team jobs put into the rooms: the heavy load with a handle at either end, the mark it has to go to, and the
// spots to stand on. All of it lies on the floor or is drawn among the things, so racks and people cover it properly.
import { SYNC_HOLD, SYNC_NEAR, teamOnline, type SimState } from '@dcs/shared';
import { R, tag, type G } from './draw';
import { wx, wy } from './geo';
import { calmNow } from './pal';

export const LOAD_W = 34, LOAD_H = 22;
/** A generator block in a wooden frame: warning stripes, bolts, a handle at each end (bright when somebody holds it). */
export function loadBox(g: G, cx: number, cy: number, held: number) {
  const x = Math.round(cx - LOAD_W / 2), y = Math.round(cy - LOAD_H + 6) - (held >= 2 ? 4 : 0);
  R(g, 'rgba(0,0,0,0.32)', x + 1, Math.round(cy + 4), LOAD_W - 2, 3);
  R(g, '#7d5a38', x + 3, y, LOAD_W - 6, LOAD_H); R(g, '#a67c52', x + 3, y, LOAD_W - 6, 7); R(g, '#bd9468', x + 3, y, LOAD_W - 6, 1);
  R(g, '#4b5563', x + 7, y + 9, LOAD_W - 14, 9); R(g, '#6b7280', x + 7, y + 9, LOAD_W - 14, 1);
  for (let i = 0; i < 5; i++) R(g, i % 2 ? '#16181b' : '#facc15', x + 7 + i * 4, y + 19, 4, 2);
  for (const bx of [x + 5, x + LOAD_W - 6]) { R(g, '#3b2a1a', bx, y + 2); R(g, '#3b2a1a', bx, y + LOAD_H - 3); }
  const col = (i: number) => (held > i ? '#facc15' : '#9ca3af');
  R(g, col(0), x, y + 8, 3, 2); R(g, col(0), x, y + 8, 1, 7); R(g, col(0), x, y + 13, 3, 2);
  R(g, col(1), x + LOAD_W - 3, y + 8, 3, 2); R(g, col(1), x + LOAD_W - 1, y + 8, 1, 7); R(g, col(1), x + LOAD_W - 3, y + 13, 3, 2);
}

/** A ring on the floor that breathes: green for the goal, blue for a spot, bright once somebody stands on it. */
function ring(g: G, cx: number, cy: number, rx: number, col: string, now: number, full: number) {
  const k = calmNow() ? 0.5 : 0.5 + 0.5 * Math.sin(now * 3.2);
  g.save();
  g.globalAlpha = 0.16 + 0.1 * k; g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, rx, rx * 0.55, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.9; g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.ellipse(cx, cy, rx, rx * 0.55, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  // How long everybody has been standing: the ring closes.
  if (full > 0) { g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rx, rx * 0.55, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, full)); g.stroke(); }
  g.restore();
}

type Pos = (id: string) => { x: number; z: number } | null;
/** Where the load is on the picture: between the two who hold it as they are seen, so it glides with them. */
export function loadAt(s: SimState, pos: Pos): { x: number; z: number } | null {
  const j = s.team?.cur;
  if (!j?.on || j.kind !== 'heavy') return null;
  const who = (j.hold ?? []).map(pos).filter((p): p is { x: number; z: number } => !!p);
  return who.length === 2 ? { x: (who[0].x + who[1].x) / 2, z: (who[0].z + who[1].z) / 2 } : { x: j.x!, z: j.z! };
}

/** Marks on the floor, below everything that stands. */
export function teamFloor(g: G, s: SimState, now: number, pos: Pos) {
  const j = s.team?.cur;
  if (!j?.on) return;
  if (j.kind === 'heavy') { ring(g, wx(j.gx!), wy(j.gz!), 34, '#4ade80', now, 0); return; }
  if (j.kind !== 'sync') return;
  const who = teamOnline(s).map((p) => pos(p.id)).filter((p): p is { x: number; z: number } => !!p);
  for (const sp of j.spots ?? []) {
    const on = who.some((p) => Math.hypot(p.x - sp.x, p.z - sp.z) <= SYNC_NEAR);
    ring(g, wx(sp.x), wy(sp.z), 24, on ? '#4ade80' : '#38bdf8', now, (j.held ?? 0) / SYNC_HOLD);
  }
}

/** Where the player should look for: the load while nobody or only one holds it, else its goal; the free spots. */
export function teamMarks(s: SimState, me: string, pos: Pos): { x: number; y: number }[] {
  const j = s.team?.cur;
  if (!j?.on) return [];
  if (j.kind === 'heavy') {
    if ((j.hold ?? []).length === 2) return [{ x: wx(j.gx!), y: wy(j.gz!) }];
    return j.hold?.includes(me) ? [] : [{ x: wx(j.x!), y: wy(j.z!) }];
  }
  if (j.kind !== 'sync') return [];
  const others = teamOnline(s).filter((p) => p.id !== me).map((p) => pos(p.id)).filter((p): p is { x: number; z: number } => !!p);
  return (j.spots ?? []).filter((sp) => !others.some((p) => Math.hypot(p.x - sp.x, p.z - sp.z) <= SYNC_NEAR)).map((sp) => ({ x: wx(sp.x), y: wy(sp.z) }));
}

/** A word over the load while it waits for a second pair of hands. */
export function loadTag(g: G, at: { x: number; z: number }, held: number) {
  if (held < 2) tag(g, held + '/2', wx(at.x), wy(at.z) - 30, held ? '#facc15' : '#e5e7eb');
}
