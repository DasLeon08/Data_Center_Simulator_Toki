// The map of all sites: a small landscape with a marker per site and the fiber lines to the headquarters.
// A click on an owned site (or its button below) takes the player there at once, from anywhere.
import { MEGA_STAGES, ROOMS, ROOM, SITE_IDS, roomUnlocked, siteAt, siteOwned, siteOf, type RoomId, type SimState, type SiteId } from '@dcs/shared';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { R, tiny, tinyW } from '../pix/draw';
import { roomColor } from '../pix/pal';
import type { UI } from './ui';

/** Where each site lies on the map (pixels of a 240 × 150 picture). */
const SPOTS: Record<SiteId, [number, number]> = {
  hq: [120, 76], stadt: [104, 84], dc2: [152, 70], see: [96, 98], bunker: [134, 100],
  nord: [126, 30], island: [40, 22], sued: [124, 126], wueste: [178, 136], hafen: [76, 118], alpen: [160, 90], arktis: [150, 18], tropen: [102, 136],
};
const W = 240, H = 150;

function paint(g: CanvasRenderingContext2D, s: SimState, here: SiteId) {
  // Sea, land, the lake, the mountains with snow, the desert, and Iceland in the north-west.
  R(g, '#0f2a3d', 0, 0, W, H);
  for (let i = 0; i < 40; i++) R(g, '#143650', (i * 53) % W, (i * 31) % H, 6, 1);
  g.fillStyle = '#2f3d2c';
  g.beginPath(); g.moveTo(70, 18); g.lineTo(190, 12); g.lineTo(220, 60); g.lineTo(212, 146); g.lineTo(90, 146); g.lineTo(60, 100); g.lineTo(78, 60); g.closePath(); g.fill();
  g.fillStyle = '#37472f';
  g.beginPath(); g.moveTo(100, 40); g.lineTo(170, 36); g.lineTo(190, 80); g.lineTo(150, 110); g.lineTo(96, 96); g.closePath(); g.fill();
  g.fillStyle = '#b08d57';
  g.beginPath(); g.moveTo(150, 124); g.lineTo(212, 118); g.lineTo(212, 146); g.lineTo(150, 146); g.closePath(); g.fill();
  g.fillStyle = '#1e4d6b';
  g.beginPath(); g.ellipse(94, 98, 12, 6, 0, 0, Math.PI * 2); g.fill();
  for (const [x, y] of [[128, 96], [140, 98], [134, 90], [148, 94]]) {
    g.fillStyle = '#5b6470'; g.beginPath(); g.moveTo(x - 7, y + 6); g.lineTo(x, y - 6); g.lineTo(x + 7, y + 6); g.closePath(); g.fill();
    g.fillStyle = '#e5e7eb'; g.beginPath(); g.moveTo(x - 2, y - 2); g.lineTo(x, y - 6); g.lineTo(x + 2, y - 2); g.closePath(); g.fill();
  }
  g.fillStyle = '#3b4a3a';
  g.beginPath(); g.ellipse(40, 22, 16, 8, -0.2, 0, Math.PI * 2); g.fill();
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
  // Markers: owned sites in their colour, the others as grey rings; a white ring where the player is.
  for (const site of SITE_IDS) {
    const [x, y] = SPOTS[site], own = siteOwned(s, site), col = roomColor(site === 'hq' ? 'closet' : site);
    if (site === here) { R(g, '#ffffff', x - 4, y - 4, 9, 9); }
    R(g, '#0b0d0f', x - 3, y - 3, 7, 7);
    R(g, own ? col : '#4b5563', x - 2, y - 2, 5, 5);
    if (!own) R(g, '#0b0d0f', x - 1, y - 1, 3, 3);
    // A short name beside each owned site.
    if (own) {
      const name = t('map.short.' + site), w = tinyW(name);
      // The headquarters' name goes above, the city's to the left: the two lie close together.
      const side = site === 'stadt' ? 'left' : site === 'hq' || y + 6 > H - 7 ? 'up' : 'down';
      const lx = side === 'left' ? Math.max(2, x - w - 5) : Math.min(W - w - 2, Math.max(2, x - Math.round(w / 2)));
      const ly = side === 'left' ? y - 3 : side === 'up' ? y - 11 : y + 6;
      R(g, 'rgba(11,13,15,0.7)', lx - 1, ly - 1, w + 2, 7);
      tiny(g, name, lx, ly, '#e5e7eb');
    }
  }
}

