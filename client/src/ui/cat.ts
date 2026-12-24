// The cat's page: a big picture, its name and coat, how much it trusts the company, and what comes with that.
import { CAT_CHEERS, CAT_COATS, CAT_GIVES, CAT_HEARTS, CAT_POINTS, CAT_THINGS, catHearts } from '@dcs/shared';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { CAT_COLS, cat } from '../pix/life';
import { hearts } from './furn';
import type { UI } from './ui';

/** The cat sitting, enlarged. */
export function catPic(coat: number, cls: string, now = 0): HTMLCanvasElement {
  const c = h('canvas', { width: 14, height: 13, class: cls }) as HTMLCanvasElement, g = c.getContext('2d')!; g.translate(2, 4); cat(g, 0, 0, 'right', 0, 'sit', CAT_COLS[coat], now); return c;
}
export function openCat(ui: UI) {
  const ses = ui.game.session; if (!ses) return;
  let name = ses.state.cat.name;
  ui.show({
    id: 'cat', title: t('cat.title'), icon: 'rep',
    onClose: () => { if (name !== ses.state.cat.name) ses.send({ c: 'cat', a: 'look', name }); },
    render: (body) => {
      const s = ses.state, c = s.cat, n = catHearts(c.love), own = new Set(Object.values(s.furn).map((f) => f.k)), have = CAT_THINGS.filter((k) => own.has(k));
      const step = (at: number, key: string) => h('li', { class: n >= at ? 'good' : 'dim' }, '♥'.repeat(at) + ' ' + t('cat.gives.' + key));
      body.append(h('div', { class: 'fi-card' }, h('div', { class: 'fi-pic cat-pic' }, catPic(c.coat, 'cat-big')), h('div', { class: 'grow col' },
        h('div', { class: 'row' }, h('b', null, t('cat.nameIs')), h('input', { type: 'text', maxLength: 16, value: name, placeholder: t('cat.name'), 'data-id': 'cat-name', oninput: (e: Event) => { name = (e.target as HTMLInputElement).value; } })),
        h('div', { class: 'row chips', 'data-id': 'cat-coats' }, h('span', { class: 'small dim' }, t('cat.coat')), Array.from({ length: CAT_COATS }, (_, i) => h('button', { class: 'cat-coat' + (i === c.coat ? ' on' : ''), 'data-id': 'cat-coat-' + i, title: t('cat.coat.' + i), onclick: () => { ses.send({ c: 'cat', a: 'look', coat: i }); ui.renderNow(); } }, catPic(i, '')))),
        h('div', { class: 'row' }, h('b', null, t('cat.trust')), hearts(n), n < CAT_HEARTS.length ? h('span', { class: 'small dim' }, t('cat.next')) : null))),
      h('ul', { class: 'small' }, step(1, 'known'), step(CAT_GIVES, 'gifts'), step(CAT_POINTS, 'points'), step(CAT_CHEERS, 'mood'), step(5, 'friend')),
      h('p', { class: 'small dim' }, t('cat.help')), h('p', { class: 'small' }, t('cat.sum', { n: c.all, g: c.gifts }) + ' ' + (have.length ? t('cat.things', { l: have.map((k) => t('fu.' + k)).join(', ') }) : t('cat.noThings'))),
      h('div', { class: 'row right' }, btn(t('cat.shop'), () => ui.openMgmt('deco'), { id: 'cat-shop' }), btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'cat-ok' })));
    },
  });
}
