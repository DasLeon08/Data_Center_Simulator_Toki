// The second book in the tablet: the chapter, what there is to do, who would vote for the house and why, the button
// that opens the doors, and the way to the gym.
import { BOOK, BOOK_CH, DOORS_MAX, GYM_CALL, VOTE_MAX, bookDone, bookOf, bookProgress, chapterOn, doorsBad, doorsCost, votes, votesOf, type SimState } from '@dcs/shared';
import { btn, fmtDur, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { LocalSession } from '../session';
import { settings } from '../settings';
import type { UI } from './ui';

const bar = (p: number) => h('div', { class: 'bar' }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%` }));
/** The goals of the chapter, for the box in the corner. */
export function bookRows(s: SimState): { text: string; n: string; done: boolean; p: number }[] {
  const ch = chapterOn(s);
  return ch ? BOOK[ch - 1].goals.map((g) => { const p = bookProgress(s, g); return { text: t('bk.g.' + g.k), n: fmtNum(p.cur) + ' / ' + fmtNum(p.need), done: p.done, p: p.cur / Math.max(1, p.need) }; }) : [];
}

export function bookCard(ui: UI, s: SimState): HTMLElement | null {
  const b = bookOf(s), send = ui.game.session!.send.bind(ui.game.session);
  if (!b || !settings.tale || !s.tale!.done.includes('b1')) return null;
  if (bookDone(s)) return h('div', { class: 'card sel', 'data-id': 'book' }, h('h4', null, t('bk.title')), h('span', null, t('bk.done', { w: t(s.tale!.f.own ? 'bk.own' : 'bk.share') }) + ' ' + t('bk.noa')));
  const ch = chapterOn(s), kids: (HTMLElement | null)[] = [h('div', { class: 'row spread' }, h('h4', null, t('bk.title') + ' · ' + t('tale.t.b' + b.ch)), h('span', { class: 'small dim' }, t('bk.chapter', { n: b.ch, of: BOOK_CH })))];
  if (s.tale!.done.includes('b2')) kids.push(h('span', { class: 'small dim' }, t('bk.intro')));
  if (!ch) kids.push(h('span', { class: 'small', 'data-id': 'bk-soon' }, t('bk.soon')));
  else for (const g of BOOK[ch - 1].goals) {
    const p = bookProgress(s, g), hint = !p.done && (g.k === 'find' || g.k === 'furn');
    kids.push(h('div', { class: 'goal' + (p.done ? ' done' : ''), 'data-id': 'bk-g-' + g.k }, h('span', { class: 'led' }), h('span', null, t('bk.g.' + g.k)), h('span', { class: 'n' }, fmtNum(p.cur) + ' / ' + fmtNum(p.need)), bar(p.cur / Math.max(1, p.need))));
    if (hint) kids.push(h('div', { class: 'small dim' }, t('bk.h.' + g.k)));
  }
  if (ch >= 2 && ch <= 4) {
    const list = votesOf(s), sum = votes(s), bad = doorsBad(s);
    kids.push(h('div', { class: 'bk-votes', 'data-id': 'bk-votes' }, h('div', { class: 'row spread' }, h('b', null, t('bk.votes')), h('b', { class: sum > 50 ? 'good' : 'warn', 'data-id': 'bk-sum' }, t('bk.of', { n: sum }))),
      h('div', { class: 'bk-count' }, h('i', { style: `width:${sum}%`, class: sum > 50 ? 'ok' : '' }), h('span')),
      h('div', { class: 'bk-list' }, list.map((x) => h('div', { class: 'bk-v' + (x.n < 0 ? ' minus' : x.n >= (VOTE_MAX[x.id] ?? 0) ? ' full' : ''), 'data-id': 'bk-v-' + x.id }, h('span', { class: 'grow' }, t('bk.v.' + x.id)), h('b', null, x.n < 0 ? '−' + -x.n : '+' + x.n), h('span', { class: 'small dim' }, x.n < 0 ? '' : '/ ' + VOTE_MAX[x.id]))))));
    kids.push(b.open ? h('p', { class: 'good', 'data-id': 'bk-open' }, t('bk.doorsOn', { t: fmtDur(b.open.until - s.time) }))
      : b.days < DOORS_MAX ? h('div', { class: 'row' }, h('span', { class: 'small dim grow' }, bad && bad !== 'no_money' ? t('r.' + bad) : t('bk.doorsHelp')), btn(t('bk.doors', { n: fmtMoney(doorsCost(s)) }), () => { send({ c: 'book', a: 'doors' }); ui.renderNow(); }, { cls: 'primary', id: 'bk-doors', disabled: !!bad })) : null);
  }
  if (ch === 4 && !b.gym) {
    const solo = ui.game.session instanceof LocalSession;
    kids.push(b.sent ? h('p', { class: 'small', 'data-id': 'bk-sent' }, t('bk.gymSent', { t: fmtDur(b.sent - s.time) })) : h('span', { class: 'small dim' }, t('bk.gymHelp')),
      h('div', { class: 'row right wrap' }, b.sent ? null : btn(t('bk.gymSend'), () => { send({ c: 'book', a: 'send' }); ui.renderNow(); }, { id: 'bk-send' }), solo ? btn(t('bk.gymGo'), () => { ui.close(); ui.game.app.startCall(GYM_CALL.id, true); }, { cls: 'primary', id: 'bk-go' }) : null));
  }
  return h('div', { class: 'card sel book', 'data-id': 'book' }, kids);
}
