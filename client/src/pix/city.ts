// The town in which the customers live, seen from across the street: the own data center on the left, a house for every
// customer, mountains behind, and under the street, cut open, the fibre that connects them all. Lit windows mean that
// the service runs.
import { cityHash, houseOf, seasonOf, stormNow, townOf, type Contract, type House, type SimState } from '@dcs/shared';
import { feastNow } from '../feast';
import { R, dashRect, frame, line, logoMark, makeCanvas, text, textW, tiny, tinyW, type G } from './draw';
import { CO_COLORS, STAFF_COLORS } from './pal';

export const CITY_H = 196, GROUND = 142, SLOT = 48, HQ_X = 14, HQ_W = 84, FIRST = HQ_X + HQ_W + 30;
export type Spot = { k: 'hq' } | { k: 'rival' } | { k: 'house'; id: string };
/** Where every customer lives. They keep their house as long as they stay; new ones move into the first empty one. */
export class Town {
  at = new Map<string, number>();
  sync(s: SimState): Contract[] {
    const l = townOf(s); for (const id of [...this.at.keys()]) if (!s.contracts[id]) this.at.delete(id);
    const used = new Set(this.at.values()); let free = 0; for (const c of l) if (!this.at.has(c.id)) { while (used.has(free)) free++; used.add(free); this.at.set(c.id, free); } return l;
  }
  slots() { return Math.max(9, Math.max(-1, ...this.at.values()) + 4); }
  rivalX() { return FIRST + this.slots() * SLOT + 10; }
  width(s: SimState) { return this.rivalX() + (s.rival?.on ? 74 : 0) + 16; }
  x(id: string) { return FIRST + (this.at.get(id) ?? 0) * SLOT; }
  hit(s: SimState, x: number, y: number): Spot | null {
    if (y > GROUND + 14 || y < 30) return null; if (x >= HQ_X && x < HQ_X + HQ_W) return { k: 'hq' }; const r = this.rivalX(); if (s.rival?.on && x >= r && x < r + 62) return { k: 'rival' };
    const i = Math.floor((x - FIRST) / SLOT); for (const [id, k] of this.at) if (k === i && x >= FIRST) return { k: 'house', id }; return null;
  }
}

interface Look { night: number; season: number; now: number; calm: boolean; storm: boolean }
const mix = (a: string, b: string, k: number) => { const p = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), [x, y] = [p(a), p(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
/** 0 in the middle of the day, 1 at night. */
export const nightOf = (time: number) => { const h = (time % 1440) / 60; return h < 5 || h >= 21 ? 1 : h < 8 ? 1 - (h - 5) / 3 : h > 18 ? (h - 18) / 3 : 0; };
const WALLS = ['#b45f4d', '#c98f4e', '#7d8ca3', '#6f9a7a', '#a2799b', '#c2a878', '#8a6d5b', '#5f8aa8'];
const DARK = '#141a24', SNOW = '#e8eef6';

/** A row of windows. What is lit depends on how the customer is served. */
function windows(g: G, x: number, y: number, cols: number, rows: number, dx: number, dy: number, w: number, h: number, st: House | 'home', seed: number, L: Look, cool = false) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const q = cityHash(seed + '.' + r + '.' + c), turn = Math.floor(L.now / 9 + (q % 100) / 100), wake = (cityHash(q + '.' + turn) % 100) / 100, flick = st === 'slow' && !L.calm && Math.floor(L.now * 3 + q) % 3 === 0;
    const on = st === 'down' || st === 'new' ? false : st === 'home' ? wake < 0.35 : st === 'slow' ? wake < 0.6 && !flick : wake < 0.88, lit = cool ? '#a5f3fc' : q % 3 ? '#fde68a' : '#fcd34d', day = st === 'down' || st === 'new' ? '#39424f' : st === 'home' ? '#7f93a8' : '#b9dcf0';
    R(g, L.night < 0.35 ? (on || st === 'home' ? day : '#46525f') : on ? lit : DARK, x + c * dx, y + r * dy, w, h); if (on && L.night >= 0.35 && h > 3) R(g, 'rgba(255,255,255,0.35)', x + c * dx, y + r * dy, w, 1);
  }
}
const roofSnow = (g: G, x: number, y: number, w: number, L: Look) => { if (L.season === 3) { R(g, SNOW, x, y - 1, w, 2); R(g, SNOW, x + 2, y - 2, w - 6, 1); } };
const shade = (c: string, L: Look) => mix(c, '#10162a', L.night * 0.55 + (L.storm ? 0.15 : 0));

