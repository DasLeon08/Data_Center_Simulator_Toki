// Works out the sea routes between the ports of the data center ship on the game's own world map (320 × 128 pixels) and
// writes them to shared/src/searoutes.ts. Run after changing a port or the map: node scripts/searoutes.mjs
import { writeFileSync } from 'node:fs';
import { MAP_BOTTOM, MAP_H, MAP_TOP, MAP_W, isLand, toMap } from '../client/src/pix/worldmap.ts';
import { PORTS } from '../shared/src/ports.ts';

// Canals and straits that are narrower than a pixel (about 125 km): lines along which the map counts as water.
const CUTS = [
  [[32, 32.3], [28, 33.4]], [[28, 33.4], [13, 42.8]], [[13, 42.8], [12, 45.5]], // Suez, the Red Sea and Bab-el-Mandeb
  [[10, -79.9], [7.8, -79.2]], // Panama
  [[35.9, -7], [35.9, -3]], // Gibraltar
  [[49.3, -4], [52, 3]], [[52, 3], [55.6, 6]], // the English Channel
  [[6.5, 97], [1.2, 103.8]], [[1.2, 103.8], [3, 106]], // Malacca and Singapore
  [[37.5, 11.5], [33.5, 28]], // south of Sicily and Crete
];
// The opposite of toMap(), so that a written corner lands on its pixel again.
const lat = (y) => MAP_TOP - (y / MAP_H) * (MAP_TOP - MAP_BOTTOM), lon = (x) => (x / MAP_W) * 360 - 180;
const wrap = (x) => ((x % MAP_W) + MAP_W) % MAP_W;
const water = new Uint8Array(MAP_W * MAP_H);
// No way through the ice: neither the North-West nor the North-East Passage.
for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) water[y * MAP_W + x] = !isLand(x, y) && lat(y) < 61 ? 1 : 0;
/** The pixels of a straight line, the short way around the globe. */
function line([x0, y0], [x1, y1]) {
  let dx = x1 - x0; if (dx > MAP_W / 2) dx -= MAP_W; if (dx < -MAP_W / 2) dx += MAP_W;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, y1 - y0) * 2)), out = [];
  for (let i = 0; i <= n; i++) out.push([wrap(Math.round(x0 + (dx * i) / n)), Math.round(y0 + ((y1 - y0) * i) / n)]);
  return out;
}
const cut = new Uint8Array(MAP_W * MAP_H);
for (const [a, b] of CUTS) for (const [x, y] of line(toMap(...a), toMap(...b))) { water[y * MAP_W + x] = 1; cut[y * MAP_W + x] = 1; }
for (const p of PORTS) { const [x, y] = toMap(...p.at); water[y * MAP_W + x] = 1; }
const open = ([x, y]) => y >= 0 && y < MAP_H && !!water[y * MAP_W + wrap(x)];
const km = (a, b) => {
  const r = Math.PI / 180, p = lat(a[1]) * r, q = lat(b[1]) * r;
  const h = Math.sin((q - p) / 2) ** 2 + Math.cos(p) * Math.cos(q) * Math.sin(((lon(b[0]) - lon(a[0])) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const STEPS = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy])).filter(([dx, dy]) => dx || dy);
/** Water with land next to it costs a little more, so the ships keep off the coast where they can. */
const dear = Float64Array.from({ length: MAP_W * MAP_H }, (_, i) => (cut[i] ? 1 : STEPS.some(([dx, dy]) => !open([(i % MAP_W) + dx, Math.floor(i / MAP_W) + dy])) ? 1.5 : 1));

function search(from) {
  const n = MAP_W * MAP_H, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n), s = from[1] * MAP_W + from[0];
  dist[s] = 0;
  const heap = [[0, s]];
  while (heap.length) {
    let k = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[k][0]) k = i;
    const [d, i] = heap[k]; heap[k] = heap[heap.length - 1]; heap.pop();
    if (done[i]) continue;
    done[i] = 1;
    const x = i % MAP_W, y = Math.floor(i / MAP_W);
    for (const [dx, dy] of STEPS) {
      if (!open([x + dx, y + dy])) continue;
      const i2 = y * MAP_W + x, j = (y + dy) * MAP_W + wrap(x + dx);
      // Not diagonally between two land corners, except along a canal.
      if (dx && dy && !(cut[i2] && cut[j]) && !open([x + dx, y]) && !open([x, y + dy])) continue;
      const v = d + km([x, y], [wrap(x + dx), y + dy]) * dear[j];
      if (v < dist[j]) { dist[j] = v; prev[j] = i; heap.push([v, j]); }
    }
  }
  return prev;
}
/** Only the corners: from each point as far as one can see over water. */
function corners(path) {
  const out = [path[0]];
  for (let i = 0; i < path.length - 1;) {
    let j = path.length - 1;
    while (j > i + 1 && !line(path[i], path[j]).every(open)) j--;
    out.push(path[j]); i = j;
  }
  return out;
}

const rows = [];
PORTS.forEach((a, i) => {
  const from = toMap(...a.at), prev = search(from);
  for (const b of PORTS.slice(i + 1)) {
    const to = toMap(...b.at), path = [];
    for (let k = to[1] * MAP_W + to[0]; k >= 0; k = prev[k]) path.unshift([k % MAP_W, Math.floor(k / MAP_W)]);
    if (path[0][0] !== from[0] || path[0][1] !== from[1]) throw new Error(`no way from ${a.id} to ${b.id}`);
    rows.push(`  '${a.id}>${b.id}': [${corners(path).slice(1, -1).map(([x, y]) => `[${lat(y).toFixed(1)}, ${lon(x).toFixed(1)}]`).join(', ')}],`);
  }
});
writeFileSync(new URL('../shared/src/searoutes.ts', import.meta.url), `// The corners of the ship's routes between two ports (latitude, longitude), all over water. Made by scripts/searoutes.mjs
// from the game's world map; run it again after changing a port or the map.
export const SEA_ROUTES: Record<string, [number, number][]> = {
${rows.join('\n')}
};
`);
console.log(rows.length, 'routes');
