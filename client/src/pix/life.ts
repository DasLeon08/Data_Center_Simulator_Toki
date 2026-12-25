// Life in the headquarters, without any rules: a cat, a janitor and now and then a group of visitors with a guide.
// They only exist in this browser (nothing is sent or saved) and walk the robots' paths between the racks.
import { appHere, bookDone, CAT_THINGS, catHearts, catPoints, rackDef, DOORS, OFFICE, ROOM, ROOMS, SITES, STAFF, findPath, type SimState, type StaffRole } from '@dcs/shared';
import { STAFF_COLORS, STAFF_VEST, calmNow } from './pal';
import { frame, text, textW, R, type G } from './draw';
import { rackRect, wx, wy } from './geo';
import { FEAST_HAT, TECH_H, technician, type Facing } from './sprites';
import { feastNow } from '../feast';
import { pupilLook } from './stranger';
import { settings } from '../settings';

/** What the cat has in mind: a place to stand, and the thing (`fx`, `fz`) or rack it is about. */
interface CatGoal { k: 'point' | 'cattree' | 'catbed' | 'catbox' | 'bowl' | 'yarn' | 'rack' | 'me'; x: number; z: number; fx?: number; fz?: number; id?: string }
interface Walker { x: number; z: number; path: number[]; wait: number; facing: Facing; phase: number; step: number; speed: number }
export type CatMode = 'walk' | 'sit' | 'sleep' | 'play' | 'eat';
type Mode = CatMode;

const VISITOR_COLS = ['#ef4444', '#22c55e', '#a855f7', '#f97316', '#14b8a6', '#eab308'];
/** The six coats: the fur, its shadow and stripes, and patches of another colour. */
export const CAT_COLS = [['#e08a3c', '#a85f22', '#f6c48a'], ['#9ca3af', '#6b7280', '#cbd5e1'], ['#3f3f46', '#18181b'], ['#f1f5f9', '#cbd5e1', '#475569'], ['#efe0c4', '#6b4a35', '#6b4a35'], ['#f8f1e4', '#d97706', '#3f3f46']];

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
/** What somebody of the team has on the head today: on a real holiday it is something special. */
export const staffHead = (r: StaffRole) => { const f = settings.life ? feastNow() : null; return f ? FEAST_HAT[f.id] : STAFF_LOOK[r].head; };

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

/** People of the story who walk about here once they belong to it, and what they wear: overall and vest. */
type Walks = 'kim' | 'vale' | 'ruth' | 'noa' | 'kolb';
const WALK_COLS: Record<Walks, [string, string]> = { kim: ['#27272a', '#e11d48'], vale: ['#e5e7eb', '#111827'], ruth: ['#1d4ed8', '#1e3a8a'], noa: ['#facc15', '#ca8a04'], kolb: ['#111827', '#111827'] };
/** Ruth comes back in the second book; Noa and, if he was asked, Kolb are there when it is told. */
const worksHere = (s: SimState, who: Walks) => (who === 'ruth' ? !!s.tale?.done.includes('b1') : who === 'noa' ? bookDone(s) : who === 'kolb' ? bookDone(s) && !!s.tale?.f.mercy : !!s.tale?.f[who]);