/** One customer's house, `w` wide at most 44, standing on the ground line. Gives the height of its roof back. */
export function house(g: G, x: number, kind: string, tier: number, seed: number, st: House, L: Look): number {
  const wall = shade(WALLS[seed % WALLS.length], L), on = st === 'ok' || st === 'slow', t = L.calm ? 0 : L.now, sign = on ? 1 : 0.25, G0 = GROUND, glow = (c: string) => (sign === 1 ? c : '#3a4352');
  const box = (w: number, h: number, c: string) => { const y = G0 - h, x0 = x + Math.floor((44 - w) / 2); R(g, c, x0, y, w, h); R(g, 'rgba(255,255,255,0.10)', x0, y, 2, h); R(g, 'rgba(0,0,0,0.22)', x0 + w - 3, y, 3, h); return [x0, y] as const; };
  const door = (dx: number, c = '#3b2a1c') => { R(g, shade(c, L), dx, G0 - 10, 7, 10); R(g, on && L.night > 0.35 ? '#fde68a' : '#55606e', dx + 2, G0 - 8, 3, 3); R(g, '#fbbf24', dx + 5, G0 - 5); };
  const floors = Math.max(1, Math.min(7, tier + 1));
  switch (kind) {
    case 'web': { const n = Math.min(3, floors), [a, y] = box(38, 16 + n * 11, wall); windows(g, a + 4, y + 4, 4, n, 8, 11, 5, 6, st, seed, L); R(g, shade('#e7e5e4', L), a, G0 - 17, 38, 3); for (let i = 0; i < 38; i++) R(g, shade((i >> 2) % 2 ? '#f8fafc' : ['#dc2626', '#16a34a', '#2563eb', '#db2777'][seed % 4], L), a + i, G0 - 14, 1, 4 + ((i >> 2) % 2)); R(g, on ? (L.night > 0.35 ? '#fef3c7' : '#cfe8f7') : '#2b3440', a + 3, G0 - 8, 20, 7); R(g, on ? '#f97316' : '#46505e', a + 6, G0 - 5, 3, 4); R(g, on ? '#22c55e' : '#46505e', a + 12, G0 - 4, 4, 3); door(a + 27); roofSnow(g, a, y, 38, L); return y; }
    case 'db': { const n = Math.min(7, floors + 1), [a, y] = box(34, 12 + n * 9, shade('#516179', L)); windows(g, a + 3, y + 3, 5, n, 6, 9, 5, 6, st, seed, L, true); R(g, shade('#94a3b8', L), a + 6, y - 4, 9, 4); R(g, shade('#64748b', L), a + 20, y - 3, 7, 3); door(a + 13, '#1f2937'); roofSnow(g, a, y, 34, L); return y - 4; }
    case 'storage': { const [a, y] = box(42, 38, shade('#d6cbb5', L)); R(g, shade('#b8a98c', L), a, y, 42, 3); for (let i = 0; i < 12; i++) R(g, shade(i > 9 ? '#b8a98c' : '#cabd9f', L), a + 1 + i * 1.7, y - 1 - i, 40 - i * 3.4, 1); for (let i = 0; i < 5; i++) { R(g, shade('#efe7d6', L), a + 3 + i * 8.5, y + 6, 4, 28); R(g, shade('#b8a98c', L), a + 6 + i * 8.5, y + 6, 1, 28); } windows(g, a + 8, y + 8, 4, 2, 8.5, 9, 3, 6, st, seed, L); R(g, shade('#8d7f66', L), a - 1, G0 - 4, 44, 4); door(a + 18); roofSnow(g, a, y - 11, 42, { ...L, season: 0 }); return y - 13; }
    case 'backup': case 'mail': {
      const n = kind === 'mail' ? 1 : Math.min(3, floors), w = kind === 'mail' ? 34 : 30, [a, y] = box(w, 14 + n * 11, wall), roof = shade(kind === 'mail' ? '#9a3412' : '#7f1d1d', L); for (let i = 0; i < 11; i++) R(g, L.season === 3 && i > 6 ? SNOW : i % 3 ? roof : shade('#6b2410', L), a - 3 + i * 1.5, y - 1 - i, w + 6 - i * 3, 1); windows(g, a + 4, y + 4, 3, n, 10, 11, 6, 6, st, seed, L); door(a + w - 12);
      if (kind === 'mail') { R(g, shade('#78716c', L), a + 24, y - 13, 5, 9); if (on && !L.calm) for (let i = 0; i < 3; i++) { const p = (t * 0.35 + i / 3) % 1; g.globalAlpha = 0.5 * (1 - p); R(g, '#e5e7eb', a + 25 + Math.sin(p * 5 + seed) * 2, y - 15 - p * 14, 3 + p * 2, 2); g.globalAlpha = 1; } R(g, shade('#78350f', L), a + 3, y + 11, 8, 2); for (let i = 0; i < 4; i++) R(g, L.season === 3 ? SNOW : ['#f472b6', '#facc15'][i % 2], a + 3 + i * 2, y + 10); R(g, shade('#facc15', L), a + 5, G0 - 8, 6, 5); R(g, '#1f2937', a + 6, G0 - 6, 4, 1); }
      else { R(g, glow('#fbbf24'), a + 5, G0 - 9, 7, 5); R(g, '#78350f', a + 6, G0 - 7, 5, 1); } return y - 12;
    }
    case 'game': { const n = Math.min(4, floors), [a, y] = box(40, 18 + n * 9, shade('#4c1d95', L)); windows(g, a + 4, y + 10, 5, n, 7, 9, 5, 5, st, seed, L, true); for (let i = 0; i < 10; i++) R(g, on && (L.calm || (i + Math.floor(t * 4)) % 3) ? ['#f472b6', '#22d3ee', '#fde047'][i % 3] : '#2e1065', a + i * 4, G0 - 12, 3, 2); frame(g, a + 8, y - 7, 24, 14, '#0b0f14', glow('#f472b6')); R(g, glow('#22d3ee'), a + 12, y - 1, 6, 2); R(g, glow('#22d3ee'), a + 14, y - 3, 2, 6); R(g, glow('#fde047'), a + 24, y - 3, 2, 2); R(g, glow('#ef4444'), a + 27, y, 2, 2); door(a + 17, '#0b0f14'); return y - 8; }
    case 'gpu': { const n = Math.min(4, floors), [a, y] = box(42, 14 + n * 9, shade('#dbe4ee', L)); windows(g, a + 3, y + 5, 6, n, 6.5, 9, 5, 5, st, seed, L, true); for (let i = 0; i < 9; i++) R(g, i < 2 ? shade('#e2f3fb', L) : on ? mix('#67e8f9', '#0e7490', L.night < 0.35 ? 0.1 : 0.3) : shade('#64748b', L), a + 4 + i * 0.9 * (i > 4 ? 1.6 : 1), y - i, 22 - i * 2 * (i > 4 ? 1.4 : 0.9), 1); R(g, shade('#94a3b8', L), a + 34, y - 14, 1, 14); R(g, on && (L.calm || Math.floor(t * 2) % 2) ? '#f87171' : '#7f1d1d', a + 33, y - 16, 3, 2); door(a + 18, '#334155'); return y - 14; }
    case 'stream': { const n = Math.min(7, floors + 1), [a, y] = box(30, 14 + n * 9, shade('#3f4756', L)); windows(g, a + 3, y + 18, 4, Math.max(1, n - 1), 6.5, 9, 4, 5, st, seed, L); frame(g, a + 2, y + 2, 26, 13, '#05070c', shade('#94a3b8', L)); if (on) { const k = Math.floor(t * 1.5 + seed) % 4; R(g, ['#0e7490', '#9d174d', '#166534', '#92400e'][k], a + 3, y + 3, 24, 11); R(g, '#fde68a', a + 5 + ((t * 7 + seed) % 16), y + 6, 4, 5); R(g, '#f8fafc', a + 5, y + 12, 9 + k * 3, 1); } else tiny(g, '- -', a + 9, y + 6, '#475569'); line(g, shade('#94a3b8', L), a + 15, y - 20, a + 11, y); line(g, shade('#94a3b8', L), a + 15, y - 20, a + 19, y); R(g, on && (L.calm || Math.floor(t * 1.3 + seed) % 2) ? '#ef4444' : '#450a0a', a + 14, y - 22, 3, 3); door(a + 12, '#111827'); return y - 22; }
    case 'bank': { const [a, y] = box(42, 44, shade('#c9ccd2', L)); R(g, shade('#8b93a0', L), a - 1, y, 44, 4); for (let i = 0; i < 9; i++) R(g, shade('#aab1bc', L), a + i * 2.4, y - 1 - i, 42 - i * 4.8, 1); R(g, glow('#fbbf24'), a + 18, y - 7, 6, 5); R(g, '#78350f', a + 20, y - 6, 2, 3); for (let i = 0; i < 6; i++) { R(g, shade('#eef1f5', L), a + 2 + i * 7.2, y + 7, 3, 31); } windows(g, a + 6, y + 9, 5, 2, 7.2, 10, 3, 6, st, seed, L); R(g, shade('#8b93a0', L), a - 1, G0 - 5, 44, 5); door(a + 18, '#713f12'); return y - 10; }
    default: { const n = Math.min(3, floors), [a, y] = box(26, 16 + n * 10, shade('#e5e7eb', L)); for (let i = 0; i < 4; i++) R(g, shade('#dc2626', L), a, y + 6 + i * 12, 26, 3); windows(g, a + 4, y + 11, 3, n, 7, 10, 4, 5, st, seed, L); for (let i = 0; i < 10; i++) { const w = [6, 10, 13, 14, 15, 15, 14, 13, 10, 7][i]; R(g, shade(i < 3 ? '#ffffff' : '#cbd5e1', L), a + 13 - w / 2, y - 11 + i, w, 1); } R(g, shade('#64748b', L), a + 10, y - 2, 6, 2); const d = on ? Math.sin(t * 1.5 + seed) : 1; R(g, on ? '#38bdf8' : '#475569', a + 13 + d * 5, y - 7, 2, 2); R(g, shade('#64748b', L), a + 22, y - 9, 1, 9); R(g, glow('#f97316'), a + 22 - (d > 0 ? 0 : 4), y - 10, 5, 2); door(a + 10, '#334155'); return y - 12; }
  }
}
/** A house in which somebody lives who is not a customer yet. */
function home(g: G, x: number, seed: number, L: Look) {
  const w = 26 + (seed % 10), h = 22 + ((seed >>> 4) % 3) * 9, a = x + Math.floor((44 - w) / 2), y = GROUND - h, c = shade(mix(WALLS[(seed >>> 2) % WALLS.length], '#8b94a3', 0.55), L); R(g, c, a, y, w, h); R(g, 'rgba(0,0,0,0.2)', a + w - 3, y, 3, h); for (let i = 0; i < 9; i++) R(g, L.season === 3 && i > 5 ? SNOW : shade('#574b45', L), a - 2 + i * 1.6, y - 1 - i, w + 4 - i * 3.2, 1); windows(g, a + 4, y + 5, Math.floor((w - 6) / 8), Math.floor(h / 10) - 1 || 1, 8, 10, 4, 5, 'home', seed, L); R(g, shade('#3b2a1c', L), a + 6, GROUND - 9, 6, 9);
}
function tree(g: G, x: number, L: Look, big = false) { const h = big ? 26 : 18, c = ['#4d9a4f', '#2f8f46', '#c2702a', '#5d5148'][L.season]; R(g, shade('#5f3f22', L), x + 4, GROUND - 8, 2, 8); if (L.season === 3) { for (let i = 0; i < 5; i++) { R(g, shade(c, L), x + 1 + i * 2, GROUND - h + 4 + (i % 2) * 3, 1, h - 10); R(g, SNOW, x + 1 + i * 2, GROUND - h + 3 + (i % 2) * 3, 2, 1); } return; } R(g, shade(c, L), x, GROUND - h + 3, 10, h - 11); R(g, shade(c, L), x + 1, GROUND - h, 8, h - 6); R(g, shade(mix(c, '#ffffff', 0.18), L), x + 2, GROUND - h + 1, 4, 3); if (L.season === 0) for (let i = 0; i < 4; i++) R(g, '#fbcfe8', x + 1 + ((i * 3) % 8), GROUND - h + 3 + ((i * 5) % (h - 12))); }

