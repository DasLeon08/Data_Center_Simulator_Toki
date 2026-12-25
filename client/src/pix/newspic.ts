// Pictures for the page with the news: small scenes made with the painters of the game itself, 160 by 90 pixels, each
// drawn once when it is first looked at.
import { DUEL_STEP, DuelBot, DuelRun, DUEL_FOES, GRID_DAYS, Gate, Grid, KNOT_H, KNOT_W, KnotGame, fixedKnot, newGame, newMuseum, type Contract, type SimState } from '@dcs/shared';
import { newArcade } from '../arcade/games';
import { Quiz } from '../quiz';
import { PAINT, frontPic } from './brand';
import { CG_H, CG_W, cargoChart } from './cargo';
import { Town, paintCity } from './city';
import { R, frame, makeCanvas, text, textW, type G } from './draw';
import { paintEra } from './era';
import { FACE, face } from './faces';
import { FIND_H, FIND_W, findPic } from './finds';
import { FC_H, FC_W, paintDay } from './forecast';
import { FURN_SIZES, furnPic } from './furn';
import { GADGET_BY_ID } from '../gadgetbank';
import { GD_H, GD_W, paintGadget } from './gadget';
import { TK_H, TK_W, paintTrek } from './trek';
import { gatePic } from './gate';
import { GZ_H, GZ_W, paintGrid } from './grid';
import { paintKnot } from './knot';
import { MU_H, paintMuseum } from './museum';
import { CAT_COLS, cat, pupil } from './life';
import { technician } from './sprites';
import { PN_H, PN_W, paintPanne } from './panne';
import { QUIZ_H, QUIZ_W, paintQuiz } from './quiz';
import { scenPoster } from './scenpic';
import { stranger } from './stranger';

export const NP_W = 160, NP_H = 90;
/** Paints a larger picture and takes a piece of it: from (`x`, `y`), `w` wide, as high as the card needs. */
function crop(g: G, W: number, H: number, paint: (g: G) => void, x: number, y: number, w: number) { const [c, q] = makeCanvas(W, H); paint(q); g.imageSmoothingEnabled = false; g.drawImage(c, x, y, w, (w * NP_H) / NP_W, 0, 0, NP_W, NP_H); }
const wall = (g: G, floor = 62) => { R(g, '#8f959c', 0, 0, NP_W, floor); for (let i = 0; i < 60; i++) R(g, i % 2 ? '#9aa0a7' : '#848a91', (i * 37) % NP_W, (i * 23) % floor, 1, 1); R(g, '#eab308', 0, floor - 3, NP_W, 1); R(g, '#1f2937', 0, floor - 2, NP_W, 4); for (let y = floor + 2; y < NP_H; y += 14) for (let x = 0; x < NP_W; x += 14) R(g, (x + y) % 28 ? '#6b4f38' : '#74563d', x, y, 13, 13); };
/** Furniture standing in a row on the floor, or hanging at a height of its own. */
const row = (g: G, l: [k: string, x: number, y?: number][], s: SimState | null = null) => { for (const [k, x, y] of l) furnPic(g, k, x, y ?? 82 - FURN_SIZES[k][1], { now: 3.3, s }); };
const night = (g: G) => { for (let i = 0; i < 9; i++) R(g, ['#0a1024', '#0d142c', '#101935', '#131e3e', '#162347', '#192850', '#1c2d58', '#1f3260', '#223768'][i], 0, i * 10, NP_W, 10); for (let i = 0; i < 40; i++) R(g, i % 4 ? '#64748b' : '#f8fafc', (i * 53) % NP_W, (i * 29) % 60, 1, 1); };

