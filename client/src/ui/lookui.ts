// Dressing the own figure: jacket, headwear and clothing, with a preview from four sides. Pieces open up with the
// badges earned; locked ones show what opens them. The choice is kept with the settings and worn in every game.
import { LOOK_DEFAULT, type Look } from '@dcs/shared';
import { badgesEarned } from '../badges';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { HEAD_UNLOCK, JACKET_UNLOCK, PIECES, WEAR_UNLOCK, open, wearable, type Unlock } from '../look';
import { makeCanvas } from '../pix/draw';
import { JACKETS, PLAYER_COLORS } from '../pix/pal';
import { technician, type Facing } from '../pix/sprites';
import { saveSettings, settings } from '../settings';
import type { UI } from './ui';

/** The figure from four sides, five times its pixel size. */
function preview(look: Look, col: number): HTMLCanvasElement {
  const K = 5, [c, g] = makeCanvas(4 * 18 * K, 24 * K);
  g.imageSmoothingEnabled = false;
  const [small, sg] = makeCanvas(4 * 18, 24);
  const jacket = look.jacket >= 0 ? JACKETS[look.jacket] : PLAYER_COLORS[col % PLAYER_COLORS.length];
  (['down', 'right', 'up', 'left'] as Facing[]).forEach((f, i) => technician(sg, i * 18 + 2, 2, f, 0, jacket, undefined, look.head, look.wear));
  g.drawImage(small, 0, 0, c.width, c.height);
  c.className = 'look-pic';
  return c;
}

/** The «colour of your place» swatch shows all the place colours, so it does not look like one of them twice. */
const AUTO = `linear-gradient(135deg, ${PLAYER_COLORS.map((c, i) => `${c} ${(i * 100) / PLAYER_COLORS.length}% ${((i + 1) * 100) / PLAYER_COLORS.length}%`).join(', ')})`;

const need = (u: Unlock) => (u.n !== undefined ? t('look.needN', { n: u.n }) : t('look.needB', { b: t('bd.' + u.badge) }));

export function openLook(ui: UI, back?: () => void) {
  ui.show({
    id: 'look', title: t('look.title'), icon: 'team', back, cls: 'look-panel',
    render: (body) => {
      const earned = badgesEarned(), me = ui.game.session?.state.players[ui.game.session.me];
      const cur = wearable(settings.look, earned), col = me?.col ?? 0;
      const set = (l: Look) => { settings.look = l; saveSettings(); ui.renderNow(); };
      body.appendChild(h('div', { class: 'look-preview' }, preview(cur, col)));
      const row = <K extends keyof Look>(k: K, label: string, ids: Look[K][], unlock: (id: Look[K]) => Unlock | null | undefined, name: (id: Look[K]) => HTMLElement | string) => {
        const locked: string[] = [], needs: Unlock[] = [];
        const buttons = ids.map((id) => {
          const u = unlock(id), ok = open(u, earned);
          if (!ok && u) { const n = name(id); needs.push(u); locked.push(typeof n === 'string' ? n + ' (' + need(u) + ')' : need(u)); }
          return h('button', { class: (cur[k] === id ? 'on' : '') + (ok ? '' : ' locked'), 'data-id': 'look-' + k + '-' + id, disabled: !ok, title: ok ? '' : need(u!), onclick: () => set({ ...cur, [k]: id }) }, name(id));
        });
        body.appendChild(h('div', { class: 'field' }, h('label', null, label), h('div', { class: 'seg' }, buttons),
          locked.length ? h('span', { class: 'small dim', 'data-id': 'look-locked-' + k },
            // Colours only say how many are left and what opens the next one, not a long list of thresholds.
            k === 'jacket' ? t('look.moreJ', { k: needs.length, need: need(needs[0]) }) : t('look.locked') + ' ' + locked.join(', ')) : null));
      };
      row('jacket', t('look.jacket'), [-1, ...PIECES.jacket], (i) => (i < 0 ? null : JACKET_UNLOCK[i]),
        (i) => h('span', { class: 'look-sw', style: `background:${i < 0 ? AUTO : JACKETS[i]}`, title: i < 0 ? t('look.own') : '' }));
      row('head', t('look.head'), PIECES.head, (id) => HEAD_UNLOCK[id], (id) => t('look.h.' + id));
      row('wear', t('look.wear'), PIECES.wear, (id) => WEAR_UNLOCK[id], (id) => t('look.w.' + id));
      body.appendChild(h('p', { class: 'small dim' }, t('look.help')));
      body.appendChild(h('div', { class: 'row right' },
        btn(t('look.reset'), () => set({ ...LOOK_DEFAULT }), { id: 'look-reset' }),
        btn(t('ui.back'), () => (back ? back() : ui.close()), { cls: 'primary', id: 'look-back' })));
    },
  });
}
