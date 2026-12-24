// The gate: outside a night of clouds and cables, a belt with packets, the scanner in the wall, and behind it the quiet
// hall. 320 by 92 pixels.
import type { Gate, NetDoor, Packet } from '@dcs/shared';
import { R, frame, tiny, tinyW, type G } from './draw';

export const GA_W = 320, GA_H = 92;
const COL: Record<NetDoor, [string, string, string]> = { web: ['#2563eb', '#93c5fd', 'WEB'], mail: ['#f8fafc', '#cbd5e1', ''], shell: ['#111827', '#4ade80', '>_'], db: ['#7c3aed', '#c4b5fd', 'DB'], print: ['#e7e5e4', '#78716c', 'PRN'] };
/** A packet, 22 by 18 pixels; its seal shows only at the gate. */
export function packet(g: G, p: Packet, x: number, y: number, near: boolean) {
  const [c, l, t] = COL[p.door]; R(g, 'rgba(0,0,0,0.3)', x + 1, y + 17, 21, 2);
  if (p.door === 'mail') { R(g, c, x, y + 3, 22, 14); R(g, l, x, y + 16, 22, 1); for (let i = 0; i < 11; i++) { const h = y + 3 + Math.floor(i * 0.7); R(g, '#94a3b8', x + i, h, 1, 1); R(g, '#94a3b8', x + 21 - i, h, 1, 1); } }
  else if (p.door === 'db') { R(g, c, x + 2, y + 2, 18, 15); R(g, l, x + 2, y + 1, 18, 3); R(g, '#5b21b6', x + 2, y + 7, 18, 1); R(g, '#5b21b6', x + 2, y + 12, 18, 1); tiny(g, t, x + 7, y + 8 - 4 + 5, '#ffffff'); }
  else { R(g, c, x, y + 1, 22, 16); R(g, l, x, y + 1, 22, 2); if (t) tiny(g, t, x + Math.floor((22 - tinyW(t)) / 2), y + 7, p.door === 'shell' ? l : p.door === 'print' ? '#44403c' : '#ffffff'); }
  if (p.file) { R(g, '#fef3c7', x + 15, y - 2, 6, 7); R(g, '#a16207', x + 16, y, 4, 1); R(g, '#a16207', x + 16, y + 2, 3, 1); }
  if (near) { R(g, p.seal ? '#dc2626' : '#7f1d1d', x + 8, y + 12, 6, 6); if (p.seal) R(g, '#fca5a5', x + 9, y + 13, 2, 2); else { R(g, '#0b0f14', x + 10, y + 12, 1, 3); R(g, '#0b0f14', x + 11, y + 15, 1, 3); R(g, '#0b0f14', x + 12, y + 14, 1, 1); } }
}
/** What has just left the gate, and how. */
export interface Gone { p: Packet; at: number; pass: boolean; right: boolean }
export function gatePic(g: G, e: Gate, now: number, slide: number, gone: Gone[], calm: boolean) {
  // Outside: a night sky, clouds with little lights, and far-away houses.
  R(g, '#0b1026', 0, 0, 196, GA_H); for (let i = 0; i < 26; i++) R(g, '#475569', (i * 47) % 190, (i * 29) % 40, 1, 1);
  for (const [x, y, w] of [[8, 14, 34], [70, 8, 46], [130, 20, 30]]) { const d = calm ? 0 : Math.round(Math.sin(now * 0.3 + x) * 3); R(g, '#1e293b', x + d, y, w, 9); R(g, '#1e293b', x + 6 + d, y - 4, w - 14, 5); R(g, '#334155', x + 6 + d, y - 4, w - 14, 1); for (let k = 0; k < 3; k++) R(g, Math.floor(now * 3 + k + x) % 3 || calm ? '#22d3ee' : '#0e7490', x + 8 + k * 8 + d, y + 4, 2, 1); }
  for (let i = 0; i < 12; i++) { const h = 10 + ((i * 13) % 15); R(g, '#111a33', i * 17, 56 - h, 13, h); for (let k = 0; k < 3; k++) if ((i * 7 + k * 5) % 4) R(g, '#facc15', i * 17 + 3 + (k % 2) * 5, 58 - h + k * 4, 2, 2); }
  // Inside: racks with quiet lights.
  R(g, '#1f2937', 224, 0, 96, GA_H); R(g, '#374151', 224, 56, 96, 36); for (let x = 224; x < 320; x += 16) R(g, '#2b3644', x, 56, 1, 36);
  for (let i = 0; i < 3; i++) { const x = 240 + i * 26; frame(g, x, 14, 20, 42, '#0b0f14', '#475569'); for (let y = 0; y < 7; y++) { R(g, '#1e293b', x + 2, 17 + y * 5, 16, 4); const bad = e.hearts < 1.5 && (i + y) % 3 === 0; R(g, bad ? '#ef4444' : (Math.floor(now * 4) + i * 3 + y) % 4 || calm ? '#4ade80' : '#14532d', x + 14, 18 + y * 5, 2, 2); } }
  // The belt.
  R(g, '#0b0f14', 0, 74, GA_W, 6); R(g, '#374151', 0, 73, GA_W, 1); const roll = calm ? 0 : Math.floor(slide * 4) % 8; for (let x = -8 + roll; x < GA_W; x += 8) R(g, '#1f2937', x, 75, 4, 4); R(g, '#111827', 0, 80, GA_W, 12); for (let x = 10; x < GA_W; x += 44) R(g, '#1f2937', x, 80, 6, 12);
  // Packets waiting, the first one at the gate.
  e.belt.forEach((p, i) => { const x = Math.round(152 - i * 31 - Math.max(0, 1 - Math.min(1, p.id === e.belt[0]?.id ? p.wait * 5 + (i ? 0 : slide > 0 ? 1 : 0) : 1)) * 12); packet(g, p, x, 55, i === 0); });
  // The wall with its opening, and the scanner over it.
  R(g, '#7c2d12', 188, 0, 36, GA_H); for (let y = 0; y < GA_H; y += 8) for (let x = 0; x < 36; x += 12) { R(g, '#9a3412', 188 + x + ((y / 8) % 2 ? 6 : 0) - (x + ((y / 8) % 2 ? 6 : 0) > 24 ? 0 : 0), y, Math.min(11, 36 - x - ((y / 8) % 2 ? 6 : 0)), 7); } R(g, '#0b0f14', 192, 48, 28, 26); R(g, '#f59e0b', 188, 46, 36, 2);
  const last = gone.at(-1), lit = last && now - last.at < 0.5 ? (last.right ? '#4ade80' : '#ef4444') : e.belt.length ? '#facc15' : '#334155'; frame(g, 196, 30, 20, 13, '#0b0f14', '#94a3b8'); R(g, lit, 200, 33, 12, 7); if (e.belt.length && !calm) { g.globalAlpha = 0.35; R(g, '#facc15', 150, 54 + Math.floor((now * 14) % 20), 26, 1); g.globalAlpha = 1; }
  // Let in: through the wall into the hall. Kept out: down through a flap.
  for (const q of gone) { const k = (now - q.at) / 0.6; if (k > 1) continue; if (q.pass) { if (k > 0.35) packet(g, q.p, Math.round(200 + k * 90), 55, false); } else { g.globalAlpha = 1 - k; packet(g, q.p, 152, Math.round(55 + k * k * 34), true); g.globalAlpha = 1; } }
  // The guard robot, whose face shows how it is going.
  R(g, '#94a3b8', 168, 8, 14, 11); R(g, '#cbd5e1', 168, 8, 14, 1); R(g, '#0b0f14', 170, 11, 10, 5); const f = last && now - last.at < 0.8 ? last.right : null; R(g, f === false ? '#ef4444' : '#22d3ee', 172, f === true ? 12 : 13, 2, f === true ? 1 : 2); R(g, f === false ? '#ef4444' : '#22d3ee', 176, f === true ? 12 : 13, 2, f === true ? 1 : 2); R(g, '#64748b', 174, 19, 2, 3); R(g, '#64748b', 172, 4, 1, 4); R(g, f === false ? '#ef4444' : '#4ade80', 171, 2, 3, 3); R(g, '#64748b', 182, 12, 6, 2);
}