export class Life {
  /** `goal`: where it is heading and what it wants there; `seat`: where it is painted while it is up on something (`cut`:
   *  how much of it sticks out of a box). */
  private cat: (Walker & { mode: Mode; goal: CatGoal | null; seat: { x: number; y: number; sort: number; cut?: number } | null }) | null = null;
  /** Hearts over the cat after it was petted: seconds left. */
  private hearts = 0;
  /** Where the player of this screen is: a cat that trusts somebody comes along. */
  me: { x: number; z: number } | null = null;
  private janitor: (Walker & { mop: boolean }) | null = null;
  private tour: { guide: Walker; crumbs: number[]; cols: string[]; stops: { x: number; z: number }[]; out: boolean } | null = null;
  /** People of the story who work here now. */
  private crew: (Walker & { who: Walks })[] = [];
  /** Somebody here for a taster day: at the door, on the heels of whoever took them along (`trail`), or on the way out. The apprentice walks about by themselves. */
  private pupil: (Walker & { trail: number[]; seed: number; out: boolean }) | null = null;
  private appr: Walker | null = null;
  /** Who one can talk to, for the mouse and the hand: nobody who is already leaving. */
  pupilAt(): { x: number; z: number; rect: { x: number; y: number; w: number; h: number } } | null { const p = this.pupil; return p && !p.out ? { x: p.x, z: p.z, rect: { x: wx(p.x) - 7, y: wy(p.z) - TECH_H + 3, w: 14, h: TECH_H } } : null; }
  /** The visitor: where they stand and where they go. */
  private visitor(s: SimState, dt: number) {
    const tt = s.taster, who = tt?.cur ?? tt?.ask, door = { x: SITES.hq.arrive.x - 0.5, z: SITES.hq.arrive.z + 0.7 }; let p = this.pupil;
    if (p && !p.out && (!who || who.seed !== p.seed)) { p.out = true; go(s, p, door); }
    if (p?.out) { if (walk(p, dt)) this.pupil = null; return; }
    if (!who) return; const at = tt!.cur ? (tt!.cur.pid === this.mine || !s.players[tt!.cur.pid]?.on ? this.me : s.players[tt!.cur.pid]) : null, near = at && inOwned(s, at.x, at.z) ? at : null;
    if (p && stray(s, p)) p = this.pupil = null;
    if (!p) { const b = near ?? door; p = this.pupil = { x: b.x, z: b.z, path: [], wait: 0, facing: 'down', phase: 0, step: 0, speed: 2.6, trail: [], seed: who.seed, out: false }; }
    if (!tt!.cur || tt!.cur.end) { if (Math.hypot(p.x - door.x, p.z - door.z) > 0.4) { if (p.path.length < 2) go(s, p, door); walk(p, dt); } else { p.step = 0; p.facing = 'down'; p.path = []; } p.trail = []; return; }
    if (!near) { p.step = 0; p.trail = []; return; }
    // In the steps of the person ahead, and one step behind.
    const l = p.trail, d = Math.hypot(near.x - p.x, near.z - p.z); if (!l.length || Math.hypot(l[l.length - 2] - near.x, l[l.length - 1] - near.z) > 0.25) l.push(near.x, near.z); if (d > 7) { p.trail = []; p.path = []; go(s, p, near); if (p.path.length < 2) { p.x = near.x; p.z = near.z; } return; }
    if (p.path.length >= 2) { walk(p, dt); if (d < 1.2) p.path = []; return; } if (d < 0.95) { p.step = 0; p.trail = l.slice(-2); p.facing = facingOf(near.x - p.x, near.z - p.z); return; }
    const w = { ...p, path: l.slice(0, 2) }; walk(w, dt); p.x = w.x; p.z = w.z; p.facing = w.facing; p.phase = w.phase; p.step = w.step; if (Math.hypot(l[0] - p.x, l[1] - p.z) < 0.12) l.splice(0, 2);
  }
  /** The player of this screen. */
  mine = '';
  /** From the desk to somewhere and back: `back` once they are on the way home. */
  private staff = new Map<StaffRole, Walker & { back: boolean }>();
  private nextBreak: Record<string, number> = {};
  private nextTour = 240;

