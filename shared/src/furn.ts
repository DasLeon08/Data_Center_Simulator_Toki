// Furnishing: plants, sofas, posters and toys the player sets up wherever there is room. A room gets cosier with every
// different thing in it, a cosy office lifts the team's mood, and many things can be used. What stands on the floor
// is in the way like any other piece of furniture, so nothing may block a door, an aisle or anything one has to reach.
import { DOORS, FIX, HELM, OFFICE, RACK, ROOMS, SITES, roomAt, type Box, type RoomDef } from './world';
import type { RoomId, SimState } from './types';

export type FurnGroup = 'plant' | 'sit' | 'light' | 'fun' | 'wall' | 'floor' | 'old' | 'cat' | 'feast' | 'cup' | 'live';
export type FurnUse = 'toggle' | 'score' | 'say' | 'play' | 'text';
export interface FurnDef {
  id: string; group: FurnGroup; price: number;
  /** How much it adds to the cosiness of a room. */
  cosy: number;
  /** Half the width and depth on the floor, in metres (on the wall: half the width). */
  hx: number; hz: number;
  /** Hangs on a north wall; lies flat, so one walks over it. */
  wall?: true; flat?: true;
  /** Colours or motifs to choose from. */
  cols?: number;
  /** What happens when somebody uses it: it goes on and off, somebody sets a score, it has something to say, or one
   *  really plays on it (the games run in the browser, only the points come back). */
  use?: FurnUse;
  /** Not for sale: one only gets it as a present. */
  gift?: true;
}
const F = (id: string, group: FurnGroup, price: number, cosy: number, hx: number, hz: number, more: Partial<FurnDef> = {}): FurnDef => ({ id, group, price, cosy, hx, hz, ...more });
export const FURN: FurnDef[] = [
  F('cactus', 'plant', 60, 1, 0.18, 0.15), F('monstera', 'plant', 140, 2, 0.28, 0.22), F('palm', 'plant', 260, 3, 0.28, 0.24), F('bonsai', 'plant', 380, 3, 0.3, 0.2), F('herbs', 'plant', 90, 1, 0.42, 0.15),
  F('sofa', 'sit', 900, 4, 0.9, 0.32, { cols: 6 }), F('armchair', 'sit', 420, 3, 0.42, 0.32, { cols: 6 }), F('beanbag', 'sit', 160, 2, 0.36, 0.28, { cols: 6 }), F('table', 'sit', 240, 2, 0.42, 0.3), F('hammock', 'sit', 520, 3, 0.95, 0.24, { cols: 6 }),
  F('floorlamp', 'light', 180, 2, 0.2, 0.16, { use: 'toggle' }), F('lavalamp', 'light', 130, 2, 0.16, 0.14, { cols: 6, use: 'toggle' }), F('fireplace', 'light', 1400, 5, 0.55, 0.2, { use: 'toggle' }), F('garland', 'light', 110, 2, 0.8, 0, { wall: true, use: 'toggle' }),
  F('arcade', 'fun', 2200, 5, 0.3, 0.28, { use: 'play' }), F('football', 'fun', 1800, 5, 0.65, 0.36, { use: 'score' }), F('aquarium', 'fun', 1600, 5, 0.6, 0.22, { use: 'say' }), F('record', 'fun', 650, 3, 0.4, 0.22, { use: 'toggle' }),
  F('train', 'fun', 950, 4, 0.8, 0.45, { use: 'toggle' }), F('gong', 'fun', 480, 2, 0.4, 0.14, { use: 'say' }), F('telescope', 'fun', 1300, 3, 0.26, 0.22, { use: 'say' }), F('tinrobot', 'fun', 1100, 3, 0.24, 0.18, { use: 'say' }),
  F('poster', 'wall', 80, 1, 0.26, 0, { wall: true, cols: 8 }), F('clock', 'wall', 150, 1, 0.36, 0, { wall: true }), F('board', 'wall', 1200, 3, 0.62, 0, { wall: true }), F('trophies', 'wall', 400, 2, 0.45, 0, { wall: true }), F('keyframe', 'wall', 0, 5, 0.3, 0, { wall: true, gift: true }), F('drawing', 'wall', 0, 1, 0.26, 0, { wall: true, gift: true, cols: 8 }), F('podium', 'fun', 0, 4, 0.4, 0.24, { gift: true }), F('dart', 'wall', 140, 2, 0.24, 0, { wall: true, use: 'score' }), F('hangplant', 'wall', 120, 2, 0.3, 0, { wall: true }),
  F('rug', 'floor', 320, 3, 0.85, 0.55, { flat: true, cols: 6 }), F('roundrug', 'floor', 260, 2, 0.55, 0.5, { flat: true, cols: 6 }), F('mat', 'floor', 60, 1, 0.525, 0.24, { flat: true }),
  F('bookshelf', 'old', 350, 3, 0.5, 0.18, { use: 'say' }), F('fridge', 'old', 560, 3, 0.28, 0.24, { use: 'say' }), F('watercooler', 'old', 240, 2, 0.18, 0.16, { use: 'say' }), F('tapedrive', 'old', 3000, 5, 0.34, 0.24, { use: 'toggle' }), F('homecomputer', 'old', 700, 3, 0.36, 0.24, { use: 'say' }), F('globe', 'old', 320, 2, 0.2, 0.17, { use: 'say' }), F('vitrine', 'old', 1800, 3, 0.62, 0.24, { cols: 4 }),
  F('cattree', 'cat', 220, 3, 0.32, 0.26), F('catbed', 'cat', 90, 2, 0.34, 0.24, { cols: 6 }), F('catbox', 'cat', 10, 1, 0.3, 0.22), F('bowl', 'cat', 45, 1, 0.17, 0.13, { use: 'say' }), F('yarn', 'cat', 25, 1, 0.14, 0.12),
  F('xmastree', 'feast', 480, 4, 0.45, 0.26, { use: 'toggle' }), F('rocket', 'feast', 260, 2, 0.26, 0.18, { use: 'toggle' }), F('pie', 'feast', 314, 2, 0.24, 0.18), F('duck', 'feast', 404, 3, 0.36, 0.26, { use: 'say' }), F('eggnest', 'feast', 70, 1, 0.3, 0.2), F('cake', 'feast', 120, 2, 0.3, 0.2), F('lampion', 'feast', 160, 2, 0.24, 0.16, { use: 'toggle' }), F('pumpkin', 'feast', 95, 2, 0.28, 0.2, { use: 'toggle' }), F('nutsack', 'feast', 80, 1, 0.25, 0.18),
  // Things that show how the company is doing: they read the real state.
  F('nocwall', 'live', 4500, 5, 0.95, 0, { wall: true }), F('worldwall', 'live', 1900, 4, 1.05, 0, { wall: true }), F('ledsign', 'live', 650, 3, 0.8, 0, { wall: true, use: 'text' }), F('daysign', 'live', 90, 2, 0.55, 0, { wall: true }),
  F('scope', 'live', 780, 3, 0.36, 0.22, { use: 'toggle' }), F('moodlamp', 'live', 240, 3, 0.2, 0.16, { use: 'toggle' }), F('antfarm', 'live', 340, 3, 0.45, 0.2, { use: 'say' }), F('moneytree', 'live', 520, 3, 0.3, 0.22, { use: 'say' }), F('weatherhouse', 'live', 190, 3, 0.3, 0, { wall: true, use: 'say' }),
  // Trophies: won in the quick rounds, for any data center of whoever won them (see CUPS).
  F('cupgate', 'cup', 0, 3, 0.3, 0.18, { gift: true }), F('cupgrid', 'cup', 0, 3, 0.28, 0.18, { gift: true, use: 'toggle' }), F('cuphot', 'cup', 0, 3, 0.28, 0.18, { gift: true, use: 'say' }), F('cupquiz', 'cup', 0, 3, 0.26, 0.18, { gift: true, use: 'say' }), F('cupknot', 'cup', 0, 3, 0.3, 0.2, { gift: true }), F('cupremote', 'cup', 0, 3, 0.35, 0.2, { gift: true, use: 'toggle' }),
  F('cuptime', 'cup', 0, 3, 0.24, 0.16, { gift: true }), F('cuptrio', 'cup', 0, 3, 0.42, 0, { gift: true, wall: true }), F('cupcall', 'cup', 0, 3, 0.35, 0.2, { gift: true }), F('cuparcade', 'cup', 0, 3, 0.26, 0.18, { gift: true }), F('cupduel', 'cup', 0, 3, 0.25, 0, { gift: true, wall: true }), F('cupstorm', 'cup', 0, 3, 0.28, 0.18, { gift: true }),
];
export const FURN_BY_ID: Record<string, FurnDef> = Object.fromEntries(FURN.map((f) => [f.id, f]));
export const FURN_GROUPS: FurnGroup[] = ['plant', 'sit', 'light', 'fun', 'live', 'wall', 'floor', 'old', 'cat', 'feast', 'cup'];
/** At most this many in one room and in the whole company; what comes back when something is sold; game minutes between two uses. */
export const FURN_ROOM = 18, FURN_MAX = 160, FURN_BACK = 0.7, FURN_AGAIN = 2;
/** How many different things something can say when it is used. */
export const FURN_SAYS: Record<string, number> = { weatherhouse: 3, aquarium: 3, gong: 2, telescope: 6, tinrobot: 4, bookshelf: 8, fridge: 4, watercooler: 3, homecomputer: 4, globe: 5, bowl: 3, duck: 6, cuphot: 3, cupquiz: 3, antfarm: 3, moneytree: 3 };
/** The longest text that runs over the sign, and what is left of one somebody has typed. */
export const SIGN_MAX = 48;
export const signText = (v: unknown) => (typeof v === 'string' ? [...v.replace(/[<>\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, SIGN_MAX).join('').trim() : '');
/** Which badge on the player's device stands behind each trophy. */
export const CUPS: Record<string, string> = { cupgate: 'gate-all', cupgrid: 'grid-all', cuphot: 'hot-all', cupquiz: 'quiz1', cupknot: 'knot-all', cupremote: 'remote-all', cuptime: 'era-all', cuptrio: 'trio-gold', cupcall: 'calls-all', cuparcade: 'arcade3', cupduel: 'duel-kolb', cupstorm: 'watch6' };
/** Points a room needs for one to five hearts, and what every heart of the office does for the team's mood. */
export const COSY_HEARTS = [3, 9, 17, 27, 40], COSY_MOOD = 2;

export interface Furn { id: string; k: string; room: RoomId; x: number; z: number; c: number; /** Switched off (on by default). */ off?: boolean; /** What runs over the sign. */ tx?: string; /** Last used, and the best score with the name of who set it. */ t?: number; hi?: number; by?: string; /** The arcade machine: the three best of every game, points and name. */ hs?: Record<string, [number, string][]> }
/** The games in the arcade machine, how many names its lists keep, and the most points anybody can claim. */
export const ARCADE_GAMES = ['cable', 'wall', 'stack'] as const, ARCADE_LIST = 3, ARCADE_CAP = 99_990;
export type ArcadeGameId = (typeof ARCADE_GAMES)[number]

const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const furnBox = (f: { k: string; x: number; z: number }): Box => { const d = FURN_BY_ID[f.k]; return { x: f.x, y: 0.3, z: f.z, hx: d.hx, hy: 0.3, hz: d.hz }; };
/** What stands on the floor of a room (or a whole site) and is in the way. */
export const solidFurn = (s: SimState, where: (r: RoomId) => boolean): Furn[] => Object.values(s.furn ?? {}).filter((f) => { const d = FURN_BY_ID[f.k]; return !!d && !d.wall && !d.flat && where(f.room); });

const hit = (a: Box, b: Box, gap = 0) => Math.abs(a.x - b.x) < a.hx + b.hx + gap - 1e-6 && Math.abs(a.z - b.z) < a.hz + b.hz + gap - 1e-6;
const B = (x: number, z: number, hx: number, hz: number): Box => ({ x, y: 0, z, hx, hy: 0, hz });
/** The aisle in front of a rack: as deep as one needs to stand there and pull a server out. */
const AISLE = 0.8;

/** What already stands in a room, and what has to stay free: rack places with their aisles, doors, the ramp. */
function taken(s: SimState, r: RoomDef): { solid: Box[]; free: Box[]; points: [number, number][][] } {
  const solid: Box[] = [], free: Box[] = [], points: [number, number][][] = [], around = (b: Box) => points.push([[b.x, b.z + b.hz + 0.35], [b.x, b.z - b.hz - 0.35], [b.x + b.hx + 0.35, b.z], [b.x - b.hx - 0.35, b.z]]);
  const thing = (b: Box) => { solid.push(b); around(b); };
  for (const sl of r.slots) {
    const dir = sl.dir === 0 ? 1 : -1;
    solid.push(B(sl.x, sl.z, RACK.w / 2, RACK.d / 2)); free.push(B(sl.x, sl.z + dir * (RACK.d / 2 + AISLE / 2), RACK.w / 2, AISLE / 2)); points.push([[sl.x, sl.z + dir * (RACK.d / 2 + 0.42)]]);
  }
  for (const c of r.coolers) if (c.y - c.hy < 0.5) thing(c); else around(c);
  const site = SITES[r.site], inside = (b: Box) => b.x >= r.x0 - 0.3 && b.x <= r.x1 + 0.3 && b.z >= r.z0 - 0.3 && b.z <= r.z1 + 0.3;
  for (const b of [site.ups, site.dock]) if (inside(b)) thing(b);
  for (const b of site.bays) if (inside(B(b.x, b.z, 0, 0))) free.push(B(b.x, b.z, 0.3, 0.3));
  if (site.shelf && inside(site.shelf)) thing({ ...site.shelf, z: r.z0 + 0.3, hz: 0.45 });
  if (site.fiber && inside(site.fiber)) { const f = site.fiber; free.push(B(f.x, f.z + 0.4, 0.4, 0.5)); points.push([[f.x, f.z + 0.7], [f.x, f.z - 0.7]]); }
  if (inside(site.exit)) { const e = site.exit; free.push(B(e.x, e.z, e.hx + 0.9, e.hz)); points.push([[e.x + 0.7, e.z], [e.x - 0.7, e.z], [e.x, e.z + 0.7], [e.x, e.z - 0.7]]); }
  if (inside(B(site.arrive.x, site.arrive.z, 0, 0))) free.push(B(site.arrive.x, site.arrive.z, 0.45, 0.45));
  if (r.id === 'closet') {
    thing(FIX.bench); thing({ ...FIX.terminal, z: 0.25, hz: 0.3 }); free.push(B(FIX.router.x, FIX.router.z - 0.4, 0.45, 0.45)); points.push([[FIX.router.x, FIX.router.z - 0.6]]);
    for (const p of FIX.rampSpots) free.push(B(p.x, p.z, 0.45, 0.45)); points.push([[2.6, 3.5]]); free.push(B(FIX.bench.x, FIX.bench.z + 0.85, 1.2, 0.4), B(FIX.spawn.x, FIX.spawn.z, 0.4, 0.4));
  }
  if (r.office) { for (const d of OFFICE.desks) { thing(d); free.push(B(d.x, d.z - 0.8, 0.5, 0.42), B(d.x, d.z + 0.75, 0.5, 0.37)); } for (const b of [OFFICE.coffee, OFFICE.sofa, OFFICE.plant]) thing(b); }
  if (r.site === 'schiff') thing(HELM);
  // Doors, also those to rooms that are still for sale: one steps through them one day.
  for (const d of DOORS) if (d.a === r.id || d.b === r.id) {
    const mid = (d.from + d.to) / 2, half = (d.to - d.from) / 2;
    free.push(d.axis === 'x' ? B(d.at, mid, 0.95, half) : B(mid, d.at, half, 0.95));
    points.push(d.axis === 'x' ? [[d.at + 0.5, mid], [d.at - 0.5, mid]] : [[mid, d.at + 0.5], [mid, d.at - 0.5]]);
  }
  return { solid, free, points };
}

const CELL = 0.25, BODY = 0.24;
/** Which of the points in a room can still be reached from the first one, with these things on the floor. */
function reached(r: RoomDef, solid: Box[], points: [number, number][][]): boolean[] {
  const nx = Math.ceil((r.x1 - r.x0) / CELL), nz = Math.ceil((r.z1 - r.z0) / CELL), free = new Uint8Array(nx * nz).fill(1), seen = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = r.x0 + (i + 0.5) * CELL, z = r.z0 + (j + 0.5) * CELL;
    if (x < r.x0 + BODY || x > r.x1 - BODY || z < r.z0 + BODY || z > r.z1 - BODY || solid.some((b) => Math.abs(x - b.x) < b.hx + BODY && Math.abs(z - b.z) < b.hz + BODY)) free[j * nx + i] = 0;
  }
  const near = (x: number, z: number): number => {
    let best = -1, bd = 0.6;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const i = Math.floor((x - r.x0) / CELL) + di, j = Math.floor((z - r.z0) / CELL) + dj; if (i < 0 || j < 0 || i >= nx || j >= nz || !free[j * nx + i]) continue;
      const d = Math.hypot(r.x0 + (i + 0.5) * CELL - x, r.z0 + (j + 0.5) * CELL - z); if (d < bd) { bd = d; best = j * nx + i; }
    }
    return best;
  };
  const cells = points.map((l) => l.map(([x, z]) => near(x, z)).filter((c) => c >= 0)), start = cells.find((l) => l.length)?.[0];
  if (start === undefined) return points.map(() => false);
  const stack = [start]; seen[start] = 1;
  while (stack.length) {
    const c = stack.pop()!, i = c % nx, j = (c - i) / nx;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { if (a < 0 || b < 0 || a >= nx || b >= nz) continue; const n = b * nx + a; if (free[n] && !seen[n]) { seen[n] = 1; stack.push(n); } }
  }
  return cells.map((l) => l.some((c) => seen[c]));
}