const PIC: Record<string, (g: G) => void> = {
  trek: (g) => crop(g, TK_W, TK_H, (q) => paintTrek(q, 'mast', { p: 0.42, now: 1, calm: true, col: '#f59e0b', logo: 1, sign: 'TOKI', server: 'WEB-01', place: 'Bern', from: [47, 7], to: [47, 8], disk: 'hdd' }), 60, 0, 204),
  gadget: (g) => crop(g, GD_W, GD_H, (q) => paintGadget(q, GADGET_BY_ID.hdd, { fault: 'arm', tool: 'eye', hover: 'arm', now: 1, looks: [], tried: [], over: '' }), 14, 2, 202),
  cargo: (g) => crop(g, CG_W, CG_H, (q) => cargoChart(q, { sel: 'suez', cur: { route: 'suez', f: 0.55, at: 0, eta: 1, ev: { id: 'jam', until: 9 }, parts: {}, seed: 1, paid: 0, list: 0, log: [] }, time: 0, now: 0.5, calm: true, col: '#f59e0b', from: 'BUSAN', to: 'HAMBURG' }), 128, 8, 170),
  night: (g) => { wall(g, 44); row(g, [['nocwall', 8, 6], ['poster', 128, 8]]); for (const x of [96, 116]) { R(g, '#111827', x, 24, 16, 46); for (let i = 0; i < 9; i++) { R(g, '#0b1220', x + 2, 27 + i * 4, 12, 3); R(g, i % 3 ? '#4ade80' : '#38bdf8', x + 4, 28 + i * 4, 1, 1); } } technician(g, 34, 48, 'right', 1, '#2563eb'); const [c, m] = makeCanvas(NP_W, NP_H); m.fillStyle = 'rgba(3,6,16,0.9)'; m.fillRect(0, 0, NP_W, NP_H); m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.moveTo(47, 57); m.lineTo(152, 14); m.lineTo(152, 88); m.closePath(); m.fill(); m.beginPath(); m.arc(41, 60, 17, 0, 7); m.fill(); g.drawImage(c, 0, 0); R(g, '#fef9c3', 137, 74, 1, 5); R(g, '#fef9c3', 135, 76, 5, 1); cat(g, 122, 72, 'left', 0, 'sit', CAT_COLS[2], 1); },
  museum: (g) => { const s = newGame({ mode: 'endless', seed: 3 }); s.stats.built = 3; s.museum = { ...newMuseum(), slots: ['f:abacus', 'f:tube', 'f:chip', 'f:woodmouse', 'c:cuphot', 'b:medal', null, null, null, null] }; crop(g, 260, MU_H, (q) => paintMuseum(q, s, { x: 115, w: 260, now: 9, calm: false, sel: null, name: () => '1945' }), 0, 12, 240); },
  taster: (g) => { wall(g, 46); row(g, [['drawing', 10, 10], ['drawing', 126, 12]]); const f = (x: number, y: number, k: number, d: (g: G) => void) => { g.save(); g.translate(x, y); g.scale(k, k); d(g); g.restore(); }; f(44, 22, 2, (q) => technician(q, 0, 0, 'right', 0, '#2563eb')); f(86, 22, 2, (q) => pupil(q, 0, 0, 'left', 0, 6)); frame(g, 92, 6, 20, 15, '#fef08a', '#111827'); text(g, '?', 99, 6, '#111827'); },
  cast: (g) => { const c = [{ season: 1, sky: 0.95, wind: 0.3, hi: 29, heat: false }, { season: 1, sky: 0.6, wind: 0.8, hi: 26, heat: false }, { season: 2, sky: 0.35, wind: 0.5, hi: 14, heat: false }, { season: 3, sky: 0.35, wind: 0.2, hi: 2, heat: false }]; R(g, '#0b0f14', 0, 0, NP_W, NP_H); c.forEach((x, i) => { const [q, p] = makeCanvas(FC_W, FC_H); paintDay(p, x); g.imageSmoothingEnabled = false; g.drawImage(q, 0, 0, 78, 43, 1 + (i % 2) * 80, 1 + Math.floor(i / 2) * 45, 78, 43); }); },
  panne: (g) => crop(g, PN_W, PN_H, (q) => paintPanne(q, 'squirrel', { k: 0, now: 0.2, calm: false }), 0, 0, 192),
  scen: (g) => scenPoster(g, { name: '', text: '', cap: 4, know: 1, diff: 1, days: 4, season: 2, focus: 'stream', goal: 'contracts', need: 12, rules: ['dear', 'heat', 'strict'] }),
  live: (g) => { wall(g); row(g, [['nocwall', 8, 14], ['ledsign', 90, 10], ['daysign', 98, 28], ['scope', 14], ['moodlamp', 54], ['antfarm', 82], ['moneytree', 130]]); },
  cups: (g) => { wall(g, 48); row(g, [['cuptrio', 14, 14], ['cupduel', 128, 10], ['cuphot', 8], ['cuptime', 40], ['cupremote', 66], ['cupstorm', 102], ['cupknot', 130]]); },
  trio: (g) => { night(g); for (const [i, c, l, h] of [[0, '#cbd5e1', '#f8fafc', 30], [1, '#facc15', '#fef08a', 42], [2, '#c2703a', '#e8a678', 22]] as const) { const x = 22 + i * 40; R(g, '#475569', x, NP_H - h, 38, h); R(g, '#64748b', x, NP_H - h, 38, 2); const q = String([2, 1, 3][i]); text(g, q, x + 19 - textW(q, 2) / 2, NP_H - h + 5, '#e2e8f0', 2); const y = NP_H - h - 26; R(g, ['#dc2626', '#16a34a', '#7c3aed'][i], x + 15, y - 6, 8, 12); R(g, c, x + 11, y + 6, 16, 16); R(g, c, x + 13, y + 4, 12, 20); R(g, l, x + 14, y + 8, 4, 5); } },
  search: (g) => { R(g, '#111827', 0, 0, NP_W, NP_H); frame(g, 12, 16, 136, 18, '#05070c', '#facc15'); text(g, 'hängem', 34, 18, '#f8fafc'); R(g, '#facc15', 34 + textW('hängem') + 2, 19, 1, 11); R(g, '#facc15', 18, 20, 7, 7); R(g, '#05070c', 20, 22, 3, 3); R(g, '#facc15', 25, 27, 3, 3); for (let i = 0; i < 3; i++) { frame(g, 12, 38 + i * 16, 136, 14, i ? '#1f2937' : '#3d3512', i ? '#374151' : '#facc15'); R(g, i ? '#64748b' : '#facc15', 17, 42 + i * 16, 6, 6); R(g, i ? '#94a3b8' : '#f8fafc', 28, 44 + i * 16, [46, 62, 38][i], 2); R(g, '#475569', 118, 44 + i * 16, 24, 2); } },
  chron: (g) => { R(g, '#3b2412', 0, 0, NP_W, NP_H); R(g, '#2b1a0d', 8, 8, 144, 74); R(g, '#e9dcc0', 11, 10, 68, 70); R(g, '#e9dcc0', 81, 10, 68, 70); R(g, '#c9b68e', 76, 10, 8, 70); R(g, '#b39c70', 79, 10, 2, 70); g.save(); g.beginPath(); g.rect(16, 16, 56, 34); g.clip(); crop2(g, 16, 16, 56, 34); g.restore(); for (let i = 0; i < 4; i++) { R(g, '#a98d5d', 16, 56 + i * 6, 56, 1); R(g, '#4a2c0f', 16, 53 + i * 6, 14 + ((i * 7) % 12), 2); R(g, '#4a2c0f', 58, 53 + i * 6, 14, 2); } for (let i = 0; i < 6; i++) { R(g, '#8a5a1c', 88, 17 + i * 11, 4, 4); R(g, '#4a2c0f', 96, 17 + i * 11, 30 + ((i * 11) % 18), 2); if (i % 2) R(g, '#1d4ed8', 96, 21 + i * 11, 22 + ((i * 7) % 20), 1); } },
  hotline: (g) => { R(g, '#0b0f14', 0, 0, NP_W, NP_H); g.save(); g.translate(6, 8); g.scale(1.85, 1.85); stranger(g, 41, 'w', 1); g.restore(); for (const [x, y, w, c] of [[86, 12, 56, '#1e3a5f'], [84, 30, 66, '#2a313a'], [100, 48, 50, '#1e3a5f'], [84, 66, 58, '#2a313a']] as const) { R(g, c, x, y, w, 13); R(g, 'rgba(255,255,255,0.65)', x + 5, y + 4, w - 18, 1); R(g, 'rgba(255,255,255,0.4)', x + 5, y + 8, w - 28, 1); } },
  grid: (g) => { const z = new Grid(GRID_DAYS.length - 1, 5); z.def.ev.length = 0; for (let t = 0; t < 68; t += 0.2) { z.setHydro(z.need(t)); z.to(t); } crop(g, GZ_W, GZ_H, (q) => paintGrid(q, z, 7, true), 118, 0, 163); },
  city: (g) => { crop2(g, 0, 0, NP_W, NP_H, 1); },
  quiz: (g) => { const z = new Quiz(1, 3); z.p.units = 7; crop(g, QUIZ_W, QUIZ_H, (q) => paintQuiz(q, { players: z.players, turn: 0, mood: 'ok', since: 1.2, calm: false, me: '' }, 3), 0, 18, QUIZ_W); },
  feast: (g) => { wall(g, 46); row(g, [['pumpkin', 6], ['xmastree', 32], ['lampion', 74], ['duck', 96], ['cake', 130]]); },
  ghost: (g) => { crop(g, 320, 170, (q) => { const r = new DuelRun('y1986', 4), b = new DuelBot(r, DUEL_FOES[2], 9); b.to(Math.round(70 / DUEL_STEP)); paintEra(q, r.g, 5, { near: null, arrow: null, calm: true, names: [], floats: [], col: '#94a3b8' }); }, 0, 0, 302); g.globalAlpha = 0.35; R(g, '#0b1026', 0, 0, NP_W, NP_H); g.globalAlpha = 1; g.save(); g.translate(58, 20); const b = '#e2e8f0'; R(g, b, 6, 4, 32, 44); R(g, b, 2, 12, 40, 36); for (let i = 0; i < 4; i++) R(g, b, 2 + i * 11, 48, 7, 6); R(g, '#facc15', 5, -2, 34, 8); R(g, '#ca8a04', 1, 5, 42, 3); R(g, '#0f172a', 12, 18, 7, 9); R(g, '#0f172a', 26, 18, 7, 9); R(g, '#0f172a', 19, 33, 7, 5); g.restore(); },
  duo: (g) => { R(g, '#0b0f14', 0, 0, NP_W, NP_H); const [a, q] = makeCanvas(FACE, FACE), [b, r] = makeCanvas(FACE, FACE); face(q, 'mara', 'n', 1); face(r, 'luca', 'l', 1); g.imageSmoothingEnabled = false; g.drawImage(a, 6, 14, 70, 70); g.drawImage(b, 84, 14, 70, 70); for (const [x, s] of [[60, '?'], [88, '!']] as const) { frame(g, x, 2, 14, 14, '#ffffff', '#111827'); text(g, s, x + 5, 3, '#111827'); } },
  remote: (g) => { R(g, '#04110a', 0, 0, NP_W, NP_H); frame(g, 4, 4, 152, 82, '#04110a', '#14532d'); const l: [string, string][] = [['~ $', 'ssh web01'], ['', 'Verbunden'], ['web01 #', 'df'], ['', 'Platte 100 %'], ['web01 #', 'rm log.old']]; l.forEach(([p, c], i) => { const x = text(g, p ? p + ' ' : '', 10, 8 + i * 15, '#38bdf8'); text(g, c, x, 8 + i * 15, p ? '#f0fdf4' : i === 3 ? '#fca5a5' : '#4ade80'); }); },
  knot: (g) => { const k = new KnotGame(fixedKnot(9)); crop(g, KNOT_W, KNOT_H, (q) => paintKnot(q, k, 1, { held: -1, mark: -1, calm: true, won: 0 }), 14, 10, Math.min(KNOT_W - 28, ((KNOT_H - 20) * NP_W) / NP_H)); },
  rest: (g) => { night(g); for (let i = 0; i < 60; i++) R(g, 'rgba(186,214,240,0.35)', (i * 47) % NP_W, (i * 31) % 70, 1, 4); for (const x of [0, 78, 157]) R(g, '#4b5563', x, 0, 4, 74); R(g, '#4b5563', 0, 0, NP_W, 3); R(g, '#5b3a1c', 0, 72, NP_W, 18); R(g, '#7c5228', 0, 72, NP_W, 2); g.save(); g.translate(40, 46); g.scale(3, 3); cat(g, 0, 2, 'right', 0, 'sleep', CAT_COLS[0], 1, false); g.restore(); R(g, '#e2e8f0', 116, 58, 14, 14); R(g, '#7c2d12', 118, 59, 10, 2); R(g, '#e2e8f0', 130, 61, 4, 6); for (const x of [119, 124]) R(g, 'rgba(255,255,255,0.4)', x, 48, 1, 7); },
  brand: (g) => { R(g, '#1b2433', 0, 0, NP_W, NP_H); g.imageSmoothingEnabled = false; for (const [i, f] of [{ form: 1, front: 2, col: 4, led: 1, disk: 'ssd1', disks: 2 }, { form: 2, front: 5, col: 0, led: 4, disk: 'hdd4', disks: 4 }, { form: 1, front: 0, col: 2, led: 0, disk: 'ssd1', disks: 2 }].entries()) { const c = frontPic(f as Parameters<typeof frontPic>[0], i, '#facc15', 2); g.drawImage(c, 10, [10, 32, 66][i], c.width * 1.25, c.height * 1.25); } R(g, PAINT[2][1], 0, 88, NP_W, 2); },
  y2040: (g) => { crop(g, 320, 170, (q) => { const r = new DuelRun('y2040', 4), b = new DuelBot(r, DUEL_FOES[2], 9); b.to(Math.round(60 / DUEL_STEP)); paintEra(q, r.g, 5, { near: null, arrow: null, calm: true, names: [], floats: [] }); }, 0, 0, 302); },
  y1986: (g) => { crop(g, 320, 170, (q) => { const r = new DuelRun('y1986', 4), b = new DuelBot(r, DUEL_FOES[2], 9); b.to(Math.round(50 / DUEL_STEP)); paintEra(q, r.g, 5, { near: null, arrow: null, calm: true, names: [], floats: [] }); }, 0, 0, 302); },
  cat: (g) => { wall(g, 40); row(g, [['cattree', 14], ['bowl', 118], ['yarn', 138]]); g.save(); g.translate(56, 40); g.scale(4, 4); cat(g, 0, 2, 'right', 0, 'sit', CAT_COLS[5], 1); g.restore(); text(g, '♥', 104, 26, '#f472b6', 2); },
  gate: (g) => { const e = new Gate(2, 6); for (let i = 0; i < 90; i++) e.step(0.1); crop(g, 320, 92, (q) => gatePic(q, e, 4, 4, [], true), 60, 0, 163); },
  finds: (g) => { R(g, '#1f2937', 0, 0, NP_W, NP_H); g.imageSmoothingEnabled = false; ['abacus', 'floppy8', 'morse', 'woodmouse', 'cassette', 'joystick'].forEach((id, i) => { const x = 8 + (i % 3) * 50, y = 6 + Math.floor(i / 3) * 42; R(g, '#3a434d', x, y, 44, 38); g.drawImage(findPic(id), 0, 0, FIND_W, FIND_H, x + 2, y + 3, 40, 33); }); },
  photo: (g) => { crop2(g, 0, 0, NP_W, NP_H, 2); frame(g, 0, 0, NP_W, 6, '#f8fafc', '#f8fafc'); R(g, '#f8fafc', 0, 0, 6, NP_H); R(g, '#f8fafc', NP_W - 6, 0, 6, NP_H); R(g, '#f8fafc', 0, 76, NP_W, 14); text(g, 'Tag 12', 12, 75, '#374151'); },
  arcade: (g) => { crop(g, 160, 120, (q) => { const a = newArcade('cable', 7); for (let i = 0; i < 700; i++) { a.auto(); a.step(1 / 30); } a.paint(q, true); }, 0, 14, 160); },
  furn: (g) => { wall(g, 50); row(g, [['garland', 6, 6], ['poster', 78, 8], ['clock', 112, 10], ['sofa', 4], ['floorlamp', 78], ['aquarium', 98]]); },
};
/** The town with a few customers, for the pictures that show it. */
let town: HTMLCanvasElement[] = [];
function crop2(g: G, x: number, y: number, w: number, h: number, k = 0) {
  if (!town[k]) { const s = newGame({ mode: 'endless', seed: 3 }), [c, q] = makeCanvas(330, 196), kinds = ['web', 'db', 'game', 'mail', 'bank', 'stream', 'storage']; s.time = [1440 * 13 + 1100, 1440 + 1240, 1440 * 7 + 1130][k]; s.stage = 6; kinds.slice(0, 5).forEach((svc, i) => { s.contracts['n' + i] = { id: 'n' + i, cust: 'N' + i * 3, req: { svc }, tier: 1 + (i % 4), start: i, traffic: 90, up: true, grace: 0 } as unknown as Contract; }); paintCity(q, s, new Town(), { x: k === 2 ? 60 : 30, w: 330, now: 4, calm: true, sel: null }); town[k] = c; }
  const sw = 196 * 0.78 * (w / h), sx = k === 1 ? 40 : 10; g.imageSmoothingEnabled = false; g.drawImage(town[k], sx, 22, Math.min(320 - sx, sw), Math.min(320 - sx, sw) * (h / w), x, y, w, h);
}
export const NEWS_PICS = Object.keys(PIC);
const done = new Map<string, HTMLCanvasElement>();
export function newsPic(id: string): HTMLCanvasElement { let c = done.get(id); if (!c) { const [q, g] = makeCanvas(NP_W, NP_H); PIC[id]?.(g); done.set(id, (c = q)); } return c; }
