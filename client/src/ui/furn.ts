// The furniture catalogue in the tablet: pictures by group, a colour to choose, what it costs and how cosy it makes a
// room; and how cosy the rooms are already.
import { CUPS, SIGN_MAX, catHearts, COSY_HEARTS, FURN, FURN_GROUPS, ROOMS, cosyHearts, cosyPoints, type FurnDef, type FurnGroup, type SimState } from '@dcs/shared';
import { badgesEarned } from '../badges';
import { btn, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { FABRIC, furnThumb } from '../pix/furn';
import { catPic } from './cat';
import type { UI } from './ui';

let group: FurnGroup | 'all' = 'all';
/** The next look into the catalogue begins with this group. */
export const showGroup = (g: FurnGroup) => { group = g; };
/** The colour or motif chosen for each piece, kept while the game runs. */
const colour: Record<string, number> = {};
const pics = new Map<string, string>();
const pic = (k: string, c: number) => { const key = k + c; let u = pics.get(key); if (!u) pics.set(key, (u = furnThumb(k, c).toDataURL())); return u; };
export const hearts = (n: number) => h('span', { class: 'hearts', 'data-n': n }, h('span', { class: 'on' }, '♥'.repeat(n)), h('span', { class: 'off' }, '♥'.repeat(5 - n)));

/** What runs over the sign: a field, a few ideas, and the name of the company when it is left empty. */
export function openSign(ui: UI, id: string) {
  const ses = ui.game.session, f = ses?.state.furn[id]; if (!ses || !f) return; let x = f.tx ?? ''; const save = () => { ses.send({ c: 'furn', a: 'text', id, name: x }); ui.close(); };
  ui.show({ id: 'sign', title: t('fu.ledsign'), icon: 'news', cls: 'menu', render: (body) => {
    body.append(h('p', { class: 'small dim' }, t('fu.sign.help', { n: SIGN_MAX })), h('input', { type: 'text', maxLength: SIGN_MAX, value: x, placeholder: ses.state.company.name || t('co.defaultName'), 'data-id': 'sign-text', style: 'width:100%', oninput: (e: Event) => { x = (e.target as HTMLInputElement).value; } }),
      h('div', { class: 'row chips', style: 'margin:.5rem 0' }, [0, 1, 2, 3].map((i) => h('button', { class: 'chip', 'data-id': 'sign-' + i, onclick: () => { x = t('fu.sign.' + i); const q = document.querySelector<HTMLInputElement>('[data-id="sign-text"]'); if (q) q.value = x; ui.renderNow(); } }, t('fu.sign.' + i)))), h('div', { class: 'row right' }, btn(t('ui.cancel'), () => ui.close(), { cls: 'ghost', id: 'sign-no' }), btn(t('fu.sign.ok'), save, { cls: 'primary', id: 'sign-ok' })));
  } });
}
/** A trophy: a shadow until it is won, then it can be brought into this data center, once. */
function cupCard(ui: UI, f: FurnDef, s: SimState, have: number): HTMLElement {
  const badge = CUPS[f.id], won = !!badgesEarned()[badge], here = !!s.cups?.includes(f.id), free = s.auction.free[f.id] ?? 0, open = won || here;
  return h('div', { class: 'card fu-card fu-cup' + (open ? '' : ' off'), 'data-id': 'fu-' + f.id }, h('div', { class: 'cw-row' }, h('div', { class: 'fu-pic' }, h('img', { src: pic(f.id, 0), alt: '', class: open ? '' : 'shadow' })), h('div', { class: 'grow col' }, h('h4', null, open ? t('fu.' + f.id) : '???'), h('span', { class: 'small dim' }, open ? t('fu.d.' + f.id) : t('bdd.' + badge)))),
    h('div', { class: 'row spread' }, h('span', { class: 'small' }, h('span', { class: 'hearts' }, h('span', { class: 'on' }, '♥')), ' ' + f.cosy), free ? btn(t('fu.setup'), () => ui.game.startPlacing(f.id, undefined, 0), { cls: 'small primary', id: 'fu-buy-' + f.id }) : have ? h('span', { class: 'small good' }, t('fu.stands')) : open && !here ? btn(t('fu.fetch'), () => { ui.game.session?.send({ c: 'cup', id: f.id }); setTimeout(() => { if (ui.game.session?.state.auction.free[f.id]) ui.game.startPlacing(f.id, undefined, 0); else ui.renderNow(); }, ui.game.session?.code ? 400 : 0); }, { cls: 'small good', id: 'fu-fetch-' + f.id }) : null));
}

export function furnCatalog(ui: UI, body: HTMLElement, s: SimState) {
  const have: Record<string, number> = {}; for (const f of Object.values(s.furn)) have[f.k] = (have[f.k] ?? 0) + 1;
  body.append(h('p', { class: 'small dim' }, t('fu.help')));
  // How cosy the rooms are: those with something in them, and the office in any case.
  const rooms = ROOMS.filter((r) => s.rooms[r.id]?.owned && (r.office || Object.values(s.furn).some((f) => f.room === r.id)));
  if (rooms.length) body.append(h('div', { class: 'row chips', 'data-id': 'cosy-rooms' }, rooms.map((r) => { const p = cosyPoints(s, r.id), n = cosyHearts(p); return h('span', { class: 'tag', title: n < 5 ? t('fu.next', { n: Math.ceil(COSY_HEARTS[n] - p) }) : '' }, t('room.' + r.id) + ' ', hearts(n)); })));
  body.append(h('div', { class: 'item', 'data-id': 'fu-cat' }, catPic(s.cat.coat, 'cat-small'), h('div', { class: 'grow' }, h('b', null, s.cat.name || t('cat.name')), ' ', hearts(catHearts(s.cat.love))), btn(t('cat.look'), () => ui.openCat(), { cls: 'small', id: 'fu-cat-go' })));
  body.append(h('div', { class: 'row chips' }, (['all', ...FURN_GROUPS] as const).map((g) => h('button', { class: 'chip' + (group === g ? ' on' : ''), 'data-id': 'fu-g-' + g, onclick: () => { group = g; ui.renderNow(); } }, t('fu.g.' + g)))));
  if (group === 'cup') body.append(h('p', { class: 'small dim', 'data-id': 'fu-cups' }, t('fu.cups', { n: Object.values(CUPS).filter((b) => badgesEarned()[b]).length, m: Object.keys(CUPS).length })));
  const cards = h('div', { class: 'cards fu-cards' });
  for (const f of FURN) {
    if (group !== 'all' && f.group !== group) continue;
    // A present is only shown to whoever has it.
    if (f.group === 'cup') { cards.append(cupCard(ui, f, s, have[f.id] ?? 0)); continue; }
    if (f.gift && !have[f.id] && !s.auction.free[f.id]) continue;
    const c = colour[f.id] ?? 0;
    cards.append(h('div', { class: 'card fu-card', 'data-id': 'fu-' + f.id },
      h('div', { class: 'cw-row' }, h('div', { class: 'fu-pic' }, h('img', { src: pic(f.id, c), alt: '' })),
        h('div', { class: 'grow col' }, h('div', { class: 'row spread' }, h('h4', null, t('fu.' + f.id)), have[f.id] ? h('span', { class: 'small dim' }, '× ' + have[f.id]) : null), h('span', { class: 'small dim' }, t('fu.d.' + f.id)),
          (f.cols ?? 1) > 1 ? h('div', { class: 'fu-cols' }, Array.from({ length: f.cols! }, (_, i) => h('button', { class: 'fu-col' + (i === c ? ' on' : ''), 'data-id': `fu-c-${f.id}-${i}`, title: t(f.id === 'poster' ? 'fu.motif' : f.id === 'vitrine' ? 'fu.row' : 'fu.color') + ' ' + (i + 1), style: f.id === 'poster' || f.id === 'vitrine' ? '' : 'background:' + FABRIC[i][0], onclick: () => { colour[f.id] = i; ui.renderNow(); } }, f.id === 'poster' || f.id === 'vitrine' ? String(i + 1) : ''))) : null)),
      h('div', { class: 'row spread' }, h('span', { class: 'small' + (s.auction.free[f.id] ? ' good' : '') }, (f.gift ? t('fu.gift') : s.auction.free[f.id] ? t(f.group === 'feast' ? 'fu.free' : 'au.free', { n: s.auction.free[f.id] }) : fmtMoney(f.price)) + ' · ', h('span', { class: 'hearts' }, h('span', { class: 'on' }, '♥')), ' ' + f.cosy), btn(t('fu.setup'), () => ui.game.startPlacing(f.id, undefined, colour[f.id] ?? 0), { cls: 'small primary', id: 'fu-put-' + f.id, disabled: f.price > s.money && !s.auction.free[f.id] }))));
  }
  body.append(cards);
}