/** The own data center: it grows with the company. */
function headquarters(g: G, s: SimState, L: Look, down: number) {
  const x = HQ_X, h = 46 + Math.min(16, s.stage) * 2, y = GROUND - h, c = CO_COLORS[s.company.color] ?? CO_COLORS[0], t = L.calm ? 0 : L.now; R(g, shade('#2f3947', L), x, y, HQ_W, h); R(g, shade('#3d4959', L), x, y, HQ_W, 3); R(g, 'rgba(0,0,0,0.25)', x + HQ_W - 4, y, 4, h); R(g, c, x, y + 5, HQ_W, 2);
  for (let r = 0; r < Math.floor((h - 30) / 8); r++) for (let i = 0; i < 10; i++) { const q = cityHash('hq' + r + '.' + i), on = L.calm || (Math.floor(t * 4 + q) % 5) > 0; R(g, '#0b0f14', x + 4 + i * 7.7, y + 11 + r * 8, 6, 5); R(g, on ? (q % 7 === 0 ? '#facc15' : '#4ade80') : '#14532d', x + 5 + i * 7.7 + (q % 3), y + 13 + r * 8, 2, 1); R(g, '#38bdf8', x + 9 + i * 7.7, y + 13 + r * 8, 1, 1); }
  frame(g, x + 6, GROUND - 17, 38, 15, '#0b0f14', c); logoMark(g, x + 9, GROUND - 15, 11, s.company.logo, c); const name = (s.company.name.toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim() || 'DATA').slice(0, 4).trim(); tiny(g, name, x + 24, GROUND - 12, '#f8fafc'); R(g, shade('#111827', L), x + 56, GROUND - 14, 14, 14); R(g, L.night > 0.35 ? '#fde68a' : '#b9dcf0', x + 58, GROUND - 12, 4, 10); R(g, L.night > 0.35 ? '#fde68a' : '#b9dcf0', x + 64, GROUND - 12, 4, 10);
  for (let i = 0; i < 3; i++) { const fx = x + 8 + i * 18; R(g, shade('#94a3b8', L), fx, y - 7, 13, 7); R(g, '#1f2937', fx + 2, y - 5, 9, 4); R(g, shade('#cbd5e1', L), fx + 2 + ((Math.floor(t * 9) + i) % 3) * 3, y - 5, 3, 4); if (!L.calm) for (let k = 0; k < 2; k++) { const p = (t * 0.5 + k / 2 + i * 0.2) % 1; g.globalAlpha = 0.28 * (1 - p); R(g, '#e5e7eb', fx + 3 + Math.sin(p * 6 + i) * 2, y - 9 - p * 12, 5 + p * 4, 2); g.globalAlpha = 1; } } roofSnow(g, x + 62, y, 20, L);
  R(g, shade('#94a3b8', L), x + 72, y - 22, 2, 22); R(g, down && !L.calm && Math.floor(t * 4) % 2 ? '#ef4444' : down ? '#ef4444' : '#4ade80', x + 71, y - 25, 4, 3);
}
function rival(g: G, x: number, s: SimState, L: Look) { const y = GROUND - 74; R(g, shade('#23202b', L), x, y, 60, 74); R(g, '#dc2626', x, y + 4, 60, 2); windows(g, x + 5, y + 20, 7, 5, 7.5, 9, 5, 5, 'ok', 77, L, true); frame(g, x + 6, y - 12, 48, 14, '#0b0f14', '#dc2626'); const n = (s.rival?.name ?? '').toUpperCase().slice(0, 9); tiny(g, n, x + 30 - Math.floor(tinyW(n) / 2), y - 8, '#fca5a5'); R(g, '#111827', x + 24, GROUND - 13, 13, 13); }

