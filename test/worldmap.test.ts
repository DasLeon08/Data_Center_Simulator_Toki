// The world map: a real earth (land where land is), every site on land at its place, and no two markers on top of
// each other.
import { describe, expect, it } from 'vitest';
import { SITE_GEO, SITE_IDS } from '../shared/src/index';
import { MAP_H, MAP_W, isLand, toMap } from '../client/src/pix/worldmap';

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
    for (const [id, [x, y]] of spots) expect(near(x, y), id).toBe(id !== 'mond');
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const [a, [ax, ay]] = spots[i], [b, [bx, by]] = spots[j];
      expect(Math.hypot(ax - bx, ay - by), `${a} / ${b}`).toBeGreaterThanOrEqual(7);
    }
  });
});
