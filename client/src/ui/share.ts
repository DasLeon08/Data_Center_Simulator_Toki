// Sharing data centers on Toki: publishing a showcase with a picture, and the gallery of what others shared.
// Everything in the gallery comes from other players: names are shown as text only, pictures only from Toki's
// addresses, and their data is checked by fromShowcase before anything is built from it.
import { showcaseText } from '@dcs/shared';
import { earn } from '../badges';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { toki, tokiError, type CreationItem } from '../toki';
import type { UI } from './ui';

const errText = (e: unknown) => t('sh.err.' + tokiError(e));
/** Only pictures Toki serves, or pictures made here. */
const safePic = (src: string) => (/^(https:\/\/|data:image\/(webp|jpeg|png);base64,)/.test(src) ? src : '');

/** Publish the data center: a picture of the headquarters (or a photo somebody took), a name, and what is shared. */
export function openShare(ui: UI, photo?: string) {
  const game = ui.game, ses = game.session;
  if (!ses) return;
  const s = ses.state;
  const data = showcaseText(s);
  const picture = photo ?? game.gfx.snapshot(s, 'hq');
  let name = (s.company.name || t('sh.defaultName')).slice(0, 40), busy = false, done: string | null = null, err = '';
  ui.show({
    id: 'share', title: t('sh.title'), icon: 'ping',
    render: (body) => {
      body.appendChild(h('img', { class: 'share-pic', src: safePic(picture), alt: '' }));
      body.appendChild(h('p', { class: 'small dim' }, t('sh.what')));
      if (s.remixOf) body.appendChild(h('p', { class: 'small', 'data-id': 'share-remix' }, t('sh.asRemix')));
      if (!data) { body.appendChild(h('p', { class: 'bad' }, t('sh.err.too_big'))); return; }
      const inp = h('input', { type: 'text', value: name, maxLength: 40, 'data-id': 'share-name', oninput: (e: Event) => { name = (e.target as HTMLInputElement).value; } }) as HTMLInputElement;
      body.appendChild(h('div', { class: 'row' }, h('b', null, t('sh.name')), inp));
      if (done) body.appendChild(h('p', { class: 'good', 'data-id': 'share-done' }, t('sh.done')));
      if (err) body.appendChild(h('p', { class: 'bad', 'data-id': 'share-err' }, err));
      body.appendChild(h('div', { class: 'row right' },
        btn(t('ui.back'), () => ui.close(), { id: 'share-back' }),
        done ? null : btn(busy ? t('sh.busy') : t('sh.publish'), () => {
          const nm = name.trim();
          if (nm.length < 1 || nm.length > 40) { err = t('sh.err.name'); ui.renderNow(); return; }
          busy = true; err = ''; ui.renderNow();
          toki.share({ name: nm, data, picture, remixOf: s.remixOf ?? null })
            .then((r) => { done = r.id; ui.toast(t('sh.done'), 'good'); earn(ui, 'share'); if (s.remixOf) earn(ui, 'remix'); })
            .catch((e) => { err = errText(e); })
            .finally(() => { busy = false; ui.renderNow(); });
        }, { cls: 'primary', id: 'share-go', disabled: busy })));
    },
  });
}

/** The gallery: newest, friends' and own data centers; a visit, taking one down, or reporting one. */
export function openGallery(ui: UI, back: () => void) {
  let list: 'new' | 'friends' | 'mine' = 'new', items: CreationItem[] = [], next: string | null = null, loading = false, err = '';
  const load = (more = false) => {
    if (loading) return;
    loading = true; err = '';
    if (!more) { items = []; next = null; }
    toki.creations(list, more ? next : null, 12)
      .then((r) => { items = items.concat(Array.isArray(r?.items) ? r.items : []); next = typeof r?.next === 'string' ? r.next : null; })
      .catch((e) => { err = errText(e); })
      .finally(() => { loading = false; ui.renderNow(); });
  };
  ui.show({
    id: 'gallery', title: t('sh.gallery'), icon: 'ping', back, cls: 'menu', wide: true,
    render: (body) => {
      body.appendChild(h('p', { class: 'dim small' }, t('sh.galleryHelp')));
      body.appendChild(h('div', { class: 'row chips' }, (['new', 'friends', 'mine'] as const).map((k) =>
        h('button', { class: 'chip' + (list === k ? ' on' : ''), 'data-id': 'gal-' + k, onclick: () => { list = k; load(); } }, t('sh.list.' + k)))));
      if (err) body.appendChild(h('p', { class: 'bad', 'data-id': 'gal-err' }, err));
      else if (!items.length) body.appendChild(h('p', { class: 'dim' }, loading ? t('sh.loading') : t('sh.empty')));
      body.appendChild(h('div', { class: 'gallery' }, items.map((c) => h('div', { class: 'card gal-card', 'data-id': 'gal-item' },
        h('img', { class: 'gal-pic', src: safePic(String(c.picture ?? '')), alt: '', loading: 'lazy' }),
        h('div', { class: 'row spread' }, h('b', null, String(c.name ?? '').slice(0, 40)), c.remixOf ? h('span', { class: 'tag', 'data-id': 'gal-remix' }, t('sh.isRemix')) : null),
        h('span', { class: 'small dim' }, t('sh.by', { n: String(c.by ?? '').slice(0, 40) })),
        h('div', { class: 'row right' },
          c.mine ? btn(t('sh.unshare'), () => { toki.unshare(c.id).then(() => { items = items.filter((x) => x.id !== c.id); ui.toast(t('sh.unshared'), 'info'); ui.renderNow(); }).catch((e) => ui.toast(errText(e), 'bad')); }, { cls: 'small ghost' })
            : btn(t('sh.report'), () => { toki.report(c.id).catch((e) => ui.toast(errText(e), 'bad')); }, { cls: 'small ghost' }),
          btn(t('sh.visit'), () => ui.game.openCreation(c.id), { cls: 'small primary', id: 'gal-visit' }))))));
      if (next) body.appendChild(h('div', { class: 'row center' }, btn(t('sh.more'), () => load(true), { cls: 'small', disabled: loading })));
      body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' })));
    },
  });
  load();
}
