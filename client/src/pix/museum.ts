// The hall of the house museum: ten places with pedestals and frames under little lamps, signs over whatever belongs
// together, and the people who have come to look. And the pictures of the exhibits themselves, taken from their own painters.
import { MUSEUM_SLOTS, MUSEUM_SPOTS, cityHash, museumGuests, museumScore, yearOf, type MuseumTheme, type SimState } from '@dcs/shared';
import { frontPic } from './brand';
import { CO_COLORS } from './pal';
import { R, dashRect, fit, frame, line, makeCanvas, text, textW, tiny, tinyW, type G } from './draw';
import { FIND_H, FIND_W, findPic } from './finds';
import { FURN_SIZES, furnPic } from './furn';
import { TECH_H, technician } from './sprites';
import { pupil } from './life';

export const MU_H = 158, MU_SLOT = 58, MU_X = 62, MU_LEN = MU_X + MUSEUM_SLOTS * MU_SLOT + 34, MU_FLOOR = 116;
export const slotX = (i: number) => MU_X + i * MU_SLOT;
const ROCK: Record<string, [string, string, string]> = { mond: ['#9ca3af', '#d1d5db', '#6b7280'], merkur: ['#9c948b', '#c9c1b6', '#6d665f'], venus: ['#e0b35a', '#f7dc9a', '#b9853a'], mars: ['#c1502e', '#ee8a5f', '#7f2f18'], ceres: ['#8b8d93', '#c7c9ce', '#5d5f65'], europa: ['#d9a877', '#f2d3ab', '#a06a43'], titan: ['#dcc07a', '#f5e3ae', '#a78943'], uranus: ['#7fd8d8', '#c5f4f4', '#4a9ea3'], neptun: ['#3b5fd9', '#8fa8ff', '#223a94'], pluto: ['#cdb79f', '#efe2d0', '#8f7a64'] };
/** Colours of the kinds, for the signs over a group. */
export const THEME_COL: Record<MuseumTheme, string> = { calc: '#f59e0b', store: '#38bdf8', link: '#22c55e', hand: '#f472b6', game: '#facc15', art: '#fb7185', space: '#a78bfa', firm: '#94a3b8' };

const pics = new Map<string, HTMLCanvasElement>();
/** One exhibit, as large as it is. */
export function exhibitPic(id: string, s: SimState): HTMLCanvasElement {
  const key = id === 'b:brand' ? id + JSON.stringify(s.brand?.models[0] ?? 0) : id === 'b:first' ? id + s.company.logo + s.company.color : id; let c = pics.get(key); if (c) return c; const [k, x] = id.split(':'); let g: G;
  if (k === 'f') c = findPic(x);
  else if (k === 'c') { const [w, h] = FURN_SIZES[x] ?? [16, 16]; [c, g] = makeCanvas(w + 2, h); furnPic(g, x, 0, 0, { now: 2, s: null }); }
  else if (k === 'd') { const [w, h] = FURN_SIZES.drawing; [c, g] = makeCanvas(w + 1, h + 1); furnPic(g, 'drawing', 0, 0, { c: Number(x) % 8 }); }
  else if (k === 'r') { [c, g] = makeCanvas(24, 18); const [mid, hi, lo] = ROCK[x] ?? ROCK.mond; const rows = [[8, 9], [5, 15], [3, 18], [2, 20], [1, 22], [1, 22], [0, 24], [0, 24], [1, 22], [2, 20]]; rows.forEach(([a, w], i) => { R(g, mid, a, 6 + i, w, 1); R(g, hi, a, 6 + i, Math.round(w * 0.35), 1); R(g, lo, a + w - Math.round(w * 0.25), 6 + i, Math.round(w * 0.25), 1); }); for (const [a, b, w] of [[7, 9, 3], [14, 8, 4], [10, 12, 3], [17, 12, 2]]) { R(g, lo, a, b, w, 2); R(g, hi, a, b + 2, w, 1); } }
  else if (x === 'medal') { [c, g] = makeCanvas(18, 26); R(g, '#b91c1c', 3, 0, 5, 12); R(g, '#1d4ed8', 10, 0, 5, 12); for (let i = -8; i <= 8; i++) { const w = Math.floor(Math.sqrt(64 - i * i)); R(g, '#ca8a04', 9 - w, 17 + i, w * 2 + 1, 1); if (Math.abs(i) < 7) { const v = Math.floor(Math.sqrt(42 - Math.min(42, i * i))); R(g, '#fde047', 9 - v, 17 + i, v * 2 + 1, 1); } } text(g, '1', 8, 11, '#854d0e'); }
  else if (x === 'paper') { [c, g] = makeCanvas(26, 20); R(g, '#e7e2d3', 0, 2, 26, 18); R(g, '#cfc8b3', 0, 18, 26, 2); R(g, '#111827', 3, 4, 20, 3); R(g, '#6b7280', 3, 9, 9, 7); for (let i = 0; i < 4; i++) R(g, '#9ca3af', 14, 9 + i * 2, 9, 1); }
  else if (x === 'brand' && s.brand?.models.length) { const m = s.brand.models[0], p = frontPic(m, s.company.logo, CO_COLORS[s.company.color] ?? '#facc15', 1); [c, g] = makeCanvas(56, Math.ceil(p.height / 2) + 2); g.imageSmoothingEnabled = false; g.drawImage(p, 0, 0, 56, Math.ceil(p.height / 2)); }
  else { [c, g] = makeCanvas(18, 28); R(g, '#d6cfb8', 1, 0, 16, 28); R(g, '#b9b196', 14, 0, 3, 28); R(g, '#8f8770', 3, 4, 10, 2); R(g, '#8f8770', 3, 8, 10, 2); R(g, '#4b5563', 4, 14, 8, 1); R(g, '#22c55e', 4, 18, 2, 2); R(g, '#ef4444', 8, 18, 2, 2); R(g, '#fde68a', 3, 22, 10, 4); }
  pics.set(key, c); return c;
}
export const exhibitUrl = (id: string, s: SimState) => exhibitPic(id, s).toDataURL();

