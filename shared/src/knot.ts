// The cable-tangle championship: plugs joined by cables lie in a heap; one moves the plugs until no cable crosses
// another. Every tangle is made from a tidy plan, so there is always a way out. Some plugs are screwed down, and those
// stay where they are in the plan. Pure rules in a room of 320 by 176; the client paints it.

export const KNOT_W = 320, KNOT_H = 176;
/** Room at the edge, how near a cable may come to a foreign plug, and how much room the plans leave there. */
const EDGE = 16, NEAR = 5, ROOM = 10;
export interface KnotSpot { x: number; y: number }
export interface Tangle { id: string; n: number; /** The tidy plan, and where the plugs lie at first. */ plan: KnotSpot[]; start: KnotSpot[]; cables: [number, number][]; fixed: boolean[]; /** Moves for three and for two stars. */ par: [number, number] }

/** Plugs and screwed ones of the 24 fixed tangles. */
export const KNOTS: [n: number, fixed: number][] = [[6, 0], [7, 0], [8, 0], [9, 0], [9, 1], [10, 1], [11, 0], [12, 2], [13, 1], [14, 0], [14, 3], [15, 2], [16, 0], [17, 3], [18, 2], [19, 0], [19, 4], [20, 3], [21, 2], [22, 0], [22, 5], [24, 3], [26, 2], [28, 4]];

function dice(seed: number) { let x = (Math.imul(seed | 0, 2654435761) ^ 0x2f6e2b1) || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }
const cross = (o: KnotSpot, a: KnotSpot, b: KnotSpot) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
/** How far a point is from a stretch between two others. */
export function gap(p: KnotSpot, a: KnotSpot, b: KnotSpot): number { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0; return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy); }
const meets = (a: KnotSpot, b: KnotSpot, c: KnotSpot, d: KnotSpot) => { const p = cross(a, b, c), q = cross(a, b, d), r = cross(c, d, a), s = cross(c, d, b); return ((p > 0 && q < 0) || (p < 0 && q > 0)) && ((r > 0 && s < 0) || (r < 0 && s > 0)); };
/** Which cables are not free: they cross another one, or lie on a plug that is not theirs. */
export function tangled(at: KnotSpot[], cables: [number, number][], near = NEAR): { bad: boolean[]; n: number; spots: KnotSpot[] } {
  const bad = cables.map(() => false), spots: KnotSpot[] = []; let n = 0;
  for (let i = 0; i < cables.length; i++) {
    const [a, b] = cables[i], A = at[a], B = at[b];
    for (let j = i + 1; j < cables.length; j++) { const [c, d] = cables[j]; if (a === c || a === d || b === c || b === d) continue; const C2 = at[c], D = at[d]; if (!meets(A, B, C2, D)) continue; bad[i] = bad[j] = true; n++; const k = cross(C2, D, A) / (cross(C2, D, A) - cross(C2, D, B)); spots.push({ x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k }); }
    for (let p = 0; p < at.length; p++) if (p !== a && p !== b && gap(at[p], A, B) < near) { bad[i] = true; n++; spots.push(at[p]); }
  }
  return { bad, n, spots };
}
export const untangled = (at: KnotSpot[], cables: [number, number][]) => tangled(at, cables).n === 0;
export const inBoard = (p: KnotSpot): KnotSpot => ({ x: Math.max(EDGE, Math.min(KNOT_W - EDGE, Math.round(p.x))), y: Math.max(EDGE, Math.min(KNOT_H - EDGE, Math.round(p.y))) });

