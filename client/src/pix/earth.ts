// The earth of the maps: the land of worldmap.ts painted in the game's colours. Both maps start from a copy of it.
import { R } from './draw';
import { MAP_BOTTOM, MAP_H, MAP_TOP, MAP_W, isLand, toMap } from './worldmap';

/** Deserts, so the map is not one green: Sahara, Arabia, Iran to the Thar, Gobi, Australia, the south-west of North
 *  America, Atacama and Kalahari (latitude and longitude boxes, enough for a map this size). */
const DESERTS: [number, number, number, number][] = [[15, 32, -17, 35], [13, 32, 35, 60], [24, 36, 55, 75], [38, 47, 90, 115], [-32, -18, 117, 142], [25, 38, -118, -103], [-27, -17, -72, -68], [-27, -18, 15, 25]];
/** The colour of a land pixel: ice and tundra up north (and on Greenland), deserts, the green tropics, the rest. */
function landColour(x: number, y: number): string {
  const lat = MAP_TOP - ((y + 0.5) / MAP_H) * (MAP_TOP - MAP_BOTTOM), lon = ((x + 0.5) / MAP_W) * 360 - 180;
  if (lat > 66 || (lat > 59 && lon > -73 && lon < -12)) return lat > 74 || lon < -12 ? '#d7dee6' : '#b9c4cc';
  if (lat > 56) return '#4b5a45';
  if (DESERTS.some(([a, b, c, d]) => lat >= a && lat <= b && lon >= c && lon <= d)) return (x + y) % 5 ? '#b08d57' : '#a17f4c';
  if (Math.abs(lat) < 12) return (x * 3 + y) % 7 ? '#2d4a2a' : '#284326';
  return (x + y * 2) % 6 ? '#3a4a32' : '#35442e';
}
// The sea and the land are the same in every picture: painted once, then copied.
let base: HTMLCanvasElement | null = null;
export function earth(): HTMLCanvasElement {
  if (base) return base;
  const c = document.createElement('canvas');
  c.width = MAP_W; c.height = MAP_H;
  const g = c.getContext('2d')!;
  R(g, '#0f2a3d', 0, 0, MAP_W, MAP_H);
  // Lines of latitude and longitude every 30°, faint.
  for (let lon = -150; lon < 180; lon += 30) R(g, '#12324a', toMap(0, lon)[0], 0, 1, MAP_H);
  for (let lat = 60; lat > MAP_BOTTOM; lat -= 30) R(g, '#12324a', 0, toMap(lat, 0)[1], MAP_W, 1);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (!isLand(x, y)) continue;
    // A light rim along the coast.
    const coast = !isLand(x - 1, y) || !isLand(x + 1, y) || !isLand(x, y - 1) || !isLand(x, y + 1);
    R(g, coast ? '#5b6b4e' : landColour(x, y), x, y, 1, 1);
    if (coast && landColour(x, y) === '#d7dee6') R(g, '#eef2f6', x, y, 1, 1);
  }
  base = c;
  return c;
}
