// The finds on the screen: the card one gets for picking something up, and the collection in the tablet.
import { FINDS, FIND_BY_ID, FIND_ROW, FIND_SETS, findsOf, type FindSet, type SimState } from '@dcs/shared';
import { btn, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { findUrl } from '../pix/finds';
import { eraSaid } from './eraparts';
import { museumCard } from './museum';
import type { UI } from './ui';

/** One thing: its picture, its year, its true story, and Ruth. */
function card(id: string, row: FindSet | null = null): (HTMLElement | null)[] {
  return [h('div', { class: 'fi-card' }, h('div', { class: 'fi-pic' }, h('img', { src: findUrl(id), alt: '' })), h('div', { class: 'grow col' }, h('h3', { 'data-id': 'fi-name' }, t('fi.' + id)), h('span', { class: 'tag' }, t('fi.y.' + id)), h('p', null, t('fi.f.' + id)))),
    eraSaid('ruth', 's', t('fi.m.' + id), t('fi.ruth')), row ? h('p', { class: 'good' }, '★ ' + t('fi.row', { s: t('fi.set.' + row), n: fmtMoney(FIND_ROW.money), r: FIND_ROW.rep })) : null];
}
export function openFind(ui: UI, id: string, row: FindSet | null) {
  if (!FIND_BY_ID[id]) return;
  ui.show({ id: 'find', title: t('fi.title') + ' · ' + t('fi.set.' + FIND_BY_ID[id].set), icon: 'book', render: (body) => { body.append(...(card(id, row).filter(Boolean) as HTMLElement[]), h('div', { class: 'row right' }, btn(t('fi.count', { n: ui.game.session?.state.finds.got.length ?? 0, m: FINDS.length }) + ' …', () => ui.openMgmt('finds'), { cls: 'ghost', id: 'fi-more' }), btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'fi-ok' }))); } });
}

let shown: string | null = null;
export function findsTab(ui: UI, body: HTMLElement, s: SimState) {
  const f = s.finds, all = f.got.length === FINDS.length;
  body.append(h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h4', null, t('mg.tab.finds')), h('span', { class: 'tag' + (all ? ' good' : ''), 'data-id': 'fi-count' }, t('fi.count', { n: f.got.length, m: FINDS.length }))), h('span', { class: 'small dim' }, t('fi.intro')),
    h('b', { class: f.cur ? 'good' : 'dim', 'data-id': 'fi-where' }, all ? t('fi.all') : f.cur ? t('fi.where', { r: t('room.' + f.cur.room) }) : t('fi.wait')), f.got.length >= 3 ? h('span', { class: 'small dim' }, t('fi.vitrine')) : null));
  body.append(museumCard(ui, s));
  if (shown && f.got.includes(shown)) body.append(h('div', { class: 'card', 'data-id': 'fi-shown' }, card(shown)));
  for (const set of FIND_SETS) {
    const l = findsOf(set), n = l.filter((x) => f.got.includes(x.id)).length;
    body.append(h('h3', null, t('fi.set.' + set) + ' ', h('span', { class: 'small ' + (n === l.length ? 'good' : 'dim') }, n + ' / ' + l.length)), h('div', { class: 'fi-row' }, l.map((x) => { const got = f.got.includes(x.id); return h('button', { class: 'fi-tile' + (got ? '' : ' off') + (shown === x.id ? ' on' : ''), 'data-id': 'fi-' + x.id, disabled: !got, title: got ? t('fi.' + x.id) : t('fi.unknown'), onclick: () => { shown = shown === x.id ? null : x.id; ui.renderNow(); document.querySelector('[data-id="fi-shown"]')?.scrollIntoView({ block: 'nearest' }); } }, h('img', { src: findUrl(x.id, !got), alt: '' }), h('span', { class: 'small' }, got ? t('fi.' + x.id) : '?')); })));
  }
}
