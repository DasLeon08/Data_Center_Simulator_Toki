// The three games in the arcade machine. Each is a small world of 160 by 120 pixels with rules of its own and knows
// nothing of keys or screens: the cabinet (ui/arcade.ts) feeds it directions and a button, and asks it to paint itself.
import { R, frame, text, textW, tiny, type G } from '../pix/draw';

export type ArcadeId = 'cable' | 'wall' | 'stack';
export const AW = 160, AH = 120;
/** Points that count as mastering a game (a badge each, and a star in the list). */
export const GOLD: Record<ArcadeId, number> = { cable: 700, wall: 1500, stack: 400 };
export type Dir = 'up' | 'down' | 'left' | 'right';
/** Things that happened since the cabinet last looked: it plays a sound for each. */
export type Beep = 'eat' | 'good' | 'bump' | 'lose' | 'level';

export abstract class ArcadeGame {
  score = 0; over = false; t = 0; beeps: Beep[] = [];
  protected seed: number;
  constructor(seed: number) { this.seed = (Math.floor(Math.abs(seed)) % 2147483646) + 1; }
  protected rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; }
  step(dt: number) { if (this.over) return; this.t += dt; this.tick(Math.min(dt, 0.05)); }
  protected abstract tick(dt: number): void;
  /** A direction pressed (`on`) or let go, the button, and a finger or the mouse at a place of the screen (0 to 160). */
  dir(_d: Dir, _on: boolean) {}
  fire() {}
  point(_x: number) {}
  abstract paint(g: G, calm: boolean): void;
  /** What a careful player would do now: for the demo picture and the tests. */
  abstract auto(): void;
}

// ------------------------------------------------------------------------------------------------- cable: grow, do not cross

export const CELLS_X = 20, CELLS_Y = 13, CELL = 8, TOP = 12;
const VEC: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
interface P { x: number; y: number }
/** A network cable that grows with every device it reaches. It may leave on one side and come back on the other, but not
 *  cross itself. A switch turns up now and then: whoever gets there in time tidies half of the cable away. */