  /** Set while everybody poses for a photo: the cat and the four from the office are painted there, not here. */
  inLine = false; catAway = false;
  /** The coat of the cat in this game. */
  catCol = 0;
  /** Where the cat is, and what the mouse has to hit. */
  catAt(): { x: number; z: number; rect: { x: number; y: number; w: number; h: number } } | null {
    const c = this.cat; if (!c || this.catAway) return null;
    const x = c.seat?.x ?? wx(c.x) - 5, y = c.seat?.y ?? wy(c.z) - 7; return { x: c.x, z: c.z, rect: { x: x - 1, y: y - 3, w: 13, h: 12 } };
  }
  /** Somebody strokes it: it stays, sits down and purrs. */
  petted() { const c = this.cat; if (!c) return; if (c.mode === 'walk' || c.mode === 'play') { c.mode = 'sit'; c.path = []; c.goal = null; } c.wait = Math.max(c.wait, 5); c.step = 0; this.hearts = 1.6; }
  /** What the cat would like to do next: point at a rack with a fault, one of its things, a warm rack, its favourite person, or just a walk. */
  private wish(s: SimState): CatGoal | null {
    const sick = catPoints(s), at = sick ? rackDef(sick) : null; if (at && ROOM[at.room]?.site === 'hq' && rand() < 0.75) return { k: 'point', x: at.x, z: at.z + (at.dir === 0 ? 1 : -1) * 0.95 };
    const l: [number, CatGoal | null][] = [[5, null]], n = catHearts(s.cat?.love ?? 0);
    for (const f of Object.values(s.furn ?? {})) if ((CAT_THINGS as readonly string[]).includes(f.k) && ROOM[f.room]?.site === 'hq') l.push([f.k === 'yarn' || f.k === 'bowl' ? 1.5 : 2.4, { k: f.k as CatGoal['k'], x: f.x, z: f.z + (f.k === 'cattree' ? 0.55 : 0.45), fx: f.x, fz: f.z }]);
    if (n >= 2) for (const r of Object.values(s.racks)) { const d = rackDef(r.id); if (d && r.load > 150 && ROOM[d.room]?.site === 'hq' && d.dir === 0) { l.push([1.8, { k: 'rack', x: d.x, z: d.z + 0.95, id: r.id }]); break; } }
    if (n >= 3 && this.me && inOwned(s, this.me.x, this.me.z)) l.push([2.6, { k: 'me', x: this.me.x + (rand() < 0.5 ? -0.6 : 0.6), z: this.me.z + 0.2 }]);
    let r = rand() * l.reduce((a, x) => a + x[0], 0); for (const [w, g] of l) if ((r -= w) < 0) return g; return null;
  }
  /** It has arrived: up, in, or down beside it. */
  private settle(c: NonNullable<Life['cat']>) {
    const g = c.goal; c.seat = null; c.step = 0; c.mode = rand() < 0.25 ? 'sleep' : 'sit'; c.wait = 4 + rand() * 8; if (!g) return;
    const fx = wx(g.fx ?? g.x), fz = wy(g.fz ?? g.z);
    if (g.k === 'cattree') { c.seat = { x: fx - 9, y: fz - 47, sort: fz + 14 }; c.mode = rand() < 0.6 ? 'sleep' : 'sit'; c.wait = 9 + rand() * 12; }
    else if (g.k === 'catbed') { c.seat = { x: fx - 5, y: fz - 5, sort: fz + 12 }; c.mode = 'sleep'; c.wait = 14 + rand() * 16; }
    else if (g.k === 'catbox') { c.seat = { x: fx - 5, y: fz - 9, sort: fz + 12, cut: 7 }; c.mode = 'sit'; c.wait = 10 + rand() * 12; }
    else if (g.k === 'rack') { const r = rackRect(g.id!); if (r) { c.seat = { x: r.x + 6, y: r.y - 5, sort: r.y + r.h + 1 }; c.mode = 'sleep'; c.wait = 14 + rand() * 14; } }
    else if (g.k === 'bowl') { c.mode = 'eat'; c.facing = 'right'; c.x = (g.fx ?? c.x) - 0.33; c.z = (g.fz ?? c.z) + 0.05; c.wait = 5 + rand() * 3; }
    else if (g.k === 'yarn') { c.mode = 'play'; c.x = (g.fx ?? c.x) - 0.25; c.z = (g.fz ?? c.z) + 0.06; c.wait = 6 + rand() * 5; }
    else { c.mode = 'sit'; if (g.k === 'point') { c.facing = 'up'; c.wait = 8 + rand() * 8; } }
  }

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
    if (!this.cat) { const p = spot(s); if (p) this.cat = { ...p, path: [], wait: 2, facing: 'down', phase: 0, step: 0, speed: 0.9, mode: 'sit', goal: null, seat: null }; }
    this.catCol = s.cat?.coat ?? 0; this.hearts = Math.max(0, this.hearts - dt);
    const c = this.cat;
    if (c) {
      if (c.wait > 0) { c.wait -= dt; c.phase += dt; }
      else if (c.path.length >= 2) { c.mode = 'walk'; c.speed = c.goal?.k === 'me' ? 1.3 : 0.9; if (walk(c, dt)) this.settle(c); }
      else { c.seat = null; c.goal = this.wish(s); go(s, c, c.goal ?? spot(s)); if (c.path.length < 2) { c.goal = null; c.wait = 1; } }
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
    for (const who of ['kim', 'vale', 'ruth', 'noa', 'kolb'] as const) {
      const here = this.crew.find((x) => x.who === who);
      if (!worksHere(s, who)) { if (here) this.crew = this.crew.filter((x) => x !== here); continue; }
      if (here && stray(s, here)) { this.crew = this.crew.filter((x) => x !== here); continue; }
      if (!here) { const p = spot(s); if (p) this.crew.push({ ...p, path: [], wait: 2, facing: 'down', phase: 0, step: 0, speed: who === 'kim' || who === 'noa' ? 1.5 : who === 'ruth' ? 0.8 : 1.1, who }); continue; }
      if (here.wait > 0) here.wait -= dt;
      else if (here.path.length >= 2) { if (walk(here, dt)) { here.wait = 5 + rand() * 9; here.step = 0; } }
      else go(s, here, spot(s));
    }
    this.visitor(s, dt);
    if (!appHere(s)) this.appr = null; else { if (this.appr && stray(s, this.appr)) this.appr = null; const a = this.appr; if (!a) { const p = spot(s); if (p) this.appr = { ...p, path: [], wait: 3, facing: 'down', phase: 0, step: 0, speed: 1.4 }; } else if (a.wait > 0) a.wait -= dt; else if (a.path.length >= 2) { if (walk(a, dt)) { a.wait = 6 + rand() * 8; a.step = 0; } } else go(s, a, spot(s)); }
    this.breaks(s, dt);
    // Visitors when the company has a name.
    this.nextTour -= dt;
    if (this.nextTour <= 0) { const open = !!s.tale?.book?.open; this.nextTour = open ? 25 : 300 + rand() * 240; if (open || (s.rep >= 30 && rooms >= 2)) this.visit(s); } else if (s.tale?.book?.open && this.nextTour > 25) this.nextTour = 2;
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

  /** What the bubble over the visitor says, and who the apprentice was. */
  tasterSign = ''; apprSeed = 1;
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
        if (n.path.length >= 2) {
          this.staff.set(r, n); away.add(r);
          // Coffee is better in company: often somebody comes along, and they stand together for a while.
          const j = STAFF.findIndex(({ id: q }) => q !== r && s.staff[q] && !this.staff.has(q)), end = n.path.slice(-2);
          if (j >= 0 && r !== 'tech' && rand() < 0.5) { const q = STAFF[j].id, dq = OFFICE.desks[j], m: Walker & { back: boolean } = { x: dq.x, z: dq.z - 0.85, path: [], wait: 0, facing: 'down', phase: 0, step: 0, speed: 1.2, back: false }; go(s, m, { x: end[0] + (end[0] > OFFICE.coffee.x ? -0.8 : 0.8), z: end[1] }); if (m.path.length >= 2) { this.staff.set(q, m); away.add(q); this.nextBreak[q] = 70 + rand() * 110; } }
        }
        return;
      }
      if (stray(s, w)) { gone(); return; }
      if (w.wait > 0) { w.wait -= dt; w.step = 0; if (w.wait <= 0) { w.back = true; go(s, w, home); } }
      else if (w.path.length < 2 || walk(w, dt)) { if (w.back) gone(); else { const p = this.partner(r, w, 3.4); w.wait = 4 + rand() * 6 + (p ? 5 : 0); w.facing = p ? (p.x > w.x ? 'right' : 'left') : 'down'; } }
    });
  }

  /** Somebody from the office who stands (or is about to stand) nearby. */
  private partner(r: StaffRole, w: Walker, reach: number): Walker | null { for (const [q, o] of this.staff) if (q !== r && !o.back && Math.hypot(o.x - w.x, o.z - w.z) < reach) return o; return null; }
  /** What to paint, sorted in with everything else that stands. */
  items(g: G): [number, () => void][] {
    const out: [number, () => void][] = [];
    const c = this.catAway ? null : this.cat;
    if (c) {
      const at = c.seat, x = at?.x ?? wx(c.x) - 5, y = at?.y ?? wy(c.z) - 7, hop = c.mode === 'play' ? Math.round(Math.abs(Math.sin(c.phase * 5)) * 2) : 0;
      out.push([at?.sort ?? y + 7, () => {
        // In a box only the upper half is to be seen.
        if (at?.cut) { g.save(); g.beginPath(); g.rect(x - 3, y - 6, 18, at.cut + 6); g.clip(); }
        cat(g, x, y - hop, c.facing, c.mode === 'walk' ? c.step : c.mode === 'play' ? 1 + (Math.floor(c.phase * 6) % 2) : 0, c.mode, CAT_COLS[this.catCol] ?? CAT_COLS[0], c.phase, !at);
        if (at?.cut) g.restore();
        if (this.hearts > 0) for (let i = 0; i < 3; i++) { const k = 1.6 - this.hearts - i * 0.22; if (k < 0 || k > 1.1) continue; const hx = x + 1 + i * 4, hy = Math.round(y - 6 - k * 12); g.globalAlpha = Math.min(1, 2.2 - k * 2); R(g, '#f43f5e', hx, hy, 1, 2); R(g, '#f43f5e', hx + 2, hy, 1, 2); R(g, '#f43f5e', hx + 1, hy + 1, 1, 2); g.globalAlpha = 1; }
      }]);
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
    for (const [r, w] of this.inLine ? [] : this.staff) { const fx = wx(w.x) - 7, fy = wy(w.z) - TECH_H + 3, k = STAFF_LOOK[r]; out.push([fy + TECH_H, () => { technician(g, fx, fy, w.facing, w.step, STAFF_COLORS[r], STAFF_VEST[r], staffHead(r), k.wear); if (w.back && r !== 'tech') { R(g, '#f8fafc', fx + (w.facing === 'left' ? 1 : 10), fy + 11, 3, 3); R(g, '#7c4a21', fx + (w.facing === 'left' ? 1 : 10), fy + 11, 3, 1); } }]); }
    // Two who stand together talk: small bubbles, one after the other.
    if (!this.inLine) for (const [r, w] of this.staff) { const p = w.wait > 0 && !w.back ? this.partner(r, w, 1.5) : null; if (!p || p.wait <= 0) continue; const k = Math.floor(w.wait * 0.75) % 2 === (w.x < p.x ? 0 : 1); if (!k) continue; const say = ['…', '!', '?', '♪', '♥'][Math.floor(w.wait * 0.75 + w.x * 3) % 5], bx = wx(w.x) - 5, by = wy(w.z) - TECH_H - 12; out.push([wy(w.z) + 40, () => { frame(g, bx, by, 13, 12, '#ffffff', '#111827'); R(g, '#111827', bx + 5, by + 12, 3, 1); R(g, '#111827', bx + 6, by + 13); text(g, say, bx + 6 - (textW(say) >> 1), by + 1, say === '♥' ? '#e11d48' : '#111827'); }]); }
    for (const w of this.crew) { const fx = wx(w.x) - 7, fy = wy(w.z) - TECH_H + 3; out.push([fy + TECH_H, () => technician(g, fx, fy, w.facing, w.step, ...WALK_COLS[w.who], w.who, w.who === 'kolb' ? 'tie' : undefined)]); }
    // The visitor from school with their backpack, a bubble when they would like something; and the apprentice.
    const pu = this.inLine ? null : this.pupil; if (pu) { const fx = wx(pu.x) - 7, fy = wy(pu.z) - TECH_H + 3, t = this.tasterSign; out.push([fy + TECH_H, () => { pupil(g, fx, fy, pu.facing, pu.step, pu.seed); if (t && !pu.out) { const y = fy - 13 - (calmNow() ? 0 : Math.floor(pu.phase + performance.now() / 420) % 2); frame(g, fx + 1, y, 12, 11, t === '?' ? '#fef08a' : '#ffffff', '#111827'); R(g, '#111827', fx + 6, y + 11, 2, 1); text(g, t, fx + 7 - Math.floor(textW(t) / 2), y, '#111827'); } }]); }
    const ap = this.inLine ? null : this.appr; if (ap) { const fx = wx(ap.x) - 7, fy = wy(ap.z) - TECH_H + 3; out.push([fy + TECH_H, () => technician(g, fx, fy, ap.facing, ap.step, '#0ea5e9', '#0369a1', pupilLook(this.apprSeed).head, 'vest')]); }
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

/** Somebody of school age, dressed as in the portrait, with a backpack. */
export function pupil(g: G, x: number, y: number, f: Facing, step: number, seed: number) { const { coat: c, dark: b, head } = pupilLook(seed); if (f === 'left' || f === 'right') R(g, b, f === 'left' ? x + 10 : x + 1, y + 11, 3, 6); technician(g, x, y, f, step, c, c, head, 'plain'); if (f === 'up') { R(g, b, x + 4, y + 10, 6, 7); R(g, 'rgba(0,0,0,0.25)', x + 4, y + 14, 6, 1); } else if (f === 'down') { R(g, b, x + 4, y + 10, 1, 5); R(g, b, x + 9, y + 10, 1, 5); } }

/** A cat seen from above at an angle: walking, sitting, curled up asleep, at its bowl or after a ball of yarn. */
export function cat(g: G, x: number, y: number, f: Facing, step: number, mode: Mode, [c, d, e]: string[], t = 0, shadow = true) {
  if (shadow) R(g, 'rgba(0,0,0,0.25)', x + 1, y + 6, 9, 2);
  if (mode === 'sleep') {
    // Breathing: the back rises by a pixel.
    const b = Math.sin(t * 2) > 0.3 ? 1 : 0; R(g, c, x + 1, y + 2 - b, 8, 4 + b); R(g, d, x + 2, y + 3 - b, 6, 1); if (e) R(g, e, x + 3, y + 4 - b, 3, 1); R(g, c, x + 7, y + 1, 3, 3); R(g, d, x + 7, y, 1, 1); R(g, d, x + 9, y, 1, 1); R(g, d, x + 1, y + 5, 7, 1);
    return;
  }
  const left = f === 'left';
  if (mode === 'sit') {
    const tail = Math.sin(t * 1.7) > 0 ? 0 : 1; R(g, c, x + 3, y + 1, 4, 6); R(g, c, x + 3, y - 1, 4, 3); R(g, d, x + 3, y - 2, 1, 1); R(g, d, x + 6, y - 2, 1, 1); if (e) { R(g, e, x + 4, y + 3, 2, 3); }
    if (f !== 'up') { R(g, e === d ? '#38bdf8' : '#111827', x + 4, y, 1, 1); R(g, e === d ? '#38bdf8' : '#111827', x + 6, y, 1, 1); } else { R(g, d, x + 4, y + 2, 2, 1); R(g, d, x + 4, y + 4, 2, 1); }
    R(g, d, left ? x + 7 : x + 1, y + 5 - tail, 2, 1);
    return;
  }
  // Walking: body, head in front, tail behind, legs that alternate. At the bowl the head goes down.
  const hx = left ? x : x + 7, tx = left ? x + 9 : x, low = mode === 'eat' ? 2 + (Math.sin(t * 9) > 0 ? 1 : 0) : 0;
  R(g, c, x + 2, y + 2, 7, 3); if (e) R(g, e, x + 4, y + 3, 3, 1); R(g, c, hx, y + 1 + low, 3, 3); R(g, d, hx, y + low, 1, 1); R(g, d, hx + 2, y + low, 1, 1);
  R(g, d, tx, y + 1, 1, 2); R(g, d, x + 2, y + 2, 7, 1);
  const a = step === 1 ? 0 : 1;
  R(g, d, x + 2 + a, y + 5, 1, 1); R(g, d, x + 7 - a, y + 5, 1, 1);
}