/** The megaprojects on the map: the cable across the sea, the fusion plant, the satellite and the supercomputer.
 *  Something being built shows in orange; every finished stage makes it a little bigger. */
function megaMarks(g: CanvasRenderingContext2D, s: SimState) {
  const st = (id: string) => s.mega?.[id]?.stage ?? 0, busy = (id: string) => s.mega?.[id]?.until != null;
  const [hx, hy] = SPOTS.hq;
  if (st('cable') || busy('cable')) {
    g.strokeStyle = st('cable') ? '#38bdf8' : '#f59e0b'; g.lineWidth = Math.max(1, st('cable'));
    if (!st('cable')) g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(60, 100); g.lineTo(0, 112); g.stroke();
    g.setLineDash([]); g.lineWidth = 1;
  }
  if (st('fusion') || busy('fusion')) {
    const x = 182, y = 36, r = 3 + st('fusion');
    g.fillStyle = busy('fusion') ? '#f59e0b' : '#9ca3af'; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.fill();
    R(g, '#6b7280', x - r, y, r * 2 + 1, 2);
    if (st('fusion')) { g.fillStyle = 'rgba(125,211,252,0.35)'; g.beginPath(); g.arc(x, y - 1, r + 3, 0, Math.PI * 2); g.fill(); }
  }
  if (st('satellite') || busy('satellite')) {
    const x = 214, y = 14, c = busy('satellite') ? '#f59e0b' : '#e5e7eb';
    R(g, '#60a5fa', x - 6 - st('satellite'), y - 1, 4 + st('satellite'), 3); R(g, '#60a5fa', x + 3, y - 1, 4 + st('satellite'), 3); R(g, c, x - 2, y - 2, 5, 5);
    if (st('satellite')) { g.strokeStyle = 'rgba(229,231,235,0.4)'; g.setLineDash([1, 3]); g.beginPath(); g.moveTo(x, y + 3); g.lineTo(hx, hy); g.stroke(); g.setLineDash([]); }
  }
  if (st('hydrogen') || busy('hydrogen')) {
    // Hydrogen tanks by the lake: white cylinders, one more per stage.
    for (let i = 0; i < Math.max(1, st('hydrogen')); i++) { R(g, busy('hydrogen') && i === st('hydrogen') - 0 ? '#f59e0b' : '#e5e7eb', 74 + i * 5, 104, 4, 7); R(g, '#93c5fd', 74 + i * 5, 104, 4, 1); }
  }
  if (st('ring') || busy('ring')) {
    // The fiber ring: a loop around the headquarters.
    g.strokeStyle = st('ring') ? '#a3e635' : '#f59e0b'; g.lineWidth = 1;
    if (!st('ring')) g.setLineDash([2, 2]);
    g.beginPath(); g.ellipse(hx, hy, 14 + st('ring') * 3, 9 + st('ring') * 2, 0, 0, Math.PI * 2); g.stroke();
    g.setLineDash([]);
  }
  if (st('windpark') || busy('windpark')) {
    // Wind turbines out at sea in the east: one more per stage, the one being built in orange.
    const n = Math.min(MEGA_STAGES, st('windpark') + (busy('windpark') ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const x = 227 + (i % 2) * 6, y = 86 + i * 13, c = i >= st('windpark') ? '#f59e0b' : '#e5e7eb';
      // Mast, then three blades from the hub: one up, two down to the sides; a little foam at the foot.
      R(g, c, x, y - 7, 1, 8); R(g, c, x, y - 11, 1, 3);
      R(g, c, x - 1, y - 7, 1, 1); R(g, c, x - 2, y - 6, 1, 1); R(g, c, x - 3, y - 5, 1, 1);
      R(g, c, x + 1, y - 7, 1, 1); R(g, c, x + 2, y - 6, 1, 1); R(g, c, x + 3, y - 5, 1, 1);
      R(g, '#93c5fd', x - 1, y + 1, 3, 1);
    }
  }
  if (st('geothermal') || busy('geothermal')) {
    // A geothermal plant on the north coast: a small hall with steam rising, more steam per stage.
    const x = 92, y = 26, c = busy('geothermal') ? '#f59e0b' : '#9ca3af';
    R(g, c, x - 3, y - 3, 7, 4); R(g, '#6b7280', x - 3, y - 4, 7, 1);
    for (let i = 0; i < st('geothermal'); i++) { g.fillStyle = 'rgba(229,231,235,0.55)'; g.beginPath(); g.arc(x - 1 + i * 2, y - 7 - i * 3, 2 + i * 0.5, 0, Math.PI * 2); g.fill(); }
  }
  if (st('academy') || busy('academy')) {
    // The academy: a building with a pointed roof east of the headquarters, a window lit per stage.
    const x = 140, y = 58, c = busy('academy') ? '#f59e0b' : '#d6d3d1';
    R(g, c, x - 4, y - 4, 9, 5);
    g.fillStyle = '#7c2d12'; g.beginPath(); g.moveTo(x - 5, y - 4); g.lineTo(x, y - 8); g.lineTo(x + 5, y - 4); g.closePath(); g.fill();
    for (let i = 0; i < st('academy'); i++) R(g, '#fde68a', x - 3 + i * 3, y - 2, 1, 1);
  }
  if (st('cdn') || busy('cdn')) {
    // The content delivery network: small nodes around the headquarters, linked by dotted lines, more per stage.
    const pts = [[hx - 20, hy - 14], [hx + 22, hy - 12], [hx - 18, hy + 18], [hx + 20, hy + 16]].slice(0, 1 + Math.max(1, st('cdn')));
    g.strokeStyle = busy('cdn') && !st('cdn') ? '#f59e0b' : 'rgba(45,212,191,0.7)'; g.setLineDash([1, 2]);
    for (const [x, y] of pts) { g.beginPath(); g.moveTo(hx, hy); g.lineTo(x, y); g.stroke(); }
    g.setLineDash([]);
    for (const [x, y] of pts) R(g, busy('cdn') && !st('cdn') ? '#f59e0b' : '#2dd4bf', x - 1, y - 1, 3, 3);
  }
  if (st('techpark') || busy('techpark')) {
    // The technology park: a cluster of small buildings south of the second site, one more per stage.
    const n = Math.min(MEGA_STAGES, st('techpark') + (busy('techpark') ? 1 : 0));
    for (let i = 0; i < n; i++) { const x = 172 + i * 6, y = 82, c = i >= st('techpark') ? '#f59e0b' : '#cbd5e1'; R(g, c, x, y - 5 - i, 5, 5 + i); R(g, '#38bdf8', x + 1, y - 3 - i, 1, 1); R(g, '#38bdf8', x + 3, y - 3 - i, 1, 1); }
  }
  if (st('solarpark') || busy('solarpark')) {
    // A solar park in the desert: rows of blue panels, one more row per stage (the one being built in orange).
    const n = Math.min(MEGA_STAGES, st('solarpark') + (busy('solarpark') ? 1 : 0));
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) R(g, i >= st('solarpark') ? '#f59e0b' : '#1d4ed8', 186 + j * 5, 124 + i * 4, 4, 2);
  }
  if (st('museum') || busy('museum')) {
    // A computer museum in the city: a white building with columns, a flag per stage.
    const x = 96, y = 76, c = busy('museum') ? '#f59e0b' : '#e5e7eb';
    R(g, c, x - 4, y - 4, 9, 4); R(g, c, x - 5, y - 5, 11, 1);
    for (let i = 0; i < 3; i++) R(g, '#9ca3af', x - 3 + i * 3, y - 3, 1, 3);
    for (let i = 0; i < st('museum'); i++) R(g, '#ef4444', x - 4 + i * 4, y - 8, 2, 1);
  }
  if (st('tidal') || busy('tidal')) {
    // A tidal power plant across the bay in the south-west: a dam, one turbine house more per stage (the one being built in orange).
    const x = 22, y = 130, n = Math.min(MEGA_STAGES, st('tidal') + (busy('tidal') ? 1 : 0));
    R(g, '#9ca3af', x, y, 26, 2);
    for (let i = 0; i < n; i++) { R(g, i >= st('tidal') ? '#f59e0b' : '#e5e7eb', x + 2 + i * 8, y - 3, 5, 3); R(g, '#93c5fd', x + 3 + i * 8, y + 2, 3, 1); }
  }
  if (st('observatory') || busy('observatory')) {
    // An observatory on the hill in the east: a white dome with an open slit, a star above it per stage.
    const x = 205, y = 70, c = busy('observatory') ? '#f59e0b' : '#e5e7eb';
    R(g, '#6b7280', x - 4, y, 9, 2);
    g.fillStyle = c; g.beginPath(); g.arc(x, y, 4, Math.PI, 0); g.fill();
    R(g, '#1f2937', x, y - 4, 1, 3);
    for (let i = 0; i < st('observatory'); i++) R(g, '#fde68a', x - 4 + i * 4, y - 9 - (i % 2) * 2, 1, 1);
  }
  if (st('pumped') || busy('pumped')) {
    // A pumped-storage plant in the hills in the east: a lake behind a dam, a pipe down the slope, fuller per stage.
    const x = 192, y = 104, c = busy('pumped') ? '#f59e0b' : '#9ca3af';
    g.fillStyle = '#1d4ed8'; g.beginPath(); g.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2); g.fill();
    R(g, c, x - 6, y + 3, 13, 1);
    for (let i = 0; i < st('pumped'); i++) R(g, '#93c5fd', x - 4 + i * 3, y - 1, 2, 1);
    R(g, '#6b7280', x + 6, y + 4, 1, 4); R(g, c, x + 5, y + 8, 4, 2);
  }
  if (st('station') || busy('station')) {
    // A data center at the railway station west of the headquarters: rails, a platform, one car more per stage.
    const x = 80, y = 58, c = busy('station') ? '#f59e0b' : '#e5e7eb';
    R(g, '#6b7280', x - 8, y + 3, 19, 1); R(g, '#6b7280', x - 8, y + 5, 19, 1);
    R(g, c, x - 3, y - 3, 7, 5); R(g, '#b91c1c', x - 4, y - 4, 9, 1);
    for (let i = 0; i < st('station'); i++) R(g, '#38bdf8', x - 7 + i * 6, y + 3, 5, 2);
  }
  if (st('radiolink') || busy('radiolink')) {
    // A radio link east of the headquarters: one mast more per stage (the one being built in orange), dotted beams between the built ones.
    const n = Math.min(MEGA_STAGES, st('radiolink') + (busy('radiolink') ? 1 : 0)), pts = [[174, 66], [183, 62], [192, 58]];
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[i], c = i >= st('radiolink') ? '#f59e0b' : '#9ca3af';
      R(g, c, x, y - 7, 1, 7); R(g, c, x - 1, y, 3, 1); R(g, '#e5e7eb', x + 1, y - 6, 1, 2); R(g, '#ef4444', x, y - 8, 1, 1);
      if (i > 0 && i < st('radiolink')) { const [px, py] = pts[i - 1]; for (let k = 2; k < x - px; k += 2) R(g, '#67e8f9', px + k, py - 5 + Math.round(((y - py) * k) / (x - px)), 1, 1); }
    }
  }
  if (st('arena') || busy('arena')) {
    // An arena south of the bunker, with the data center under the stands: an oval, a green field, a floodlight per stage.
    const x = 143, y = 121, c = busy('arena') ? '#f59e0b' : '#e5e7eb';
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 6, 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#16a34a'; g.beginPath(); g.ellipse(x, y, 4, 2, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < st('arena'); i++) { const lx = x - 6 + i * 6; R(g, '#6b7280', lx, y - 7, 1, 3); R(g, '#fde68a', lx - 1, y - 8, 3, 1); }
  }
  if (st('techcenter') || busy('techcenter')) {
    // An innovation centre north of the headquarters: a glass building, a lit window per stage.
    const x = 114, y = 24, c = busy('techcenter') ? '#f59e0b' : '#7dd3fc';
    R(g, c, x - 4, y - 6, 9, 7); R(g, '#0b0d0f', x - 4, y - 7, 9, 1); R(g, '#e5e7eb', x - 1, y - 1, 3, 2);
    for (let i = 0; i < st('techcenter'); i++) R(g, '#fde68a', x - 3 + i * 3, y - 5, 1, 2);
  }
  if (st('aipark') || busy('aipark')) {
    // An AI park in the east, between the observatory and the lake: one dark hall more per stage, green lights on each.
    const n = Math.min(MEGA_STAGES, st('aipark') + (busy('aipark') ? 1 : 0)), x = 202, y = 90;
    for (let i = 0; i < n; i++) {
      const hx = x + i * 6, c = i >= st('aipark') ? '#f59e0b' : '#1f2937';
      R(g, c, hx, y - 4, 5, 4); R(g, '#4ade80', hx + 1, y - 3, 1, 1); R(g, '#4ade80', hx + 3, y - 3, 1, 1);
    }
  }
  if (st('substation') || busy('substation')) {
    // A substation between the mountain site and the lake: a fenced yard, one transformer more per stage, a line to the east.
    const n = Math.min(MEGA_STAGES, st('substation') + (busy('substation') ? 1 : 0)), x = 164, y = 110;
    R(g, '#6b7280', x - 1, y - 6, 17, 1); R(g, '#6b7280', x - 1, y + 1, 17, 1); R(g, '#6b7280', x - 1, y - 6, 1, 8); R(g, '#6b7280', x + 15, y - 6, 1, 8);
    for (let i = 0; i < n; i++) { const c = i >= st('substation') ? '#f59e0b' : '#9ca3af'; R(g, c, x + 1 + i * 5, y - 4, 3, 4); R(g, '#fde68a', x + 2 + i * 5, y - 5, 1, 1); }
  }
  if (st('datahub') || busy('datahub')) {
    // A data hub south of the arena: a low building with a mast, a lit link per stage.
    const x = 142, y = 138, c = busy('datahub') ? '#f59e0b' : '#cbd5e1';
    R(g, c, x - 4, y - 4, 9, 4); R(g, '#6b7280', x + 3, y - 8, 1, 4); R(g, '#ef4444', x + 3, y - 9, 1, 1);
    for (let i = 0; i < st('datahub'); i++) R(g, '#67e8f9', x - 3 + i * 3, y + 1, 2, 1);
  }
  if (st('riverwater') || busy('riverwater')) {
    // River-water cooling on the river bank west of the city: a pump house, one pipe more per stage down into the river.
    const x = 74, y = 83, c = busy('riverwater') ? '#f59e0b' : '#cbd5e1';
    R(g, c, x - 3, y - 4, 6, 4); R(g, '#1d4ed8', x - 2, y - 3, 3, 2);
    for (let i = 0; i < st('riverwater'); i++) R(g, '#93c5fd', x - 3 + i * 2, y, 1, 3 + i);
  }
  if (st('expocenter') || busy('expocenter')) {
    // An exhibition centre in the north-east: a long hall with a curved roof, a flag per stage.
    const x = 205, y = 50, c = busy('expocenter') ? '#f59e0b' : '#e5e7eb';
    R(g, c, x - 6, y - 3, 13, 4); R(g, c, x - 5, y - 4, 11, 1); R(g, '#38bdf8', x - 4, y - 2, 9, 1);
    for (let i = 0; i < st('expocenter'); i++) { R(g, '#6b7280', x - 5 + i * 5, y - 8, 1, 4); R(g, ['#ef4444', '#22c55e', '#3b82f6'][i], x - 4 + i * 5, y - 8, 2, 1); }
  }
  if (st('hospital') || busy('hospital')) {
    // A hospital at the northern edge of the city with its own computer wing: a white block with a red cross, one wing more per stage.
    const x = 84, y = 40, c = busy('hospital') ? '#f59e0b' : '#f5f5f4';
    R(g, c, x - 4, y - 4, 8, 5); R(g, '#ef4444', x - 1, y - 3, 2, 3); R(g, '#ef4444', x - 2, y - 2, 4, 1);
    for (let i = 0; i < st('hospital'); i++) { R(g, '#cbd5e1', x + 5, y - 4 + i * 2, 3, 1); R(g, '#38bdf8', x + 6, y - 4 + i * 2, 1, 1); }
  }
  if (st('biogas') || busy('biogas')) {
    // A biogas plant in the farmland east of the mountains: a green dome per stage and a small engine house.
    const x = 183, y = 92, c = busy('biogas') ? '#f59e0b' : '#84cc16';
    R(g, '#a8a29e', x - 6, y, 3, 3);
    for (let i = 0; i < Math.max(1, st('biogas')); i++) { R(g, c, x - 2 + i * 4, y - 1, 3, 4); R(g, '#d9f99d', x - 1 + i * 4, y - 2, 1, 1); }
  }
  if (st('chipfab') || busy('chipfab')) {
    // A chip factory in the north, between the Arctic link and the dome: a flat hall with a clean-room tower, a chip per stage.
    const x = 172, y = 24, c = busy('chipfab') ? '#f59e0b' : '#d1d5db';
    R(g, c, x - 6, y - 2, 12, 4); R(g, c, x + 2, y - 6, 3, 4); R(g, '#a78bfa', x + 3, y - 5, 1, 1);
    for (let i = 0; i < st('chipfab'); i++) { R(g, '#1f2937', x - 5 + i * 3, y - 1, 2, 2); R(g, '#fbbf24', x - 5 + i * 3, y - 1, 1, 1); }
  }
  if (st('batterypark') || busy('batterypark')) {
    // A battery park at the edge of the desert next to the solar field: one row of storage containers per stage.
    const x = 155, y = 127, c = busy('batterypark') ? '#f59e0b' : '#e5e7eb';
    for (let i = 0; i < Math.max(1, st('batterypark')); i++) { R(g, c, x - 4, y - 3 + i * 3, 9, 2); R(g, '#22c55e', x + 3, y - 3 + i * 3, 1, 1); }
  }
  if (st('tower') || busy('tower')) {
    // A radio tower north of the headquarters, taller with every stage, red and white.
    const x = 106, y = 58, hgt = 6 + st('tower') * 3;
    for (let i = 0; i < hgt; i++) R(g, busy('tower') && i >= hgt - 3 ? '#f59e0b' : i % 4 < 2 ? '#ef4444' : '#e5e7eb', x, y - i, 1, 1);
    if (st('tower')) { R(g, '#ef4444', x - 1, y - hgt - 1, 3, 1); g.fillStyle = 'rgba(239,68,68,0.25)'; g.beginPath(); g.arc(x, y - hgt, 4, 0, Math.PI * 2); g.fill(); }
  }
  if (st('super') || busy('super')) {
    const x = 166, y = 52, hgt = 6 + st('super') * 3;
    R(g, busy('super') ? '#f59e0b' : '#1f2937', x - 3, y - hgt, 7, hgt); R(g, '#0b0d0f', x - 3, y - hgt, 7, 1);
    for (let i = 0; i < st('super') * 2; i++) R(g, '#4ade80', x - 2 + (i % 2) * 4, y - hgt + 2 + Math.floor(i / 2) * 3, 1, 1);
  }
}