function bubble(g: G, x: number, y: number, c: string, sign: string, bg = '#ffffff') { frame(g, x - 6, y - 14, 13, 12, bg, '#111827'); R(g, '#111827', x - 1, y - 2, 3, 1); R(g, '#111827', x, y - 1); text(g, sign, x + 1 - Math.floor(textW(sign) / 2), y - 12, c); }
/** Somebody small enough for these houses; `wave`: with an arm in the air. */
function person(g: G, x: number, y: number, seed: number, step: number, wave = false, umbrella = false) { const c = [STAFF_COLORS.tech, '#2563eb', '#16a34a', '#db2777', '#7c3aed', '#0f766e'][seed % 6]; R(g, ['#3f2a1d', '#a16207', '#1c1917', '#d6d3d1'][seed % 4], x + 1, y - 9, 3, 1); R(g, '#e7b48f', x + 1, y - 8, 3, 2); R(g, c, x, y - 6, 5, 4); R(g, '#1f2937', x + 1, y - 2, 1, step % 2 ? 1 : 2); R(g, '#1f2937', x + 3, y - 2, 1, step % 2 ? 2 : 1); if (wave) { R(g, c, x + 5, y - 8, 1, 3); R(g, '#e7b48f', x + 5 + (step % 2), y - 10, 2, 2); } if (umbrella) { R(g, '#0f172a', x + 2, y - 12, 1, 4); R(g, ['#ef4444', '#facc15', '#38bdf8'][seed % 3], x - 2, y - 13, 9, 2); R(g, ['#ef4444', '#facc15', '#38bdf8'][seed % 3], x, y - 14, 5, 1); } }

