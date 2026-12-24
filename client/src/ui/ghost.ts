// Ghosts on the screen: the card in the window of the duels, and the windows in which a code is passed on or pasted.
import { ERA_BY_ID, ghostCode, ghostFromCode, type EraId, type Ghost } from '@dcs/shared';
import { btn, h } from '../dom';
import { ghostScore, myGhost } from '../ghosts';
import { t } from '../i18n';
import { R, makeCanvas } from '../pix/draw';
import { eraScore } from './eraparts';
import { icon } from './icons';
import type { UI } from './ui';
import { copyText } from './workshop';

/** A ghost with a safety helmet. */
function portrait(own: boolean): HTMLCanvasElement {
  const [c, g] = makeCanvas(40, 40); c.className = 'tale-face du-face'; for (let y = 0; y < 40; y += 4) R(g, y % 8 ? '#1e293b' : '#27364d', 0, y, 40, 4); const b = own ? '#e2e8f0' : '#f5d0fe', s = own ? '#a8b4c4' : '#d8a3e8';
  R(g, b, 11, 9, 18, 24); R(g, b, 9, 13, 22, 20); R(g, s, 28, 14, 3, 19); for (const x of [9, 16, 23]) { R(g, b, x, 33, 5, 3); R(g, s, x + 4, 33, 1, 3); } R(g, '#facc15', 11, 5, 18, 5); R(g, '#facc15', 14, 3, 12, 2); R(g, '#ca8a04', 9, 10, 22, 2); R(g, '#0f172a', 14, 17, 4, 5); R(g, '#0f172a', 22, 17, 4, 5); R(g, '#ffffff', 15, 18, 1, 2); R(g, '#ffffff', 23, 18, 1, 2); R(g, '#0f172a', 18, 25, 4, 3); return c;
}
const line = (g: Ghost) => ERA_BY_ID[g.id].year + ' · ' + t('er.t.' + g.id);

export function ghostCard(ui: UI, id: EraId, race: (g: Ghost, own: boolean) => void, back: () => void): HTMLElement {
  const m = myGhost(id);
  return h('div', { class: 'card du-ghost', 'data-id': 'gh-card' }, h('div', { class: 'tale-row' }, portrait(true), h('div', { class: 'grow col' }, h('b', null, t('gh.own')), h('span', { class: 'small dim' }, m ? t('gh.best', { n: eraScore(id, m.score) }) : t('gh.none')),
    h('div', { class: 'row wrap' }, m ? btn(t('du.go'), () => race(m.g, true), { cls: 'small good', id: 'gh-go' }) : null, m ? btn([icon('folder'), t('gh.send')], () => openGhostCode(ui, back, m.g), { cls: 'small', id: 'gh-send' }) : null, btn(t('gh.enter'), () => openGhostCode(ui, back), { cls: 'small ghost', id: 'gh-enter' })))));
}

/** With a ghost its code to pass on, without one a field to paste into. `home`: from the end of a round, back to its page. */
export function openGhostCode(ui: UI, back: () => void, g?: Ghost, home = false) {
  let pasted = '', got: Ghost | null = null;
  ui.show({
    id: 'ghost', title: t(g ? 'gh.sendTitle' : 'gh.enter'), icon: 'folder', back, sticky: home, cls: 'menu',
    render: (body) => {
      const x = g ?? got; if (!g) { body.append(h('p', { class: 'small dim' }, t('gh.pasteHelp')), h('textarea', { class: 'pz-codefield', rows: 3, 'data-id': 'gh-paste', placeholder: 'DCS-G1.…', oninput: (e: Event) => { pasted = (e.target as HTMLTextAreaElement).value; got = ghostFromCode(pasted); ui.renderNow(); } }, pasted)); if (pasted.trim() && !got) body.append(h('p', { class: 'bad', 'data-id': 'gh-bad' }, t('gh.bad'))); }
      if (x) body.append(h('div', { class: 'card', 'data-id': 'gh-what' }, h('div', { class: 'tale-row' }, portrait(!!g), h('div', { class: 'grow col' }, h('b', null, x.name || t('gh.someone')), h('span', { class: 'small' }, line(x)), h('span', { class: 'small good', 'data-id': 'gh-points' }, eraScore(x.id, ghostScore(x)))))));
      if (g) { const text = t('gh.dare', { y: ERA_BY_ID[g.id].year, n: eraScore(g.id, ghostScore(g)) }) + '\n' + ghostCode(g), field = h('textarea', { class: 'pz-codefield', rows: 4, readOnly: true, 'data-id': 'gh-code' }, text) as HTMLTextAreaElement; body.append(h('p', { class: 'small dim' }, t('gh.sendHelp')), field, h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }), btn(t('pz.copy'), () => copyText(ui, text, field), { cls: 'primary', id: 'gh-copy' }))); return; }
      body.append(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }), btn([icon('play'), t('du.go')], () => { if (got) ui.openGhost(got, back); }, { cls: 'primary', id: 'gh-start', disabled: !got })));
    },
  });
}
