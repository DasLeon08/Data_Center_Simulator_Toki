// The page of the three-part contest: the parts of today, what they brought, the medal, and the result to send on.
import { GRID_DAYS, dayBefore, todayKey, todayLeftMs, type ArcadeGameId } from '@dcs/shared';
import { earn } from '../badges';
import { btn, fmtDur, h } from '../dom';
import { t } from '../i18n';
import { MEDALS, medalOf, trioBegin, trioBook, trioDone, trioFull, trioOf, trioShare, trioSum, type PartId, type Trial } from '../trio';
import { openArcade } from './arcade';
import { openGate } from './gate';
import { openGrid } from './grid';
import { openHotline } from './hotline';
import { icon } from './icons';
import { openKnot } from './knot';
import { openQuiz } from './quiz';
import type { UI } from './ui';
import { copyText } from './workshop';

/** The only way on after a part of the contest. */
export const goOn = (run: () => void) => h('div', { class: 'row right' }, btn(t('tr.on'), run, { cls: 'primary', id: 'tr-on' }));
const ICON: Record<PartId, string> = { quiz: 'info', hot: 'phone', knot: 'swap', gate: 'lock', grid: 'power', cable: 'net', wall: 'build', stack: 'rack' };

function play(ui: UI, date: string, i: number, back: () => void) {
  const x = trioOf(date)[i]; trioBegin(date, i);
  const trial: Trial = { seed: x.seed, lvl: x.lvl, done: (p) => { if (p !== null) { const b = trioDone(date, i, p); if (trioFull(b)) { earn(ui, 'trio1'); if (medalOf(trioSum(b)) === 3) earn(ui, 'trio-gold'); if (b.row >= 7) earn(ui, 'trio-week'); } } back(); } }, no = () => {};
  if (x.id === 'quiz') openQuiz(ui, 1, no, trial); else if (x.id === 'hot') openHotline(ui, no, trial); else if (x.id === 'knot') openKnot(ui, 0, no, trial); else if (x.id === 'gate') openGate(ui, x.lvl, no, trial); else if (x.id === 'grid') openGrid(ui, GRID_DAYS.length, no, trial); else openArcade(ui, '', { ...trial, game: x.id as ArcadeGameId });
}

export function trioPage(ui: UI, body: HTMLElement, back: () => void) {
  const date = todayKey(Date.now()), b = trioBook(date), parts = trioOf(date), sum = trioSum(b), full = trioFull(b), m = medalOf(sum), shown = date.split('-').reverse().join('.'), next = parts.findIndex((_, i) => b.p[i] === null);
  body.append(h('div', { class: 'row spread', style: 'margin-bottom:.5rem' }, h('p', { class: 'dim grow' }, t('tr.intro')), h('div', { class: 'col' }, b.row > 1 || (b.row && b.last === dayBefore(date)) ? h('span', { class: 'tag good', 'data-id': 'tr-row' }, t('call.row', { n: b.row })) : null, b.best ? h('span', { class: 'tag' }, t('tr.best', { n: b.best })) : null)),
    h('div', { class: 'list' }, parts.map((x, i) => { const p = b.p[i]; return h('div', { class: 'item tr-part' + (p !== null ? ' won' : ''), 'data-id': 'tr-' + i }, icon(ICON[x.id]), h('div', { class: 'grow' }, h('b', null, i + 1 + '. ' + t('tr.p.' + x.id)), h('div', { class: 'small dim' }, t('tr.d.' + x.id)), p !== null ? h('div', { class: 'bar tr-bar' }, h('i', { style: `width:${p}%`, class: p >= 90 ? 'top' : p >= 50 ? 'mid' : 'low' })) : null),
      p !== null ? h('b', { class: 'tr-n', 'data-id': 'tr-n-' + i }, String(p)) : btn([icon('play'), t(b.tries[i] ? 'tr.retry' : 'menu.start')], () => play(ui, date, i, back), { cls: 'small' + (i === next ? ' good' : ''), id: 'tr-go-' + i })); })),
    h('div', { class: 'row spread tr-sum' }, h('div', { class: 'row' }, h('span', { class: 'tr-medal m' + (full ? m : 0) }, icon('medal')), h('b', { class: 'tr-total', 'data-id': 'tr-sum' }, sum + ' / 300'), h('span', { class: 'small dim' }, full ? t('tr.medal.' + m) : t('tr.goals', { a: MEDALS[0], b: MEDALS[1], c: MEDALS[2] }))),
      full ? btn([icon('news'), t('tr.share')], () => copyText(ui, trioShare(b, { title: t('tr.shareTitle', { d: shown }), row: t('call.row', { n: b.row }), link: location.origin + location.pathname }), null), { cls: 'primary', id: 'tr-share' }) : null),
    h('p', { class: 'small dim' }, t('tr.next', { t: fmtDur(todayLeftMs(Date.now()) / 1000) }) + (b.days ? ' ' + t('tr.medals', { a: b.medals[2], b: b.medals[1], c: b.medals[0] }) : '')));
}
