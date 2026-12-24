// The view of the quiet mode: a slow walk of the camera through one's own rooms, seen through a window with weather on
// it, and a sill with a sleeping cat, a cup of tea and a little clock.
import { ROOMS, type Furn, type SimState, type SiteId } from '@dcs/shared';
import { R, text, textW, tiny, type G } from './draw';
import { wx, wy } from './geo';
import { CAT_COLS, cat, type CatMode } from './life';
import type { Gfx } from './renderer';

export const REST_H = 200, SILL = 30;
export const SCENES = ['rain', 'snow', 'summer', 'fire'] as const;
export type Scene = (typeof SCENES)[number];
const TINT: Record<Scene, string> = { rain: 'rgb(126,146,196)', snow: 'rgb(176,194,232)', summer: 'rgb(255,214,170)', fire: 'rgb(214,150,104)' };

interface Stop { site: SiteId; x: number; y: number }
/** Where there is something to look at: every room with something in it, the fuller the likelier. */
export function stopsOf(s: SimState): Stop[] {
  const n = (id: string) => Object.values(s.racks).filter((r) => r.room === id).length + Object.values(s.furn ?? {}).filter((f: Furn) => f.room === id).length;
  const l = ROOMS.filter((r) => s.rooms[r.id]?.owned && (n(r.id) || r.office || r.id === 'closet')); return l.map((r) => ({ site: r.site, x: wx((r.x0 + r.x1) / 2), y: wy((r.z0 + r.z1) / 2) }));
}

/** The camera: it glides from one stop to the next, and goes through black when that is in another city. */
export class RestCam {
  site: SiteId = 'hq'; x = 0; y = 0; /** 0: one sees everything, 1: black. */ dark = 1;
  private to: Stop | null = null; private wait = 0; private last = -1;
  constructor(private s: SimState, site: SiteId, x: number, y: number, private rnd: () => number = Math.random) { this.site = site; this.x = x; this.y = y; }
  step(dt: number) {
    if (this.to && this.to.site !== this.site) { this.dark = Math.min(1, this.dark + dt / 1.6); if (this.dark >= 1) { this.site = this.to.site; this.x = this.to.x; this.y = this.to.y; this.wait = 9; this.to = null; } return; }
    this.dark = Math.max(0, this.dark - dt / 1.6);
    if (!this.to) { if ((this.wait -= dt) > 0) return; const l = stopsOf(this.s); if (l.length < 2) { this.wait = 20; return; } let i = Math.floor(this.rnd() * l.length); if (i === this.last) i = (i + 1) % l.length; this.last = i; this.to = l[i]; return; }
    const dx = this.to.x - this.x, dy = this.to.y - this.y, d = Math.hypot(dx, dy), v = Math.min(13, 3 + d * 0.12) * dt; if (d <= Math.max(0.3, v)) { this.x = this.to.x; this.y = this.to.y; this.to = null; this.wait = 7 + this.rnd() * 8; } else { this.x += (dx / d) * v; this.y += (dy / d) * v; }
  }
}

interface Drop { x: number; y: number; v: number; n: number; a: number }
/** What is on the glass or in the air: rain that runs down, snow, or fireflies. */
export class Weather {
  drops: Drop[] = []; pile = 0;
  constructor(private W: number, private rnd: () => number = Math.random) {}
  step(sc: Scene, dt: number) {
    const r = this.rnd, H = REST_H - SILL, want = sc === 'rain' ? 70 : sc === 'snow' ? 90 : sc === 'summer' ? 16 : 0;
    while (this.drops.length < want) this.drops.push({ x: r() * this.W, y: sc === 'summer' ? H * (0.3 + r() * 0.6) : r() * H, v: r(), n: r() * 6.28, a: r() }); if (this.drops.length > want) this.drops.length = want;
    this.pile = Math.max(0, Math.min(1, this.pile + (sc === 'snow' ? dt / 240 : -dt / 6)));
    for (const d of this.drops) {
      d.n += dt;
      // Drops wait, then run, and take a little turn on their way.
      if (sc === 'rain') { if (Math.sin(d.n * (0.7 + d.a)) > -0.2) { d.y += (24 + d.v * 95) * dt; d.x += Math.sin(d.n * 3 + d.a * 9) * 5 * dt; } }
      else if (sc === 'snow') { d.y += (9 + d.v * 15) * dt; d.x += Math.sin(d.n * 0.9 + d.a * 6) * 9 * dt; } else { d.x += Math.sin(d.n * 0.5 + d.a * 9) * 11 * dt; d.y += Math.cos(d.n * 0.37 + d.v * 9) * 7 * dt; }
      if (d.y > H + 4) { d.y = -6; d.x = r() * this.W; } if (d.x < -4) d.x = this.W + 2; if (d.x > this.W + 4) d.x = -2; if (sc === 'summer') d.y = Math.max(20, Math.min(H - 6, d.y));
    }
  }
}

