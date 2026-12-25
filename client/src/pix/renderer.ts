// The canvas of the world: a small picture enlarged by a whole number, so every pixel stays a sharp square.
// It holds the camera, paints the standing and the moving parts, and darkens the hall during a power outage.
import { watchStorm, MOON, SHIP, STAFF, ROOMS, moonDay, siteAt, stormNow, type SimState, type SiteId } from '@dcs/shared';
import { settings } from '../settings';
import { makeCanvas, type G, type Rect } from './draw';
import { S, wx, wy } from './geo';
import { PAL } from './pal';
import { Scene } from './scene';
import { arrow } from './sprites';
import { away } from './life';
import { heave } from './ship';
import { lightning } from './storm';
import { WorldView, type Me } from './world';

/** Sites without a sky above them: under water, inside the mountain, on the moon. */
const NO_SKY = new Set<SiteId>(['see', 'bunker', 'mond', 'mars']);

/** How many pixels of the picture the screen is tall, per zoom setting. */
const ROWS = { near: 250, normal: 330, far: 440 };

/** A picture as text, small enough for Toki (300 KB): webp where the browser can, else jpeg, coarser if needed. */
export function squeeze(out: HTMLCanvasElement): string {
  for (const q of [0.82, 0.6, 0.4]) {
    let url = out.toDataURL('image/webp', q);
    if (!url.startsWith('data:image/webp')) url = out.toDataURL('image/jpeg', q);
    if (url.length * 0.75 < 290_000) return url;
  }
  return out.toDataURL('image/jpeg', 0.3);
}

export class Gfx {
  canvas: HTMLCanvasElement;
  private g: G;
  scene = new Scene();
  view = new WorldView();
  /** Size of the picture, and how many screen pixels one of its pixels takes. */
  W = 320; H = 180; scale = 3;
  /** Top left corner of the view on the picture of the world. */
  private camX = 0; private camY = 0;
  private mood = 1;
  /** Painted over the finished picture: the dark of the night round. */
  over: ((g: G, cx: number, cy: number, W: number, H: number) => void) | null = null;
  /** The goal box at the top right, as shares of the picture: arrows at the edge stay clear of it. */
  box = { w: 0, h: 0 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d', { alpha: false })!;
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
  }

  /** Fits the picture to the window. Phones get larger pixels than a desk monitor, so things stay easy to see. */
  resize() {
    const dpr = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight;
    const coarse = matchMedia('(pointer: coarse)').matches;
    // Screen pixels per pixel of the picture, in CSS pixels first: at least 1.3 on touch screens.
    const css = Math.max(h / ROWS[settings.zoom], coarse ? 1.3 : 1);
    this.scale = Math.max(1, Math.round(css * dpr));
    this.W = Math.ceil((w * dpr) / this.scale); this.H = Math.ceil((h * dpr) / this.scale);
    this.canvas.width = this.W; this.canvas.height = this.H;
    this.canvas.style.width = (this.W * this.scale) / dpr + 'px';
    this.canvas.style.height = (this.H * this.scale) / dpr + 'px';
    this.g.imageSmoothingEnabled = false;
  }

  /** Moves the camera towards a point of the world, given in metres. */
  follow(x: number, z: number, dt: number, snap = false) {
    const tx = x * S + wx(0) - this.W / 2, ty = z * S + wy(0) - this.H / 2 - 4;
    const k = snap ? 1 : 1 - Math.exp(-dt * 9);
    this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k;
  }

  /** The point of the world picture under a point of the window. */
  pick(clientX: number, clientY: number): { x: number; y: number } {
    const b = this.canvas.getBoundingClientRect();
    return { x: Math.round(this.camX) + ((clientX - b.left) / b.width) * this.W, y: Math.round(this.camY) + ((clientY - b.top) / b.height) * this.H };
  }

  /** The same point in metres on the floor plan. */
  toWorld(px: number, py: number): { x: number; z: number } {
    return { x: (px - wx(0)) / S, z: (py - wy(0)) / S };
  }

  /** Room lighting: 1 normal, 0 emergency light during a power outage. Fades over a moment. */
  setMood(target: number, dt: number) {
    if (Math.abs(target - this.mood) < 0.002) { this.mood = target; return; }
    this.mood += Math.sign(target - this.mood) * Math.min(Math.abs(target - this.mood), dt * 1.5);
  }

  /** A picture of a whole site in a state, at most maxW × maxH (for sharing and the retrospective). */
  picture(s: SimState, site: SiteId, maxW = 720, maxH = 460): HTMLCanvasElement {
    this.scene.sync(s, site);
    this.view.sync(s, true);
    const sc = this.scene, W = sc.canvas.width, H = sc.canvas.height;
    const [full, g] = makeCanvas(W, H);
    g.fillStyle = PAL.void; g.fillRect(0, 0, W, H);
    g.drawImage(sc.canvas, 0, 0);
    g.translate(-sc.x, -sc.y);
    this.view.draw(g, s, '', null, sc.props, performance.now() / 1000);
    const k = Math.min(1, maxW / W, maxH / H);
    const [out, g2] = makeCanvas(W * k, H * k);
    g2.imageSmoothingEnabled = true;
    g2.drawImage(full, 0, 0, out.width, out.height);
    return out;
  }

  snapshot(s: SimState, site: SiteId, maxW = 720, maxH = 460): string {
    return squeeze(this.picture(s, site, maxW, maxH));
  }

