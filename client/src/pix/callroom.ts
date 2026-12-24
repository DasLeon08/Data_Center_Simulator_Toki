// A customer's server room: the same small room, but one sees whose it is – tiles and walls in the colours of the house,
// the name on the wall, and something from upstairs that had to go somewhere.
import type { SimState } from '@dcs/shared';
import { t } from '../i18n';
import { R, plate, type G } from './draw';
import { wx, wy } from './geo';
import { calmNow } from './pal';

/** Where the thing from upstairs stands (metres): by the shutter, where at home the deliveries land. */
export const CALL_BOX = { x: 1.15, z: 3.75, hx: 0.75, hz: 0.45 };
interface Look { /** Tiles (two shades), the same lit, joints. */ floor: [string, string, string, string, string]; wall: string; sign: string }
const LOOKS: Record<string, Look> = {
  bakery: { floor: ['#6a5644', '#725d4a', '#7d6753', '#86705b', '#56453a'], wall: '#c9a779', sign: '#f59e0b' },
  school: { floor: ['#44584c', '#4b6053', '#55695c', '#5d7264', '#37483e'], wall: '#9db59f', sign: '#22c55e' },
  bike: { floor: ['#3d444d', '#454d57', '#4f5863', '#58626e', '#31373f'], wall: '#8fa3b8', sign: '#38bdf8' },
  farm: { floor: ['#5b4a35', '#63513a', '#6e5b43', '#77634a', '#4a3c2b'], wall: '#a98a63', sign: '#84cc16' },
  cinema: { floor: ['#4a2630', '#522b36', '#5e3340', '#683a48', '#3b1e27'], wall: '#7d4656', sign: '#ef4444' },
  dentist: { floor: ['#5f7078', '#687a83', '#74878f', '#7f929b', '#4e5d64'], wall: '#d3dee3', sign: '#67e8f9' },
  radio: { floor: ['#3a3550', '#413b59', '#4b4566', '#544d72', '#2e2a40'], wall: '#7a70a3', sign: '#a78bfa' },
  ski: { floor: ['#566571', '#5e6e7b', '#6a7b88', '#748694', '#475460'], wall: '#b9c9d6', sign: '#60a5fa' },
  museum: { floor: ['#57503f', '#5f5745', '#6a614e', '#746a56', '#474133'], wall: '#b3a684', sign: '#eab308' },
  fire: { floor: ['#4b3f3f', '#534646', '#5f5050', '#695959', '#3d3333'], wall: '#a35c52', sign: '#ef4444' },
  zoo: { floor: ['#3f5138', '#46593e', '#506448', '#596e50', '#33422d'], wall: '#8aa574', sign: '#4ade80' },
  gym: { floor: ['#8a6238', '#93693d', '#a07445', '#aa7c4b', '#74512d'], wall: '#d8c9a4', sign: '#22c55e' },
  theatre: { floor: ['#43303a', '#4b3641', '#56404c', '#604855', '#36262f'], wall: '#8a5a6e', sign: '#f472b6' },
};
export const callLook = (s: SimState): Look | null => (s.call ? LOOKS[s.call.theme] ?? null : null);

/** The name of the house on the wall beside the shutter. */
export function callSign(g: G, s: SimState) {
  const c = s.call;
  if (c) plate(g, t('call.biz.' + c.theme, { n: c.name }).toUpperCase(), wx(0) + 8, wy(1.55), LOOKS[c.theme]?.sign ?? '#facc15');
}

