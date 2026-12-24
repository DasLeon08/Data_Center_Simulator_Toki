// The poster of a scenario somebody has made: its season, a data center as large as the money it starts with, the houses of
// the customers it is about, and a sign for each of its rules. 160 by 90 pixels, drawn in code.
import type { OwnScen, ScenRule } from '@dcs/shared';
import { GROUND, house } from './city';
import { R, frame, makeCanvas, sprite, type G } from './draw';

export const SC_W = 160, SC_H = 90, SIGN = 14;
const PAL: Record<string, string> = { y: '#facc15', o: '#f59e0b', w: '#f8fafc', g: '#4ade80', r: '#ef4444', d: '#64748b', b: '#38bdf8', k: '#0b0f14', n: '#a16207' };
/** A small picture for every rule, 12 by 12. */
const RULE: Record<ScenRule, string[]> = {
  dear: ['....yyyy....', '...yyy......', '..yyy....r..', '..yyyyy.rrr.', '....yy.rrrrr', '...yy....r..', '..yy.....r..', '..y......r..', '.........r..', '............'],
  cheap: ['....yyyy....', '...yyy......', '..yyy....g..', '..yyyyy..g..', '....yy...g..', '...yy....g..', '..yy...ggggg', '..y.....ggg.', '.........g..', '............'],
  poor: ['...oooooo...', '..oyyyyyyo..', '.oyyyooyyyo.', '.oyyoyyyyyo.', '.oyyyooyyyo.', '.oyyyyyoyyo.', '.oyyyooyyyo.', '..oyyyyyyo..', 'rrrrrrrrrrrr', '............'],
  rich: ['...oooo.....', '..oyyyyo....', '..oyyyyo....', '...oooo..g..', '..oyyyyo.g..', '...oooo.ggg.', '..oyyyyogggg', '...oooo..g..', '..oyyyyo.g..', '...oooo.....'],
  heat: ['.....yy.....', '.y...yy...y.', '..y......y..', '....oooo....', '...oyyyyo...', 'yy.oyyyyo.yy', 'yy.oyyyyo.yy', '...oyyyyo...', '....oooo....', '..y......y..'],
  rooms: ['dddddddddddd', 'd..........d', 'd..nnnnnn..d', 'd..nooooon.d', 'd..nooooon.d', 'd..noooyon.d', 'd..nooooon.d', 'd..nooooon.d', 'dddnooooondd', '............'],
  study: ['............', '.www....www.', 'wbbbw..wbbbw', 'wwwwwwwwwwww', 'wbbbbwwbbbbw', 'wwwwwwwwwwww', 'wbbbwwwwbbbw', '.wwwwwwwwww.', 'rrrrrrrrrrrr', '............'],
  alone: ['....oooo....', '....owwo....', '....wwww....', '.....ww.....', '...bbbbbb...', '..bbbbbbbb..', '..w.bbbb.w..', '....bbbb....', '....d..d....', '....d..d....'],
  cash: ['............', 'gggggggggggg', 'g..wwww....g', 'g.w....w.g.g', 'g.w....w...g', 'g..wwww..g.g', 'gggggggggggg', '............', 'rrrrrrrrrrrr', '............'],
  post: ['............', '..nnnnnnnn..', '..noooonoon.', '..nooonnoon.', '..noooonoon.', '..nnnnnnnnn.', '............', 'gg.gg.gg.g..', '.ggggggggww.', '............'],
  strict: ['....rrrr....', '..rrwwwwrr..', '.rwwwwwwwwr.', '.rwwrrrrwwr.', 'rwwrrwwrrwwr', 'rwwrrwwrrwwr', '.rwwrrrrwwr.', '.rwwwwwwwwr.', '..rrwwwwrr..', '....rrrr....'],
};
export function ruleSign(g: G, r: ScenRule, x: number, y: number) { frame(g, x, y, SIGN, SIGN, '#1b2230', '#0b0f14'); sprite(g, RULE[r], x + 1, y + 2, PAL); }
const urls = new Map<string, string>();
/** The sign of a rule as a picture for a page. */
export function ruleUrl(r: ScenRule): string { let u = urls.get(r); if (!u) { const [c, g] = makeCanvas(SIGN, SIGN); ruleSign(g, r, 0, 0); urls.set(r, (u = c.toDataURL())); } return u; }

