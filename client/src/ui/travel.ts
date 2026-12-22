// The map of all sites: the earth as pixels, a marker per site at its real place and the fiber lines to the headquarters.
// A click on an owned site (or its button below) takes the player there at once, from anywhere.
import { MEGA_STAGES, MOON, moonShown, ROOMS, ROOM, SITE_GEO, SITE_IDS, roomUnlocked, siteAt, siteOwned, siteOf, type RoomId, type SimState, type SiteId } from '@dcs/shared';
import { MAP_BOTTOM, MAP_H, MAP_TOP, MAP_W, isLand, toMap } from '../pix/worldmap';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { R, tiny, tinyW } from '../pix/draw';
import { moonDisc, stars } from '../pix/moon';
import { roomColor } from '../pix/pal';
import type { UI } from './ui';

/** Where each site lies on the map: its place on the earth (shared SITE_GEO) as map pixels. */
const SPOTS = Object.fromEntries(SITE_IDS.map((id) => [id, toMap(...SITE_GEO[id])])) as Record<SiteId, [number, number]>;
const W = MAP_W, H = MAP_H;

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
function earth(): HTMLCanvasElement {
  if (base) return base;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  R(g, '#0f2a3d', 0, 0, W, H);
  // Lines of latitude and longitude every 30°, faint.
  for (let lon = -150; lon < 180; lon += 30) R(g, '#12324a', toMap(0, lon)[0], 0, 1, H);
  for (let lat = 60; lat > MAP_BOTTOM; lat -= 30) R(g, '#12324a', 0, toMap(lat, 0)[1], W, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!isLand(x, y)) continue;
    // A light rim along the coast.
    const coast = !isLand(x - 1, y) || !isLand(x + 1, y) || !isLand(x, y - 1) || !isLand(x, y + 1);
    R(g, coast ? '#5b6b4e' : landColour(x, y), x, y, 1, 1);
    if (coast && landColour(x, y) === '#d7dee6') R(g, '#eef2f6', x, y, 1, 1);
  }
  base = c;
  return c;
}

/** Where the labels of owned sites go: below, above, right or left of the marker, wherever they do not cover another. */
function labels(g: CanvasRenderingContext2D, s: SimState) {
  const taken: [number, number, number, number][] = SITE_IDS.map((id) => { const [x, y] = SPOTS[id]; return [x - 4, y - 4, 9, 9]; });
  const free = (r: [number, number, number, number]) => r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= W && r[1] + r[3] <= H && !taken.some((o) => r[0] < o[0] + o[2] && o[0] < r[0] + r[2] && r[1] < o[1] + o[3] && o[1] < r[1] + r[3]);
  for (const site of SITE_IDS) {
    if (!siteOwned(s, site)) continue;
    const [x, y] = SPOTS[site], name = t('map.short.' + site), w = tinyW(name);
    const tries: [number, number][] = [[x - Math.round(w / 2), y + 6], [x - Math.round(w / 2), y - 11], [x + 6, y - 3], [x - w - 5, y - 3]];
    for (const [lx, ly] of tries) {
      const r: [number, number, number, number] = [lx - 1, ly - 1, w + 2, 7];
      if (!free(r)) continue;
      taken.push(r);
      R(g, 'rgba(11,13,15,0.75)', lx - 1, ly - 1, w + 2, 7);
      tiny(g, name, lx, ly, '#e5e7eb');
      break;
    }
  }
}

/** The sites on the map: the moon only once it can be reached. */
const shown = (s: SimState) => SITE_IDS.filter((id) => id !== MOON || moonShown(s));

/** The moon in a dark corner of its own over the empty South Pacific. */
function moonCorner(g: CanvasRenderingContext2D) {
  const [x, y] = SPOTS.mond;
  R(g, '#33415a', x - 18, y - 17, 38, 33); R(g, '#05070d', x - 17, y - 16, 36, 31);
  stars(g, x - 16, y - 15, 34, 29, 14, 5);
  moonDisc(g, x + 0.5, y + 0.5, 10);
}

