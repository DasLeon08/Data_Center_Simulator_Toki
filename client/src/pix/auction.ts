// The auction room: curtains, the auctioneer with the hammer, the lot on its stand, three others with paddles on the left
// and the own chair on the right. 300 by 118 pixels.
import { FURN_BY_ID, HAMMER, PARTS, type Auction, type BidderId, type Look, type SimState } from '@dcs/shared';
import { R, dashRect, frame, text, tiny, tinyW, type G } from './draw';
import { FURN_SIZES, furnPic } from './furn';
import { JACKETS, PLAYER_COLORS } from './pal';
import { TECH_H, crate, technician } from './sprites';

export const AU_W = 300, AU_H = 118;
const LOOK: Record<BidderId, [string, string, string, string]> = { rost: ['#b45309', '#fbbf24', 'cap', 'vest'], luethi: ['#16a34a', '#16a34a', 'beanie', 'plain'], polar: ['#1d4ed8', '#1d4ed8', 'headset', 'tie'], kolb: ['#111827', '#111827', 'jonas', 'tie'], bit: ['#7c3aed', '#7c3aed', 'jonas', 'coat'], stille: ['#374151', '#374151', 'hair', 'plain'] };
const KIND: Record<string, string> = { cpu: 'CPU', ram: 'RAM', disk: 'DISK', psu: 'PSU', nic: 'NIC', gpu: 'GPU', mb: 'MB', case: 'CASE', switch: 'SW', fan: 'FAN' };
const seats = [[34, 76], [74, 84], [34, 100]] as const;

