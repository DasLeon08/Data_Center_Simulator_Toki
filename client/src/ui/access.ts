// The accessibility window: colours for colour blindness, larger text and no blinking, each with a line on what it
// does. A row of lamps shows the status colours as they are drawn right now.
import { applyAccess } from '../access';
import { h, btn, uiBigOk } from '../dom';
import { t } from '../i18n';
import { LED } from '../pix/pal';
import { saveSettings, settings } from '../settings';
import { seg } from './menu';
import type { UI } from './ui';

export function openAccess(ui: UI, back?: () => void) {
  const apply = () => { saveSettings(); applyAccess(); ui.game.repaint(); ui.game.gfx.resize(); ui.renderNow(); };
  const toggle = (id: string, on: boolean, set: (v: boolean) => void) =>
    h('span', { 'data-id': id }, seg(on ? 1 : 0, [[0, t('ui.off')], [1, t('ui.on')]], (v) => { set(v === 1); apply(); }));
  ui.show({
    id: 'access', title: t('acc.title'), icon: 'gear', back, cls: 'menu',
    render: (body) => {
      const lamp = (c: string, label: string) => h('span', null, h('i', { class: 'acc-led', style: 'background:' + c }), label);
      body.appendChild(h('div', { class: 'col' },
        h('div', { class: 'field' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, t('acc.cvd')), toggle('acc-cvd', settings.cvd, (v) => { settings.cvd = v; })),
          h('span', { class: 'small dim' }, t('acc.cvdHelp')),
          h('div', { class: 'acc-lights small', 'data-id': 'acc-lights' }, lamp(LED.green, t('acc.l.ok')), lamp(LED.amber, t('acc.l.warn')), lamp(LED.red, t('acc.l.bad')), lamp(LED.blue, t('acc.l.net')))),
        h('div', { class: 'field' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, t('acc.big')), toggle('acc-big', settings.bigText, (v) => { settings.bigText = v; })),
          h('span', { class: 'small dim', 'data-id': 'acc-big-help' }, settings.bigText && !uiBigOk() ? t('acc.bigNo') : t('acc.bigHelp'))),
        h('div', { class: 'field' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, t('acc.calm')), toggle('acc-calm', settings.calm, (v) => { settings.calm = v; })),
          h('span', { class: 'small dim' }, t('acc.calmHelp'))),
        h('p', { class: 'small dim' }, t('acc.signs')),
        h('div', { class: 'row right' }, btn(t('ui.back'), () => (back ? back() : ui.close()), { cls: 'primary', id: 'acc-back' })),
      ));
    },
  });
}