function paint(g: CanvasRenderingContext2D, s: SimState, here: SiteId) {
  g.drawImage(earth(), 0, 0);
  // Fiber lines from the headquarters to every owned site.
  const [hx, hy] = SPOTS.hq;
  g.strokeStyle = '#a78bfa'; g.lineWidth = 1; g.setLineDash([2, 2]);
  for (const site of SITE_IDS) {
    if (site === 'hq' || !siteOwned(s, site)) continue;
    const [x, y] = SPOTS[site];
    g.beginPath(); g.moveTo(hx + 0.5, hy + 0.5); g.lineTo(x + 0.5, y + 0.5); g.stroke();
  }
  g.setLineDash([]);
  megaMarks(g, s);
  if (moonShown(s)) moonCorner(g);
  // Markers: owned sites in their colour, the others as grey rings; a white ring where the player is.
  for (const site of shown(s)) {
    const [x, y] = SPOTS[site], own = siteOwned(s, site), col = roomColor(site === 'hq' ? 'closet' : site);
    if (site === here) { R(g, '#ffffff', x - 4, y - 4, 9, 9); }
    R(g, '#0b0d0f', x - 3, y - 3, 7, 7);
    R(g, own ? col : '#4b5563', x - 2, y - 2, 5, 5);
    if (!own) R(g, '#0b0d0f', x - 1, y - 1, 3, 3);
  }
  labels(g, s);
}

/** Where the megaprojects stand on the earth (latitude, longitude), each near what it is about and apart from the sites. */
const MEGA_AT: Record<string, [number, number]> = {
  fusion: [51.65, -1.25], satellite: [76, -165], super: [41.7, -88], hydrogen: [-21, 118.5], windpark: [-48, -68], tower: [37.56, 126.98],
  geothermal: [-7.3, 110], academy: [12.97, 77.6], techpark: [14.6, 121], solarpark: [27, 3], batterypark: [22, -2], museum: [47.6, -122.3],
  tidal: [45.3, -64.8], observatory: [-24.6, -70.4], pumped: [-42, 146.5], station: [28.6, 77.2], radiolink: [60, 75], arena: [-34.6, -58.4],
  techcenter: [32.08, 34.78], aipark: [31, -100], substation: [48, 68], datahub: [6.5, 3.4], riverwater: [10.8, 106.6], expocenter: [-26.2, 28],
  hospital: [-1.29, 36.8], biogas: [-15.8, -47.9], chipfab: [24.8, 121],
};
const at = (id: string) => toMap(...MEGA_AT[id]);
/** The content delivery network's nodes: São Paulo, Mexico City, Sydney and Moscow. */
const CDN_AT: [number, number][] = [[-23.5, -46.6], [19.4, -99.1], [-33.9, 151.2], [55.75, 37.6]];

/** The megaprojects on the map: the cable across the sea, the fusion plant, the satellite and the supercomputer.
 *  Something being built shows in orange; every finished stage makes it a little bigger. */
