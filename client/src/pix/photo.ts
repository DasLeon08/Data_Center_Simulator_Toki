// Photos of the data center: who poses and how, light, filters and frames. Everything is painted in the game's own
// pixels; the finished photo is only enlarged by a whole number, so it stays sharp wherever it is shown.
import { MARS, MOON, STAFF, siteAt, type Look, type SimState, type SiteId } from '@dcs/shared';
import { GLYPHS } from './glyphs';
import { R, frame, makeCanvas, text, textW, type G, type Rect } from './draw';
import { wx, wy } from './geo';
import { CAT_COLS, STAFF_LOOK, cat } from './life';
import { JACKETS, PLAYER_COLORS, STAFF_COLORS, STAFF_VEST } from './pal';
import type { Gfx } from './renderer';
import { TECH_H, technician, type Facing } from './sprites';

export const SHAPES = { wide: [16, 9], square: [1, 1], tall: [9, 16] } as const;
export type Shape = keyof typeof SHAPES;
/** The longer side of the picture in pixels of the world, from close up to far away. */
export const ZOOMS = [130, 180, 250, 340, 470, 660, 920];
export const LIGHTS = ['now', 'day', 'dusk', 'night', 'alarm', 'neon'] as const;
export const FILTERS = ['none', 'sepia', 'mono', 'green', 'cinema'] as const;
export const FRAMES = ['none', 'instant', 'post', 'strip', 'tv'] as const;
export const POSES = ['stand', 'wave', 'cheer', 'folded', 'jump'] as const;
export const BUBBLES = ['', '♥', '!', '?', '★', '♪'] as const;
export interface PhotoSet {
  site: SiteId; shape: Shape; zoom: number; /** Middle of the picture, in pixels of the world. */ cx: number; cy: number;
  light: (typeof LIGHTS)[number]; filter: (typeof FILTERS)[number]; frame: (typeof FRAMES)[number]; title: string;
  me: { x: number; z: number; facing: Facing; pose: (typeof POSES)[number]; bubble: (typeof BUBBLES)[number]; on: boolean }; group: boolean; /** Only the cat (a photo for the newspaper). */ cat?: boolean;
}
/** Only what the game's own letters can show. */
export const writable = (s: string) => [...s].filter((c) => c === ' ' || GLYPHS[c]).join('');

export const photoSize = (o: PhotoSet): [number, number] => { const [a, b] = SHAPES[o.shape], long = ZOOMS[o.zoom]; return a >= b ? [long, Math.round((long * b) / a)] : [Math.round((long * a) / b), long]; };
/** The part of the world in the picture; it stays where there is something to see. */
export function photoRect(gfx: Gfx, o: PhotoSet): Rect {
  const [w, h] = photoSize(o), b = gfx.bounds(o.site), fit = (c: number, n: number, at: number, len: number) => (n >= len ? at + (len - n) / 2 : Math.max(at, Math.min(at + len - n, c - n / 2)));
  return { x: Math.round(fit(o.cx, w, b.x, b.w)), y: Math.round(fit(o.cy, h, b.y, b.h)), w, h };
}