/** A tangle of n plugs: points in free places, cables between neighbours that cross nothing, then all of it shuffled into a ring. */
export function makeKnot(seed: number, n: number, screws: number, id = 'k' + seed): Tangle {
  for (let round = 0; ; round++) {
    const r = dice(seed * 131 + round * 7717), plan: KnotSpot[] = [], apart = Math.max(26, 62 - n * 1.25);
    for (let i = 0; i < 4000 && plan.length < n; i++) { const p = { x: Math.round(EDGE + 4 + r() * (KNOT_W - 2 * EDGE - 8)), y: Math.round(EDGE + 4 + r() * (KNOT_H - 2 * EDGE - 8)) }; if (plan.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= apart * (i > 2500 ? 0.8 : 1))) plan.push(p); }
    if (plan.length < n) continue;
    const cables: [number, number][] = [], deg = plan.map(() => 0), pairs = plan.flatMap((_, i) => plan.slice(i + 1).map((__, k) => [i, i + 1 + k] as [number, number])).map((c) => ({ c, d: Math.hypot(plan[c[0]].x - plan[c[1]].x, plan[c[0]].y - plan[c[1]].y) * (0.85 + r() * 0.4) })).sort((a, b) => a.d - b.d), want = Math.round(n * 1.55);
    const free = ([a, b]: [number, number]) => deg[a] < 5 && deg[b] < 5 && !cables.some(([c, d]) => c !== a && c !== b && d !== a && d !== b && meets(plan[a], plan[b], plan[c], plan[d])) && plan.every((p, i) => i === a || i === b || gap(p, plan[a], plan[b]) >= ROOM);
    const add = (c: [number, number]) => { cables.push(c); deg[c[0]]++; deg[c[1]]++; };
    // First one net that holds everything together, then more cables until it is dense enough.
    const net = plan.map((_, i) => i), root = (i: number): number => (net[i] === i ? i : (net[i] = root(net[i])));
    for (const { c } of pairs) if (root(c[0]) !== root(c[1]) && free(c)) { net[root(c[0])] = root(c[1]); add(c); } if (new Set(net.map((_, i) => root(i))).size > 1) continue;
    for (const { c } of pairs) { if (cables.length >= want) break; if (!cables.some(([a, b]) => a === c[0] && b === c[1]) && free(c)) add(c); }
    if (cables.length < n + 1 || tangled(plan, cables, ROOM - 1).n) continue;
    const order = plan.map((_, i) => i).sort((a, b) => deg[b] - deg[a]), fixed = plan.map(() => false); for (let i = 0, k = 0; k < screws && i < n; i++) { const c = order[(i * 2 + Math.floor(r() * 2)) % n]; if (!fixed[c]) { fixed[c] = true; k++; } }
    // The heap: a ring in the worst of a few random orders, so that nothing is solved by luck.
    let start = plan, worst = -1;
    for (let t = 0; t < 14; t++) { const loose = plan.map((_, i) => i).filter((i) => !fixed[i]); for (let i = loose.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [loose[i], loose[k]] = [loose[k], loose[i]]; } const s = plan.map((p) => ({ ...p })), turn = r() * 6.28; loose.forEach((q, i) => { const a = turn + (i / loose.length) * Math.PI * 2; s[q] = inBoard({ x: KNOT_W / 2 + Math.cos(a) * 128, y: KNOT_H / 2 + Math.sin(a) * 66 }); }); const m = tangled(s, cables).n; if (m > worst && plan.every((_, i) => !fixed[i] || s.every((q, k) => k === i || Math.hypot(q.x - s[i].x, q.y - s[i].y) >= 15))) { worst = m; start = s; } }
    if (worst < Math.max(3, n * 0.5)) continue; const loose = n - fixed.filter(Boolean).length; return { id, n, plan, start, cables, fixed, par: [Math.round(loose * 1.15 + 1), Math.round(loose * 1.9 + 3)] };
  }
}
export const fixedKnot = (level: number): Tangle => { const [n, f] = KNOTS[level - 1]; return makeKnot(4000 + level * 17, n, f, 'l' + level); };
/** The tangle of the day: the same for everybody, larger towards the weekend. */
export function dayKnot(date: string): Tangle { let x = 2166136261; for (const c of 'dcs-knot-' + date) x = Math.imul(x ^ c.charCodeAt(0), 16777619); const d = new Date(date + 'T00:00:00Z').getUTCDay(); return makeKnot((x >>> 0) % 900_000, [14, 12, 13, 15, 16, 18, 20][d], [0, 1, 2, 0, 3, 2, 4][d], 'd' + date); }

/** One game: what is where, how many moves it took, and how many plugs were shown their place. */
export class KnotGame {
  at: KnotSpot[]; moves = 0; tips = 0; shown: boolean[]; state: ReturnType<typeof tangled>; private last = -1;
  constructor(readonly k: Tangle) { this.at = k.start.map((p) => ({ ...p })); this.shown = k.start.map(() => false); this.state = tangled(this.at, k.cables); }
  get done() { return this.state.n === 0; }
  canMove(i: number) { return !this.k.fixed[i] && !this.shown[i] && !this.done; }
  /** The plug at a place, the nearest first. */
  find(p: KnotSpot, reach = 15): number { let best = -1, d = reach; this.at.forEach((q, i) => { const e = Math.hypot(q.x - p.x, q.y - p.y) - (this.canMove(i) ? 2 : 0); if (e < d) { d = e; best = i; } }); return best; }
  drag(i: number, p: KnotSpot) { if (!this.canMove(i)) return; this.at[i] = inBoard(p); this.state = tangled(this.at, this.k.cables); }
  /** The plug has been let go: pushing the same one about again counts only once. */
  drop(i: number, from: KnotSpot) { if (Math.hypot(this.at[i].x - from.x, this.at[i].y - from.y) < 3) return; if (i !== this.last) this.moves++; this.last = i; }
  /** Puts one plug where it belongs in the plan and screws it down: after enough of them every tangle is solved. */
  tip(): number { const w = this.k.cables.flatMap((c, i) => (this.state.bad[i] ? c : [])).filter((i) => this.canMove(i)), all = this.at.map((_, i) => i).filter((i) => this.canMove(i)), l = w.length ? w : all; if (!l.length || this.done) return -1; const n = (i: number) => w.filter((x) => x === i).length, i = [...new Set(l)].sort((a, b) => n(b) - n(a) || a - b)[0]; this.at[i] = { ...this.k.plan[i] }; this.shown[i] = true; this.tips++; this.moves += 2; this.last = -1; this.state = tangled(this.at, this.k.cables); return i; }
  stars() { return !this.done ? 0 : this.moves <= this.k.par[0] && !this.tips ? 3 : this.moves <= this.k.par[1] ? 2 : 1; }
}