export function openTravel(ui: UI) {
  const game = ui.game;
  ui.show({
    id: 'travel', title: t('map.title'), icon: 'map', wide: true,
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, here = siteAt(game.player.x, game.player.z);
      const go = (site: SiteId) => { ui.close(); game.travel(site, true); };
      const cv = h('canvas', { width: W, height: H, class: 'map', 'data-id': 'map', style: 'width:min(100%,720px,calc(58vh * 1.6));image-rendering:pixelated;cursor:pointer;display:block;margin:0 auto .5rem' }) as HTMLCanvasElement;
      paint(cv.getContext('2d')!, s, here);
      cv.addEventListener('click', (e) => {
        const b = cv.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W, py = ((e.clientY - b.top) / b.height) * H;
        const hit = SITE_IDS.map((id) => ({ id, d: Math.hypot(SPOTS[id][0] - px, SPOTS[id][1] - py) })).sort((a, b2) => a.d - b2.d)[0];
        if (hit && hit.d < 10 && hit.id !== here && siteOwned(s, hit.id)) go(hit.id);
      });
      body.appendChild(cv);
      body.appendChild(h('p', { class: 'small dim' }, t('map.help')));
      const list = h('div', { class: 'cards' });
      for (const site of SITE_IDS) {
        const own = siteOwned(s, site), main = ROOM[site === 'hq' ? 'closet' : site];
        const servers = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && siteOf(s, v.id) === site);
        const on = servers.filter((v) => v.pw === 'on').length;
        const rooms = ROOMS.filter((r) => r.site === site && s.rooms[r.id]?.owned);
        const hot = rooms.some((r) => s.rooms[r.id].temp >= 30), dark = own && !s.power[site].grid;
        const card = h('div', { class: 'card' + (site === here ? ' sel' : own ? '' : ' off'), 'data-id': 'tv-' + site },
          h('div', { class: 'row spread' }, h('h4', null, t('site.' + site)), site === here ? h('span', { class: 'tag' }, t('tv.here')) : null));
        if (own) {
          card.append(h('span', { class: 'small' }, t('tv.servers', { n: on, m: servers.length }) + (hot ? ' · ' + t('tv.hot') : '') + (dark ? ' · ' + t('tv.dark') : '')),
            h('div', { class: 'row right' }, btn(t('a.travel', { n: t('site.' + site) }), () => go(site), { cls: 'small primary', disabled: site === here, id: 'go-' + site })));
        } else {
          const open = main && roomUnlocked(s, main.id as RoomId);
          card.append(h('span', { class: 'small dim' }, open ? t('map.forSale') : t('map.later')));
        }
        list.appendChild(card);
      }
      body.appendChild(list);
    },
  });
}
