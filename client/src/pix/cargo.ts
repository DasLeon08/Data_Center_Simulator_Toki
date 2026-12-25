// The chart of the container: the world with the three lanes from Busan to Hamburg, the ship where it is now, and a mark
// where the captain is waiting for an answer.
import { CARGO_ROUTES, cargoAt, cargoPath, cargoPlace, type CargoRoute, type CargoTrip } from '@dcs/shared';
import { R, frame, text, tiny, tinyW, type G } from './draw';
import { earth } from './earth';
import { seaLine, shipIcon } from './ship';
import { MAP_H, MAP_W, toMap } from './worldmap';

export const CG_W = MAP_W, CG_H = MAP_H;
const LANE: Record<CargoRoute, string> = { suez: '#facc15', cape: '#4ade80', panama: '#38bdf8' };
export const laneCol = (r: CargoRoute) => LANE[r];
export function cargoChart(g: G, v: { sel: CargoRoute; cur: CargoTrip | null; time: number; now: number; calm: boolean; col: string; from: string; to: string }) {
  g.drawImage(earth(), 0, 0); const on = v.cur?.route ?? v.sel; for (const r of CARGO_ROUTES) if (r.id !== on && !v.cur) seaLine(g, cargoPath(r.id).path, 'rgba(203,213,225,0.45)', [1, 3]); seaLine(g, cargoPath(on).path, LANE[on], v.cur ? [2, 2] : []);
  const label = (at: [number, number], s: string, left: boolean) => { const [x, y] = toMap(...at), w = tinyW(s), lx = left ? x - w - 6 : x + 6; R(g, '#0b0d0f', x - 3, y - 3, 7, 7); R(g, '#f8fafc', x - 2, y - 2, 5, 5); R(g, 'rgba(11,13,15,0.8)', lx - 1, y - 3, w + 2, 7); tiny(g, s, lx, y - 2, '#f8fafc'); }; const p = cargoPath('suez').path; label(p[0], v.from, false); label(p[p.length - 1], v.to, true);
  if (!v.cur) return; const f = cargoAt(v.cur, v.time), [x, y] = toMap(...cargoPlace(on, f)), [x2] = toMap(...cargoPlace(on, Math.min(1, f + 0.01))), west = Math.abs(x2 - x) > MAP_W / 2 ? x2 > x : x2 < x || f > 0.97; if (!v.calm && !v.cur.ev) for (let i = 0; i < 3; i++) R(g, 'rgba(255,255,255,0.7)', x + (west ? 8 + i * 3 : -9 - i * 3), y + 1 + ((Math.floor(v.now * 4) + i) % 2), 2, 1); shipIcon(g, x, y, v.col, west);
  if (v.cur.ev && (v.calm || Math.floor(v.now * 2.5) % 3)) { frame(g, x - 5, y - 19, 12, 12, '#fef08a', '#111827'); R(g, '#111827', x, y - 7, 2, 1); text(g, '!', x, y - 19, '#111827'); }
}