/** The thing from upstairs, drawn about 36 pixels wide over its place on the floor. */
export function callProp(g: G, s: SimState, now: number) {
  const x = wx(CALL_BOX.x) - 18, y = wy(CALL_BOX.z + CALL_BOX.hz), blink = !calmNow() && Math.floor(now * 2) % 2 === 0;
  const box = (c: string, dx: number, up: number, w: number, h: number) => R(g, c, x + dx, y - up, w, h);
  box('rgba(0,0,0,0.28)', 0, 1, 37, 3);
  switch (s.call?.theme) {
    case 'bakery':
      // Flour sacks, and a rack with loaves.
      box('#e7dcc3', 0, 14, 16, 14); box('#d6c8a8', 0, 3, 16, 3); box('#b45309', 4, 10, 8, 3); box('#efe6d2', 3, 25, 14, 12); box('#d6c8a8', 3, 15, 14, 2);
      box('#78350f', 20, 34, 2, 34); box('#78350f', 35, 34, 2, 34);
      for (const up of [30, 20, 10]) { box('#92400e', 20, up, 17, 2); for (let i = 0; i < 3; i++) { box('#d97706', 22 + i * 5, up + 5, 4, 5); box('#fbbf24', 22 + i * 5, up + 5, 4, 1); } }
      break;
    case 'school':
      // A blackboard with a sum, and a globe.
      box('#7c4a1f', 0, 32, 24, 20); box('#14532d', 2, 30, 20, 16); box('#e5e7eb', 4, 26, 5, 1); box('#e5e7eb', 11, 26, 2, 1); box('#e5e7eb', 15, 26, 4, 1); box('#e5e7eb', 5, 21, 9, 1); box('#7c4a1f', 2, 12, 2, 12); box('#7c4a1f', 20, 12, 2, 12);
      box('#2563eb', 27, 18, 9, 9); box('#22c55e', 28, 16, 4, 3); box('#22c55e', 32, 12, 3, 2); box('#a16207', 31, 9, 2, 6); box('#a16207', 28, 3, 8, 3);
      break;
    case 'bike':
      // A bicycle on its stand.
      for (const dx of [0, 23]) { g.strokeStyle = '#111827'; g.lineWidth = 2; g.beginPath(); g.arc(x + dx + 7, y - 8, 6.5, 0, Math.PI * 2); g.stroke(); box('#9ca3af', dx + 6, 9, 2, 2); }
      box('#ef4444', 7, 20, 18, 2); box('#ef4444', 7, 20, 2, 12); box('#ef4444', 15, 12, 2, 5); box('#ef4444', 17, 9, 13, 2); box('#ef4444', 24, 22, 2, 14); box('#111827', 4, 24, 8, 2); box('#111827', 23, 26, 7, 2); box('#9ca3af', 15, 9, 3, 3);
      break;
    case 'farm':
      // Milk churns and a bale of straw.
      box('#eab308', 0, 16, 20, 16); box('#ca8a04', 0, 11, 20, 1); box('#ca8a04', 0, 6, 20, 1); box('#7c2d12', 6, 16, 1, 16); box('#7c2d12', 13, 16, 1, 16);
      for (const dx of [22, 30]) { box('#9ca3af', dx, 16, 7, 16); box('#d1d5db', dx, 16, 2, 16); box('#6b7280', dx + 1, 20, 5, 4); box('#e5e7eb', dx + 1, 21, 5, 1); }
      break;
    case 'cinema':
      // The popcorn machine.
      box('#dc2626', 4, 38, 28, 5); box('#facc15', 6, 36, 24, 1); box('#fef3c7', 6, 33, 24, 17); for (let i = 0; i < 16; i++) box(i % 3 ? '#fde68a' : '#ffffff', 7 + ((i * 7) % 21), 20 + ((i * 5) % 7), 3, 3); box('#b91c1c', 4, 16, 28, 14); box('#f8fafc', 8, 13, 4, 11); box('#f8fafc', 16, 13, 4, 11); box('#f8fafc', 24, 13, 4, 11); box('#111827', 6, 2, 3, 2); box('#111827', 27, 2, 3, 2);
      if (blink) box('#fde047', 16, 37, 4, 2);
      break;
    case 'dentist':
      // An old treatment chair with its lamp.
      box('#e2e8f0', 4, 14, 22, 5); box('#22d3ee', 4, 14, 22, 2); box('#e2e8f0', 22, 28, 6, 16); box('#22d3ee', 22, 28, 2, 16); box('#94a3b8', 12, 9, 6, 7); box('#64748b', 8, 3, 14, 3); box('#94a3b8', 32, 38, 2, 36); box('#94a3b8', 20, 38, 13, 2); box('#f8fafc', 16, 37, 8, 4); box('#fef08a', 17, 33, 6, 1);
      break;
    case 'radio':
      // A mixing desk with a microphone, and the sign that says on air.
      box('#1f2937', 0, 14, 28, 14); box('#374151', 0, 14, 28, 2); for (let i = 0; i < 7; i++) { box('#6b7280', 3 + i * 3, 10, 1, 7); box(i % 2 ? '#f87171' : '#4ade80', 2 + i * 3, 10 - ((i * 3 + (blink ? 1 : 0)) % 6), 3, 2); }
      box('#9ca3af', 31, 26, 1, 26); box('#111827', 28, 32, 7, 8); box('#6b7280', 28, 30, 7, 1); box('#6b7280', 28, 28, 7, 1); box('#4b5563', 27, 2, 9, 2);
      box(blink ? '#ef4444' : '#7f1d1d', 3, 26, 20, 8); box('#fecaca', 6, 23, 3, 2); box('#fecaca', 11, 23, 3, 2); box('#fecaca', 16, 23, 4, 2);
      break;
    case 'ski':
      // Skis, poles and a sledge.
      for (const [dx, c] of [[2, '#ef4444'], [7, '#ef4444'], [14, '#3b82f6'], [19, '#3b82f6']] as const) { box(c, dx, 37, 3, 36); box('#f8fafc', dx, 24, 3, 5); box(c, dx - 1, 38, 2, 2); }
      box('#9ca3af', 26, 32, 1, 31); box('#9ca3af', 31, 32, 1, 31); box('#111827', 25, 33, 3, 4); box('#111827', 30, 33, 3, 4); box('#a16207', 22, 9, 15, 3); box('#78350f', 23, 6, 13, 1); box('#78350f', 24, 5, 1, 4); box('#78350f', 34, 5, 1, 4);
      break;
    case 'museum':
      // The skull of a dinosaur on a pedestal.
      box('#78716c', 2, 12, 32, 12); box('#a8a29e', 2, 12, 32, 2); box('#f5f0e1', 6, 28, 18, 11); box('#f5f0e1', 14, 24, 19, 8); box('#e7dfc8', 14, 17, 19, 2); box('#1c1917', 11, 25, 4, 4); box('#1c1917', 27, 22, 2, 2); for (let i = 0; i < 6; i++) box('#ffffff', 16 + i * 3, 16, 2, 2); box('#f5f0e1', 12, 15, 18, 2);
      break;
    case 'fire':
      // Hoses, a helmet and an extinguisher.
      g.strokeStyle = '#fcd34d'; g.lineWidth = 3; for (const r of [4, 8]) { g.beginPath(); g.arc(x + 11, y - 12, r, 0, Math.PI * 2); g.stroke(); } box('#9ca3af', 9, 13, 4, 3);
      box('#dc2626', 26, 20, 8, 20); box('#fca5a5', 27, 19, 1, 18); box('#111827', 28, 25, 4, 5); box('#111827', 32, 24, 4, 2); box('#facc15', 27, 12, 6, 4); box('#facc15', 6, 33, 12, 6); box('#eab308', 4, 28, 16, 2); box('#dc2626', 10, 32, 4, 4);
      break;
    case 'zoo': {
      // A penguin that belongs upstairs, and its bucket of fish.
      const up = blink ? 1 : 0;
      box('#111827', 8, 28 + up, 14, 24); box('#f8fafc', 11, 21 + up, 8, 16); box('#111827', 10, 34 + up, 10, 8); box('#ffffff', 12, 31 + up, 2, 2); box('#ffffff', 16, 31 + up, 2, 2); box('#f59e0b', 13, 28 + up, 4, 2); box('#f59e0b', 9, 3, 5, 2); box('#f59e0b', 16, 3, 5, 2); box('#1f2937', 5, 22 + up, 3, 11); box('#1f2937', 22, 22 + up, 3, 11);
      box('#94a3b8', 27, 11, 10, 11); box('#cbd5e1', 27, 11, 10, 2); box('#38bdf8', 29, 15, 3, 5); box('#7dd3fc', 33, 14, 2, 4);
      break;
    }
    case 'gym':
      // A vaulting box, a ball that is never quite full, and wall bars behind them.
      for (let i = 0; i < 5; i++) box('#a16207', 0, 38 - i * 6, 37, 2); for (const dx of [0, 18, 35]) box('#78350f', dx, 40, 2, 38);
      box('#7c2d12', 3, 21, 20, 5); box('#9a3412', 3, 21, 20, 1); box('#d6b370', 2, 16, 22, 16); for (const up of [11, 6]) box('#a9824a', 2, up, 22, 1); box('#a9824a', 11, 14, 4, 1);
      box('#ea580c', 27, 10, 8, 8); box('#ea580c', 26, 8, 10, 5); box('#fdba74', 28, 9, 2, 2); box('#7c2d12', 30, 10, 1, 8); box('#7c2d12', 26, 6, 10, 1);
      break;
    case 'theatre':
      // Two masks and a spotlight on a red curtain rail.
      box('#9ca3af', 0, 38, 37, 2); for (let i = 0; i < 6; i++) box(i % 2 ? '#9f1239' : '#be123c', 1 + i * 6, 36, 6, 34); box('#fbbf24', 0, 4, 37, 2);
      box('#fde68a', 5, 28, 11, 12); box('#1f2937', 7, 25, 2, 2); box('#1f2937', 12, 25, 2, 2); box('#1f2937', 7, 20, 7, 2); box('#bfdbfe', 21, 22, 11, 12); box('#1f2937', 23, 19, 2, 2); box('#1f2937', 28, 19, 2, 2); box('#1f2937', 23, 13, 7, 1); box('#1f2937', 22, 12, 1, 1); box('#1f2937', 30, 12, 1, 1);
      break;
    default:
  }
}
