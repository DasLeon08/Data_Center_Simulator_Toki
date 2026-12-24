// What the time travel and the duel show in the same way: the words of the rules, the line with the state of things,
// somebody who says something, and which thing a finger means.
import { Swarm, ERA_H, ERA_W, Mailbox, Mainframe, Millennium, PhotoSite, type EraGame, type EraId, type Mood } from '@dcs/shared';
import type { audio } from '../audio';
import { fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { FACE, face, type Face } from '../pix/faces';
import { icon, type IconName } from './icons';

export const eraScore = (id: EraId, n: number) => (id === 'y2007' ? t('er.users', { n: fmtNum(n * 1000) }) : t('er.points', { n: fmtNum(n) }));
export const eraNames = () => [0, 1, 2].map((i) => t('er.tier.' + i));
/** Fills in what a piece of news or an action mentions: customers, signs, racks, months, amounts. */
export const eraVars = (id: EraId, p: Record<string, string | number> = {}): Record<string, string | number> => (id === 'y2040' ? { ...p, r: p.r === undefined ? '' : t('er.bot.' + p.r) } : { ...p, c: p.c === undefined ? '' : t((id === 'y1970' ? 'er.c70.' : id === 'y1986' ? 'er.c86.' : 'er.c99.') + p.c), b: p.b === undefined ? '' : t('er.sign.' + p.b), d: p.d === undefined ? '' : t('er.sign.' + p.d), r: p.r === undefined ? '' : t('er.tier.' + p.r), n: typeof p.n !== 'number' ? '' : id === 'y2007' ? fmtMoney(p.n) : fmtNum(p.n), m: p.m === undefined ? '' : t('er.month.' + p.m) });
export const eraSaid = (who: Face, mood: Mood, text: string, name?: string) => { const f = h('canvas', { width: FACE, height: FACE, class: 'tale-face' }) as HTMLCanvasElement; face(f.getContext('2d')!, who, mood, 1); return h('div', { class: 'tale-row' }, f, h('div', { class: 'tale-say' }, h('b', { class: 'tale-who' }, name ?? t('er.who.' + who)), h('p', null, text))); };
export const ERA_SOUND: Record<string, Parameters<typeof audio.play>[0]> = { mended: 'cash', podDead: 'click', podHot: 'click', podHang: 'click', burnt: 'trip', flat: 'trip', shy: 'offer', shyOk: 'good', claim: 'phone', claimYes: 'good', claimNo: 'good', done: 'cash', ring: 'phone', dark: 'trip', rings: 'phone', mum: 'offer', mumLift: 'trip', tone0: 'click', tone1: 'plug', tone2: 'good', light: 'plug', midnight: 'horn', guest: 'offer', cheque: 'cash', virt: 'good', customer: 'offer', early: 'good', safe: 'beep', patched: 'plug' };

const clock = (e: Millennium) => { const m = Math.min(239, Math.floor((e.t / e.def.len) * 240)); return `${20 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const stat = (ic: IconName, text: string, cls = '') => h('span', { class: cls }, icon(ic), text);
/** The state of things in a room, for the line at the top. */
export function eraStats(g: EraGame): Node[] {
  const list = g instanceof Mainframe ? [stat('rep', fmtNum(g.score)), stat('check', t('er.done', { n: g.done })), g.lost ? stat('warn', t('er.lost', { n: g.lost }), 'bad') : null]
    : g instanceof Mailbox ? [stat('rep', fmtNum(g.score)), stat('check', t('er.served', { n: g.done })), g.lost ? stat('warn', t('er.lost', { n: g.lost }), 'bad') : null]
    : g instanceof Swarm ? [stat('rep', fmtNum(g.score)), stat('check', t('er.fixed', { n: g.done })), g.lost ? stat('warn', t('er.late', { n: g.lost }), 'bad') : null]
    : g instanceof Millennium ? [stat('time', g.mid >= 0 ? '00:00' : clock(g)), stat('check', t('er.safe', { n: g.boxes.filter((b) => b.st === 'ok').length })), stat('rep', fmtNum(g.score))]
    : g instanceof PhotoSite ? [stat('team', fmtNum(Math.round(g.users))), stat('money', fmtMoney(Math.floor(g.money))), stat('rep', Math.round(g.mood * 100) + ' %', g.mood < 0.6 ? 'bad' : 'good'), stat('time', t('er.month.' + g.month))] : [];
  return list.filter(Boolean) as Node[];
}
/** The thing under a finger or the mouse (the nearest, with a little room around it), and the place in the room. */
export function eraHit(g: EraGame, cv: HTMLCanvasElement, e: PointerEvent) {
  const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * ERA_W, y = ((e.clientY - r.top) / r.height) * ERA_H;
  // The nearest thing under the finger, with a little room around it.
  let hit: string | null = null, d = 1e9;
  for (const s of g.stations) { const [a, b, w, k] = s.box; if (x < a - 4 || x > a + w + 4 || y < b - 5 || y > b + k + 5) continue; const q = Math.hypot(x - a - w / 2, y - b - k / 2); if (q < d) { d = q; hit = s.id; } }
  return { hit, x, y };
}
/** What the line at the bottom says: what one is doing, what the thing in reach would do, or a hint. */
export function eraLine(g: EraGame, near: string | null, tip: string | null, key: string): string {
  const vars = (p?: Record<string, string | number>) => eraVars(g.def.id, p), doing = g.busy ? g.does(g.busy.id) : null, a = near ? g.does(near) : null, b = !a && tip ? g.does(tip) : null;
  return doing ? t('er.do.' + doing.k, vars(doing.p)) + ' …' : a ? (a.go ? (key ? key + ' · ' : '') + t('er.do.' + a.k, vars(a.p)) : t('er.n.no.' + a.k, vars(a.p))) : b?.go ? t('er.tip', { a: t('er.do.' + b.k, vars(b.p)) }) : g.advise() === null && !g.hands ? t('er.calm') : '';
}