  /** Paints the rooms of one site and all that is in them; `cx`, `cy` is the top left corner of the view. */
  private world(g: G, s: SimState, meId: string, me: Me | null, site: SiteId | null, cx: number, cy: number, W: number, H: number, now: number) {
    g.fillStyle = PAL.void;
    g.fillRect(0, 0, W, H);
    const rooms = site ? ROOMS.filter((r) => r.site === site) : [];
    g.save();
    if (rooms.length) {
      const b = this.bounds(site!);
      g.beginPath(); g.rect(b.x - cx, b.y - cy, b.w, b.h); g.clip();
    }
    g.drawImage(this.scene.canvas, this.scene.x - cx, this.scene.y - cy);
    g.translate(-cx, -cy);
    this.view.draw(g, s, meId, me, this.scene.props, now, { x: cx, y: cy, w: W, h: H });
    g.restore();
  }
  /** What there is to see of a site, on the picture of the world. */
  bounds(site: SiteId): Rect {
    const l = ROOMS.filter((r) => r.site === site), x0 = wx(Math.min(...l.map((r) => r.x0))) - 34, y0 = wy(Math.min(...l.map((r) => r.z0))) - 70;
    return { x: x0, y: y0, w: wx(Math.max(...l.map((r) => r.x1))) + 34 - x0, h: wy(Math.max(...l.map((r) => r.z1))) + 40 - y0 };
  }

  /** A photo of a part of a site: like the picture on the screen, but without names, marks and free places. `extras` pose
   *  in it; with `group` the office and with `cat` the cat are among them, not where they usually are. */
  photo(s: SimState, site: SiteId, r: Rect, now: number, extras: (g: G) => [number, () => void][], group: boolean, cat: boolean): [HTMLCanvasElement, G] {
    const [c, g] = makeCanvas(r.w, r.h), v = this.view, gone = [...away];
    v.photo = { extras: extras(g) }; v.life.catAway = cat;
    if (group) { v.life.inLine = true; for (const x of STAFF) away.add(x.id); }
    try { this.world(g, s, '', null, site, Math.round(r.x), Math.round(r.y), c.width, c.height, now); } finally { v.photo = null; v.life.inLine = v.life.catAway = false; away.clear(); for (const x of gone) away.add(x); }
    return [c, g];
  }

  render(s: SimState, meId: string, me: Me | null, now: number) {
    // On board the picture heaves a little while the ship is at sea.
    const swell = me && siteAt(me.x, me.z) === SHIP ? Math.round(heave(s, now)) : 0;
    const g = this.g, cx = Math.round(this.camX), cy = Math.round(this.camY) + swell;
    // Only the site where the player stands is drawn: the others are in other cities, even where the plan has them close.
    const site = me ? siteAt(me.x, me.z) : null;
    this.world(g, s, meId, me, site, cx, cy, this.W, this.H, now);
    // Night: the hall gets a little darker and bluer (with the life setting); the server lights stay bright.
    if (settings.life) {
      // On the moon the sun of the moon counts, not the clock at home.
      // While the storm watch rages it is as dark as at night, whatever the clock says.
      const h = (s.time % 1440) / 60, n = watchStorm(s) ? 1 : site === MOON ? (moonDay(s.time) ? 0 : 1) : h >= 21 || h < 5 ? 1 : h >= 19 ? (h - 19) / 2 : h < 7 ? (7 - h) / 2 : 0;
      if (n > 0.01) {
        g.globalCompositeOperation = 'multiply';
        g.fillStyle = `rgb(${Math.round(255 - 46 * n)},${Math.round(255 - 38 * n)},${Math.round(255 - 10 * n)})`;
        g.fillRect(0, 0, this.W, this.H);
        g.globalCompositeOperation = 'source-over';
      }
    }
    // A disaster night: darker still, and lightning lights the rooms up for a moment (where there are windows).
    if (site && stormNow(s) && !NO_SKY.has(site)) {
      // (While the power is out the emergency light is dark enough.)
      const f = lightning(now);
      g.globalCompositeOperation = f > 0 ? 'screen' : 'multiply';
      g.fillStyle = f > 0 ? `rgba(191,219,254,${(f * 0.4).toFixed(2)})` : 'rgb(205,212,232)';
      if (f > 0 || this.mood > 0.999) g.fillRect(0, 0, this.W, this.H);
      g.globalCompositeOperation = 'source-over';
    }
    if (this.mood < 0.999) {
      // Emergency light: everything dims towards a dark red.
      const m = this.mood, mix = (a: number) => Math.round(a + (255 - a) * m);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = `rgb(${mix(150)},${mix(70)},${mix(70)})`;
      g.fillRect(0, 0, this.W, this.H);
      g.globalCompositeOperation = 'source-over';
    }
    this.over?.(g, cx, cy, this.W, this.H);
    // The tutorial's spot, or a mark of a team job, lies outside the view: an arrow at the edge shows the way.
    for (const gd of [...(this.view.guide ? [this.view.guide] : []), ...this.view.marks]) {
      const x = gd.x - cx, y = gd.y - cy, m = 14;
      if (x < 0 || x > this.W || y < 0 || y > this.H) {
        const ex = Math.max(m, Math.min(this.W - m, x)), top = ex > this.W * (1 - this.box.w) - m ? this.H * this.box.h + m : 0;
        const ey = Math.max(m + 30, Math.min(this.H - m, Math.max(top, y)));
        const dx = x - ex, dy = y - ey;
        arrow(g, ex, ey - 4, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
      }
    }
  }
}
