// Ways for the robots: a grid over the floor plan of one site, the shortest way on it (A*), straightened where the
// floor is free. Walls, racks and furniture block the way; players and loose things on the floor do not.
import { furnBox, solidFurn } from './furn';
import type { SimState, SiteId } from './types';
import { DOORS, FIX, FIX2, OFFICE, RACK, ROOM, ROOMS, SITES, rackDef, type Box } from './world';

const CELL = 0.25;
/** Half the width of a robot plus a little air. */
const R = 0.22;

interface Grid { x0: number; z0: number; nx: number; nz: number; free: Uint8Array }

const cache = new Map<string, Grid>();

/** Everything that stands on the floor of a site. */
function obstacles(s: SimState, site: SiteId): Box[] {
  const out: Box[] = [];
  for (const id of Object.keys(s.racks)) {
    const d = rackDef(id);
    if (d && ROOM[d.room]?.site === site) out.push({ x: d.x, y: 1, z: d.z, hx: RACK.w / 2, hy: 1, hz: RACK.d / 2 });
  }
  for (const id of Object.keys(s.qpus ?? {})) {
    const d = rackDef(id);
    if (d && ROOM[d.room]?.site === site) out.push({ x: d.x, y: 1, z: d.z, hx: RACK.w / 2, hy: 1, hz: RACK.d / 2 });
  }
  for (const r of ROOMS) if (r.site === site && s.rooms[r.id]?.owned) for (const c of r.coolers) if (c.y - c.hy < 0.5) out.push(c);
  const def = SITES[site];
  out.push(def.dock);
  if (s.power?.[site]?.ups > 0) out.push(def.ups);
  if (site === 'hq') out.push(FIX.bench, { ...FIX.terminal, hz: 0.3 });
  if (site === 'hq' && s.rooms.office?.owned) out.push(...OFFICE.desks, OFFICE.coffee, OFFICE.sofa, OFFICE.plant);
  else if (SITES[site].shelf) out.push(SITES[site].shelf!);
  for (const f of solidFurn(s, (r) => ROOM[r]?.site === site)) out.push(furnBox(f));
  return out;
}

function grid(s: SimState, site: SiteId): Grid | null {
  const rooms = ROOMS.filter((r) => r.site === site && s.rooms[r.id]?.owned);
  if (!rooms.length) return null;
  const obs = obstacles(s, site);
  const key = site + '|' + rooms.map((r) => r.id).join(',') + '|' + obs.map((b) => b.x + ',' + b.z).join(';');
  const hit = cache.get(key);
  if (hit) return hit;
  const x0 = Math.min(...rooms.map((r) => r.x0)), z0 = Math.min(...rooms.map((r) => r.z0));
  const nx = Math.ceil((Math.max(...rooms.map((r) => r.x1)) - x0) / CELL), nz = Math.ceil((Math.max(...rooms.map((r) => r.z1)) - z0) / CELL);
  const owned = new Set(rooms.map((r) => r.id));
  const doors = DOORS.filter((d) => owned.has(d.a) && owned.has(d.b));
  const free = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
    let ok = rooms.some((r) => x >= r.x0 + R && x <= r.x1 - R && z >= r.z0 + R && z <= r.z1 - R);
    if (!ok) ok = doors.some((d) => (d.axis === 'x' ? Math.abs(x - d.at) <= R + CELL && z >= d.from + R && z <= d.to - R : Math.abs(z - d.at) <= R + CELL && x >= d.from + R && x <= d.to - R));
    if (ok) ok = !obs.some((b) => Math.abs(x - b.x) < b.hx + R && Math.abs(z - b.z) < b.hz + R);
    free[j * nx + i] = ok ? 1 : 0;
  }
  const g = { x0, z0, nx, nz, free };
  if (cache.size > 16) cache.clear();
  cache.set(key, g);
  return g;
}

const cellOf = (g: Grid, x: number, z: number) => {
  const i = Math.floor((x - g.x0) / CELL), j = Math.floor((z - g.z0) / CELL);
  return i < 0 || j < 0 || i >= g.nx || j >= g.nz ? -1 : j * g.nx + i;
};
const isFree = (g: Grid, c: number) => c >= 0 && g.free[c] === 1;

