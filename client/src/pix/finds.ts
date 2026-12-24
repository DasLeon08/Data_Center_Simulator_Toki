// The 24 finds from the history of computing, painted small (24 by 20 pixels): as they lie on the floor, stand in the
// showcase, and, enlarged, on their card.
import type { FindState } from '@dcs/shared';
import { R, frame, makeCanvas, tiny, type G } from './draw';

export const FIND_W = 24, FIND_H = 20;
const W = '#a16207', WL = '#ca8a04', WD = '#713f12', K = '#1c1917', GR = '#9ca3af', GD = '#4b5563', GL = '#e5e7eb';
export const FIND_PIC: Record<string, (g: G) => void> = {
  abacus: (g) => { R(g, WD, 1, 2, 22, 16); R(g, '#fef3c7', 3, 4, 18, 12); for (let i = 0; i < 4; i++) { R(g, K, 3, 5 + i * 3, 18, 1); for (let k = 0; k < 5; k++) R(g, ['#dc2626', '#2563eb', '#16a34a', '#d97706'][i], 4 + k * 2 + (k > 2 - (i % 3) ? 7 : 0), 4 + i * 3, 2, 3); } R(g, WL, 1, 2, 22, 1); },
  sliderule: (g) => { R(g, '#f5f5f4', 0, 7, 24, 7); R(g, '#d6d3d1', 0, 13, 24, 1); R(g, '#fde68a', 2, 9, 22, 3); for (let i = 1; i < 23; i += 2) { R(g, K, i, 7, 1, i % 4 === 1 ? 2 : 1); R(g, K, i, 12, 1, 1); } for (let i = 4; i < 23; i += 3) R(g, '#b91c1c', i, 10, 1, 1); R(g, 'rgba(147,197,253,0.7)', 11, 5, 5, 11); R(g, GD, 11, 5, 5, 1); R(g, GD, 11, 15, 5, 1); R(g, '#dc2626', 13, 6, 1, 9); },
  tube: (g) => { R(g, 'rgba(191,219,254,0.45)', 8, 1, 8, 13); R(g, 'rgba(191,219,254,0.45)', 7, 3, 10, 10); R(g, '#e0f2fe', 8, 3, 1, 7); R(g, GD, 10, 4, 4, 7); R(g, '#f97316', 11, 5, 2, 5); R(g, '#fde047', 11, 7, 2, 2); R(g, K, 7, 13, 10, 3); R(g, GR, 7, 13, 10, 1); for (const x of [8, 11, 15]) R(g, '#d6d3d1', x, 16, 1, 3); },
  transistor: (g) => { R(g, K, 7, 3, 10, 8); R(g, '#374151', 8, 2, 8, 1); R(g, '#374151', 7, 3, 1, 8); R(g, GL, 9, 5, 5, 1); R(g, GL, 9, 7, 3, 1); for (const x of [8, 11, 14]) { R(g, GL, x, 11, 2, 7); R(g, GR, x + 1, 11, 1, 7); } },
  calculator: (g) => { R(g, '#292524', 5, 0, 14, 20); R(g, '#44403c', 5, 0, 14, 1); R(g, '#450a0a', 7, 2, 10, 4); tiny(g, '35', 9, 2, '#ef4444'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) R(g, y === 0 ? '#3b82f6' : x === 3 ? '#f59e0b' : GL, 7 + x * 3 - (x === 3 ? 0 : 0), 8 + y * 3, 2, 2); },
  chip: (g) => { for (let i = 0; i < 8; i++) { R(g, '#d4a72c', 3 + i * 2 + (i > 3 ? 1 : 0), 4, 1, 3); R(g, '#d4a72c', 3 + i * 2 + (i > 3 ? 1 : 0), 13, 1, 3); } R(g, '#f5f5f4', 2, 6, 20, 8); R(g, '#d6d3d1', 2, 13, 20, 1); R(g, '#d4a72c', 8, 7, 8, 6); R(g, '#a16207', 10, 8, 4, 4); R(g, K, 3, 8, 1, 1); },
  punchcard: (g) => { R(g, '#fde9b8', 0, 3, 24, 14); R(g, '#e7c98a', 0, 16, 24, 1); R(g, 'rgba(0,0,0,0)', 0, 0, 1, 1); g.clearRect(0, 3, 3, 1); g.clearRect(0, 4, 2, 1); g.clearRect(0, 5, 1, 1); const h = [3, 7, 1, 9, 5, 2, 8, 4, 6, 0, 7]; h.forEach((y, i) => R(g, '#78350f', 3 + i * 2 - (i > 9 ? 1 : 0), 5 + y, 1, 2)); R(g, '#c9a35f', 3, 4, 18, 1); },
  corememory: (g) => { R(g, '#14532d', 1, 1, 22, 18); R(g, '#22c55e', 1, 1, 22, 1); for (let i = 0; i < 5; i++) { R(g, '#f59e0b', 3, 4 + i * 3, 18, 1); R(g, '#ef4444', 4 + i * 4, 2, 1, 16); } for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { R(g, '#0c0a09', 3 + x * 4, 3 + y * 3, 3, 3); R(g, (x + y) % 3 ? '#57534e' : '#a8a29e', 4 + x * 4, 4 + y * 3, 1, 1); } },
  floppy8: (g) => { R(g, '#1f2937', 2, 0, 20, 20); R(g, '#374151', 2, 0, 20, 1); R(g, '#f8fafc', 4, 1, 12, 4); R(g, '#94a3b8', 5, 2, 8, 1); R(g, '#94a3b8', 5, 4, 5, 1); R(g, '#0b0f14', 9, 8, 6, 6); R(g, '#78350f', 10, 9, 4, 4); R(g, '#0b0f14', 11, 15, 2, 5); R(g, '#92400e', 11, 16, 2, 3); R(g, '#0b0f14', 21, 4, 1, 2); },
  cassette: (g) => { R(g, '#e5e7eb', 0, 3, 24, 14); R(g, '#9ca3af', 0, 16, 24, 1); R(g, '#f97316', 2, 4, 20, 7); R(g, '#fff7ed', 3, 5, 18, 2); R(g, '#78716c', 4, 5, 9, 1); R(g, K, 5, 8, 14, 3); for (const x of [6, 15]) { R(g, GL, x, 8, 3, 3); R(g, K, x + 1, 9, 1, 1); } R(g, '#451a03', 9, 9, 6, 1); R(g, '#d1d5db', 5, 13, 14, 4); for (const x of [7, 11, 16]) R(g, K, x, 14, 1, 1); },
  floppy3: (g) => { R(g, '#1d4ed8', 3, 1, 18, 18); R(g, '#3b82f6', 3, 1, 18, 1); R(g, '#1d4ed8', 20, 1, 1, 1); R(g, '#cbd5e1', 7, 1, 10, 6); R(g, '#1e3a8a', 13, 2, 2, 4); R(g, '#f8fafc', 5, 10, 14, 9); for (let i = 0; i < 3; i++) R(g, '#94a3b8', 7, 12 + i * 2, 10 - i * 3, 1); g.clearRect(20, 1, 1, 1); },
  tapereel: (g) => { const c = (r: number, k: string) => { for (let y = -r; y <= r; y++) { const n = Math.round(Math.sqrt(r * r - y * y + r * 0.6)); R(g, k, 12 - n, 10 + y, n * 2, 1); } }; c(9, '#94a3b8'); c(8, '#451a03'); c(5, '#cbd5e1'); c(2, '#1e293b'); for (const [x, y] of [[11, 5], [7, 11], [15, 11]]) R(g, '#64748b', x, y, 2, 2); R(g, '#e2e8f0', 6, 3, 3, 1); },
  morse: (g) => { R(g, WD, 1, 14, 22, 4); R(g, WL, 1, 14, 22, 1); R(g, '#d4a72c', 5, 9, 14, 2); R(g, '#a16207', 5, 11, 14, 1); R(g, '#d4a72c', 10, 6, 3, 8); R(g, K, 1, 5, 6, 3); R(g, '#374151', 1, 5, 6, 1); R(g, '#d4a72c', 3, 8, 2, 2); R(g, '#d4a72c', 17, 11, 2, 3); R(g, '#dc2626', 19, 12, 4, 1); },
  telex: (g) => { R(g, '#fef3c7', 0, 5, 24, 10); R(g, '#e7c98a', 0, 14, 24, 1); const p = [22, 17, 5, 30, 9, 12, 21, 3, 26, 14]; p.forEach((v, i) => { for (let b = 0; b < 5; b++) if (v & (1 << b)) R(g, '#713f12', 2 + i * 2, 6 + b * 2 - (b > 2 ? 1 : 0), 1, 1); }); for (let i = 1; i < 23; i += 2) R(g, '#a16207', i, 10, 1, 1); R(g, '#fde68a', 21, 2, 3, 6); R(g, '#fef3c7', 0, 12, 3, 5); },
  coupler: (g) => { R(g, '#44403c', 0, 9, 24, 9); R(g, '#57534e', 0, 9, 24, 1); for (const x of [1, 15]) { R(g, K, x, 6, 8, 6); R(g, '#292524', x + 1, 5, 6, 1); R(g, '#78716c', x + 2, 7, 4, 2); } R(g, '#dc2626', 11, 12, 2, 2); R(g, '#4ade80', 11, 15, 2, 1); R(g, '#a8a29e', 2, 15, 6, 1); R(g, '#e5e7eb', 2, 1, 20, 3); R(g, '#9ca3af', 2, 3, 20, 1); R(g, '#e5e7eb', 2, 1, 5, 5); R(g, '#e5e7eb', 17, 1, 5, 5); },
  coax: (g) => { for (let i = 0; i < 3; i++) { R(g, '#eab308', 2 + i, 3 + i * 5, 18 - i, 3); R(g, '#a16207', 2 + i, 5 + i * 5, 18 - i, 1); } R(g, '#eab308', 19, 3, 3, 8); R(g, '#eab308', 1, 8, 3, 8); R(g, GR, 17, 12, 5, 5); R(g, GL, 17, 12, 5, 1); R(g, '#b45309', 22, 14, 2, 1); R(g, K, 6, 4, 1, 1); R(g, K, 11, 4, 1, 1); R(g, K, 16, 4, 1, 1); },
  modem: (g) => { R(g, '#d6d3d1', 0, 7, 24, 9); R(g, '#f5f5f4', 0, 7, 24, 1); R(g, '#a8a29e', 0, 15, 24, 1); R(g, K, 2, 10, 20, 3); for (let i = 0; i < 6; i++) R(g, i % 3 === 2 ? '#7f1d1d' : '#ef4444', 4 + i * 3, 11, 2, 1); R(g, '#78716c', 2, 16, 3, 1); R(g, '#78716c', 19, 16, 3, 1); R(g, '#57534e', 20, 3, 1, 4); R(g, '#57534e', 16, 3, 5, 1); },
  pager: (g) => { R(g, K, 2, 3, 20, 13); R(g, '#374151', 2, 3, 20, 1); R(g, '#84a98c', 5, 6, 14, 5); tiny(g, '0815', 5, 6, '#1b2e1f'); R(g, '#57534e', 5, 13, 4, 2); R(g, '#dc2626', 16, 13, 3, 2); R(g, '#292524', 7, 16, 10, 2); },
  typekey: (g) => { R(g, '#1c1917', 5, 1, 14, 10); R(g, '#e7e5e4', 4, 2, 1, 8); R(g, '#e7e5e4', 19, 2, 1, 8); R(g, '#e7e5e4', 5, 1, 14, 1); R(g, '#a8a29e', 5, 10, 14, 1); R(g, '#f5f5f4', 10, 4, 4, 1); R(g, '#f5f5f4', 10, 3, 1, 5); R(g, '#f5f5f4', 13, 3, 1, 5); R(g, '#f5f5f4', 11, 7, 3, 1); R(g, '#f5f5f4', 13, 8, 2, 1); R(g, GR, 11, 11, 2, 7); R(g, GD, 6, 17, 12, 2); },
  lightpen: (g) => { for (let i = 0; i < 12; i++) R(g, i < 2 ? '#fde047' : i < 4 ? '#a8a29e' : '#374151', 3 + i, 16 - i, 3, 3); R(g, '#6b7280', 8, 11, 1, 1); R(g, '#6b7280', 11, 8, 1, 1); R(g, K, 15, 3, 5, 2); R(g, K, 19, 3, 2, 8); R(g, K, 17, 10, 3, 2); R(g, K, 16, 11, 2, 6); R(g, 'rgba(253,224,71,0.35)', 0, 15, 5, 5); },
  trackball: (g) => { R(g, '#78716c', 2, 10, 20, 8); R(g, '#a8a29e', 2, 10, 20, 1); R(g, '#57534e', 2, 17, 20, 1); R(g, '#b91c1c', 7, 3, 10, 9); R(g, '#b91c1c', 8, 2, 8, 11); R(g, '#7f1d1d', 7, 9, 10, 2); R(g, '#fca5a5', 9, 4, 3, 2); R(g, K, 13, 5, 1, 1); R(g, K, 15, 6, 1, 1); R(g, '#1c1917', 4, 14, 3, 2); R(g, '#1c1917', 17, 14, 3, 2); },
  woodmouse: (g) => { R(g, W, 3, 6, 17, 10); R(g, WL, 3, 6, 17, 1); R(g, WD, 3, 15, 17, 1); for (const y of [9, 12]) R(g, '#8a5a10', 5, y, 12, 1); R(g, '#dc2626', 16, 4, 3, 2); R(g, K, 4, 16, 3, 2); R(g, K, 15, 16, 3, 2); R(g, '#d6d3d1', 20, 10, 4, 1); R(g, '#d6d3d1', 23, 5, 1, 6); },
  fanfold: (g) => { for (let k = 0; k < 3; k++) { const y = 2 + k * 5, x = k % 2 ? 1 : 0; R(g, '#f8fafc', x, y, 22, 5); R(g, '#bbf7d0', x + 3, y + 1, 16, 1); R(g, '#bbf7d0', x + 3, y + 3, 16, 1); R(g, '#cbd5e1', x, y + 4, 22, 1); for (let i = 0; i < 2; i++) { R(g, '#64748b', x + 1, y + i * 2 + 1, 1, 1); R(g, '#64748b', x + 20, y + i * 2 + 1, 1, 1); } R(g, '#334155', x + 4, y + 1, 7 - k * 2, 1); } R(g, '#94a3b8', 1, 17, 22, 1); },
  joystick: (g) => { R(g, K, 3, 12, 18, 6); R(g, '#374151', 3, 12, 18, 1); R(g, '#292524', 7, 10, 10, 2); R(g, '#1f2937', 10, 3, 4, 8); R(g, '#111827', 9, 1, 6, 4); R(g, '#dc2626', 10, 0, 3, 1); R(g, '#dc2626', 5, 14, 3, 2); R(g, '#f97316', 5, 14, 3, 1); R(g, '#4b5563', 21, 15, 3, 1); },
};