const SKY = [['#6fb3e8', '#d8ecf7'], ['#3f9be6', '#bfe3fb'], ['#8a9cc0', '#f3d2a8'], ['#93a7c4', '#e3ebf4']], LAND = ['#6aa84f', '#7fb24a', '#a9873f', '#e8eef6'], FAR = ['#7f9fb0', '#6e97a8', '#8b8093', '#b9c6d6'];
const lerp = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export function scenPoster(g: G, o: OwnScen) {
  const hot = o.rules.includes('heat'), G0 = 66, [hi, lo] = hot ? ['#e8803a', '#fde3a0'] : SKY[o.season]; for (let y = 0; y < G0; y += 3) R(g, lerp(hi, lo, y / G0), 0, y, SC_W, 3);
  const sun = hot ? 11 : o.season === 3 ? 5 : 7; for (let y = -sun; y <= sun; y++) { const w = Math.floor(Math.sqrt(sun * sun - y * y)); R(g, hot ? '#fff3b0' : '#fde047', 134 - w, 17 + y, w * 2 + 1, 1); }
  for (let x = 0; x < SC_W; x += 2) { const y = 50 - 12 * (0.5 + 0.35 * Math.sin(x / 17) + 0.25 * Math.sin(x / 7 + 1)); R(g, FAR[o.season], x, y, 2, G0 - y); if (o.season === 3 || y < 41) R(g, '#f1f5f9', x, y, 2, 3); }
  R(g, LAND[o.season], 0, G0, SC_W, SC_H - G0); R(g, 'rgba(0,0,0,0.12)', 0, G0, SC_W, 2); R(g, '#4b5563', 0, 71, SC_W, 6); for (let x = 3; x < SC_W; x += 14) R(g, '#e5e7eb', x, 73, 7, 1);
  // The own house: more money, more floors and wings; with the rule about rooms it stays small.
  const size = o.rules.includes('rooms') ? 1 : 1 + Math.round(o.cap / 1.5), w = 26 + size * 5, h = 14 + size * 7, y = G0 - h; R(g, '#3f4a5a', 8, y, w, h); R(g, '#55627a', 8, y, w, 3); R(g, '#2b3442', 8 + w - 3, y + 3, 3, h - 3); for (let r = 0; r < Math.floor((h - 9) / 7); r++) for (let c = 0; c < Math.floor((w - 6) / 6); c++) { R(g, '#0b1220', 11 + c * 6, y + 6 + r * 7, 4, 5); R(g, (r * 3 + c) % 4 ? '#4ade80' : '#38bdf8', 12 + c * 6, y + 7 + r * 7, 2, 1); R(g, '#1e3a5f', 12 + c * 6, y + 9 + r * 7, 2, 1); }
  R(g, '#facc15', 8 + Math.floor(w / 2) - 4, G0 - 8, 8, 8); R(g, '#78350f', 8 + Math.floor(w / 2) - 3, G0 - 7, 6, 7); R(g, '#94a3b8', 11, y - 5, 6, 5); if (o.season === 3) R(g, '#f1f5f9', 8, y - 1, w, 2);
  // The customers: houses of the chosen service, or of all kinds.
  const kinds = o.focus ? [o.focus, o.focus] : ['web', 'mail'], [c, q] = makeCanvas(96, 100), look = { night: 0, season: o.season, now: 1, calm: true, storm: false }; q.translate(0, 100 - GROUND); kinds.forEach((k, i) => house(q, 2 + i * 48, k, 1 + i, 5 + i * 3, 'ok', look)); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 50, 96, 50, 66, G0 - 50, 96, 50);
  if (o.season === 0) for (let i = 0; i < 9; i++) R(g, ['#f472b6', '#facc15', '#f8fafc'][i % 3], (i * 37) % SC_W, 80 + ((i * 5) % 8), 2, 2);
  if (o.season === 2) for (let i = 0; i < 14; i++) R(g, ['#c2702a', '#facc15', '#9a3412'][i % 3], (i * 29) % SC_W, 8 + ((i * 17) % 76), 2, 1);
  if (o.season === 3) for (let i = 0; i < 26; i++) R(g, '#ffffff', (i * 31) % SC_W, (i * 19) % 66, 1 + (i % 4 ? 0 : 1), 1 + (i % 4 ? 0 : 1));
  if (hot) for (let i = 0; i < 6; i++) for (let x = 0; x < 20; x++) R(g, 'rgba(255,255,255,0.35)', 14 + i * 25 + x, 59 - (i % 3) * 7 + Math.round(Math.sin(x / 2)), 1, 1);
  o.rules.forEach((r, i) => ruleSign(g, r, 4 + i * (SIGN + 2), SC_H - SIGN - 1));
}
const done = new Map<string, string>();
export function scenUrl(o: OwnScen): string { const k = [o.cap, o.season, o.focus, o.rules].join(); let u = done.get(k); if (!u) { const [c, g] = makeCanvas(SC_W, SC_H); scenPoster(g, o); if (done.size > 60) done.clear(); done.set(k, (u = c.toDataURL())); } return u; }