/** Is there no owned room right behind the north wall here? Only a tall wall can carry something. */
export const tallWall = (s: SimState, r: RoomDef, x: number) => !ROOMS.some((o) => o.z1 === r.z0 && o.x0 <= x && o.x1 >= x && s.rooms[o.id]?.owned);

/** Where a thing really ends up: on a grid of an eighth of a metre inside the room, or on the wall. */
export function furnSpot(k: string, x: number, z: number): { room: RoomDef; x: number; z: number } | null {
  const d = FURN_BY_ID[k], r = roomAt(x, z);
  if (!d || !r) return null;
  const snap = (v: number, lo: number, hi: number) => r3(Math.max(lo, Math.min(hi, Math.round(v * 8) / 8)));
  return d.wall ? { room: r, x: snap(x, r.x0 + d.hx + 0.12, r.x1 - d.hx - 0.12), z: r.z0 } : { room: r, x: snap(x, r.x0 + d.hx + 0.12, r.x1 - d.hx - 0.12), z: snap(z, r.z0 + d.hz + (d.flat ? 0.4 : 0.42), r.z1 - d.hz - 0.12) };
}

/** Why something cannot stand here (the key of a text), or null when it can. `skip`: the thing that is being moved. */
export function furnBad(s: SimState, k: string, x: number, z: number, skip?: string): string | null {
  const d = FURN_BY_ID[k], at = furnSpot(k, x, z);
  if (!d || !at) return 'fu_room';
  const r = at.room, others = Object.values(s.furn).filter((f) => f.room === r.id && f.id !== skip);
  if (!s.rooms[r.id]?.owned) return 'fu_room';
  if (others.length >= FURN_ROOM || (!skip && Object.keys(s.furn).length >= FURN_MAX)) return 'fu_full';
  const me = furnBox({ k, x: at.x, z: at.z });
  if (d.wall) {
    if (!tallWall(s, r, at.x - d.hx) || !tallWall(s, r, at.x + d.hx)) return 'fu_low';
    const span = (a: number, b: number) => at.x + d.hx > a && at.x - d.hx < b;
    if (DOORS.some((q) => q.axis === 'z' && q.at === r.z0 && (q.a === r.id || q.b === r.id) && span(q.from - 0.1, q.to + 0.1))) return 'fu_door';
    if (others.some((f) => FURN_BY_ID[f.k]?.wall && Math.abs(f.x - at.x) < FURN_BY_ID[f.k].hx + d.hx + 0.02)) return 'fu_taken';
    const fixed = [...r.coolers.filter((c) => c.z < r.z0 + 0.8), ...(r.id === 'closet' ? [FIX.bench, { ...FIX.terminal, hx: 0.45 }] : []), ...(SITES[r.site].shelf && r.z0 === roomOfSite(r.site)?.z0 ? [SITES[r.site].shelf!, { ...SITES[r.site].fiber!, hx: 0.45 }] : [])];
    return fixed.some((b) => span(b.x - b.hx, b.x + b.hx)) ? 'fu_taken' : null;
  }
  if (d.flat) return others.some((f) => FURN_BY_ID[f.k]?.flat && hit(furnBox(f), me)) ? 'fu_taken' : taken(s, r).solid.some((b) => hit(b, me, -0.2)) ? 'fu_taken' : null;
  // A find lies there: it wants to be picked up first.
  if (s.finds?.cur && hit(B(s.finds.cur.x, s.finds.cur.z, 0.2, 0.2), me)) return 'fu_find';
  const t = taken(s, r), mine = others.filter((f) => !FURN_BY_ID[f.k]?.flat && !FURN_BY_ID[f.k]?.wall).map(furnBox);
  if (t.solid.some((b) => hit(b, me)) || mine.some((b) => hit(b, me))) return 'fu_taken';
  if (t.free.some((b) => hit(b, me))) return 'fu_free';
  if (Object.values(s.players).some((p) => p.on && hit(B(p.x, p.z, 0.2, 0.2), me))) return 'fu_person';
  if ([...Object.values(s.servers), ...Object.values(s.items)].some((v) => v.loc.t === 'floor' && hit(B(v.loc.x, v.loc.z, 0.28, 0.28), me))) return 'fu_taken';
  // Nothing that could be reached before may be cut off.
  const before = reached(r, [...t.solid, ...mine], t.points), after = reached(r, [...t.solid, ...mine, me], t.points);
  return before.some((v, i) => v && !after[i]) ? 'fu_way' : null;
}
const roomOfSite = (site: string) => ROOMS.find((r) => r.site === site);

/** The cosiness of a room in points: every kind counts once in full, a second piece half, more of the same nothing. */
export function cosyPoints(s: SimState, room: string): number {
  const n: Record<string, number> = {}; let sum = 0;
  for (const f of Object.values(s.furn ?? {})) if (f.room === room) { const c = (n[f.k] = (n[f.k] ?? 0) + 1), d = FURN_BY_ID[f.k]; if (d && c <= 2) sum += c === 1 ? d.cosy : d.cosy / 2; }
  return sum;
}
export const cosyHearts = (points: number) => COSY_HEARTS.filter((n) => points >= n).length;
export const roomHearts = (s: SimState, room: string) => cosyHearts(cosyPoints(s, room));
export const allHearts = (s: SimState) => { const rooms = new Set(Object.values(s.furn ?? {}).map((f) => f.room)); let n = 0; for (const r of rooms) n += roomHearts(s, r); return n; };
/** What the cosiness of the office does for the mood of the people in it. */
export const cosyMood = (s: SimState) => COSY_MOOD * roomHearts(s, 'office');