/** Where everybody stands in a group photo, from the one in the middle outwards. */
const LINE = [[-0.62, -0.12], [0.62, -0.12], [-1.22, -0.02], [1.22, -0.02]] as const;
const CREW_POSES = ['wave', 'folded', 'stand', 'wave'] as const;
/** Everybody who can be in a group photo: those hired for the office. */
export const groupOf = (s: SimState) => STAFF.filter((r) => s.staff?.[r.id]).map((r) => r.id);
function people(g: G, s: SimState, look: { col: number; look?: Look | null }, catCol: number, o: PhotoSet): [number, () => void][] {
  const out: [number, () => void][] = [], suit = o.site === MOON || o.site === MARS;
  const put = (x: number, z: number, f: Facing, pose: string, jacket: string, vest: string | undefined, head: string | undefined, wear: string | undefined, bubble = '') => {
    const air = pose === 'jump' ? 7 : 0, fx = wx(x) - 7, fy = wy(z) - TECH_H + 3 - air;
    out.push([fy + air + TECH_H, () => {
      technician(g, fx, fy, f, pose === 'jump' && f !== 'down' ? 1 : 0, jacket, vest, head, suit ? 'suit' : wear, air, pose === 'jump' ? 'cheer' : pose);
      if (!bubble) return;
      const w = textW(bubble) + 6, bx = fx + 7 - (w >> 1), by = fy - 17; frame(g, bx, by, w, 13, '#ffffff', '#111827'); R(g, '#111827', bx + (w >> 1) - 1, by + 13, 3, 1); R(g, '#111827', bx + (w >> 1), by + 14); text(g, bubble, bx + 3, by + 1, bubble === '♥' ? '#e11d48' : bubble === '★' ? '#ca8a04' : '#111827');
    }]);
  };
  const m = o.me, c = look.look;
  if (m.on) put(m.x, m.z, m.facing, m.pose, c && c.jacket >= 0 ? JACKETS[c.jacket] : PLAYER_COLORS[look.col % PLAYER_COLORS.length], undefined, c?.head, c?.wear, m.bubble);
  if (o.group) {
    groupOf(s).forEach((id, i) => { const [dx, dz] = LINE[i], k = STAFF_LOOK[id]; put(m.x + dx, m.z + dz, 'down', m.pose === 'stand' || m.pose === 'folded' ? CREW_POSES[i] : m.pose, STAFF_COLORS[id], STAFF_VEST[id], k.head, k.wear); });
  }
  if (o.group || o.cat) {
    const x = wx(m.x) + 6, y = wy(m.z) + 6; out.push([y + 9, () => cat(g, x, y, 'left', 0, 'sit', CAT_COLS[catCol])]);
  }
  return out;
}

const LIGHT: Record<string, string> = { dusk: 'rgb(255,206,158)', night: 'rgb(140,156,214)', alarm: 'rgb(170,74,74)', neon: 'rgb(176,126,226)' };
function shine(g: G, w: number, h: number, light: string, s: SimState) {
  const hour = (s.time % 1440) / 60, dark = light === 'now' && (hour >= 21 || hour < 5);
  const c = dark ? 'rgb(209,217,245)' : LIGHT[light]; if (!c) return;
  g.globalCompositeOperation = 'multiply'; R(g, c, 0, 0, w, h);
  if (light === 'neon' || light === 'dusk') {
    // Light from one side: from the evening sun, or from two signs one cannot see.
    g.globalCompositeOperation = 'screen'; const n = 40;
    for (let i = 0; i < n; i++) { const a = (1 - i / n) * (light === 'neon' ? 0.3 : 0.2); R(g, light === 'neon' ? `rgba(0,229,255,${a.toFixed(3)})` : `rgba(255,140,40,${a.toFixed(3)})`, Math.floor((i * w) / n / 2), 0, Math.ceil(w / n / 2), h); if (light === 'neon') R(g, `rgba(255,30,160,${a.toFixed(3)})`, w - Math.floor(((i + 1) * w) / n / 2), 0, Math.ceil(w / n / 2), h); }
  }
  g.globalCompositeOperation = 'source-over';
}
const HANDHELD = [[15, 56, 15], [48, 98, 48], [139, 172, 15], [198, 214, 100]];
function tint(g: G, w: number, h: number, f: string) {
  if (f === 'none') return;
  const img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], a = d[i + 1], b = d[i + 2], l = 0.3 * r + 0.59 * a + 0.11 * b;
    if (f === 'mono') { const v = Math.max(0, Math.min(255, (l - 60) * 1.35 + 60)); d[i] = d[i + 1] = d[i + 2] = v; }
    else if (f === 'sepia') { d[i] = Math.min(255, l * 1.16 + 26); d[i + 1] = Math.min(255, l * 0.98 + 14); d[i + 2] = l * 0.72; }
    else if (f === 'green') { const x = (i >> 2) % w, y = Math.floor((i >> 2) / w), p = HANDHELD[Math.max(0, Math.min(3, Math.floor((l * 1.25 + ((x + y) % 2 ? 14 : -14)) / 64)))]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; }
    else { const k = l / 255; d[i] = Math.min(255, r * (0.86 + 0.34 * k)); d[i + 1] = a * 0.98; d[i + 2] = Math.min(255, b * (1.12 - 0.3 * k) + (1 - k) * 14); }
  }
  g.putImageData(img, 0, 0);
  if (f === 'cinema') { const n = Math.round(h * 0.1); R(g, '#000', 0, 0, w, n); R(g, '#000', 0, h - n, w, n); }
}

