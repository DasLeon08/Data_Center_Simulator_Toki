// The storm watch on the screen: how it is explained and started from the title menu, the choice between two storms, the
// box with trust, customers and points, and the end.
import { WATCH_BOON, WATCH_BOONS, watchCut, watchLen, watchServed, WATCH_UPS, type SimEvent, type SimState } from '@dcs/shared';
import { btn, fmtDur, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { scores } from '../scores';
import { listSlots } from '../storage';
import { icon, type IconName } from './icons';
import type { UI } from './ui';

/** Symbols of the improvements. */
const BOON_ICON: Record<string, IconName> = { ups: 'power', diesel: 'fast', auto: 'play', robot: 'robot', shoes: 'up', spare: 'shop', trust: 'rep', cust: 'team', filter: 'net', cool: 'temp', access: 'door', virus: 'server' };

/** The page of the storm watch in the window of the quick rounds. */
export function watchPage(ui: UI, body: HTMLElement, noSlot: () => void) {
  const best = scores.watchBest();
  body.append(h('p', null, t('sw.intro')), h('ul', { class: 'small' }, ['ready', 'faults', 'pick', 'end'].map((k) => h('li', null, t('sw.rule.' + k)))),
    h('p', { 'data-id': 'sw-best' }, best ? t('sw.best', { n: fmtNum(best.n), s: best.storm }) : t('sw.noBest')));
  return btn([icon('play'), t('menu.start')], () => startWatch(ui, noSlot), { cls: 'good', id: 'sw-start' });
}
/** Starts a storm watch: in the slot of an earlier one, else in a free one. */
export function startWatch(ui: UI, noSlot?: () => void) {
  const slots = listSlots(), old = slots.findIndex((x) => x?.watch), free = old >= 0 ? old : slots.findIndex((x) => !x);
  if (free < 0) { noSlot?.(); return; }
  ui.game.app.newGame(free, { mode: 'endless', watch: true }, t('sw.title'));
}

/** The box at the top right: the storm, trust, customers online and points. Returns a signature and how to draw it. */
export function watchBox(ui: UI, s: SimState): { sig: string; draw: () => HTMLElement } {
  const w = s.watch!, sv = watchServed(s), trust = Math.ceil(w.trust), left = Math.max(0, Math.ceil(w.until - s.time)), over = w.phase === 'over', pick = w.phase === 'prep' && w.offer.length > 0;
  const row = (id: string, text: string, n: string, p: number, cls = '') => h('div', { class: 'goal', 'data-id': id }, h('span', { class: 'led' }), h('span', null, text), h('span', { class: 'n ' + cls }, n), h('div', { class: 'bar' + (cls ? ' ' + cls : '') }, h('i', { style: `width:${Math.round(Math.max(0, Math.min(1, p)) * 100)}%` })));
  return {
    sig: ['sw', w.n, w.phase, pick, trust, Math.floor(sv.n * 2), sv.of, Math.floor(w.score / 5), left].join('|'),
    draw: () => h('div', { class: 'goal-box', 'data-id': 'watch-box' }, h('h4', null, icon('warn'), t('sw.storm', { n: w.n })),
      row('sw-trust', t('sw.trust'), trust + ' %', trust / 100, trust < 35 ? 'bad' : ''),
      row('sw-served', t('sw.online'), fmtNum(Math.round(sv.n)) + ' / ' + sv.of, sv.of ? sv.n / sv.of : 0),
      h('div', { class: 'goal' }, h('span', { class: 'led' }), h('span', null, t('sw.points')), h('span', { class: 'n', 'data-id': 'sw-points' }, fmtNum(Math.floor(w.score)))),
      h('div', { class: 'reward' }, over ? t('sw.over') : w.phase === 'storm' ? t('sw.left', { t: fmtDur(left) }) : pick ? t('sw.pickNow') : t('sw.next', { t: fmtDur(left) })),
      pick ? h('div', { class: 'row right' }, btn(t('sw.choose'), () => openWatchPick(ui), { cls: 'small primary', id: 'sw-choose' }))
        : w.phase === 'prep' ? h('div', { class: 'row right' }, btn(t('sw.go'), () => ui.game.session?.send({ c: 'watch', a: 'go' }), { cls: 'small', id: 'sw-go' }))
        : over ? h('div', { class: 'row right' }, btn(t('td.again'), () => again(ui), { cls: 'small primary', id: 'sw-again-box' })) : null),
  };
}

let last: Extract<SimEvent, { e: 'watchStorm' }> | null = null;
/** What a choice does, with the numbers that apply now. */
function boonText(id: string, s: SimState): string {
  const have = s.watch!.boons[id] ?? 0;
  return t('sw.d.' + id, id === 'ups' ? { a: WATCH_UPS[have], b: WATCH_UPS[have + 1], c: watchCut(s.watch!.n) } : {});
}
/** One improvement out of three, between two storms. */
export function openWatchPick(ui: UI, ev?: Extract<SimEvent, { e: 'watchStorm' }>) {
  if (ev) last = ev;
  // In a co-op room the news may arrive a moment before the offer itself: close only when there was one.
  let had = false;
  ui.show({
    id: 'watch-pick', title: t('sw.pickTitle'), icon: 'warn', cls: 'pick',
    render: (body) => {
      const ses = ui.game.session, s = ses?.state, w = s?.watch;
      if (!ses || !s || !w || !w.offer.length) { if (had || !w || w.phase === 'over') queueMicrotask(() => ui.close()); return; }
      had = true;
      if (last && last.n === w.n - 1) body.appendChild(h('p', { 'data-id': 'sw-result' }, h('b', { class: last.share >= 0.9 ? 'good' : last.share < 0.5 ? 'warn' : '' }, t('sw.result', { n: last.n, p: Math.round(last.share * 100), b: fmtNum(last.bonus) }))));
      body.appendChild(h('p', { class: 'small dim' }, t('sw.pickText', { n: w.n, t: fmtDur(watchLen(w.n)) })));
      body.appendChild(h('div', { class: 'cards three' }, w.offer.map((id) => h('div', { class: 'card', 'data-id': 'boon-' + id },
        h('div', { class: 'row spread' }, h('h4', null, icon(BOON_ICON[id] ?? 'badge'), ' ' + t('sw.b.' + id)), WATCH_BOON[id].max < 9 && WATCH_BOON[id].max > 1 ? h('span', { class: 'small dim' }, ((w.boons[id] ?? 0) + 1) + ' / ' + WATCH_BOON[id].max) : null),
        h('span', { class: 'small' }, boonText(id, s)),
        h('div', { class: 'row right' }, btn(t('sw.take'), () => { ses.send({ c: 'watch', a: 'pick', id }); ui.close(); }, { cls: 'primary', id: 'pick-' + id }))))));
      const got = WATCH_BOONS.filter((b) => w.boons[b.id]);
      if (got.length) body.appendChild(h('p', { class: 'small dim' }, t('sw.have') + ' ' + got.map((b) => t('sw.b.' + b.id) + (w.boons[b.id] > 1 ? ' ×' + w.boons[b.id] : '')).join(', ')));
    },
  });
}

function again(ui: UI) { ui.close(); if (ui.game.net) ui.game.net.leave(); startWatch(ui); }
/** The end: the points, whether they are a record, and what next. */
export function openWatchEnd(ui: UI, n: number, score: number, sent: boolean, best: boolean) {
  ui.show({
    id: 'watch-end', title: t('sw.endTitle'), icon: 'warn',
    render: (body) => {
      body.append(h('h3', { 'data-id': 'sw-score' }, t('sw.endScore', { n: fmtNum(score) })), h('p', null, t(n > 2 ? 'sw.endText' : n === 2 ? 'sw.endOne' : 'sw.endFirst', { n: n - 1 })),
        h('p', { class: best ? 'good' : 'dim' }, sent ? t(best ? 'sw.endBest' : 'sw.endSent') : t('td.endCoop')),
        h('div', { class: 'row right' }, btn(t('sc.menu'), () => { ui.close(); if (ui.game.net) ui.game.net.leave(); else ui.game.app.quit(); }, { id: 'sw-menu' }),
          btn([icon('play'), t('td.again')], () => again(ui), { cls: 'primary', id: 'sw-again' })));
    },
  });
}
