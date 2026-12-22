// The window of the test report: what it is for, two questions, the text as it will be copied, and a fresh start for the
// next person on the same device.
import { btn, fmtMoney, h, isTouch } from '../dom';
import { t } from '../i18n';
import { ANSWER, reportText, type Rep } from '../report';
import { settings } from '../settings';
import { icon } from './icons';
import type { UI } from './ui';
import { copyText } from './workshop';

/** The device in a few words: how it is played, the screen, the browser and the system. */
export function deviceLine(ua: string, w: number, hgt: number, touch: boolean): string {
  const v = (re: RegExp) => ua.match(re)?.[1];
  const br = v(/Edg\w*\/(\d+)/) ? 'Edge ' + v(/Edg\w*\/(\d+)/) : v(/(?:Firefox|FxiOS)\/(\d+)/) ? 'Firefox ' + v(/(?:Firefox|FxiOS)\/(\d+)/) : v(/(?:Chrome|CriOS)\/(\d+)/) ? 'Chrome ' + v(/(?:Chrome|CriOS)\/(\d+)/) : v(/Version\/(\d+).*Safari/) ? 'Safari ' + v(/Version\/(\d+).*Safari/) : '?';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux|X11/.test(ua) ? 'Linux' : '?';
  return [t(touch ? 'rp.touch' : 'rp.mouse'), w + '×' + hgt, br, os].join(' · ');
}

export function openReport(ui: UI, back?: () => void) {
  const rep = ui.game.report, a = () => rep.r.a;
  // The numbers of the moment it was opened: a text that changes every second cannot be read or selected.
  let snap = JSON.parse(JSON.stringify(rep.r)) as Rep, sure = false;
  const text = () => reportText({ ...snap, a: a() }, { version: __VERSION__, device: deviceLine(navigator.userAgent, innerWidth, innerHeight, isTouch()) + ' · ' + (settings.lang === 'de' ? 'Deutsch' : 'English'), money: fmtMoney });
  ui.show({
    id: 'report', title: t('rp.title'), icon: 'stats', back, cls: 'menu',
    onClose: () => rep.save(),
    render: (body) => {
      const field = h('textarea', { class: 'pz-codefield rp-text', rows: 9, readOnly: true, 'data-id': 'rp-text' }, text()) as HTMLTextAreaElement;
      const say = (k: 'fun' | 'bad') => h('div', { class: 'field' }, h('label', null, t('rp.' + k)),
        h('textarea', { class: 'pz-codefield rp-say', rows: 2, maxLength: ANSWER, 'data-id': 'rp-' + k, oninput: (e: Event) => { a()[k] = (e.target as HTMLTextAreaElement).value.slice(0, ANSWER); const f = document.querySelector<HTMLTextAreaElement>('[data-id="rp-text"]'); if (f) f.value = text(); }, onchange: () => rep.save() }, a()[k]));
      body.append(h('div', { class: 'col rp' }, h('p', { class: 'small' }, t('rp.intro')), h('p', { class: 'small dim' }, t('rp.privacy')),
        h('div', { class: 'row wrap' }, h('span', { class: 'grow' }, t('rp.again')), h('div', { class: 'seg', 'data-id': 'rp-again' }, [1, 2, 3, 4, 5].map((n) => h('button', { class: a().again === n ? 'on' : '', 'data-id': 'rp-again-' + n, onclick: () => { a().again = n; rep.save(); ui.renderNow(); } }, String(n))))),
        say('fun'), say('bad'),
        h('div', { class: 'row right wrap' }, btn([icon('folder'), t('rp.copy')], () => { rep.save(); copyText(ui, text(), document.querySelector<HTMLTextAreaElement>('[data-id="rp-text"]') ?? field); }, { cls: 'primary', id: 'rp-copy' })),
        h('div', { class: 'small dim' }, t('rp.preview')), field,
        h('div', { class: 'row right wrap' },
          btn(t(sure ? 'rp.sure' : 'rp.reset'), () => { if (!sure) { sure = true; ui.renderNow(); return; } rep.reset(); openReport(ui, back); }, { cls: 'small ' + (sure ? 'danger' : 'ghost'), id: 'rp-reset' }),
          btn(t('ui.back'), () => (back ? back() : ui.close()), { id: 'back' }))));
    },
  });
}
