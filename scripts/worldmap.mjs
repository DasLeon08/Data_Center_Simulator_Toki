// Makes client/src/pix/worldmap.ts: the land of the earth as a bit mask, from the Natural Earth outlines (public
// domain) in the world-atlas package, tested on the sphere with d3-geo. Needs, outside the project:
//   npm i world-atlas@2 topojson-client@3 d3-geo@3   (in some folder DIR)
//   node scripts/worldmap.mjs DIR/node_modules/world-atlas/land-50m.json DIR/node_modules 320 128 83 -61 > mask.json
// and the mask goes into worldmap.ts (see the header there). It is not a dependency of the game.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const [file, nm, W, H, top, bottom] = process.argv.slice(2);
const req = createRequire(nm + '/');
const { feature } = req('topojson-client');
const { geoContains, geoBounds } = await import(nm + '/d3-geo/dist/d3-geo.mjs');
const topo = JSON.parse(readFileSync(file, 'utf8'));
const land = feature(topo, topo.objects.land);
const parts = [];
for (const f of land.features ?? [land]) {
  const g = f.geometry;
  for (const coords of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
    const poly = { type: 'Polygon', coordinates: coords };
    const [[x0, y0], [x1, y1]] = geoBounds(poly);
    parts.push({ poly, x0, y0, x1, y1, wrap: x0 > x1 });
  }
}
const w = +W, h = +H, t = +top, b = +bottom;
const inside = (lon, lat) => parts.some((p) => lat >= p.y0 - 0.01 && lat <= p.y1 + 0.01 && (p.wrap ? lon >= p.x0 || lon <= p.x1 : lon >= p.x0 && lon <= p.x1) && geoContains(p.poly, [lon, lat]));
const bytes = Buffer.alloc(Math.ceil((w * h) / 8));
let n = 0;
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  let k = 0;
  for (const [sx, sy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75], [0.5, 0.5]]) if (inside(-180 + ((x + sx) / w) * 360, t - ((y + sy) / h) * (t - b))) k++;
  if (k >= 2) { const i = y * w + x; bytes[i >> 3] |= 1 << (7 - (i & 7)); n++; }
}
console.log(JSON.stringify({ w, h, top: t, bottom: b, land: n, b64: bytes.toString('base64') }));