/** A find on a small canvas; `dark`: only its outline, for those not found yet. */
const kept = new Map<string, HTMLCanvasElement>();
export function findPic(id: string, dark = false): HTMLCanvasElement {
  const key = id + (dark ? '-' : ''); let c = kept.get(key); if (c) return c;
  const [cv, g] = makeCanvas(FIND_W, FIND_H); FIND_PIC[id]?.(g);
  if (dark) { g.globalCompositeOperation = 'source-in'; R(g, '#3a434d', 0, 0, FIND_W, FIND_H); g.globalCompositeOperation = 'source-over'; }
  kept.set(key, (c = cv)); return c;
}
export const findUrl = (id: string, dark = false) => findPic(id, dark).toDataURL();
/** The thing on the floor at half its size, with a glint now and then that catches the eye from afar. */
export function findFloor(g: G, cur: NonNullable<FindState['cur']>, x: number, y: number, now: number, calm: boolean) {
  R(g, 'rgba(0,0,0,0.3)', x - 6, y - 2, 13, 3);
  g.imageSmoothingEnabled = false; g.drawImage(findPic(cur.id), 0, 0, FIND_W, FIND_H, x - 8, y - 14, 16, 13);
  const k = calm ? 2 : Math.floor((now * 6) % 14), s = [0, 1, 2, 3, 2, 1][k] ?? -1; if (s < 0) return;
  const c = '#fef9c3', gx = x + 7, gy = y - 14; R(g, c, gx, gy - s, 1, s * 2 + 1); R(g, c, gx - s, gy, s * 2 + 1, 1); if (s > 1) R(g, '#ffffff', gx - 1, gy - 1, 3, 3);
}
/** The showcase: six things of one row behind glass, dark where one is still missing. */
export function vitrine(g: G, w: number, h: number, ids: string[], got: string[]) {
  R(g, '#713f12', 0, h - 9, w, 9); R(g, '#a16207', 0, h - 9, w, 1); R(g, '#451a03', 0, h - 1, w, 1); frame(g, 0, 0, w, h - 8, '#1f2937', '#94a3b8'); R(g, '#fde68a', 2, 1, w - 4, 1); const cw = Math.floor((w - 4) / 3), mid = Math.floor((h - 9) / 2);
  R(g, '#cbd5e1', 1, mid, w - 2, 1); R(g, '#cbd5e1', 1, h - 10, w - 2, 1);
  ids.forEach((id, i) => { const x = 2 + (i % 3) * cw + Math.floor((cw - 14) / 2), y = i < 3 ? mid - 12 : h - 22; g.imageSmoothingEnabled = false; g.drawImage(findPic(id, !got.includes(id)), 0, 0, FIND_W, FIND_H, x, y, 14, 12); });
  g.globalAlpha = 0.16; R(g, '#ffffff', 3, 2, 4, h - 13); R(g, '#ffffff', 9, 2, 2, h - 13); g.globalAlpha = 1;
}