function paddle(g: G, x: number, y: number, n: string, c: string) { R(g, '#a16207', x + 5, y + 9, 2, 6); frame(g, x, y, 12, 10, c, '#111827'); tiny(g, n, x + Math.floor((12 - tinyW(n)) / 2), y + 3, '#111827'); }
/** `since`: seconds since the last bid and since the hammer fell; `names`: what stands under the others. */
export function auctionPic(g: G, s: SimState, a: Auction, me: { col: number; look?: Look | null; id: string }, now: number, since: { bid: number; sold: number }, calm: boolean) {
  // Wall, curtains, floor.
  R(g, '#3b1d2a', 0, 0, AU_W, AU_H); for (let x = 0; x < AU_W; x += 12) { R(g, '#5b2436', x, 0, 7, 62); R(g, '#7a3048', x + 1, 0, 2, 62); } R(g, '#d4a72c', 0, 0, AU_W, 3); R(g, '#a16207', 0, 3, AU_W, 1); for (let x = 6; x < AU_W; x += 24) { R(g, '#d4a72c', x, 4, 10, 2); R(g, '#d4a72c', x + 2, 6, 6, 1); }
  R(g, '#8b5e34', 0, 62, AU_W, AU_H - 62); for (let y = 62; y < AU_H; y += 8) { R(g, '#7a5230', 0, y, AU_W, 1); for (let x = (y % 16) * 2; x < AU_W; x += 40) R(g, '#7a5230', x, y, 1, 8); } R(g, 'rgba(0,0,0,0.25)', 0, 62, AU_W, 2);
  // A carpet to the stand, and light on it.
  R(g, '#7f1d1d', 112, 74, 96, 44); R(g, '#b91c1c', 114, 76, 92, 42); g.globalAlpha = 0.13; for (let i = 0; i < 5; i++) R(g, '#fef9c3', 130 - i * 4, 4, 60 + i * 8, 76); g.globalAlpha = 1;
  // The lot on its stand.
  const l = a.lots[a.i], sold = a.gap > 0, cx = 160, top = 72; R(g, '#e5e7eb', cx - 26, top, 52, 4); R(g, '#9ca3af', cx - 26, top + 3, 52, 1); R(g, '#cbd5e1', cx - 20, top + 4, 40, 14); R(g, '#94a3b8', cx - 20, top + 16, 40, 2); tiny(g, 'NR ' + (a.i + 1), cx - 9, top + 8, '#475569');
  if (l.k === 'furn' && l.furn) { const [w, h] = FURN_SIZES[l.furn], wall = FURN_BY_ID[l.furn]?.wall; furnPic(g, l.furn, cx - (w >> 1), top - h - (wall ? 6 : 0) + 1, { c: 0, on: true, now }); }
  else if (l.k === 'box') { R(g, '#a16207', cx - 15, top - 26, 30, 26); R(g, '#ca8a04', cx - 15, top - 26, 30, 2); for (const y of [-18, -10]) R(g, '#854d0e', cx - 15, top + y, 30, 1); R(g, '#713f12', cx - 15, top - 26, 2, 26); R(g, '#713f12', cx + 13, top - 26, 2, 26); text(g, '?', cx - 2, top - 19, '#1c1917'); if (!calm && Math.floor(now * 1.3) % 5 === 0) R(g, '#ca8a04', cx - 15, top - 28, 30, 2); }
  else { const n = Math.min(3, Math.max(1, Math.ceil(l.n / 3))), t = KIND[PARTS[l.part!].kind] ?? 'IT'; for (let i = 0; i < n; i++) crate(g, cx - 8 + (i === 1 ? -14 : i === 2 ? 14 : 0), top - 24); const w = tinyW(t) + 4; R(g, l.k === 'raw' ? '#fca5a5' : '#bbf7d0', cx - (w >> 1), top - 34, w, 8); tiny(g, t, cx - (w >> 1) + 2, top - 32, '#1c1917'); }
  // The auctioneer behind a desk; the hammer comes down when a lot is sold.
  const ax = 226, ay = 46, swing = sold && since.sold < 0.25; technician(g, ax, ay, 'down', 0, '#6d28d9', '#6d28d9', 'crown', 'tie', 0, sold && since.sold < 1.4 ? 'cheer' : a.hammer < HAMMER * 0.62 ? 'wave' : ''); R(g, '#713f12', ax - 8, ay + 16, 30, 16); R(g, '#a16207', ax - 10, ay + 14, 34, 3); R(g, '#854d0e', ax - 4, ay + 20, 22, 9);
  R(g, '#a16207', ax + 17, ay + (swing ? 11 : 7), 8, 2); R(g, '#78350f', ax + 23, ay + (swing ? 9 : 4), 4, 6);
  // The others, on chairs; whoever leads holds the paddle up, whoever is out sits back in the dark.
  a.who.forEach((id, i) => {
    const [x, y] = seats[i], lead = a.lead === id, out = a.out[id] && a.ph === 'live', [j, v, h, w] = LOOK[id];
    R(g, '#4a2c17', x - 3, y - 6, 20, 4); R(g, '#6b4423', x - 3, y - 6, 20, 1); g.globalAlpha = out ? 0.45 : 1; technician(g, x, y - TECH_H + 2, out ? 'down' : 'right', 0, j, v, h, w, 0, lead && !out ? 'wave' : ''); g.globalAlpha = 1;
    if (lead) paddle(g, x + 12, y - TECH_H - 9 - (since.bid < 0.18 ? 2 : 0), String(i + 1) + '7', '#fde047');
  });
  // Oneself, or whoever of the team sits there.
  const look = me.look, jacket = look && look.jacket >= 0 ? JACKETS[look.jacket] : PLAYER_COLORS[me.col % PLAYER_COLORS.length], mine = !!a.lead && !!s.players[a.lead]; R(g, '#4a2c17', 257, 90, 20, 4); R(g, '#6b4423', 257, 90, 20, 1); technician(g, 260, 78, mine ? 'down' : 'left', 0, jacket, undefined, look?.head, look?.wear, 0, mine ? 'wave' : ''); if (mine) paddle(g, 271, 66 - (since.bid < 0.18 ? 2 : 0), '1', '#86efac');
  // The time until the hammer falls.
  if (a.ph === 'live' && !sold) { const k = Math.max(0, Math.min(1, a.hammer / HAMMER)); frame(g, 112, 108, 96, 7, '#1c1917', '#d4a72c'); R(g, k > 0.6 ? '#4ade80' : k > 0.3 ? '#facc15' : '#ef4444', 114, 110, Math.round(92 * k), 3); }
  if (sold) { const r = a.res.at(-1), c = r?.who && s.players[r.who] ? '#4ade80' : '#f87171', w = 40; dashRect(g, c, { x: cx - w, y: 20, w: w * 2, h: 58 }, calm ? 0 : now * 8, 3); }
}
