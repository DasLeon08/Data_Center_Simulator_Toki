// Where to drive from the exit: every site the company owns, with what is going on there.
import { ROOMS, SITE_IDS, siteAt, siteOwned, siteOf, type SiteId } from '@dcs/shared';
import { btn, h } from '../dom';
import { t } from '../i18n';
import type { UI } from './ui';

export function openTravel(ui: UI) {
  const game = ui.game;
  ui.show({
    id: 'travel', title: t('tv.title'), icon: 'over',
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, here = siteAt(game.player.x, game.player.z);
      body.appendChild(h('p', { class: 'small dim' }, t('tv.help')));
      const list = h('div', { class: 'cards' });
      for (const site of SITE_IDS) {
        if (!siteOwned(s, site)) continue;
        const servers = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && siteOf(s, v.id) === site);
        const on = servers.filter((v) => v.pw === 'on').length;
        const rooms = ROOMS.filter((r) => r.site === site && s.rooms[r.id]?.owned);
        const hot = rooms.some((r) => s.rooms[r.id].temp >= 30), dark = !s.power[site].grid;
        list.appendChild(h('div', { class: 'card' + (site === here ? ' sel' : ''), 'data-id': 'tv-' + site },
          h('div', { class: 'row spread' }, h('h4', null, t('site.' + site)), site === here ? h('span', { class: 'tag' }, t('tv.here')) : null),
          h('span', { class: 'small' }, t('tv.servers', { n: on, m: servers.length }) + (hot ? ' · ' + t('tv.hot') : '') + (dark ? ' · ' + t('tv.dark') : '')),
          h('div', { class: 'row right' }, btn(t('a.travel', { n: t('site.' + site) }), () => { ui.close(); game.travel(site as SiteId); }, { cls: 'small primary', disabled: site === here, id: 'go-' + site }))));
      }
      body.appendChild(list);
    },
  });
}
