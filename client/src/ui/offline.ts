// The bill for the time the game was closed: what came in, what the service technicians replaced, and what is left.
import { C, type OfflineReport } from '@dcs/shared';
import { earn } from '../badges';
import { btn, fmtDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { partName } from './parts';
import type { UI } from './ui';

/** The bill as a block, for the window and for the finances page. */
export function invoice(r: OfflineReport): HTMLElement {
  const hours = r.counted / 3600000;
  const rate = hours > 0 ? r.gross / (hours * C.OFFLINE_SHARE) : 0;
  const row = (what: string, sum: number, cls = '') => h('tr', { class: cls }, h('td', null, what), h('td', { class: 'num nowrap' }, (sum < 0 ? '− ' : '') + fmtMoney(Math.abs(sum))));
  const lines = r.lines.map((l) => row(
    l.k === 'callout' ? t('off.callout', { n: l.n }) : l.k === 'other' ? t('off.other', { n: l.n }) : l.k === 'flat' ? t('off.flat') : l.k === 'discount' ? t('off.discount') : t('off.part', { n: l.n, p: partName(l.part) }),
    l.sum, l.k === 'discount' ? 'good' : ''));
  return h('div', { class: 'col' },
    h('div', { class: 'kv' },
      h('span', null, t('off.away')), h('span', null, fmtDur(r.away / 1000) + (r.counted < r.away ? ' · ' + t('off.counted', { n: C.OFFLINE_MAX_H }) : '')),
      h('span', null, t('off.income', { p: Math.round(C.OFFLINE_SHARE * 100), r: fmtMoney(Math.round(rate)) })), h('span', { class: 'good' }, '+ ' + fmtMoney(r.gross))),
    h('div', { class: 'invoice' },
      h('div', { class: 'row spread' }, h('b', null, t('off.bill')), h('span', { class: 'small' }, t('off.firm'))),
      h('table', { class: 't' }, lines, h('tr', { class: 'sub' }, h('td', null, h('b', null, t('off.total'))), h('td', { class: 'num nowrap' }, h('b', null, '− ' + fmtMoney(r.bill)))))),
    h('div', { class: 'row spread' }, h('b', null, t('off.net')), h('b', { class: r.net >= 0 ? 'good' : 'bad' }, (r.net >= 0 ? '+ ' : '− ') + fmtMoney(Math.abs(r.net)))),
    h('p', { class: 'dim small' }, t('off.help', { p: Math.round(C.OFFLINE_SHARE * 100), n: C.OFFLINE_MAX_H })));
}

export function openOffline(ui: UI, r: OfflineReport) {
  earn(ui, 'away');
  ui.show({
    id: 'offline', title: t('off.title'), icon: 'money',
    render: (body) => {
      body.appendChild(invoice(r));
      body.appendChild(h('div', { class: 'row right' }, btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'offline-ok' })));
    },
  });
}