/** Mountains and the rows of houses further back: hundreds of small pieces that hardly ever change, so they are kept as a
 *  picture and only drawn again when one scrolls or the light changes. */
let kept: { key: string; c: HTMLCanvasElement } | null = null;
function backdrop(W: number, cx: number, L: Look, lo: string): HTMLCanvasElement {
  const { night, season } = L, key = [W, cx, lo, night.toFixed(2), season, L.storm].join('|'); if (kept?.key === key) return kept.c; const [c, g] = makeCanvas(W, GROUND);
  // Two rows of mountains, the far one with snow on top.
  for (const [k, base, amp, c, cap] of [[0.05, 92, 34, '#7d93b2', true], [0.12, 108, 22, '#58735f', season === 3]] as const) { const col = mix(shade(c, L), lo, k < 0.1 ? 0.35 : 0.15); for (let x = 0; x < W; x += 2) { const q = (x + cx * k) / 46 + (k < 0.1 ? 0 : 7), y = base - amp * (0.55 + 0.3 * Math.sin(q * 1.7) + 0.22 * Math.sin(q * 3.9 + 1) + 0.08 * Math.sin(q * 9)); R(g, col, x, y, 2, GROUND - y); if (cap && y < base - amp * 0.62) R(g, mix('#ffffff', '#53607f', night * 0.7), x, y, 2, Math.min(9, (base - amp * 0.62 - y) * 0.9)); } }
  // Rows of houses further back.
  for (const [k, hgt, c] of [[0.45, 22, '#4c5a70'], [0.7, 14, '#5d6b80']] as const) for (let i = Math.floor((cx * k) / 22) - 1; i * 22 - cx * k < W; i++) { const q = cityHash('b' + k + i), x = i * 22 - Math.round(cx * k), bh = hgt + (q % 20), y = GROUND - 14 - bh, col = mix(shade(c, L), lo, 0.12); R(g, col, x, y, 19, bh + 14); if (q % 3 === 0) R(g, col, x + 6, y - 5, 5, 5); if (season === 3) R(g, mix(SNOW, '#4b5a78', night * 0.6), x, y - 1, 19, 1); for (let m = 0; m < 6; m++) R(g, night > 0.35 ? ((q >>> m) % 3 === 0 ? '#e9c46a' : '#1b2334') : mix(col, '#ffffff', 0.18), x + 3 + (m % 3) * 5, y + 5 + Math.floor(m / 3) * 8, 2, 3); }
  kept = { key, c }; return c;
}
export interface CityView { x: number; w: number; now: number; calm: boolean; sel: Spot | null }
export function paintCity(g: G, s: SimState, town: Town, v: CityView) {
  const { w: W, now, calm } = v, night = nightOf(s.time), season = seasonOf(s.time), storm = stormNow(s), L: Look = { night, season, now, calm, storm }, t = calm ? 0 : now, cx = Math.round(v.x), l = town.sync(s), min = s.time % 1440, feast = feastNow();
  // The sky, with sun or moon and stars.
  const hi = mix(mix('#5fa8e0', '#0a1024', night), '#2b3446', storm ? 0.6 : 0), lo = mix(mix('#cfe8f7', '#273257', night), '#4b5568', storm ? 0.6 : 0), dusk = Math.max(0, 1 - Math.abs(night - 0.5) * 2) * (storm ? 0.1 : 0.7); for (let i = 0; i < 24; i++) R(g, mix(mix(hi, lo, i / 23), '#f59e5b', dusk * (i / 23) ** 2), 0, i * 6, W, 6);
  if (night > 0.4 && !storm) for (let i = 0; i < 46; i++) { const q = cityHash('star' + i), tw = calm || (Math.floor(now * 1.5) + i) % 7 > 0; if (tw) R(g, i % 5 ? '#94a3b8' : '#f8fafc', q % W, (q >>> 9) % 70); }
  const p = ((min + 1440 - 360) % 1440) / 720, up = p < 1, a = (up ? p : p - 1) * Math.PI, sx = W * 0.12 + W * 0.76 * (up ? p : p - 1), sy = 78 - Math.sin(a) * 62; if (!storm) { if (up) { g.fillStyle = 'rgba(254,240,138,0.25)'; g.beginPath(); g.arc(sx, sy, 13, 0, 7); g.fill(); R(g, '#fde047', sx - 5, sy - 6, 10, 12); R(g, '#fde047', sx - 6, sy - 5, 12, 10); } else { R(g, '#e5e7eb', sx - 4, sy - 5, 8, 10); R(g, '#e5e7eb', sx - 5, sy - 4, 10, 8); R(g, '#cbd5e1', sx - 2, sy - 2, 2, 2); R(g, '#cbd5e1', sx + 1, sy + 1, 2, 2); } }
  for (let i = 0; i < 5; i++) { const q = cityHash('cloud' + i), x = ((((q % 1000) + t * (2 + (i % 3)) - cx * 0.08) % (W + 80)) + W + 80) % (W + 80) - 50, y = 12 + (q >>> 10) % 38, c = storm ? '#374151' : mix('#ffffff', '#3b4668', night * 0.9); g.globalAlpha = storm ? 0.95 : 0.75; R(g, c, x, y + 3, 34, 5); R(g, c, x + 5, y, 16, 4); R(g, c, x + 17, y + 1, 11, 4); g.globalAlpha = 1; }
  // Fireworks on the evenings that have them.
  if (feast && (feast.id === 'newyear' || feast.id === 'swiss') && night > 0.6 && !calm) for (let i = 0; i < 4; i++) { const k = now * 0.45 + i * 0.27, n = Math.floor(k), f = k - n, q = cityHash('fw' + n + '.' + i), bx = 20 + (q % (W - 40)), by = 16 + (q >>> 9) % 40, c = ['#facc15', '#f472b6', '#38bdf8', '#4ade80', '#ef4444'][q % 5]; if (f < 0.3) R(g, '#fde68a', bx, 100 - (f / 0.3) * (100 - by), 1, 3); else if (f < 0.9) for (let m = 0; m < 14; m++) { const r = (f - 0.3) * 38, an = (m / 14) * 6.283; R(g, c, bx + Math.cos(an) * r, by + Math.sin(an) * r + (f - 0.3) * 8, f < 0.7 ? 2 : 1, f < 0.7 ? 2 : 1); } }
  g.drawImage(backdrop(W, cx, L, lo), 0, 0);
  g.save(); g.translate(-cx, 0); const far = town.width(s), vis = (x: number, w: number) => x + w > cx - 6 && x < cx + W + 6;
  // The street, and under it the ground with the fibre.
  R(g, shade(season === 3 ? '#cdd6e2' : '#9aa1ab', L), 0, GROUND, far, 3); R(g, shade('#6b7280', L), 0, GROUND + 3, far, 1); R(g, shade(season === 3 ? '#4d5663' : '#3a404b', L), 0, GROUND + 4, far, 15); for (let x = Math.floor(cx / 16) * 16; x < cx + W + 16; x += 16) R(g, shade('#d6d3a8', L), x, GROUND + 11, 8, 1); R(g, '#5a4632', 0, GROUND + 19, far, CITY_H - GROUND - 19); R(g, '#6d563d', 0, GROUND + 19, far, 2);
  for (let i = Math.floor(cx / 13) - 1; i * 13 < cx + W; i++) { const q = cityHash('stone' + i); R(g, q % 2 ? '#7a6248' : '#483726', i * 13 + (q % 9), GROUND + 24 + ((q >>> 6) % 28), 2 + (q % 3), 2); }
  const pipe = GROUND + 36, col = CO_COLORS[s.company.color] ?? CO_COLORS[0], hx = HQ_X + 40, last = Math.max(hx, ...l.map((c) => town.x(c.id) + 22)); R(g, '#241a10', hx - 2, GROUND + 4, 5, pipe - GROUND - 1); R(g, '#241a10', hx, pipe - 2, last - hx + 2, 5); R(g, mix(col, '#000000', 0.45), hx, GROUND + 4, 1, pipe - GROUND - 4); R(g, mix(col, '#000000', 0.45), hx, pipe, last - hx + 1, 1);
  headquarters(g, s, L, l.filter((c) => houseOf(s, c) === 'down').length);
  tree(g, HQ_X + HQ_W + 5, L, true); if (vis(FIRST - 14, 10)) tree(g, FIRST - 14, L);
  const mine = new Set(town.at.values()); for (let i = Math.max(0, Math.floor((cx - FIRST) / SLOT)); i < town.slots(); i++) { const x = FIRST + i * SLOT; if (x > cx + W) break; if (!mine.has(i)) home(g, x, cityHash('home' + i), L); if (i % 4 === 3) tree(g, x + SLOT - 7, L); }
  if (s.rival?.on && vis(town.rivalX(), 64)) rival(g, town.rivalX(), s, L);
  const tops = new Map<string, number>();
  for (const c of l) {
    const x = town.x(c.id), st = houseOf(s, c), q = cityHash(c.id + c.cust), bx = x + 22; if (vis(x, SLOT)) {
      tops.set(c.id, house(g, x, c.req.svc, c.tier, q, st, L)); const ok = st === 'ok', bad = st === 'down'; R(g, '#241a10', bx - 2, GROUND + 4, 5, pipe - GROUND - 4); R(g, bad ? '#7f1d1d' : st === 'new' ? '#57534e' : mix(col, '#000000', 0.45), bx, GROUND + 4, 1, pipe - GROUND - 4); R(g, ok ? '#4ade80' : bad ? '#ef4444' : st === 'slow' ? '#f59e0b' : '#a8a29e', bx - 1, GROUND + 3, 3, 3);
      if (c.eco) { R(g, '#1e3a8a', x + 14, tops.get(c.id)! + 2, 12, 2); } if (bad) { line(g, '#ef4444', bx - 3, GROUND + 23, bx + 3, GROUND + 29); line(g, '#ef4444', bx + 3, GROUND + 23, bx - 3, GROUND + 29); }
    }
    // Light on its way: down from the headquarters, along the pipe, and up to the house.
    if (st !== 'ok' && st !== 'slow') continue; const len = bx - hx + 60, many = calm ? 1 : 1 + Math.min(3, Math.floor(Math.log2(1 + c.traffic / 40))); for (let i = 0; i < many; i++) { const d = (((calm ? 0 : now * (st === 'slow' ? 26 : 74)) + (q % 997) + (i * len) / many) % len) | 0, px = d < 30 ? hx : d < len - 30 ? hx + d - 30 : bx, py = d < 30 ? GROUND + 4 + d : d < len - 30 ? pipe : pipe - (d - (len - 30)); if (px > cx - 3 && px < cx + W + 3) { R(g, st === 'slow' ? '#f59e0b' : '#fef9c3', px - 1, py, 3, 1); R(g, st === 'slow' ? '#f59e0b' : '#ffffff', px, py); } }
  }
  // People on the pavement and cars, more of them the more is going on.
  const busy = l.length, folk = calm ? 3 : Math.min(26, 4 + Math.floor(busy * 0.7) - Math.round(night * 3)); for (let i = 0; i < folk; i++) { const q = cityHash('p' + i), dir = q % 2 ? 1 : -1, x = ((((q % far) + dir * t * (5 + (q % 5))) % far) + far) % far; if (vis(x, 8)) person(g, Math.round(x), GROUND + 3 - (q % 2), q >>> 3, Math.floor(t * 4 + i), false, storm); }
  const cars = calm ? 2 : Math.min(18, 2 + Math.floor(busy / 3)); for (let i = 0; i < cars; i++) { const q = cityHash('car' + i), dir = i % 2 ? 1 : -1, v2 = 20 + (q % 18), x = Math.round(((((q % far) + dir * t * v2) % far) + far) % far), y = GROUND + (dir > 0 ? 12 : 5); if (!vis(x, 20)) continue; const c = ['#ef4444', '#3b82f6', '#f8fafc', '#facc15', '#22c55e', '#64748b'][q % 6]; R(g, 'rgba(0,0,0,0.35)', x, y + 5, 15, 2); R(g, shade(c, L), x, y + 1, 15, 4); R(g, shade(c, L), x + 3, y - 2, 9, 3); R(g, '#1e293b', x + 4, y - 1, 3, 2); R(g, '#1e293b', x + 8, y - 1, 3, 2); R(g, '#0b0f14', x + 2, y + 4, 3, 2); R(g, '#0b0f14', x + 10, y + 4, 3, 2); if (night > 0.35) { R(g, '#fef9c3', dir > 0 ? x + 14 : x, y + 2); g.globalAlpha = 0.2; R(g, '#fef9c3', dir > 0 ? x + 15 : x - 12, y + 1, 12, 4); g.globalAlpha = 1; } }
  // What is the matter with whom, and who is waving.
  for (const c of l) { const y = tops.get(c.id); if (y === undefined) continue; const st = houseOf(s, c), x = town.x(c.id) + 22, hop = calm ? 0 : Math.floor(now * 2) % 2; if (s.city?.who === c.id) { person(g, x + 11, GROUND + 2, cityHash(c.id), Math.floor(t * 5), true); bubble(g, x, y - hop, '#db2777', '♥', '#fdf2f8'); } else if (st === 'down') bubble(g, x, y - hop, '#b91c1c', '!', '#fee2e2'); else if (st === 'slow') bubble(g, x, y, '#b45309', '…', '#fef3c7'); else if (st === 'new') bubble(g, x, y, '#475569', '?', '#e2e8f0'); }
  const z = v.sel, yy = calm ? 0 : Math.floor(now * 6); if (z?.k === 'house' && town.at.has(z.id)) { const x = town.x(z.id), y = (tops.get(z.id) ?? 60) - 3; dashRect(g, '#ffffff', { x: x - 1, y, w: 46, h: GROUND - y + 2 }, yy); } else if (z?.k === 'hq') dashRect(g, '#ffffff', { x: HQ_X - 2, y: GROUND - 90, w: HQ_W + 4, h: 92 }, yy); else if (z?.k === 'rival' && s.rival?.on) dashRect(g, '#ffffff', { x: town.rivalX() - 2, y: GROUND - 90, w: 64, h: 92 }, yy);
  g.restore();
  // Weather in front of everything.
  if (storm && !calm) for (let i = 0; i < 70; i++) { const q = cityHash('r' + i), x = ((q % W) + now * 60) % W, y = ((q >>> 8) + now * 260) % GROUND; R(g, 'rgba(186,214,240,0.5)', W - x, y, 1, 5); } else if (season === 3 && !calm) for (let i = 0; i < 44; i++) { const q = cityHash('f' + i); R(g, '#ffffff', (((q % W) + Math.sin(now * 0.7 + i) * 6 + now * 3) % W + W) % W, ((q >>> 8) + now * (9 + (i % 5) * 3)) % GROUND); }
}
