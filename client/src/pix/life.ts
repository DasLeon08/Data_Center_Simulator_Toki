// Life in the headquarters, without any rules: a cat, a janitor and now and then a group of visitors with a guide.
// They only exist in this browser (nothing is sent or saved) and walk the robots' paths between the racks.
import { DOORS, OFFICE, ROOM, ROOMS, SITES, STAFF, findPath, type SimState, type StaffRole } from '@dcs/shared';
import { STAFF_COLORS, STAFF_VEST } from './pal';
import { R, type G } from './draw';
import { wx, wy } from './geo';
import { TECH_H, technician, type Facing } from './sprites';

interface Walker { x: number; z: number; path: number[]; wait: number; facing: Facing; phase: number; step: number; speed: number }
type Mode = 'walk' | 'sit' | 'sleep';

const VISITOR_COLS = ['#ef4444', '#22c55e', '#a855f7', '#f97316', '#14b8a6', '#eab308'];
export const CAT_COLS = [['#e08a3c', '#a85f22'], ['#9ca3af', '#6b7280'], ['#3f3f46', '#18181b']];

let seed = 1;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const facingOf = (dx: number, dz: number): Facing => (Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up');

/** A random free spot in an owned room of the headquarters (the robots' grid finds the nearest free cell). */
function spot(s: SimState): { x: number; z: number } | null {
  const rooms = ROOMS.filter((r) => r.site === 'hq' && s.rooms[r.id]?.owned);
  if (!rooms.length) return null;
  const r = rooms[Math.floor(rand() * rooms.length)];
  return { x: r.x0 + 1 + rand() * Math.max(0.1, r.x1 - r.x0 - 2), z: r.z0 + 1 + rand() * Math.max(0.1, r.z1 - r.z0 - 2) };
}

/** The four from the office: who is away from the desk right now, and what they look like. */
export const away = new Set<StaffRole>();
export const STAFF_LOOK: Record<StaffRole, { head: string; wear: string }> = { tech: { head: 'helmet', wear: 'vest' }, sales: { head: 'hair', wear: 'tie' }, buy: { head: 'nina', wear: 'plain' }, res: { head: 'jonas', wear: 'coat' } };

/** Moves a walker along its path; true when it has arrived. */
function walk(w: Walker, dt: number): boolean {
  if (w.path.length < 2) return true;
  const dx = w.path[0] - w.x, dz = w.path[1] - w.z, d = Math.hypot(dx, dz), step = w.speed * dt;
  if (d <= step) { w.x = w.path[0]; w.z = w.path[1]; w.path.splice(0, 2); }
  else { w.x += (dx / d) * step; w.z += (dz / d) * step; w.facing = facingOf(dx, dz); }
  w.phase += step * 3.2;
  w.step = 1 + (Math.floor(w.phase) % 2);
  return w.path.length < 2;
}

/** True when a point lies in an owned room of the headquarters, or in a door between two of them. */
function inOwned(s: SimState, x: number, z: number): boolean {
  const own = (id: string) => !!s.rooms[id]?.owned;
  if (ROOMS.some((r) => r.site === 'hq' && own(r.id) && x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)) return true;
  return DOORS.some((d) => own(d.a) && own(d.b) && (d.axis === 'x' ? Math.abs(x - d.at) < 0.5 && z >= d.from && z <= d.to : Math.abs(z - d.at) < 0.5 && x >= d.from && x <= d.to));
}

/**
 * The same figures walk through the sample hall of the title screen, through a visited data center and through the
 * own game. One that stands, or is on its way, outside the rooms this company owns moves into one of them at once.
 */
function stray(s: SimState, w: Walker): boolean {
  if (!inOwned(s, w.x, w.z)) return true;
  for (let i = 0; i + 1 < w.path.length; i += 2) if (!inOwned(s, w.path[i], w.path[i + 1])) return true;
  return false;
}

function go(s: SimState, w: Walker, to: { x: number; z: number } | null) {
  if (!to) return;
  w.path = findPath(s, 'hq', w.x, w.z, to.x, to.z) ?? [];
}

export class Life {
  /** (`perch`: up on the scratching post.) */
  private cat: (Walker & { mode: Mode; col: number; perch?: boolean; toPost?: boolean }) | null = null;
  private janitor: (Walker & { mop: boolean }) | null = null;
  private tour: { guide: Walker; crumbs: number[]; cols: string[]; stops: { x: number; z: number }[]; out: boolean } | null = null;
  /** People of the story who work here now. */
  private crew: (Walker & { who: 'kim' | 'vale' })[] = [];
  /** From the desk to somewhere and back: `back` once they are on the way home. */
  private staff = new Map<StaffRole, Walker & { back: boolean }>();
  private nextBreak: Record<string, number> = {};
  private nextTour = 240;
  private cat0 = Math.floor(rand() * CAT_COLS.length);

  /** Set while everybody poses for a photo: the cat and the four from the office are painted there, not here. */
  inLine = false; catAway = false;
  /** The colour of the cat in this game. */
  get catCol() { return this.cat?.col ?? 0; }
  /** The scratching post in the headquarters, if there is one. */
  private post(s: SimState) { return Object.values(s.furn ?? {}).find((f) => f.k === 'cattree' && ROOM[f.room]?.site === 'hq') ?? null; }

  /** A group of visitors comes now (after a press tour decision, or when the time has come). */
  visit(s: SimState) {
    if (this.tour) return;
    const e = SITES.hq.exit, stops = [spot(s), spot(s), spot(s)].filter(Boolean) as { x: number; z: number }[];
    if (!stops.length) return;
    const guide: Walker = { x: e.x + 0.6, z: e.z, path: [], wait: 0, facing: 'right', phase: 0, step: 0, speed: 1.1 };
    go(s, guide, stops[0]);
    const n = 3 + Math.floor(rand() * 2), cols = Array.from({ length: n }, () => VISITOR_COLS[Math.floor(rand() * VISITOR_COLS.length)]);
    this.tour = { guide, crumbs: [], cols, stops: stops.slice(1), out: false };
  }

  update(s: SimState, dt: number) {
    dt = Math.min(dt, 0.1);
    const rooms = ROOMS.filter((r) => r.site === 'hq' && s.rooms[r.id]?.owned).length;
    // The cat lives here from the start (and keeps its colour when it has to move into the own rooms).
    if (this.cat && stray(s, this.cat)) this.cat = null;
    if (this.janitor && (rooms < 2 || stray(s, this.janitor))) this.janitor = null;
    if (this.tour && (stray(s, this.tour.guide) || this.tour.stops.some((p) => !inOwned(s, p.x, p.z)))) this.tour = null;
    if (!this.cat) { const p = spot(s); if (p) this.cat = { ...p, path: [], wait: 2, facing: 'down', phase: 0, step: 0, speed: 0.9, mode: 'sit', col: this.cat0 }; }
    const c = this.cat;
    if (c) {
      if (c.wait > 0) c.wait -= dt;
      else if (c.path.length >= 2) { c.mode = 'walk'; if (walk(c, dt)) { const post = c.toPost ? this.post(s) : null, r = post ? 0 : rand(); c.perch = !!post; if (post) { c.x = post.x; c.z = post.z; } c.mode = r < 0.25 ? 'sleep' : 'sit'; c.wait = c.mode === 'sleep' ? 15 + rand() * 20 : 3 + rand() * 7; c.step = 0; } }
      else { const p = this.post(s); c.perch = false; c.toPost = !!p && rand() < 0.3; go(s, c, p && c.toPost ? { x: p.x, z: p.z + 0.55 } : spot(s)); }
    }
    // A janitor once the company has grown beyond the first room.
    if (rooms >= 2 && !this.janitor) { const p = spot(s); if (p) this.janitor = { ...p, path: [], wait: 1, facing: 'down', phase: 0, step: 0, speed: 1.0, mop: false }; }
    const j = this.janitor;
    if (j) {
      if (j.wait > 0) { j.wait -= dt; j.mop = true; j.phase += dt * 4; }
      else if (j.path.length >= 2) { j.mop = false; if (walk(j, dt)) { j.wait = 3 + rand() * 4; j.step = 0; } }
      else go(s, j, spot(s));
    }
    // Kim and Valeria, if they were taken on in the story: they walk about and stop to look at things.
    for (const who of ['kim', 'vale'] as const) {
      const here = this.crew.find((x) => x.who === who);
      if (!s.tale?.f[who]) { if (here) this.crew = this.crew.filter((x) => x !== here); continue; }
      if (here && stray(s, here)) { this.crew = this.crew.filter((x) => x !== here); continue; }
      if (!here) { const p = spot(s); if (p) this.crew.push({ ...p, path: [], wait: 2, facing: 'down', phase: 0, step: 0, speed: who === 'kim' ? 1.5 : 1.1, who }); continue; }
      if (here.wait > 0) here.wait -= dt;
      else if (here.path.length >= 2) { if (walk(here, dt)) { here.wait = 5 + rand() * 9; here.step = 0; } }
      else go(s, here, spot(s));
    }
    this.breaks(s, dt);
    // Visitors when the company has a name.
    this.nextTour -= dt;
    if (this.nextTour <= 0) { this.nextTour = 300 + rand() * 240; if (s.rep >= 30 && rooms >= 2) this.visit(s); }
    const tr = this.tour;
    if (tr) {
      const g = tr.guide;
      if (g.wait > 0) g.wait -= dt;
      else if (walk(g, dt)) {
        if (tr.out) { this.tour = null; return; }
        const next = tr.stops.shift();
        if (next) { g.wait = 4; go(s, g, next); }
        else { tr.out = true; g.wait = 3; const e = SITES.hq.exit; go(s, g, { x: e.x + 0.4, z: e.z }); }
      }
      // The visitors follow in a line on the guide's track.
      const last = tr.crumbs.length;
      if (!last || Math.hypot(tr.crumbs[last - 2] - g.x, tr.crumbs[last - 1] - g.z) > 0.2) { tr.crumbs.push(g.x, g.z); if (tr.crumbs.length > 200) tr.crumbs.splice(0, 2); }
    }
  }

  /** Life is switched off: everybody sits at the desk. */
  rest() { if (away.size) { away.clear(); this.staff.clear(); } }

  /** Now and then somebody gets up: for a coffee, or, in the case of the technician, to look after a rack. */
  private breaks(s: SimState, dt: number) {
    STAFF.forEach(({ id: r }, i) => {
      const d = OFFICE.desks[i], home = { x: d.x, z: d.z - 0.85 }, w = this.staff.get(r), gone = () => { this.staff.delete(r); away.delete(r); };
      if (!s.staff?.[r] || !s.rooms.office?.owned) { gone(); return; }
      if (!w) {
        this.nextBreak[r] ??= 25 + i * 17 + rand() * 60;
        if ((this.nextBreak[r] -= dt) > 0) return;
        this.nextBreak[r] = 70 + rand() * 110;
        const n: Walker & { back: boolean } = { ...home, path: [], wait: 0, facing: 'down', phase: 0, step: 0, speed: r === 'sales' ? 1.6 : r === 'res' ? 0.85 : 1.2, back: false };
        go(s, n, r === 'tech' || rand() < 0.35 ? spot(s) : { x: OFFICE.coffee.x + rand() * 1.4 - 0.4, z: OFFICE.coffee.z - 0.8 });
        if (n.path.length >= 2) { this.staff.set(r, n); away.add(r); }
        return;
      }
      if (stray(s, w)) { gone(); return; }
      if (w.wait > 0) { w.wait -= dt; w.step = 0; if (w.wait <= 0) { w.back = true; go(s, w, home); } }
      else if (w.path.length < 2 || walk(w, dt)) { if (w.back) gone(); else { w.wait = 4 + rand() * 6; w.facing = 'down'; } }
    });
  }

  /** What to paint, sorted in with everything else that stands. */
  items(g: G): [number, () => void][] {
    const out: [number, () => void][] = [];
    const c = this.catAway ? null : this.cat;
    if (c) {
      // On the post it lies on the upper board.
      const x = wx(c.x) - (c.perch ? 9 : 5), y = wy(c.z) - (c.perch ? 47 : 7);
      out.push([y + (c.perch ? 61 : 7), () => cat(g, x, y, c.facing, c.step, c.mode, CAT_COLS[c.col])]);
    }
    const j = this.janitor;
    if (j) {
      const fx = wx(j.x) - 7, fy = wy(j.z) - TECH_H + 3;
      out.push([fy + TECH_H, () => {
        technician(g, fx, fy, j.facing, j.step, '#4b5563', '#9ca3af');
        // The mop: a stick and a grey head that swings while mopping.
        const sw = j.mop ? Math.round(Math.sin(j.phase) * 2) : 0, mx = fx + (j.facing === 'left' ? -2 : 13);
        R(g, '#a16207', mx, fy + 6, 1, 14); R(g, '#d1d5db', mx - 2 + sw, fy + 19, 5, 2);
      }]);
    }
    // (For a group photo they stand in line instead.)
    for (const [r, w] of this.inLine ? [] : this.staff) { const fx = wx(w.x) - 7, fy = wy(w.z) - TECH_H + 3, k = STAFF_LOOK[r]; out.push([fy + TECH_H, () => { technician(g, fx, fy, w.facing, w.step, STAFF_COLORS[r], STAFF_VEST[r], k.head, k.wear); if (w.back && r !== 'tech') { R(g, '#f8fafc', fx + (w.facing === 'left' ? 1 : 10), fy + 11, 3, 3); R(g, '#7c4a21', fx + (w.facing === 'left' ? 1 : 10), fy + 11, 3, 1); } }]); }
    for (const w of this.crew) { const fx = wx(w.x) - 7, fy = wy(w.z) - TECH_H + 3; out.push([fy + TECH_H, () => technician(g, fx, fy, w.facing, w.step, w.who === 'kim' ? '#27272a' : '#e5e7eb', w.who === 'kim' ? '#e11d48' : '#111827', w.who)]); }
    const tr = this.tour;
    if (tr) {
      const gd = tr.guide;
      const person = (x: number, z: number, f: Facing, step: number, jacket: string, vest: string) => {
        const fx = wx(x) - 7, fy = wy(z) - TECH_H + 3;
        out.push([fy + TECH_H, () => technician(g, fx, fy, f, step, jacket, vest)]);
      };
      person(gd.x, gd.z, gd.facing, gd.step, '#1d4ed8', '#1d4ed8');
      const n = tr.crumbs.length / 2;
      tr.cols.forEach((col, i) => {
        const k = Math.max(0, n - 1 - (i + 1) * 4);
        if (n - 1 - (i + 1) * 4 < 0) return;
        const x = tr.crumbs[k * 2], z = tr.crumbs[k * 2 + 1], nx = tr.crumbs[k * 2 + 2] ?? x, nz = tr.crumbs[k * 2 + 3] ?? z;
        const moving = gd.wait <= 0 && gd.path.length >= 2;
        person(x, z, facingOf(nx - x, nz - z), moving ? 1 + ((Math.floor(gd.phase) + i) % 2) : 0, col, col);
      });
    }
    return out;
  }
}

/** A cat seen from above at an angle: walking, sitting or curled up asleep. */
export function cat(g: G, x: number, y: number, f: Facing, step: number, mode: Mode, [c, d]: string[]) {
  R(g, 'rgba(0,0,0,0.25)', x + 1, y + 6, 9, 2);
  if (mode === 'sleep') {
    R(g, c, x + 1, y + 2, 8, 4); R(g, d, x + 2, y + 3, 6, 1); R(g, c, x + 7, y + 1, 3, 3); R(g, d, x + 1, y + 5, 7, 1);
    return;
  }
  const left = f === 'left';
  if (mode === 'sit') {
    R(g, c, x + 3, y + 1, 4, 6); R(g, c, x + 3, y - 1, 4, 3); R(g, d, x + 3, y - 2, 1, 1); R(g, d, x + 6, y - 2, 1, 1);
    R(g, '#111827', x + 4, y, 1, 1); R(g, '#111827', x + 6, y, 1, 1); R(g, d, left ? x + 7 : x + 1, y + 5, 2, 1);
    return;
  }
  // Walking: body, head in front, tail behind, legs that alternate.
  const hx = left ? x : x + 7, tx = left ? x + 9 : x;
  R(g, c, x + 2, y + 2, 7, 3); R(g, c, hx, y + 1, 3, 3); R(g, d, hx, y, 1, 1); R(g, d, hx + 2, y, 1, 1);
  R(g, d, tx, y + 1, 1, 2); R(g, d, x + 2, y + 2, 7, 1);
  const a = step === 1 ? 0 : 1;
  R(g, d, x + 2 + a, y + 5, 1, 1); R(g, d, x + 7 - a, y + 5, 1, 1);
}