export class CableGame extends ArcadeGame {
  body: P[] = [{ x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 3, y: 6 }];
  way: Dir = 'right'; grow = 0; food: P; eaten = 0; racks: P[] = [];
  hub: (P & { left: number }) | null = null;
  private turns: Dir[] = [];
  private wait = 0;
  constructor(seed: number) { super(seed); this.food = this.empty(); }
  private at = (l: P[], x: number, y: number) => l.some((p) => p.x === x && p.y === y);
  private empty(): P { for (;;) { const p = { x: Math.floor(this.rnd() * CELLS_X), y: Math.floor(this.rnd() * CELLS_Y) }; if (!this.at(this.body, p.x, p.y) && !this.at(this.racks, p.x, p.y) && !(this.hub && this.hub.x === p.x && this.hub.y === p.y) && !(this.food && this.food.x === p.x && this.food.y === p.y)) return p; } }
  get speed() { return Math.min(12, 6 + this.eaten * 0.16); }
  dir(d: Dir, on: boolean) {
    if (!on) return;
    const last = this.turns.at(-1) ?? this.way, [a, b] = VEC[last], [c, e] = VEC[d];
    // Never straight back into itself; two turns are remembered, so a quick corner works.
    if (a + c === 0 && b + e === 0 || d === last || this.turns.length >= 2) return;
    this.turns.push(d);
  }
  protected tick(dt: number) {
    if (this.hub && (this.hub.left -= dt) <= 0) this.hub = null;
    if ((this.wait += dt) < 1 / this.speed) return;
    this.wait = 0;
    this.way = this.turns.shift() ?? this.way;
    const [dx, dy] = VEC[this.way], h = { x: (this.body[0].x + dx + CELLS_X) % CELLS_X, y: (this.body[0].y + dy + CELLS_Y) % CELLS_Y };
    // The last piece moves away in the same moment, unless the cable grows.
    if (this.at(this.grow ? this.body : this.body.slice(0, -1), h.x, h.y) || this.at(this.racks, h.x, h.y)) { this.over = true; this.beeps.push('lose'); return; }
    this.body.unshift(h);
    if (this.grow) this.grow--; else this.body.pop();
    if (h.x === this.food.x && h.y === this.food.y) {
      this.eaten++; this.grow += 2; this.score += 10 + Math.floor(this.body.length / 2); this.beeps.push('eat'); this.food = this.empty();
      if (this.eaten % 5 === 0) this.hub = { ...this.empty(), left: 9 };
      // Racks stand in the way later on, never right in front of the cable.
      if (this.eaten % 8 === 0 && this.racks.length < 10) for (let i = 0; i < 40; i++) { const p = this.empty(); if (Math.abs(p.x - h.x) + Math.abs(p.y - h.y) > 5) { this.racks.push(p); this.beeps.push('level'); break; } }
    }
    if (this.hub && h.x === this.hub.x && h.y === this.hub.y) { this.score += 50; this.hub = null; this.grow = 0; this.body.length = Math.max(4, Math.ceil(this.body.length / 2)); this.beeps.push('good'); }
  }
  auto() {
    const h = this.body[0], goal = this.hub ?? this.food, free = (x: number, y: number) => { x = (x + CELLS_X) % CELLS_X; y = (y + CELLS_Y) % CELLS_Y; return !this.at(this.body.slice(0, -1), x, y) && !this.at(this.racks, x, y); };
    const wrap = (d: number, n: number) => Math.min(Math.abs(d), n - Math.abs(d)); let best: Dir | null = null, bs = 1e9;
    for (const d of ['up', 'down', 'left', 'right'] as Dir[]) {
      const [dx, dy] = VEC[d], [a, b] = VEC[this.way]; if (dx + a === 0 && dy + b === 0) continue;
      const x = h.x + dx, y = h.y + dy; if (!free(x, y)) continue;
      // Prefers cells with a way on.
      const exits = (Object.values(VEC) as [number, number][]).filter(([p, q]) => free(x + p, y + q)).length, s = wrap(x - goal.x, CELLS_X) + wrap(y - goal.y, CELLS_Y) + (exits < 2 ? 30 : 0);
      if (s < bs) { bs = s; best = d; }
    }
    if (best && !this.turns.length) this.dir(best, true);
  }
  paint(g: G, calm: boolean) {
    R(g, '#0b1410', 0, 0, AW, AH); for (let y = 0; y < CELLS_Y; y++) for (let x = y % 2; x < CELLS_X; x += 2) R(g, '#0f1d17', x * CELL, TOP + y * CELL, CELL, CELL);
    for (const p of this.racks) { const x = p.x * CELL, y = TOP + p.y * CELL; R(g, '#475569', x, y, 8, 8); R(g, '#1e293b', x + 1, y + 1, 6, 6); R(g, '#4ade80', x + 2, y + 2, 2, 1); R(g, '#f59e0b', x + 2, y + 5, 2, 1); }
    const f = this.food; { const x = f.x * CELL, y = TOP + f.y * CELL; R(g, '#cbd5e1', x + 1, y + 1, 6, 6); R(g, '#1d4ed8', x + 2, y + 2, 4, 2); R(g, calm || Math.floor(this.t * 4) % 2 ? '#4ade80' : '#166534', x + 2, y + 5, 2, 1); }
    if (this.hub) { const x = this.hub.x * CELL, y = TOP + this.hub.y * CELL, on = calm || this.hub.left > 3 || Math.floor(this.t * 8) % 2; if (on) { R(g, '#a855f7', x, y + 2, 8, 5); R(g, '#e9d5ff', x, y + 2, 8, 1); for (let i = 0; i < 3; i++) R(g, '#fde047', x + 1 + i * 2, y + 4, 1, 2); } }
    this.body.forEach((p, i) => {
      const x = p.x * CELL, y = TOP + p.y * CELL, c = i ? (i % 4 < 2 ? '#22d3ee' : '#0891b2') : '#fde047';
      R(g, c, x + 2, y + 2, 4, 4);
      // Joined to the piece before it (not across the edge of the picture).
      const q = this.body[i - 1]; if (q && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) === 1) R(g, c, q.x > p.x ? x + 6 : q.x < p.x ? x : x + 2, q.y > p.y ? y + 6 : q.y < p.y ? y : y + 2, q.x === p.x ? 4 : 2, q.y === p.y ? 4 : 2), R(g, i === 1 ? '#fde047' : c, q.x > p.x ? x + 8 : q.x < p.x ? x - 2 : x + 2, q.y > p.y ? y + 8 : q.y < p.y ? y - 2 : y + 2, q.x === p.x ? 4 : 2, q.y === p.y ? 4 : 2);
    });
    { const p = this.body[0], x = p.x * CELL, y = TOP + p.y * CELL; R(g, '#facc15', x + 1, y + 1, 6, 6); R(g, '#1c1917', x + 2, y + 3, 1, 2); R(g, '#1c1917', x + 5, y + 3, 1, 2); }
    bar(g, this.score, this.body.length + (this.grow || 0), '#22d3ee');
  }
}