/** The free cell nearest to a point, within a metre. */
function nearestFree(g: Grid, x: number, z: number): number {
  const c = cellOf(g, x, z);
  if (isFree(g, c)) return c;
  let best = -1, bd = 1e9;
  const ci = Math.floor((x - g.x0) / CELL), cj = Math.floor((z - g.z0) / CELL);
  for (let dj = -4; dj <= 4; dj++) for (let di = -4; di <= 4; di++) {
    const i = ci + di, j = cj + dj;
    if (i < 0 || j < 0 || i >= g.nx || j >= g.nz || !g.free[j * g.nx + i]) continue;
    const d = di * di + dj * dj;
    if (d < bd) { bd = d; best = j * g.nx + i; }
  }
  return best;
}

const centre = (g: Grid, c: number): [number, number] => [g.x0 + ((c % g.nx) + 0.5) * CELL, g.z0 + (Math.floor(c / g.nx) + 0.5) * CELL];

/** True when the straight line between two points stays on free floor. */
function clear(g: Grid, ax: number, az: number, bx: number, bz: number): boolean {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 3));
  for (let k = 0; k <= n; k++) if (!isFree(g, cellOf(g, ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n))) return false;
  return true;
}

/** The way from one point to another on a site as flattened x, z pairs (the start left out), or null if there is none. */
export function findPath(s: SimState, site: SiteId, fx: number, fz: number, tx: number, tz: number): number[] | null {
  const g = grid(s, site);
  if (!g) return null;
  const a = nearestFree(g, fx, fz), b = nearestFree(g, tx, tz);
  if (a < 0 || b < 0) return null;
  const n = g.nx * g.nz;
  const cost = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  const bi = b % g.nx, bj = Math.floor(b / g.nx);
  const h = (c: number) => { const dx = Math.abs((c % g.nx) - bi), dz = Math.abs(Math.floor(c / g.nx) - bj); return dx + dz + (Math.SQRT2 - 2) * Math.min(dx, dz); };
  // A small binary heap of [f, cell].
  const heap: [number, number][] = [];
  const push = (f: number, c: number) => {
    heap.push([f, c]);
    for (let i = heap.length - 1; i > 0;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
  };
  const pop = (): number => {
    const top = heap[0][1], last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
      }
    }
    return top;
  };
  cost[a] = 0;
  push(h(a), a);
  while (heap.length) {
    const c = pop();
    if (done[c]) continue;
    done[c] = 1;
    if (c === b) break;
    const ci = c % g.nx, cj = Math.floor(c / g.nx);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) continue;
      const nb = j * g.nx + i;
      if (!g.free[nb] || done[nb]) continue;
      // No cutting corners: both cells beside a diagonal step must be free too.
      if (di && dj && (!g.free[cj * g.nx + i] || !g.free[j * g.nx + ci])) continue;
      const nc = cost[c] + (di && dj ? Math.SQRT2 : 1);
      if (nc < cost[nb]) { cost[nb] = nc; from[nb] = c; push(nc + h(nb), nb); }
    }
  }
  if (!done[b]) return null;
  const cells: number[] = [];
  for (let c = b; c !== -1; c = from[c]) cells.push(c);
  cells.reverse();
  // Straighten: from each kept point, go on to the farthest point that is still in plain view.
  const pts = cells.map((c) => centre(g, c));
  if (isFree(g, cellOf(g, tx, tz))) pts[pts.length - 1] = [tx, tz];
  const out: number[] = [];
  let cur: [number, number] = [fx, fz];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    while (j > i + 1 && !clear(g, cur[0], cur[1], pts[j][0], pts[j][1])) j--;
    cur = pts[j];
    out.push(Math.round(cur[0] * 100) / 100, Math.round(cur[1] * 100) / 100);
    i = j;
  }
  if (!out.length) { const last = pts[pts.length - 1]; out.push(Math.round(last[0] * 100) / 100, Math.round(last[1] * 100) / 100); }
  return out;
}

/** Where a robot stands to work on a device in a rack: in the aisle in front of it. */
export function workSpot(rack: string): { x: number; z: number } | null {
  const d = rackDef(rack);
  if (!d) return null;
  return { x: d.x, z: d.z + (d.dir === 0 ? 1 : -1) * (RACK.d / 2 + 0.42) };
}
