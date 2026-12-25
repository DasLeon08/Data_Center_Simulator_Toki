// The night round on the screen: the bar with how many stops are left, the small window for each of them, the end, and
// the book of nights with everything one has come across.
import { NIGHT_FROM, NIGHT_PAY, nightFresh, nightOn, siteAt } from '@dcs/shared';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, fmtMoney, h } from '../dom';
import type { Game } from '../game';
import { t } from '../i18n';
import { MOMENTS } from '../nightbank';
import type { Two } from '../quizbank';
import { settings } from '../settings';
import { TorchRound, nightBook, nightNote, type Stop } from '../torch';
import { icon } from './icons';
import type { UI } from './ui';

const say = (x: Two) => (typeof x === 'string' ? x : x[settings.lang === 'de' ? 0 : 1]);
let bar: HTMLElement | null = null;
const drawBar = (game: Game) => { const r = game.torch; if (!r || !bar) return; bar.replaceChildren(icon('moon'), h('b', null, t('nt.title')), h('span', { 'data-id': 'nt-count' }, t('nt.count', { n: r.found, m: r.stops.length })), btn(t('nt.stop'), () => endTorch(game), { cls: 'small', id: 'nt-stop' })); };

/** The way in: what it is, whether it is dark enough, and the book. */
export function openNight(ui: UI) {
  const game = ui.game, ses = game.session; if (!ses) return;
  ui.show({
    id: 'night', title: t('nt.title'), icon: 'moon', cls: 'menu',
    render: (body) => {
      const s = ses.state, dark = nightOn(s), home = siteAt(game.player.x, game.player.z) === 'hq', b = nightBook();
      body.append(h('p', null, t('nt.intro')), h('p', { class: 'small ' + (dark && home ? 'dim' : 'warn'), 'data-id': 'nt-state' }, !dark ? t('nt.early', { h: NIGHT_FROM }) : !home ? t('nt.away') : nightFresh(s) ? t('nt.pay', { n: fmtMoney(NIGHT_PAY) }) : t('nt.again')),
        h('div', { class: 'row right wrap' }, btn([icon('book'), t('nt.book', { n: b.length, m: MOMENTS.length })], () => openNightBook(ui), { id: 'nt-book' }), btn([icon('light'), t('nt.start')], () => { ui.close(); startTorch(game); }, { cls: 'primary', id: 'nt-start', disabled: !dark || !home })));
    },
  });
}
export function openNightBook(ui: UI) {
  const b = nightBook(); ui.show({ id: 'night-book', title: t('nt.bookTitle'), icon: 'book', back: () => openNight(ui), wide: true, render: (body) => { body.append(h('p', { class: 'small dim' }, t('nt.bookHelp', { n: b.length, m: MOMENTS.length })), h('div', { class: 'cards nt-cards', 'data-id': 'nt-cards' }, MOMENTS.map((m, i) => { const got = b.includes(m.id); return h('div', { class: 'card nt-card' + (got ? '' : ' off'), 'data-id': 'nt-m-' + m.id }, h('span', { class: 'small dim' }, t('nt.no', { n: i + 1 })), h('span', null, got ? say(m.text) : '· · ·')); })), h('div', { class: 'row right' }, btn(t('ui.back'), () => openNight(ui), { id: 'back' }))); } });
}

export function startTorch(game: Game) {
  const ses = game.session; if (!ses || game.torch || !nightOn(ses.state)) return; const r = new TorchRound(ses.state); if (!r.stops.length) return; game.torch = r; document.body.classList.add('torching');
  bar = h('div', { class: 'torch-bar', 'data-id': 'torch-bar' }); game.ui.root.append(bar); drawBar(game); audio.play('click', 0.5); game.report.mark('night');
}
/** The light goes on again; `done`: everything has been looked at. */
export function endTorch(game: Game, done = false) {
  const r = game.torch, ses = game.session; if (!r) return; game.torch = null; bar?.remove(); bar = null; document.body.classList.remove('torching'); audio.play('click', 0.5); if (!done || !ses) return;
  const counts = nightFresh(ses.state) && nightOn(ses.state); if (counts) ses.send({ c: 'night' }); earn(game.ui, 'night1', ses.state); if (nightBook().length >= MOMENTS.length) earn(game.ui, 'night-all', ses.state); audio.play('good', 0.5);
  game.ui.show({ id: 'night-end', title: t('nt.endTitle'), icon: 'moon', cls: 'menu', render: (body) => { body.append(h('p', null, t(counts ? 'nt.end' : 'nt.endAgain', { n: fmtMoney(NIGHT_PAY) })), h('p', { class: 'small dim' }, t('nt.bookHelp', { n: nightBook().length, m: MOMENTS.length })), h('div', { class: 'row right' }, btn([icon('book'), t('nt.bookTitle')], () => openNightBook(game.ui), { id: 'nt-end-book' }), btn(t('ui.ok'), () => game.ui.close(), { cls: 'primary', id: 'nt-end-ok' }))); } });
}
/** Looks at what is there. */
export function lookAt(game: Game, q: Stop) {
  const r = game.torch; if (!r || q.seen) return; q.seen = true; const fresh = !nightBook().includes(q.m.id); nightNote(q.m.id); if (q.m.sfx) audio.play(q.m.sfx, 0.6); else audio.play('ui', 0.5); drawBar(game); const next = () => { game.ui.close(); if (game.torch === r && !r.left.length) endTorch(game, true); };
  game.ui.show({ id: 'night-stop', title: t('nt.title'), icon: 'moon', cls: 'menu', onClose: () => { if (game.torch === r && !r.left.length) setTimeout(() => endTorch(game, true), 0); }, render: (body) => { body.append(h('p', { class: 'nt-say', 'data-id': 'nt-say' }, say(q.m.text)), fresh ? h('p', { class: 'small good' }, t('nt.fresh')) : h('p', { class: 'small dim' }, t('nt.known')), h('div', { class: 'row right' }, btn(t(r.left.length ? 'nt.on' : 'nt.last'), next, { cls: 'primary', id: 'nt-on' }))); } });
}