export interface RestView { scene: Scene; now: number; calm: boolean; cat: CatMode; hearts: number; clock: string; coat: number; name: string }
/** Paints everything into a canvas of W by 200. */
export function paintRest(g: G, W: number, gfx: Gfx, s: SimState, cam: RestCam, w: Weather, v: RestView) {
  const H = REST_H - SILL, b = gfx.bounds(cam.site), fit = (c: number, n: number, at: number, len: number) => (n >= len ? at + (len - n) / 2 : Math.max(at, Math.min(at + len - n, c - n / 2)));
  const [pic] = gfx.photo(s, cam.site, { x: Math.round(fit(cam.x, W, b.x, b.w)), y: Math.round(fit(cam.y, H, b.y, b.h)), w: W, h: H }, v.now, () => [], false, false); g.drawImage(pic, 0, 0);
  g.globalCompositeOperation = 'multiply'; R(g, TINT[v.scene], 0, 0, W, H); g.globalCompositeOperation = 'source-over';
  if (v.scene === 'fire') { const k = v.calm ? 0.16 : 0.13 + Math.sin(v.now * 7.3) * 0.02 + Math.sin(v.now * 13.1) * 0.02; g.globalCompositeOperation = 'screen'; for (let i = 0; i < 12; i++) R(g, `rgba(255,120,30,${(k * (1 - i / 12)).toFixed(3)})`, 0, H - (i + 1) * 9, W, 9); g.globalCompositeOperation = 'source-over'; }
  if (cam.dark > 0) R(g, `rgba(5,7,12,${cam.dark.toFixed(3)})`, 0, 0, W, H);
  for (const d of w.drops) { const x = Math.round(d.x), y = Math.round(d.y); if (v.scene === 'rain') { const n = 2 + Math.round(d.v * 5); R(g, 'rgba(190,215,255,0.20)', x, y - n * 2, 1, n * 2); R(g, 'rgba(220,235,255,0.62)', x, y, 1, 2); if (d.a > 0.6) { R(g, 'rgba(220,235,255,0.5)', x + 1, y, 1, 2); R(g, 'rgba(255,255,255,0.9)', x, y); } } else if (v.scene === 'snow') { const z = d.v > 0.7 ? 2 : 1; R(g, `rgba(255,255,255,${(0.45 + d.v * 0.5).toFixed(2)})`, x, y, z, z); } else if (v.scene === 'summer') { const on = Math.sin(d.n * 2.2 + d.a * 20); if (on > -0.1) { R(g, `rgba(253,230,110,${(0.25 * on + 0.05).toFixed(2)})`, x - 1, y - 1, 4, 4); R(g, '#fef08a', x, y, 2, 2); } } }
  // The frame of the window, the sill, and snow that gathers on it.
  R(g, '#3b2a1c', 0, 0, W, 4); R(g, '#5a412c', 0, 4, W, 1); for (const x of [0, W - 5]) R(g, '#3b2a1c', x, 0, 5, H); R(g, '#5a412c', 5, 4, 1, H); R(g, '#2c1f14', W - 6, 4, 1, H);
  if (w.pile > 0.02) { const n = Math.round(w.pile * 5); for (let x = 6; x < W - 6; x += 3) R(g, '#e8effa', x, H - n + Math.round(Math.sin(x * 0.21) * 1.2), 3, n + 1); }
  R(g, '#7a5636', 0, H, W, SILL); R(g, '#96704a', 0, H, W, 2); R(g, '#a98159', 0, H, W, 1); R(g, '#5f4129', 0, H + 20, W, SILL - 20); for (let x = 0; x < W; x += 1) if ((x * 7919) % 97 < 3) R(g, '#6b4a2e', x, H + 4 + ((x * 31) % 13), 9, 1);
  // Tea, with steam; the clock; a plant.
  const tx = Math.round(W * 0.2), y = H + 15; R(g, 'rgba(0,0,0,0.25)', tx - 1, y, 17, 2); R(g, '#e2e8f0', tx, y - 11, 13, 12); R(g, '#ffffff', tx, y - 11, 13, 1); R(g, '#b45309', tx + 1, y - 10, 11, 1); R(g, '#94a3b8', tx, y - 1, 13, 2); R(g, '#e2e8f0', tx + 13, y - 8, 3, 1); R(g, '#e2e8f0', tx + 15, y - 7, 1, 4); R(g, '#e2e8f0', tx + 13, y - 3, 3, 1); R(g, '#ef4444', tx + 5, y - 6, 3, 1); R(g, '#ef4444', tx + 4, y - 7, 2, 1); R(g, '#ef4444', tx + 7, y - 7, 2, 1); R(g, '#ef4444', tx + 6, y - 5, 1, 1);
  if (!v.calm) for (let i = 0; i < 3; i++) { const k = (v.now * 0.45 + i / 3) % 1; g.globalAlpha = 0.4 * (1 - k); R(g, '#ffffff', tx + 4 + i * 2 + Math.round(Math.sin(v.now * 1.6 + i * 2 + k * 5) * 2), y - 13 - Math.round(k * 15), 1, 3); } g.globalAlpha = 1;
  const cw = Math.max(34, textW(v.clock) + 10), cx = Math.round(W * 0.2) + 30; R(g, 'rgba(0,0,0,0.25)', cx - 1, y, cw + 3, 2); R(g, '#1f2937', cx, y - 15, cw, 16); R(g, '#374151', cx, y - 15, cw, 1); R(g, '#0b0f14', cx + 2, y - 13, cw - 4, 12); text(g, v.clock, cx + ((cw - textW(v.clock)) >> 1), y - 12, '#fbbf24');
  const px = Math.round(W * 0.2) - 30; R(g, 'rgba(0,0,0,0.25)', px - 1, y, 16, 2); R(g, '#c2410c', px, y - 9, 14, 10); R(g, '#ea580c', px, y - 9, 14, 2); for (const [a, c, n] of [[2, '#16a34a', 13], [5, '#22c55e', 18], [8, '#15803d', 15], [11, '#4ade80', 11]] as const) { R(g, c, px + a, y - 9 - n + (v.calm ? 0 : Math.round(Math.sin(v.now * 0.8 + a))), 2, n); R(g, c, px + a - 2, y - 7 - n, 3, 3); }
  // The cat, three times as large as in the rooms: it is near.
  const kx = Math.round(W * 0.74), z = 3; g.save(); g.translate(kx, H - 8); g.scale(z, z); cat(g, 0, 0, 'left', 0, v.cat, CAT_COLS[v.coat] ?? CAT_COLS[0], v.calm ? 0 : v.now); g.restore();
  if (v.cat === 'sleep' && !v.calm) for (let i = 0; i < 3; i++) { const k = (v.now * 0.22 + i / 3) % 1; g.globalAlpha = Math.min(1, 2 * (1 - k)) * 0.8; tiny(g, 'z', kx + 30 + Math.round(k * 9) + i, H - 9 - Math.round(k * 20), '#f8fafc'); g.globalAlpha = 1; }
  if (v.hearts > 0) for (let i = 0; i < 3; i++) { const k = 1.8 - v.hearts - i * 0.25; if (k < 0 || k > 1.2) continue; const hx = kx + 6 + i * 9, hy = Math.round(H - 14 - k * 24); g.globalAlpha = Math.min(1, 2.4 - k * 2); for (const [dx, dy, a, b2] of [[0, 0, 3, 3], [4, 0, 3, 3], [1, 2, 5, 3], [2, 4, 3, 2], [3, 6, 1, 1]]) R(g, '#f43f5e', hx + dx, hy + dy, a, b2); g.globalAlpha = 1; }
}
/** What a finger has to hit to stroke the cat. */
export const restCat = (W: number) => ({ x: Math.round(W * 0.74) - 4, y: REST_H - SILL - 20, w: 42, h: 36 });
