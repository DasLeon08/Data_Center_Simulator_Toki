// The parts cabinet of the second site: the same stock as the workbench, without the bench itself.
// Spare disks, power supplies, fans and switches can be taken from here; servers are still built at the headquarters.
import { MOON, PART_LIST, siteAt, type PartKind } from '@dcs/shared';
import { btn, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { partInfo, partName } from './parts';
import type { UI } from './ui';

const KINDS: PartKind[] = ['disk', 'psu', 'fan', 'gpu', 'switch'];

export function openShelf(ui: UI) {
  const game = ui.game;
  let closeWhenHolding = false;
  ui.show({
    id: 'shelf', title: t('o.shelf'), icon: 'folder',
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, moon = siteAt(game.player.x, game.player.z) === MOON, inv = moon ? s.moon.stock : s.inv;
      if (closeWhenHolding && s.players[ses.me]?.hold) { ui.close(); return; }
      body.appendChild(h('p', { class: 'dim small' }, t(moon ? 'shelf.moon' : 'shelf.help')));
      if (moon) body.appendChild(h('div', { class: 'row right' }, btn(t('mo.open'), () => ui.openMoon(() => openShelf(ui)), { cls: 'small primary', id: 'shelf-moon' })));
      let any = false;
      for (const kind of KINDS) {
        const parts = PART_LIST.filter((p) => p.kind === kind && (inv[p.id] ?? 0) > 0);
        if (!parts.length) continue;
        any = true;
        body.appendChild(h('div', { class: 'dim small' }, t('kind.' + kind)));
        for (const p of parts) body.appendChild(h('div', { class: 'item' },
          h('div', { class: 'grow' }, h('b', null, partName(p.id) + '  ×' + inv[p.id]), h('span', { class: 'small dim' }, partInfo(p))),
          btn(t('bench.hand'), () => { closeWhenHolding = true; ses.send({ c: 'take', part: p.id }); ui.renderNow(); }, { cls: 'small', id: 'hand-' + p.id }),
          // Nobody buys used parts up there.
          moon ? null : btn(t('bench.sell', { n: fmtMoney(Math.round(p.price * 0.5)).replace('CHF ', '') }), () => { ses.send({ c: 'sell', part: p.id, n: 1 }); ui.renderNow(); }, { cls: 'small ghost' })));
      }
      if (!any) body.appendChild(h('p', { class: 'dim' }, t('shelf.empty')));
    },
  });
}