/** The line at the top of every game: points on the left, something of the game on the right. */
function bar(g: G, score: number, right: number | string, c: string) { R(g, '#05080b', 0, 0, AW, TOP - 1); text(g, String(score), 3, 1, '#f8fafc'); const r = String(right); text(g, r, AW - 3 - textW(r), 1, c); }

// ------------------------------------------------------------------------------------------- wall: a packet against viruses

const PAD_Y = 111, BR_W = 15, BR_H = 7, BR_TOP = 18;
/** Rows of the walls: 1 virus, 2 virus with a shell, 3 with a patch inside, 0 nothing. */
const WALLS = [
  ['1111111111', '1131111311', '1111111111', '0111331110'],
  ['2020202020', '0101010101', '1313131313', '0101010101', '2020202020'],
  ['0012222100', '0112332110', '1111111111', '3011111103', '0001111000'],
  ['2222222222', '2000000002', '2031111302', '2011331102', '2000000002'],
  ['1212121212', '2121212121', '3111111113', '1212121212', '2121212121', '1111331111'],
];
interface Ball { x: number; y: number; vx: number; vy: number }
interface Drop { x: number; y: number; k: 0 | 1 | 2 }
/** The firewall at the bottom, a packet that bounces, viruses in rows. Patches fall out of some: wider, more packets, slower. */
export class WallGame extends ArcadeGame {
  x = AW / 2; w = 28; lives = 3; level = 0; bricks: number[][] = []; balls: Ball[] = []; drops: Drop[] = []; stuck = true;
  private held = { left: false, right: false }; private aim: number | null = null; private wide = 0; private slow = 0; private hits = 0;
  constructor(seed: number) { super(seed); this.fill(); }
  private fill() { this.bricks = WALLS[this.level % WALLS.length].map((r) => [...r].map(Number)); this.drops = []; this.serve(); }
  private serve() { this.balls = [{ x: this.x, y: PAD_Y - 3, vx: 0, vy: 0 }]; this.stuck = true; this.wide = this.slow = 0; }
  get left() { return this.bricks.flat().filter((b) => b > 0).length; }
  get speed() { return Math.min(170, 100 + this.level * 10 + Math.min(40, this.hits * 0.35)) * (this.slow > 0 ? 0.65 : 1); }
  dir(d: Dir, on: boolean) { if (d === 'left' || d === 'right') { this.held[d] = on; if (on) this.aim = null; } else if (d === 'up' && on) this.fire(); }
  point(x: number) { this.aim = x; }
  fire() { if (!this.stuck) return; this.stuck = false; const a = (this.rnd() - 0.5) * 0.9, b = this.balls[0]; b.vx = Math.sin(a); b.vy = -Math.cos(a); this.beeps.push('eat'); }
  protected tick(dt: number) {
    const v = 175 * dt, go = (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
    if (go) this.x += go * v; else if (this.aim !== null) this.x += Math.max(-v * 2, Math.min(v * 2, this.aim - this.x));
    this.wide = Math.max(0, this.wide - dt); this.slow = Math.max(0, this.slow - dt);
    this.w += ((this.wide > 0 ? 42 : 28) - this.w) * Math.min(1, dt * 8);
    this.x = Math.max(this.w / 2, Math.min(AW - this.w / 2, this.x));
    if (this.stuck) { this.balls[0].x = this.x; return; }
    for (const b of this.balls) {
      // In small steps, so that a fast packet never jumps over a virus.
      for (let left = this.speed * dt; left > 0; left -= 2) {
        const s = Math.min(2, left); b.x += b.vx * s; this.hit(b, true); b.y += b.vy * s; this.hit(b, false);
        if (b.x < 2) { b.x = 2; b.vx = Math.abs(b.vx); this.beeps.push('bump'); } else if (b.x > AW - 2) { b.x = AW - 2; b.vx = -Math.abs(b.vx); this.beeps.push('bump'); }
        if (b.y < TOP + 2) { b.y = TOP + 2; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && b.y > PAD_Y - 2 && b.y < PAD_Y + 4 && Math.abs(b.x - this.x) < this.w / 2 + 2) { const a = Math.max(-1.05, Math.min(1.05, ((b.x - this.x) / (this.w / 2)) * 1.05)); b.vx = Math.sin(a); b.vy = -Math.cos(a); b.y = PAD_Y - 2; this.hits++; this.beeps.push('bump'); }
      }
    }
    this.balls = this.balls.filter((b) => b.y < AH + 4);
    if (!this.balls.length) { this.beeps.push('lose'); if (--this.lives <= 0) { this.over = true; return; } this.serve(); this.drops = []; return; }
    for (const d of this.drops) d.y += 38 * dt;
    this.drops = this.drops.filter((d) => {
      if (d.y > AH) return false;
      if (d.y < PAD_Y - 3 || d.y > PAD_Y + 5 || Math.abs(d.x - this.x) > this.w / 2 + 4) return true;
      this.score += 30; this.beeps.push('good');
      if (d.k === 0) this.wide = 14; else if (d.k === 2) this.slow = 10; else for (const b of this.balls.slice(0, 2)) if (this.balls.length < 5) { const a = Math.atan2(b.vx, -b.vy); for (const q of [-0.45, 0.45]) this.balls.push({ x: b.x, y: b.y, vx: Math.sin(a + q), vy: -Math.cos(a + q) }); }
      return false;
    });
    if (!this.left) { this.level++; this.score += 100; this.beeps.push('level'); this.fill(); }
  }
  private hit(b: Ball, side: boolean) {
    const c = Math.floor((b.x - 5) / BR_W), r = Math.floor((b.y - BR_TOP) / BR_H), k = this.bricks[r]?.[c];
    if (!k) return;
    if (side) { b.vx = -b.vx; b.x += b.vx * 2; } else { b.vy = -b.vy; b.y += b.vy * 2; }
    if (k === 2) { this.bricks[r][c] = 1; this.score += 5; this.beeps.push('bump'); return; }
    this.bricks[r][c] = 0; this.score += 10; this.beeps.push('eat');
    if (k === 3) this.drops.push({ x: 5 + (c + 0.5) * BR_W, y: BR_TOP + r * BR_H, k: Math.floor(this.rnd() * 3) as 0 | 1 | 2 });
  }
  auto() {
    if (this.stuck) { this.fire(); return; }
    const b = this.balls.filter((q) => q.vy > 0).sort((p, q) => q.y - p.y)[0] ?? this.balls[0]; if (!b) return;
    // Where the packet will come down, walls included.
    let x = b.x + (b.vy > 0 ? (b.vx / Math.max(0.2, b.vy)) * (PAD_Y - b.y) : 0); while (x < 2 || x > AW - 2) x = x < 2 ? 4 - x : 2 * (AW - 2) - x;
    this.aim = x + Math.sin(this.t * 1.7) * 7;
  }
  paint(g: G, calm: boolean) {
    R(g, '#0d0b1a', 0, 0, AW, AH); for (let y = TOP; y < AH; y += 12) R(g, '#141026', 0, y, AW, 1); for (let x = 0; x < AW; x += 16) R(g, '#141026', x, TOP, 1, AH);
    this.bricks.forEach((row, r) => row.forEach((k, c) => {
      if (!k) return; const x = 5 + c * BR_W, y = BR_TOP + r * BR_H, C = k === 2 ? ['#94a3b8', '#e2e8f0'] : k === 3 ? ['#16a34a', '#86efac'] : [['#dc2626', '#fca5a5'], ['#db2777', '#f9a8d4'], ['#ea580c', '#fdba74']][r % 3];
      R(g, C[0], x + 1, y + 1, BR_W - 2, BR_H - 2); R(g, C[1], x + 1, y + 1, BR_W - 2, 1); R(g, '#0d0b1a', x + 4, y + 3, 2, 2); R(g, '#0d0b1a', x + 9, y + 3, 2, 2);
    }));
    for (const d of this.drops) { R(g, ['#38bdf8', '#facc15', '#c084fc'][d.k], d.x - 4, d.y - 3, 9, 6); tiny(g, 'WMS'[d.k], d.x - 1, d.y - 2, '#0b0f14'); }
    const x = Math.round(this.x - this.w / 2), w = Math.round(this.w); R(g, '#f97316', x, PAD_Y, w, 5); R(g, '#fdba74', x, PAD_Y, w, 1); for (let i = 3; i < w - 2; i += 6) R(g, '#9a3412', x + i, PAD_Y + 1, 1, 4); R(g, '#9a3412', x, PAD_Y + 2, w, 1);
    for (const b of this.balls) { R(g, '#f8fafc', Math.round(b.x) - 2, Math.round(b.y) - 2, 4, 4); R(g, '#38bdf8', Math.round(b.x) - 1, Math.round(b.y) - 1, 2, 2); }
    bar(g, this.score, '♥'.repeat(Math.max(0, this.lives)), '#f43f5e'); if (this.stuck && (calm || Math.floor(this.t * 2) % 2 === 0)) { const s = 'LEVEL ' + (this.level + 1); text(g, s, Math.round((AW - textW(s)) / 2), 78, '#fde047'); }
  }
}

// ------------------------------------------------------------------------------------------------ stack: servers in a tower

const ST_H = 8;
interface Slab { x: number; w: number; c: number }
/** A server slides from side to side; the button drops it. What hangs over is cut off, what fits exactly builds a streak
 *  that makes the tower wider again. */
export class StackGame extends ArcadeGame {
  tower: Slab[] = [{ x: 50, w: 60, c: 0 }]; x = 0; w = 60; way = 1; streak = 0; cam = 0;
  chips: { x: number; y: number; w: number; vy: number; c: number }[] = []; flash = 0; lastFit = 1e9;
  get speed() { return Math.min(150, 52 + this.tower.length * 2.1); }
  /** Every tenth one is a big machine for double points. */
  get big() { return this.tower.length % 10 === 0; }
  dir(d: Dir, on: boolean) { if (on && (d === 'down' || d === 'up')) this.fire(); }
  protected tick(dt: number) {
    this.x += this.way * this.speed * dt * (this.big ? 1.25 : 1);
    if (this.x < 0) { this.x = 0; this.way = 1; } else if (this.x + this.w > AW) { this.x = AW - this.w; this.way = -1; }
    this.cam += (Math.max(0, (this.tower.length - 6) * ST_H) - this.cam) * Math.min(1, dt * 7); this.flash = Math.max(0, this.flash - dt * 3);
    for (const c of this.chips) { c.vy += 260 * dt; c.y += c.vy * dt; } this.chips = this.chips.filter((c) => c.y < AH + 20);
  }
  fire() {
    if (this.over) return;
    const top = this.tower.at(-1)!, a = Math.max(this.x, top.x), b = Math.min(this.x + this.w, top.x + top.w), off = Math.abs(this.x - top.x), y = AH - 8 - this.tower.length * ST_H + this.cam, c = this.tower.length, times = this.big ? 2 : 1;
    if (b - a < 2) { this.chips.push({ x: this.x, y, w: this.w, vy: 0, c }); this.over = true; this.beeps.push('lose'); return; }
    if (off <= 2.5) {
      // A perfect fit: nothing is lost, and from the third in a row on the tower grows wider.
      this.streak++; this.flash = 1; this.score += (10 + Math.min(10, this.streak) * 3) * times; const w = this.streak >= 3 ? Math.min(64, top.w + 4) : top.w, x = Math.max(0, Math.min(AW - w, top.x - (w - top.w) / 2)); this.tower.push({ x, w, c }); this.w = w; this.beeps.push('good');
    } else {
      this.streak = 0; this.score += 10 * times; const x = a, w = b - a; if (this.x < top.x) this.chips.push({ x: this.x, y, w: top.x - this.x, vy: 0, c }); else this.chips.push({ x: b, y, w: this.x + this.w - b, vy: 0, c }); this.tower.push({ x, w, c }); this.w = w; this.beeps.push('eat');
    }
    this.lastFit = off;
    this.way = this.rnd() < 0.5 ? 1 : -1; this.x = this.way > 0 ? 0 : AW - this.w;
  }
  auto() { const top = this.tower.at(-1)!, lead = this.way * this.speed * 0.02; if (Math.abs(this.x + lead - top.x) < 2.2 + ((this.tower.length * 7) % 5)) this.fire(); }
  paint(g: G, calm: boolean) {
    const up = Math.min(1, this.cam / 700); R(g, up > 0.6 ? '#0b1026' : up > 0.3 ? '#152247' : '#1e3a5f', 0, 0, AW, AH); for (let i = 0; i < 26; i++) if (up > 0.25) R(g, '#cbd5e1', (i * 53) % AW, (i * 37 + Math.floor(this.cam / 3)) % AH);
    const ground = AH - 8 + this.cam; if (ground < AH) { R(g, '#334155', 0, ground, AW, 20); R(g, '#475569', 0, ground, AW, 1); }
    const slab = (x: number, y: number, w: number, c: number, big = false) => { x = Math.round(x); y = Math.round(y); w = Math.max(1, Math.round(w)); const C = [['#0ea5e9', '#7dd3fc', '#075985'], ['#22c55e', '#86efac', '#166534'], ['#eab308', '#fde68a', '#854d0e'], ['#f97316', '#fdba74', '#9a3412'], ['#ec4899', '#f9a8d4', '#9d174d'], ['#8b5cf6', '#c4b5fd', '#5b21b6']][Math.floor(c / 4) % 6]; R(g, C[0], x, y, w, ST_H - 1); R(g, C[1], x, y, w, 1); R(g, C[2], x, y + ST_H - 2, w, 1); for (let i = 4; i < w - 8; i += 6) R(g, C[2], x + i, y + 3, 3, 2); if (w > 7) R(g, calm || (Math.floor(this.t * 4) + c) % 3 ? '#4ade80' : '#14532d', x + w - 4, y + 3, 2, 2); if (big) frame(g, x - 1, y - 1, 3, ST_H + 1, '#fde047', '#fde047'); };
    this.tower.forEach((s, i) => { const y = AH - 8 - i * ST_H + this.cam; if (i && y > -10 && y < AH) slab(s.x, y, s.w, s.c, s.c % 10 === 0); else if (!i && y < AH) { R(g, '#64748b', s.x, y, s.w, 8); R(g, '#94a3b8', s.x, y, s.w, 1); } });
    if (this.flash > 0 && !calm) { const s = this.tower.at(-1)!, y = AH - 8 - (this.tower.length - 1) * ST_H + this.cam; g.globalAlpha = this.flash * 0.8; R(g, '#ffffff', s.x - 2, y - 1, s.w + 4, ST_H + 1); g.globalAlpha = 1; }
    for (const c of this.chips) slab(c.x, c.y, c.w, c.c);
    if (!this.over) slab(this.x, AH - 8 - this.tower.length * ST_H + this.cam, this.w, this.tower.length, this.big);
    bar(g, this.score, this.streak > 1 ? 'x' + this.streak : this.tower.length - 1, '#fde047');
  }
}

export const ARCADE: ArcadeId[] = ['cable', 'wall', 'stack'];
export const newArcade = (id: ArcadeId, seed: number): ArcadeGame => (id === 'cable' ? new CableGame(seed) : id === 'wall' ? new WallGame(seed) : new StackGame(seed));
