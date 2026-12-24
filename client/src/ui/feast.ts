// The card on a real holiday: a parcel from somebody one knows, and once it is unwrapped, what was in it and something
// true about the day.
import { FEAST_BY_ID, feastHad } from '@dcs/shared';
import { audio } from '../audio';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { R, makeCanvas } from '../pix/draw';
import { furnThumb } from '../pix/furn';
import { eraSaid } from './eraparts';
import { showGroup } from './furn';
import type { UI } from './ui';

/** The paper and the ribbon of every parcel. */
const PAPER: Record<string, [string, string, string]> = { newyear: ['#312e81', '#4338ca', '#facc15'], pi: ['#0f766e', '#14b8a6', '#fef3c7'], fools: ['#7c3aed', '#a78bfa', '#4ade80'], easter: ['#ca8a04', '#fde047', '#f472b6'], admin: ['#1e3a8a', '#3b82f6', '#e2e8f0'], swiss: ['#b91c1c', '#ef4444', '#f8fafc'], halloween: ['#18181b', '#3f3f46', '#f97316'], samichlaus: ['#78350f', '#b08d57', '#dc2626'], xmas: ['#166534', '#22c55e', '#ef4444'] };
function parcel(id: string): HTMLCanvasElement {
  const [c, g] = makeCanvas(60, 52), [d, m, r] = PAPER[id] ?? PAPER.xmas; R(g, 'rgba(0,0,0,0.3)', 6, 47, 48, 4); R(g, d, 8, 20, 44, 29); R(g, m, 9, 21, 42, 26); for (let i = 0; i < 18; i++) R(g, d, 11 + ((i * 11) % 38), 24 + ((i * 7) % 21), 2, 2);
  R(g, d, 5, 14, 50, 9); R(g, m, 6, 15, 48, 6); R(g, r, 26, 14, 8, 35); R(g, 'rgba(0,0,0,0.18)', 32, 14, 2, 35); R(g, r, 8, 33, 44, 6); for (const [x, y, w, k] of [[14, 6, 12, 8], [34, 6, 12, 8]]) { R(g, r, x, y, w, k); R(g, d, x + 3, y + 3, w - 6, k - 5); } R(g, r, 26, 8, 8, 8); R(g, 'rgba(255,255,255,0.35)', 28, 9, 3, 2); return c;
}

export function openFeast(ui: UI, id: string, year: number) {
  const f = FEAST_BY_ID[id], ses = ui.game.session; if (!f || !ses) return;
  const take = () => { if (ui.game.session === ses && !feastHad(ses.state, id, year)) ses.send({ c: 'feast', id, y: year }); };
  let open = false;
  const unwrap = () => { if (open) return; open = true; take(); audio.play('good', 0.6); ui.renderNow(); };
  ui.show({
    id: 'feast', title: t('fe.t.' + id), icon: 'gift',
    // Closing the card is as good as unwrapping: nobody loses a present by clicking it away.
    onClose: take,
    render: (body) => {
      open ||= feastHad(ses.state, id, year);
      body.append(h('div', { class: 'fi-card' }, h('div', { class: 'fi-pic fe-pic' + (open ? '' : ' shut'), 'data-id': 'fe-pic', onclick: () => unwrap() }, open ? h('img', { src: furnThumb(f.gift).toDataURL(), alt: '' }) : parcel(id)),
        h('div', { class: 'grow col' }, open ? h('h3', { 'data-id': 'fe-gift' }, t('fu.' + f.gift)) : null, eraSaid(f.who, 's', t((open ? 'fe.b.' : 'fe.a.') + id), t('tale.who.' + f.who)), open ? h('p', { class: 'small dim' }, t('fe.where')) : null)));
      if (open) body.append(h('p', { class: 'small', 'data-id': 'fe-fact' }, h('b', null, t('fe.true') + ' '), t('fe.f.' + id)));
      body.append(h('div', { class: 'row right' }, open ? [btn(t('ui.close'), () => ui.close(), { cls: 'ghost', id: 'fe-close' }), btn(t('fu.setup'), () => { showGroup('feast'); ui.game.startPlacing(f.gift, undefined, 0); }, { cls: 'primary', id: 'fe-place' })] : btn(t('fe.open'), () => unwrap(), { cls: 'primary', id: 'fe-open' })));
    },
  });
}