function megaMarks(g: CanvasRenderingContext2D, s: SimState) {
  const st = (id: string) => s.mega?.[id]?.stage ?? 0, busy = (id: string) => s.mega?.[id]?.until != null;
  const [hx, hy] = SPOTS.hq;
  if (st('cable') || busy('cable')) {
    g.strokeStyle = st('cable') ? '#38bdf8' : '#f59e0b'; g.lineWidth = Math.max(1, st('cable'));
    if (!st('cable')) g.setLineDash([2, 2]);
    { const [bx, by] = toMap(48, -5), [nx, ny] = SPOTS.stadt; g.beginPath(); g.moveTo(hx, hy); g.lineTo(bx, by); g.lineTo(nx, ny); g.stroke(); }
    g.setLineDash([]); g.lineWidth = 1;
  }
  if (st('fusion') || busy('fusion')) {
    const [x, y] = at('fusion'), r = 3 + st('fusion');
    g.fillStyle = busy('fusion') ? '#f59e0b' : '#9ca3af'; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill();
    R(g, '#6b7280', x - r, y, r * 2 + 1, 2);
    if (st('fusion')) { g.fillStyle = 'rgba(125,211,252,0.35)'; g.beginPath(); g.arc(x, y - 1, r + 3, 0, Math.PI * 2); g.fill(); }
  }
  if (st('satellite') || busy('satellite')) {
    const [x, y] = at('satellite'), c = busy('satellite') ? '#f59e0b' : '#e5e7eb';
    R(g, '#60a5fa', x - 6 - st('satellite'), y - 1, 4 + st('satellite'), 3); R(g, '#60a5fa', x + 3, y - 1, 4 + st('satellite'), 3); R(g, c, x - 2, y - 2, 5, 5);
    if (st('satellite')) { g.strokeStyle = 'rgba(229,231,235,0.4)'; g.setLineDash([1, 3]); g.beginPath(); g.moveTo(x, y + 3); g.lineTo(hx, hy); g.stroke(); g.setLineDash([]); }
  }
  if (st('hydrogen') || busy('hydrogen')) {
    // Hydrogen tanks by the lake: white cylinders, one more per stage.
    for (let i = 0; i < Math.max(1, st('hydrogen')); i++) { const [x, y] = at('hydrogen'); R(g, busy('hydrogen') && i === st('hydrogen') - 0 ? '#f59e0b' : '#e5e7eb', x - 6 + i * 5, y - 3, 4, 7); R(g, '#93c5fd', x - 6 + i * 5, y - 3, 4, 1); }
  }
  if (st('ring') || busy('ring')) {
    // The fiber ring: a loop around the headquarters.
    g.strokeStyle = st('ring') ? '#a3e635' : '#f59e0b'; g.lineWidth = 1;
    if (!st('ring')) g.setLineDash([2, 2]);
    g.beginPath(); g.ellipse(hx, hy, 6 + st('ring') * 2, 4 + st('ring'), 0, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
  }
  if (st('windpark') || busy('windpark')) {
    // Wind turbines out at sea in the east: one more per stage, the one being built in orange.
    const n = Math.min(MEGA_STAGES, st('windpark') + (busy('windpark') ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const [wx0, wy0] = at('windpark'), x = wx0 + i * 6, y = wy0 + (i % 2) * 3, c = i >= st('windpark') ? '#f59e0b' : '#e5e7eb';
      // Mast, then three blades from the hub: one up, two down to the sides; a little foam at the foot.
      R(g, c, x, y - 7, 1, 8); R(g, c, x, y - 11, 1, 3);
      R(g, c, x - 1, y - 7, 1, 1); R(g, c, x - 2, y - 6, 1, 1); R(g, c, x - 3, y - 5, 1, 1);
      R(g, c, x + 1, y - 7, 1, 1); R(g, c, x + 2, y - 6, 1, 1); R(g, c, x + 3, y - 5, 1, 1);
      R(g, '#93c5fd', x - 1, y + 1, 3, 1);
    }
  }
  if (st('geothermal') || busy('geothermal')) {
    // A geothermal plant on the north coast: a small hall with steam rising, more steam per stage.
    const [x, y] = at('geothermal'), c = busy('geothermal') ? '#f59e0b' : '#9ca3af';
    R(g, c, x - 3, y - 3, 7, 4); R(g, '#6b7280', x - 3, y - 4, 7, 1);
    for (let i = 0; i < st('geothermal'); i++) { g.fillStyle = 'rgba(229,231,235,0.55)'; g.beginPath(); g.arc(x - 1 + i * 2, y - 7 - i * 3, 2 + i * 0.5, 0, Math.PI * 2); g.fill(); }
  }
  if (st('academy') || busy('academy')) {
    // The academy: a building with a pointed roof east of the headquarters, a window lit per stage.
    const [x, y] = at('academy'), c = busy('academy') ? '#f59e0b' : '#d6d3d1';
    R(g, c, x - 4, y - 4, 9, 5);
    g.fillStyle = '#7c2d12'; g.beginPath(); g.moveTo(x - 5, y - 4); g.lineTo(x, y - 8); g.lineTo(x + 5, y - 4); g.closePath(); g.fill();
    for (let i = 0; i < st('academy'); i++) R(g, '#fde68a', x - 3 + i * 3, y - 2, 1, 1);
  }
  if (st('cdn') || busy('cdn')) {
    // The content delivery network: small nodes around the headquarters, linked by dotted lines, more per stage.
    const pts = CDN_AT.map(([la, lo]) => toMap(la, lo)).slice(0, 1 + Math.max(1, st('cdn')));
    g.strokeStyle = busy('cdn') && !st('cdn') ? '#f59e0b' : 'rgba(45,212,191,0.7)'; g.setLineDash([1, 2]);
    for (const [x, y] of pts) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(x, y); g.stroke(); }
    g.setLineDash([]);
    for (const [x, y] of pts) R(g, busy('cdn') && !st('cdn') ? '#f59e0b' : '#2dd4bf', x - 1, y - 1, 3, 3);
  }
  if (st('techpark') || busy('techpark')) {
    // The technology park: a cluster of small buildings south of the second site, one more per stage.
    const n = Math.min(MEGA_STAGES, st('techpark') + (busy('techpark') ? 1 : 0));
    for (let i = 0; i < n; i++) { const [tx, y] = at('techpark'), x = tx - 7 + i * 6, c = i >= st('techpark') ? '#f59e0b' : '#cbd5e1'; R(g, c, x, y - 5 - i, 5, 5 + i); R(g, '#38bdf8', x + 1, y - 3 - i, 1, 1); R(g, '#38bdf8', x + 3, y - 3 - i, 1, 1); }
  }
  if (st('solarpark') || busy('solarpark')) {
    // A solar park in the desert: rows of blue panels, one more row per stage (the one being built in orange).
    const n = Math.min(MEGA_STAGES, st('solarpark') + (busy('solarpark') ? 1 : 0));
    const [sx, sy] = at('solarpark');
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) R(g, i >= st('solarpark') ? '#f59e0b' : '#1d4ed8', sx + j * 5, sy + i * 4, 4, 2);
  }
  if (st('museum') || busy('museum')) {
    // A computer museum in the city: a white building with columns, a flag per stage.
    const [x, y] = at('museum'), c = busy('museum') ? '#f59e0b' : '#e5e7eb';
    R(g, c, x - 4, y - 4, 9, 4); R(g, c, x - 5, y - 5, 11, 1);
    for (let i = 0; i < 3; i++) R(g, '#9ca3af', x - 3 + i * 3, y - 3, 1, 3);
    for (let i = 0; i < st('museum'); i++) R(g, '#ef4444', x - 4 + i * 4, y - 8, 2, 1);
  }
  if (st('tidal') || busy('tidal')) {
    // A tidal power plant across the bay in the south-west: a dam, one turbine house more per stage (the one being built in orange).
    const [x, y] = at('tidal'), n = Math.min(MEGA_STAGES, st('tidal') + (busy('tidal') ? 1 : 0));
    R(g, '#9ca3af', x, y, 26, 2);
    for (let i = 0; i < n; i++) { R(g, i >= st('tidal') ? '#f59e0b' : '#e5e7eb', x + 2 + i * 8, y - 3, 5, 3); R(g, '#93c5fd', x + 3 + i * 8, y + 2, 3, 1); }
  }
  if (st('observatory') || busy('observatory')) {
    // An observatory on the hill in the east: a white dome with an open slit, a star above it per stage.
    const [x, y] = at('observatory'), c = busy('observatory') ? '#f59e0b' : '#e5e7eb';
    R(g, '#6b7280', x - 4, y, 9, 2);
    g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, Math.PI, 0); g.fill();
    R(g, '#1f2937', x, y - 4, 1, 3);
    for (let i = 0; i < st('observatory'); i++) R(g, '#fde68a', x - 4 + i * 4, y - 9 - (i % 2) * 2, 1, 1);
  }
  if (st('pumped') || busy('pumped')) {
    // A pumped-storage plant in the hills in the east: a lake behind a dam, a pipe down the slope, fuller per stage.
    const [x, y] = at('pumped'), c = busy('pumped') ? '#f59e0b' : '#9ca3af';
    g.fillStyle = '#1d4ed8'; g.beginPath(); g.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2); g.fill();
    R(g, c, x - 6, y + 3, 13, 1);
    for (let i = 0; i < st('pumped'); i++) R(g, '#93c5fd', x - 4 + i * 3, y - 1, 2, 1);
    R(g, '#6b7280', x + 6, y + 4, 1, 4); R(g, c, x + 5, y + 8, 4, 2);
  }
  if (st('station') || busy('station')) {
    // A data center at the railway station west of the headquarters: rails, a platform, one car more per stage.
    const [x, y] = at('station'), c = busy('station') ? '#f59e0b' : '#e5e7eb';
    R(g, '#6b7280', x - 8, y + 3, 19, 1); R(g, '#6b7280', x - 8, y + 5, 19, 1);
    R(g, c, x - 3, y - 3, 7, 5); R(g, '#b91c1c', x - 4, y - 4, 9, 1);
    for (let i = 0; i < st('station'); i++) R(g, '#38bdf8', x - 7 + i * 6, y + 3, 5, 2);
  }
  if (st('radiolink') || busy('radiolink')) {
    // A radio link east of the headquarters: one mast more per stage (the one being built in orange), dotted beams between the built ones.
    const n = Math.min(MEGA_STAGES, st('radiolink') + (busy('radiolink') ? 1 : 0)), pts = [0, 1, 2].map((i) => [at('radiolink')[0] + i * 9, at('radiolink')[1] - i * 4]);
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[i], c = i >= st('radiolink') ? '#f59e0b' : '#9ca3af';
      R(g, c, x, y - 7, 1, 7); R(g, c, x - 1, y, 3, 1); R(g, '#e5e7eb', x + 1, y - 6, 1, 2); R(g, '#ef4444', x, y - 8, 1, 1);
      if (i > 0 && i < st('radiolink')) { const [px, py] = pts[i - 1]; for (let k = 2; k < x - px; k += 2) R(g, '#67e8f9', px + k, py - 5 + Math.round(((y - py) * k) / (x - px)), 1, 1); }
    }
  }
  if (st('arena') || busy('arena')) {
    // An arena south of the bunker, with the data center under the stands: an oval, a green field, a floodlight per stage.
    const [x, y] = at('arena'), c = busy('arena') ? '#f59e0b' : '#e5e7eb';
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 6, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#16a34a'; g.beginPath(); g.ellipse(x, y, 4, 2, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < st('arena'); i++) { const lx = x - 6 + i * 6; R(g, '#6b7280', lx, y - 7, 1, 3); R(g, '#fde68a', lx - 1, y - 8, 3, 1); }
  }
  if (st('techcenter') || busy('techcenter')) {
    // An innovation centre north of the headquarters: a glass building, a lit window per stage.
    const [x, y] = at('techcenter'), c = busy('techcenter') ? '#f59e0b' : '#7dd3fc';
    R(g, c, x - 4, y - 6, 9, 7); R(g, '#0b0d0f', x - 4, y - 7, 9, 1); R(g, '#e5e7eb', x - 1, y - 1, 3, 2);
    for (let i = 0; i < st('techcenter'); i++) R(g, '#fde68a', x - 3 + i * 3, y - 5, 1, 2);
  }
  if (st('aipark') || busy('aipark')) {
    // An AI park in the east, between the observatory and the lake: one dark hall more per stage, green lights on each.
    const n = Math.min(MEGA_STAGES, st('aipark') + (busy('aipark') ? 1 : 0)), [x, y] = at('aipark');
    for (let i = 0; i < n; i++) {
      const hx = x + i * 6, c = i >= st('aipark') ? '#f59e0b' : '#1f2937';
      R(g, c, hx, y - 4, 5, 4); R(g, '#4ade80', hx + 1, y - 3, 1, 1); R(g, '#4ade80', hx + 3, y - 3, 1, 1);
    }
  }
  if (st('substation') || busy('substation')) {
    // A substation between the mountain site and the lake: a fenced yard, one transformer more per stage, a line to the east.
    const n = Math.min(MEGA_STAGES, st('substation') + (busy('substation') ? 1 : 0)), [x, y] = at('substation');
    R(g, '#6b7280', x - 1, y - 6, 17, 1); R(g, '#6b7280', x - 1, y + 1, 17, 1); R(g, '#6b7280', x - 1, y - 6, 1, 8); R(g, '#6b7280', x + 15, y - 6, 1, 8);
    for (let i = 0; i < n; i++) { const c = i >= st('substation') ? '#f59e0b' : '#9ca3af'; R(g, c, x + 1 + i * 5, y - 4, 3, 4); R(g, '#fde68a', x + 2 + i * 5, y - 5, 1, 1); }
  }
  if (st('datahub') || busy('datahub')) {
    // A data hub south of the arena: a low building with a mast, a lit link per stage.
    const [x, y] = at('datahub'), c = busy('datahub') ? '#f59e0b' : '#cbd5e1';
    R(g, c, x - 4, y - 4, 9, 4); R(g, '#6b7280', x + 3, y - 8, 1, 4); R(g, '#ef4444', x + 3, y - 9, 1, 1);
    for (let i = 0; i < st('datahub'); i++) R(g, '#67e8f9', x - 3 + i * 3, y + 1, 2, 1);
  }
  if (st('riverwater') || busy('riverwater')) {
    // River-water cooling on the river bank west of the city: a pump house, one pipe more per stage down into the river.
    const [x, y] = at('riverwater'), c = busy('riverwater') ? '#f59e0b' : '#cbd5e1';
    R(g, c, x - 3, y - 4, 6, 4); R(g, '#1d4ed8', x - 2, y - 3, 3, 2);
    for (let i = 0; i < st('riverwater'); i++) R(g, '#93c5fd', x - 3 + i * 2, y, 1, 3 + i);
  }
  if (st('expocenter') || busy('expocenter')) {
    // An exhibition centre in the north-east: a long hall with a curved roof, a flag per stage.
    const [x, y] = at('expocenter'), c = busy('expocenter') ? '#f59e0b' : '#e5e7eb';
    R(g, c, x - 6, y - 3, 13, 4); R(g, c, x - 5, y - 4, 11, 1); R(g, '#38bdf8', x - 4, y - 2, 9, 1);
    for (let i = 0; i < st('expocenter'); i++) { R(g, '#6b7280', x - 5 + i * 5, y - 8, 1, 4); R(g, ['#ef4444', '#22c55e', '#3b82f6'][i], x - 4 + i * 5, y - 8, 2, 1); }
  }
  if (st('hospital') || busy('hospital')) {
    // A hospital at the northern edge of the city with its own computer wing: a white block with a red cross, one wing more per stage.
    const [x, y] = at('hospital'), c = busy('hospital') ? '#f59e0b' : '#f5f5f4';
    R(g, c, x - 4, y - 4, 8, 5); R(g, '#ef4444', x - 1, y - 3, 2, 3); R(g, '#ef4444', x - 2, y - 2, 4, 1);
    for (let i = 0; i < st('hospital'); i++) { R(g, '#cbd5e1', x + 5, y - 4 + i * 2, 3, 1); R(g, '#38bdf8', x + 6, y - 4 + i * 2, 1, 1); }
  }
  if (st('biogas') || busy('biogas')) {
    // A biogas plant in the farmland east of the mountains: a green dome per stage and a small engine house.
    const [x, y] = at('biogas'), c = busy('biogas') ? '#f59e0b' : '#84cc16';
    R(g, '#a8a29e', x - 6, y, 3, 3);
    for (let i = 0; i < Math.max(1, st('biogas')); i++) { R(g, c, x - 2 + i * 4, y - 1, 3, 4); R(g, '#d9f99d', x - 1 + i * 4, y - 2, 1, 1); }
  }
  if (st('chipfab') || busy('chipfab')) {
    // A chip factory in the north, between the Arctic link and the dome: a flat hall with a clean-room tower, a chip per stage.
    const [x, y] = at('chipfab'), c = busy('chipfab') ? '#f59e0b' : '#d1d5db';
    R(g, c, x - 6, y - 2, 12, 4); R(g, c, x + 2, y - 6, 3, 4); R(g, '#a78bfa', x + 3, y - 5, 1, 1);
    for (let i = 0; i < st('chipfab'); i++) { R(g, '#1f2937', x - 5 + i * 3, y - 1, 2, 2); R(g, '#fbbf24', x - 5 + i * 3, y - 1, 1, 1); }
  }
  if (st('batterypark') || busy('batterypark')) {
    // A battery park at the edge of the desert next to the solar field: one row of storage containers per stage.
    const [x, y] = at('batterypark'), c = busy('batterypark') ? '#f59e0b' : '#e5e7eb';
    for (let i = 0; i < Math.max(1, st('batterypark')); i++) { R(g, c, x - 4, y - 3 + i * 3, 9, 2); R(g, '#22c55e', x + 3, y - 3 + i * 3, 1, 1); }
  }
  if (st('tower') || busy('tower')) {
    // A radio tower north of the headquarters, taller with every stage, red and white.
    const [x, y] = at('tower'), hgt = 6 + st('tower') * 3;
    for (let i = 0; i < hgt; i++) R(g, busy('tower') && i >= hgt - 3 ? '#f59e0b' : i % 4 < 2 ? '#ef4444' : '#e5e7eb', x, y - i, 1, 1);
    if (st('tower')) { R(g, '#ef4444', x - 1, y - hgt - 1, 3, 1); g.fillStyle = 'rgba(239,68,68,0.25)'; g.beginPath(); g.arc(x, y - hgt, 4, 0, Math.PI * 2); g.fill(); }
  }
  if (st('super') || busy('super')) {
    const [x, y] = at('super'), hgt = 6 + st('super') * 3;
    R(g, busy('super') ? '#f59e0b' : '#1f2937', x - 3, y - hgt, 7, hgt); R(g, '#0b0d0f', x - 3, y - hgt, 7, 1);
    for (let i = 0; i < st('super') * 2; i++) R(g, '#4ade80', x - 2 + (i % 2) * 4, y - hgt + 2 + Math.floor(i / 2) * 3, 1, 1);
  }
}

