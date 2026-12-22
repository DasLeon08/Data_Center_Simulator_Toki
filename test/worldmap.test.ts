// The world map: a real earth (land where land is), every site on land at its place, and no two markers on top of
// each other.
import { describe, expect, it } from 'vitest';
import { PORTS, SITE_GEO, SITE_IDS, seaRoute } from '../shared/src/index';
import { MAP_BOTTOM, MAP_H, MAP_TOP, MAP_W, isLand, toMap } from '../client/src/pix/worldmap';

const near = (x: number, y: number, r = 1) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (isLand(x + dx, y + dy)) return true; return false; };

describe('world map', () => {
  it('is the earth: land and sea where they are', () => {
    // Land: the Alps, the Sahara, Siberia, the Amazon, Australia. Sea: the middle of the Atlantic and the Pacific.
    for (const [lat, lon] of [[46.5, 9], [23, 10], [62, 100], [-5, -62], [-25, 134]] as const) expect(isLand(...toMap(lat, lon)), `${lat},${lon}`).toBe(true);
    for (const [lat, lon] of [[30, -40], [0, -140], [-40, 80]] as const) expect(isLand(...toMap(lat, lon)), `${lat},${lon}`).toBe(false);
    let land = 0;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) if (isLand(x, y)) land++;
    // About three tenths of the picture (more land up north than in the south).
    expect(land / (MAP_W * MAP_H)).toBeGreaterThan(0.25);
    expect(land / (MAP_W * MAP_H)).toBeLessThan(0.4);
  });

  it('puts every site on land (or on its coast) and keeps the markers apart', () => {
    const spots = SITE_IDS.map((id) => [id, toMap(...SITE_GEO[id])] as const);
    // The moon hangs over the open sea, in a corner of its own.
    for (const [id, [x, y]] of spots) expect(near(x, y), id).toBe(id !== 'mond' && id !== 'mars');
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const [a, [ax, ay]] = spots[i], [b, [bx, by]] = spots[j];
      expect(Math.hypot(ax - bx, ay - by), `${a} / ${b}`).toBeGreaterThanOrEqual(7);
    }
  });

  it('the ship sails over water, through the canals and straits only', () => {
    // Narrower than a pixel of the map: the Channel and the North Sea coast, Gibraltar, Sicily, Suez and the Red Sea, Malacca, Panama.
    const STRAITS: [number, number, number, number][] = [[48, 61, -9, 9], [35, 39, -10, 2], [36, 39, 11, 14], [11, 33, 31, 54], [0, 9, 95, 104], [7, 11, -81, -76]];
    for (const a of PORTS) for (const b of PORTS) {
      if (a.id === b.id) continue;
      const { path } = seaRoute(a.id, b.id);
      for (let i = 1; i < path.length; i++) {
        const [x0, y0] = toMap(...path[i - 1]), [x1, y1] = toMap(...path[i]);
        let dx = x1 - x0; if (dx > MAP_W / 2) dx -= MAP_W; if (dx < -MAP_W / 2) dx += MAP_W;
        const n = Math.max(1, Math.ceil(Math.hypot(dx, y1 - y0)));
        for (let k = 0; k <= n; k++) {
          const x = (Math.round(x0 + (dx * k) / n) + MAP_W) % MAP_W, y = Math.round(y0 + ((y1 - y0) * k) / n);
          if (!isLand(x, y)) continue;
          const lat = MAP_TOP - (y / MAP_H) * (MAP_TOP - MAP_BOTTOM), lon = (x / MAP_W) * 360 - 180;
          const home = [a, b].some((p) => { const [px, py] = toMap(...p.at); return Math.hypot(px - x, py - y) <= 2; });
          expect(home || STRAITS.some(([la, lb, oa, ob]) => lat >= la && lat <= lb && lon >= oa && lon <= ob), `${a.id} > ${b.id}: land at ${lat.toFixed(1)}, ${lon.toFixed(1)}`).toBe(true);
        }
      }
    }
  });
});