/** As much of a line as fits. */
function cut(s: string, w: number, scale = 1): string { if (textW(s, scale) <= w) return s; let r = s; while (r && textW(r + '…', scale) > w) r = r.slice(0, -1); return r.trimEnd() + '…'; }
const mid = (g: G, s: string, x: number, w: number, y: number, c: string, scale = 1) => text(g, s, Math.round(x + (w - textW(s, scale)) / 2), y, c, scale);
/** Puts a frame round the finished picture. `words`: the title, a greeting for the postcard, and the date. */
function framed(p: HTMLCanvasElement, f: string, words: { title: string; greet: string; date: string }): HTMLCanvasElement {
  const w = p.width, h = p.height, k = Math.max(1, Math.round(Math.max(w, h) / 260));
  if (f === 'none') { if (!words.title) return p; const [c, g] = makeCanvas(w, h), t = cut(words.title, w - 12 * k, k), y = h - 15 * k; g.drawImage(p, 0, 0); R(g, 'rgba(0,0,0,0.62)', 0, y, w, 15 * k); mid(g, t, 0, w, y + 2 * k, '#ffffff', k); return c; }
  if (f === 'instant') {
    const b = 8 * k, foot = 26 * k, [c, g] = makeCanvas(w + 2 * b, h + b + foot);
    R(g, '#f8f5ec', 0, 0, c.width, c.height); R(g, '#d9d4c5', 0, c.height - k, c.width, k); R(g, '#d9d4c5', c.width - k, 0, k, c.height); R(g, '#c9c3b2', b - 1, b - 1, w + 2, h + 2); g.drawImage(p, b, b);
    mid(g, cut(words.title, w - 8 * k, k), 0, c.width, h + b + 7 * k, '#374151', k); return c;
  }
  if (f === 'post') {
    const b = 6 * k, foot = 30 * k, [c, g] = makeCanvas(w + 2 * b, h + b + foot);
    R(g, '#fdf6e3', 0, 0, c.width, c.height); g.drawImage(p, b, b);
    const y = h + b, sw = 20 * k, sx = c.width - b - sw, sy = y + 4 * k;
    // The stamp: a perforated edge, a rack, and the postmark over it.
    R(g, '#ffffff', sx, sy, sw, 22 * k); for (let i = 0; i < sw / k; i += 2) { R(g, '#fdf6e3', sx + i * k, sy, k, k); R(g, '#fdf6e3', sx + i * k, sy + 21 * k, k, k); } R(g, '#b91c1c', sx + 2 * k, sy + 2 * k, sw - 4 * k, 18 * k); R(g, '#1f2937', sx + 6 * k, sy + 4 * k, 8 * k, 14 * k); for (let i = 0; i < 4; i++) { R(g, '#4ade80', sx + 7 * k, sy + (5 + i * 3) * k, k, k); R(g, '#94a3b8', sx + 9 * k, sy + (5 + i * 3) * k, 4 * k, k); }
    g.globalAlpha = 0.6; for (let i = 0; i < 4; i++) for (let q = 0; q < 16; q++) R(g, '#334155', sx - (18 - q) * k, sy + (5 + i * 4 + (Math.floor(q / 4) % 2)) * k, k, k); g.globalAlpha = 1;
    const room = sx - 22 * k - b; text(g, cut(words.greet, room, k), b + 2 * k, y + 4 * k, '#b91c1c', k); text(g, cut(words.title, room, k), b + 2 * k, y + 17 * k, '#475569', k); return c;
  }
  if (f === 'strip') {
    const b = 13 * k, [c, g] = makeCanvas(w, h + 2 * b), n = Math.max(6, Math.round(w / (14 * k))), s = w / n;
    R(g, '#111111', 0, 0, c.width, c.height); g.drawImage(p, 0, b); for (let i = 0; i < n; i++) for (const y of [3 * k, h + b + 4 * k]) { R(g, '#e7e5e4', Math.round(i * s + s / 2 - 3 * k), y, 6 * k, 6 * k); }
    if (words.title) { const t = cut(words.title, w - 20 * k, k), tw = textW(t, k) + 8 * k, x = Math.round((w - tw) / 2); R(g, '#111111', x, h + b, tw, b); text(g, t, x + 4 * k, h + b + k, '#f59e0b', k); } return c;
  }
  // An old television: a wooden case, rounded glass with lines, two knobs and a plate with the name.
  const b = 10 * k, side = 26 * k, [c, g] = makeCanvas(w + 2 * b + side, h + 2 * b);
  R(g, '#5b3a1e', 0, 0, c.width, c.height); for (let y = 0; y < c.height; y += 5 * k) R(g, '#6b4626', 0, y, c.width, 2 * k); R(g, '#2b1a0c', 0, c.height - 2 * k, c.width, 2 * k); R(g, '#1c1917', b - 3 * k, b - 3 * k, w + 6 * k, h + 6 * k); g.drawImage(p, b, b);
  for (let y = 0; y < h; y += 2) R(g, 'rgba(0,0,0,0.2)', b, b + y, w, 1); for (const [i, n] of [[0, 5], [1, 3], [2, 2], [3, 1], [4, 1]]) for (const [x, y] of [[b, b + i * k], [b + w - n * k, b + i * k], [b, b + h - (i + 1) * k], [b + w - n * k, b + h - (i + 1) * k]]) R(g, '#1c1917', x, y, n * k, k);
  const px = b + w + 6 * k, pw = side - 2 * k; R(g, '#292524', px, b, pw, h); for (const y of [12, 32]) { R(g, '#a8a29e', px + pw / 2 - 6 * k, b + y * k - 6 * k, 12 * k, 12 * k); R(g, '#e7e5e4', px + pw / 2 - 6 * k, b + y * k - 6 * k, 12 * k, k); R(g, '#1c1917', px + pw / 2 - k / 2, b + y * k - 5 * k, k, 5 * k); } for (let y = 46 * k; y < h - 6 * k; y += 3 * k) R(g, '#57534e', px + 4 * k, b + y, pw - 8 * k, k);
  return c;
}

/** Takes the photo, or a look through the finder. */
export function shoot(gfx: Gfx, s: SimState, look: { col: number; look?: Look | null }, o: PhotoSet, now: number, words: { title: string; greet: string; date: string }): HTMLCanvasElement {
  const r = photoRect(gfx, o), life = gfx.view.life, [c, g] = gfx.photo(s, o.site, r, now, (q) => people(q, s, look, life.catCol, o), o.group, o.group || !!o.cat);
  shine(g, c.width, c.height, o.light, s); tint(g, c.width, c.height, o.filter);
  return framed(c, o.frame, { ...words, title: writable(words.title), greet: writable(words.greet) });
}
/** Enlarges by a whole number until the longer side has about 1600 pixels. */
export function enlarge(c: HTMLCanvasElement, long = 1600): HTMLCanvasElement {
  const k = Math.max(1, Math.round(long / Math.max(c.width, c.height))), [b, g] = makeCanvas(c.width * k, c.height * k);
  g.drawImage(c, 0, 0, b.width, b.height); return b;
}
/** Is a point of the world inside the site, with a little room to its walls? */
export const standable = (x: number, z: number, site: SiteId) => siteAt(x, z) === site;
