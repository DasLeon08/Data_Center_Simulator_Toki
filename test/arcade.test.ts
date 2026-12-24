// The games in the arcade machine: rules that hold, rounds that end, points a person can reach, and lists that remember.
import { describe, expect, it } from 'vitest';
import { ARCADE_GAMES } from '@dcs/shared';
import { AW, ARCADE, CELLS_X, CELLS_Y, CableGame, GOLD, StackGame, WallGame, newArcade, type ArcadeId } from '../client/src/arcade/games';
import { de } from '../client/src/lang/de';
import { en } from '../client/src/lang/en';

const play = (id: ArcadeId, seed: number, every: number, max = 400) => { const g = newArcade(id, seed); let w = 0; while (!g.over && g.t < max) { g.step(1 / 60); if ((w += 1 / 60) >= every) { w = 0; g.auto(); } } return g; };
const med = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1];

describe('the arcade machine', () => {
  it('the same three games on both sides, explained in both languages', () => {
    expect([...ARCADE_GAMES]).toEqual(ARCADE); for (const d of [de, en] as Record<string, string>[]) for (const g of ARCADE) for (const k of ['ar.', 'ar.d.', 'ar.k.', 'ar.t.']) expect(d[k + g], k + g).toBeTruthy();
  });

  it('careful play scores, and mastering is possible but not a gift', () => {
    for (const id of ARCADE) { const s = Array.from({ length: 11 }, (_, i) => play(id, i * 77 + 1, 0.08).score), idle = newArcade(id, 3); for (let i = 0; i < 1200; i++) idle.step(1 / 60); expect(idle.score, id).toBeLessThan(40); expect(Math.max(...s), id).toBeGreaterThan(GOLD[id]); expect(med(s), id).toBeGreaterThan(GOLD[id] / 4); }
  }, 30000);

  it('cable: grows, wraps round the edges, may not cross itself, and a switch halves it', () => {
    const g = new CableGame(5); const n = g.body.length; g.food = { x: 7, y: 6 }; for (let i = 0; i < 60; i++) g.step(1 / 60); expect(g.eaten).toBe(1); expect(g.score).toBeGreaterThanOrEqual(12); expect(g.body.length).toBeGreaterThan(n);
    const w = new CableGame(6); w.food = { x: 0, y: 0 }; for (let i = 0; i < 60 * 4; i++) w.step(1 / 60); expect(w.over).toBe(false); expect(w.body.every((p) => p.x >= 0 && p.x < CELLS_X && p.y >= 0 && p.y < CELLS_Y)).toBe(true);
    w.dir('left', true); expect(w.way).toBe('right'); const x = new CableGame(7); x.body = Array.from({ length: 12 }, (_, i) => ({ x: 12 - i, y: 6 })); x.food = { x: 0, y: 0 }; x.hub = { x: 13, y: 6, left: 9 }; for (let i = 0; i < 30; i++) x.step(1 / 60); expect(x.score).toBe(50); expect(x.body).toHaveLength(6);
    const c = new CableGame(8); c.body = Array.from({ length: 10 }, (_, i) => ({ x: 12 - i, y: 6 })); c.food = { x: 0, y: 0 }; for (const d of ['down', 'left'] as const) { c.dir(d, true); for (let i = 0; i < 12; i++) c.step(1 / 60); } c.dir('up', true); for (let i = 0; i < 30; i++) c.step(1 / 60); expect(c.over).toBe(true);
  });

  it('firewall: three lives, viruses that need one or two hits, patches, and the next wall after the last virus', () => {
    const g = new WallGame(4); expect(g.lives).toBe(3); expect(g.left).toBeGreaterThan(30); const start = g.left; for (let i = 0; i < 60 * 25; i++) { g.step(1 / 60); g.auto(); } expect(g.left < start || g.level > 0).toBe(true);
    g.bricks = g.bricks.map((r) => r.map(() => 0)); const s = g.score; g.stuck = false; g.step(1 / 60); expect(g.level).toBeGreaterThan(0); expect(g.score).toBeGreaterThanOrEqual(s + 100); expect(g.left).toBeGreaterThan(20);
    const l = new WallGame(9); for (let k = 0; k < 3; k++) { l.fire(); l.x = 20; l.balls = [{ x: 140, y: 118, vx: 0, vy: 1 }]; for (let i = 0; i < 40; i++) l.step(1 / 60); } expect(l.over).toBe(true);
    const p = new WallGame(2); p.fire(); p.drops = [{ x: p.x, y: 108, k: 1 }]; for (let i = 0; i < 20; i++) p.step(1 / 60); expect(p.balls.length).toBeGreaterThan(1); p.point(1000); for (let i = 0; i < 200; i++) p.step(1 / 60); expect(p.x).toBeLessThanOrEqual(AW - p.w / 2 + 1e-6);
  });

  it('tower: cuts what hangs over, rewards a perfect fit, and ends when nothing holds', () => {
    const g = new StackGame(3); g.x = 60; g.fire(); expect(g.tower.at(-1)).toMatchObject({ x: 60, w: 50 }); expect(g.score).toBe(10); expect(g.chips).toHaveLength(1);
    for (let k = 0; k < 3; k++) { g.x = g.tower.at(-1)!.x; g.fire(); } expect(g.streak).toBe(3); expect(g.w).toBe(54); expect(g.score).toBe(10 + 13 + 16 + 19); g.x = 0; g.tower.at(-1)!.x = 100; g.fire(); expect(g.over).toBe(true); g.fire(); expect(g.tower).toHaveLength(5);
  });
});