export function openTravel(ui: UI) {
  const game = ui.game;
  let allSites = false;
  ui.show({
    id: 'travel', title: t('map.title'), icon: 'map', wide: true,
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, here = siteAt(game.player.x, game.player.z);
      const go = (site: SiteId) => { ui.close(); game.travel(site, true); };
      const cv = h('canvas', { width: W, height: H, class: 'map', 'data-id': 'map', style: 'width:min(100%,800px,calc(56vh * 2.5));image-rendering:pixelated;cursor:pointer;display:block;margin:0 auto .5rem' }) as HTMLCanvasElement;
      paint(cv.getContext('2d')!, s, here);
      cv.addEventListener('click', (e) => {
        const b = cv.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W, py = ((e.clientY - b.top) / b.height) * H;
        const hit = shown(s).map((id) => ({ id, d: Math.hypot(SPOTS[id][0] - px, SPOTS[id][1] - py) })).sort((a, b2) => a.d - b2.d)[0];
        if (hit && hit.d < 10 && hit.id !== here && siteOwned(s, hit.id)) go(hit.id);
      });
      body.appendChild(cv);
      body.appendChild(h('p', { class: 'small dim' }, t('map.help')));
      const list = h('div', { class: 'cards' });
      // The own sites; those still to buy only on request (their markers are on the map anyway).
      const all = shown(s), left = all.filter((id) => !siteOwned(s, id));
      for (const site of allSites ? all : all.filter((id) => siteOwned(s, id))) {
        const own = siteOwned(s, site), main = ROOM[site === 'hq' ? 'closet' : site];
        const servers = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && siteOf(s, v.id) === site);
        const on = servers.filter((v) => v.pw === 'on').length;
        const rooms = ROOMS.filter((r) => r.site === site && s.rooms[r.id]?.owned);
        const hot = rooms.some((r) => s.rooms[r.id].temp >= 30), dark = own && !s.power[site].grid;
        const card = h('div', { class: 'card' + (site === here ? ' sel' : own ? '' : ' off'), 'data-id': 'tv-' + site },
          h('div', { class: 'row spread' }, h('h4', null, t('site.' + site)), site === here ? h('span', { class: 'tag' }, t('tv.here')) : null));
        if (own) {
          card.append(h('span', { class: 'small' }, t('tv.servers', { n: on, m: servers.length }) + (hot ? ' · ' + t('tv.hot') : '') + (dark ? ' · ' + t('tv.dark') : '')),
            h('div', { class: 'row right' }, site === MOON ? btn(t('mo.open'), () => ui.openMoon(() => openTravel(ui)), { cls: 'small', id: 'map-moon' }) : null, btn(site === MOON ? t('mo.go') : t('a.travel', { n: t('site.' + site) }), () => go(site), { cls: 'small primary', disabled: site === here, id: 'go-' + site })));
        } else {
          const open = main && roomUnlocked(s, main.id as RoomId);
          card.append(h('span', { class: 'small dim' }, open ? t('map.forSale') : t(site === MOON ? 'mo.need' : 'map.later')));
          if (site === MOON) card.append(h('div', { class: 'row right' }, btn(t('mo.open'), () => ui.openMoon(() => openTravel(ui)), { cls: 'small', id: 'map-moon' })));
        }
        list.appendChild(card);
      }
      body.appendChild(list);
      if (left.length) body.appendChild(h('div', { class: 'row center' }, btn(allSites ? t('map.ownOnly') : t('map.showAll', { n: left.length }), () => { allSites = !allSites; ui.renderNow(); }, { cls: 'small ghost', id: 'map-all' })));
    },
  });
}