export interface MuseumView { x: number; w: number; now: number; calm: boolean; sel: number | null; /** Names of the kinds and of a line through time, in the player's language. */ name: (k: MuseumTheme | 'time' | 'row') => string }
export function paintMuseum(g: G, s: SimState, v: MuseumView) {
  const m = s.museum, slots = m?.slots ?? [], W = v.w, cx = Math.round(v.x), sc = museumScore(slots), t = v.calm ? 0 : v.now; g.save(); g.translate(-cx, 0);
  // Wall, panelling and floor.
  R(g, '#5a2f3a', cx, 0, W, MU_FLOOR); for (let x = Math.floor(cx / 12) * 12; x < cx + W; x += 12) { R(g, '#633543', x, 8, 5, 72); if ((x / 12) % 3 === 0) R(g, '#6d3c4b', x + 2, 8, 1, 72); } R(g, '#d4a72c', cx, 6, W, 2); R(g, '#3b1d26', cx, 0, W, 6); R(g, '#4a3527', cx, 80, W, MU_FLOOR - 80); R(g, '#5f4633', cx, 80, W, 3); for (let x = Math.floor(cx / 29) * 29; x < cx + W; x += 29) { R(g, '#3b2a1e', x, 86, 24, 24); R(g, '#54402f', x + 1, 87, 22, 22); }
  R(g, '#8b6b4a', cx, MU_FLOOR, W, MU_H - MU_FLOOR); for (let y = MU_FLOOR; y < MU_H; y += 7) { R(g, '#7a5c3f', cx, y, W, 1); for (let x = Math.floor(cx / 38) * 38 + ((y / 7) % 2) * 19; x < cx + W; x += 38) R(g, '#7a5c3f', x, y, 1, 7); } R(g, '#7f1d1d', cx, 140, W, 13); R(g, '#d4a72c', cx, 140, W, 1); R(g, '#d4a72c', cx, 152, W, 1);
  // The door and the till.
  R(g, '#2b1a12', 8, 40, 34, 76); R(g, '#8fc3e8', 11, 43, 28, 73); R(g, '#cfe8f7', 11, 43, 28, 30); R(g, '#6aa84f', 11, 100, 28, 16); R(g, '#d4a72c', 24, 43, 2, 73); frame(g, 7, 25, 36, 11, '#1f2937', '#d4a72c'); tiny(g, m ? 'OPEN' : '...', 7 + Math.floor((36 - tinyW(m ? 'OPEN' : '...')) / 2), 28, '#fde68a');
  for (let i = 0; i < MUSEUM_SLOTS; i++) {
    const x = slotX(i), mid = x + 28, id = slots[i] ?? null, spot = (MUSEUM_SPOTS as readonly number[]).includes(i); if (x + MU_SLOT < cx - 4 || x > cx + W + 4) continue;
    // A lamp; the two in the middle shine brighter.
    R(g, '#d4a72c', mid - 1, 8, 2, 7); R(g, '#1f2937', mid - 5, 15, 10, 4); if (id || spot) { g.globalAlpha = spot ? 0.2 : 0.1; g.fillStyle = '#fff7d6'; g.beginPath(); g.moveTo(mid - 5, 19); g.lineTo(mid + 5, 19); g.lineTo(mid + (spot ? 26 : 20), MU_FLOOR); g.lineTo(mid - (spot ? 26 : 20), MU_FLOOR); g.fill(); g.globalAlpha = 1; }
    const flat = !id || id.startsWith('d:') || id === 'b:paper', top = 92;
    if (!flat || !id) { R(g, 'rgba(0,0,0,0.3)', mid - 17, MU_FLOOR + 6, 36, 3); R(g, spot ? '#e7e2d3' : '#cbd5e1', mid - 16, top, 32, 5); R(g, spot ? '#cfc8b3' : '#aab4c2', mid - 13, top + 5, 26, MU_FLOOR + 3 - top); R(g, 'rgba(0,0,0,0.12)', mid + 8, top + 5, 5, MU_FLOOR + 3 - top); R(g, spot ? '#d4a72c' : '#94a3b8', mid - 16, MU_FLOOR + 6, 32, 2); }
    if (!id) { dashRect(g, 'rgba(255,255,255,0.35)', { x: mid - 11, y: top - 24, w: 22, h: 22 }, 0); text(g, '+', mid - 2, top - 19, 'rgba(255,255,255,0.45)'); }
    else {
      const p = exhibitPic(id, s), k = flat ? 2 : p.height <= 20 && p.width <= 26 ? 2 : p.height * 2 <= 62 && p.width <= 26 ? 2 : 1, w = p.width * k, h = p.height * k; g.imageSmoothingEnabled = false;
      if (flat) { const y = 36; R(g, '#3b2412', mid - w / 2 - 4, y - 4, w + 8, h + 8); R(g, '#d4a72c', mid - w / 2 - 3, y - 3, w + 6, h + 6); g.drawImage(p, Math.round(mid - w / 2), y, w, h); } else { g.drawImage(p, Math.round(mid - w / 2), top - h + (id.startsWith('c:') ? 1 : 0), w, h); }
      // The label with the year of what is old.
      const y = yearOf(id); if (y !== null) { const lab = y < 0 ? '4000' : String(y); R(g, '#f8fafc', mid - tinyW(lab) / 2 - 2, 104, tinyW(lab) + 4, 8); tiny(g, lab, Math.round(mid - tinyW(lab) / 2), 106, '#111827'); }
    }
  }
  // Signs: what belongs together, and lines through time.
  for (const q of sc.groups) { const a = slotX(q.from) + 4, b = slotX(q.to) + MU_SLOT - 6, c = THEME_COL[q.theme], lab = fit(v.name(q.row ? 'row' : q.theme) + (q.row ? ' ' + v.name(q.theme) : ''), b - a - 10), w = textW(lab) + 10, mx = Math.round((a + b) / 2 - w / 2); R(g, c, a, 25, b - a, 2); R(g, c, a, 25, 2, 5); R(g, c, b - 2, 25, 2, 5); frame(g, mx, 19, w, 13, '#1f2937', c); text(g, lab, mx + 5, 19, '#f8fafc'); }
  for (const q of sc.lines) { const a = slotX(q.from) + 10, b = slotX(q.to) + MU_SLOT - 12; line(g, '#fde68a', a, 122, b, 122); for (let i = q.from; i <= q.to; i++) R(g, '#fde68a', slotX(i) + 26, 120, 4, 4); R(g, '#fde68a', b - 3, 119, 2, 7); R(g, '#fde68a', b - 1, 120, 2, 5); R(g, '#fde68a', b + 1, 122); }
  if (v.sel !== null) dashRect(g, '#ffffff', { x: slotX(v.sel) + 3, y: 30, w: MU_SLOT - 6, h: 96 }, v.calm ? 0 : Math.floor(v.now * 6));
  // People: as many as fit the day, walking from thing to thing and stopping in front of it.
  const n = m ? Math.min(11, Math.round(museumGuests(s) / 6)) : 0, full = slots.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  for (let i = 0; i < n && full.length; i++) {
    const q = cityHash('mu' + i), hop = 7 + (q % 5), k = Math.floor((t + (q % 90)) / hop), f = ((t + (q % 90)) % hop) / hop, at = (z: number) => slotX(full[cityHash('g' + i + '.' + z) % full.length]) + 12 + (q % 26), a = at(k), b = at(k + 1), walk = Math.max(0, (f - 0.55) / 0.45), x = Math.round(a + (b - a) * walk), y = 128 + (q % 3) * 5 - TECH_H + 6, step = walk > 0 && walk < 1 ? 1 + (Math.floor(t * 6 + i) % 2) : 0, face = step ? (b > a ? 'right' : 'left') : 'up'; if (x < cx - 20 || x > cx + W + 10) continue;
    if (q % 4 === 0) pupil(g, x, y, face, step, q % 9000); else technician(g, x, y, face, step, ['#b91c1c', '#1d4ed8', '#4d7c0f', '#a16207', '#7c3aed', '#0f766e'][q % 6], undefined, ['hair', 'nina', 'kim', 'ruth', 'cap'][(q >>> 4) % 5], 'plain');
    if (!step && f > 0.12 && f < 0.42 && cityHash('b' + i + '.' + k) % 3 === 0) { const e = ['!', '♥', '?', '…', '♪'][cityHash('e' + i + k) % 5]; frame(g, x + 1, y - 12, 12, 11, '#ffffff', '#111827'); R(g, '#111827', x + 6, y - 1, 2, 1); text(g, e, x + 7 - Math.floor(textW(e) / 2), y - 12, e === '♥' ? '#db2777' : '#111827'); }
  }
  g.restore();
}
/** The place under a point of the hall. */
export const slotAt = (x: number, y: number): number | null => { const i = Math.floor((x - MU_X) / MU_SLOT); return i >= 0 && i < MUSEUM_SLOTS && y > 18 && y < 128 ? i : null; };
