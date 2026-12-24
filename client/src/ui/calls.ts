// Service calls on the screen: the list in the quick rounds, the order with what the customer says, the box with the
// services, the time and a tip, the end with its stars – and the phone that rings in a normal game.
import { CALL_BY_ID, CALLS, CALL_HINT, CALL_LEVELS, CALL_TWO, FAULT, callFixed, callServices, callStars, callTime, dayCall, partOf, randomCall, ringPay, todayKey, todayLeftMs, type CallDef, type SimEvent, type SimState } from '@dcs/shared';
import { callBook, callOpen, callStarSum } from '../callbest';
import { btn, fmtDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { rackLabel } from '../pix/geo';
import { starRow } from '../puzzlebest';
import { LocalSession } from '../session';
import { scores } from '../scores';
import { openOwnCode, openOwnShop, ownTools } from './owncall';
import { icon } from './icons';
import type { UI } from './ui';

/** Whose room it is, in words: «Bäckerei Huber». */
export const bizName = (c: { theme: string; name: string; own?: object }) => t('call.biz.' + c.theme, { n: c.name || (c.own ? t('ow.noName') : '') });
/** What the customer notices of each fault; two of a kind are said once. */
const symptoms = (kinds: string[]) => [...new Set(kinds)].map((k) => t('call.sym.' + k));
const isFixed = (id: string) => !!CALL_BY_ID[id];

/** How hard the next random call is: kept while the game runs, at first what the calls done so far suggest. */
let level = 0;
/** The page of the service calls in the window of the quick rounds. */
export function callsPage(ui: UI, body: HTMLElement, again: () => void) {
  const b = callBook(), done = CALLS.filter((c) => b.fixed[c.id]).length;
  level ||= Math.max(1, Math.min(CALL_LEVELS, b.lvl || CALLS[Math.max(0, done - 1)].lvl));
  const date = todayKey(Date.now()), d = dayCall(date), def = randomCall(d.seed, d.lvl), day = scores.callDay();
  body.append(h('p', null, t('call.intro')),
    h('div', { class: 'item sc-row' + (day.best ? ' won' : ''), 'data-id': 'call-day' }, h('div', { class: 'grow' }, h('b', null, t('call.day') + ': ' + bizName(def), day.best ? h('span', { class: 'tag' }, starRow(day.best.stars), ' ' + fmtDur(day.best.time)) : null, day.row > 1 ? h('span', { class: 'tag good', 'data-id': 'call-row' }, t('call.row', { n: day.row })) : null),
      h('span', { class: 'small' }, '«' + t('call.sym.' + def.faults[0]) + '»'), h('span', { class: 'small dim' }, t('call.dayText', { l: d.lvl, t: fmtDur(todayLeftMs(Date.now()) / 1000) }))),
      btn([icon('phone'), t(day.best ? 'td.again' : 'menu.start')], () => ui.game.app.startCall(d), { cls: 'good small', id: 'call-go-day' })),
    h('div', { class: 'item sc-row', 'data-id': 'call-random' }, h('div', { class: 'grow' }, h('b', null, t('call.random')), h('span', { class: 'small dim' }, t('call.randomText') + (b.n ? ' ' + t('call.randomDone', { n: b.n }) : '')),
      h('div', { class: 'row', style: 'margin-top:.3rem' }, h('span', { class: 'small' }, t('call.level')), h('div', { class: 'seg' }, Array.from({ length: CALL_LEVELS }, (_, i) => h('button', { class: level === i + 1 ? 'on' : '', 'data-id': 'call-lvl-' + (i + 1), onclick: () => { level = i + 1; again(); } }, String(i + 1)))))),
      btn([icon('phone'), t('menu.start')], () => ui.game.app.startCall({ seed: 1 + Math.floor(Math.random() * 1e6), lvl: level }), { cls: 'good small', id: 'call-go-random' })),
    ownTools(ui, again),
    h('div', { class: 'row spread' }, h('span', { class: 'tag' + (done === CALLS.length ? ' good' : '') }, t('call.done', { n: done, m: CALLS.length })), h('span', { class: 'tag' + (callStarSum(b) === CALLS.length * 3 ? ' good' : ''), 'data-id': 'call-stars' }, t('pz.starsAll', { n: callStarSum(b), m: CALLS.length * 3 }))));
  const list = h('div', { class: 'list' });
  CALLS.forEach((c, i) => {
    const r = b.fixed[c.id], open = callOpen(i, b);
    list.appendChild(h('div', { class: 'item sc-row' + (r ? ' won' : '') + (open ? '' : ' locked'), 'data-id': 'call-' + c.id }, h('div', { class: 'grow' },
      h('b', null, i + 1 + '. ' + bizName(c), r ? h('span', { class: 'tag' }, starRow(r.stars), ' ' + fmtDur(r.time)) : null),
      h('span', { class: 'small dim' }, open ? t('call.story.' + c.id) : t('call.locked', { name: bizName(CALLS[i - 1]) }))),
      open ? btn([icon('play'), t('menu.start')], () => ui.game.app.startCall(c.id), { cls: 'good small', id: 'call-go-' + c.id }) : null));
  });
  body.appendChild(list);
}

/** The order: who rang, what they say, and what has to run in the end. Also behind the tablet button. */
export function openCall(ui: UI) {
  ui.show({
    id: 'call', title: t('call.title'), icon: 'phone',
    // However the order is put away, the work begins.
    onClose: () => { const now = ui.game.session; if (now?.state.call?.start === null) now.send({ c: 'call', a: 'go' }); },
    render: (body) => {
      const ses = ui.game.session, c = ses?.state.call;
      if (!ses || !c) return;
      const s = ses.state, fresh = c.start === null;
      body.append(h('h3', { 'data-id': 'call-who' }, bizName(c)),
        h('p', { 'data-id': 'call-text' }, isFixed(c.id) ? t('call.story.' + c.id) : c.own?.text ? '«' + c.own.text + '»' : t('call.open.' + (c.seed % 6))),
        h('ul', { 'data-id': 'call-says' }, symptoms(c.faults.map((f) => f.k)).map((x) => h('li', null, '«' + x + '»'))),
        h('p', { class: 'small dim' }, t('call.goal', { n: c.n, t: fmtDur(c.par) })),
        fresh ? h('p', { class: 'small dim' }, t('call.how')) : services(s));
      body.appendChild(h('div', { class: 'row right wrap' },
        c.done ? null : btn(t('call.quit'), () => { ui.close(); ui.game.app.endCall(0); }, { cls: fresh ? '' : 'danger', id: 'call-quit' }),
        btn(fresh ? [icon('play'), t('call.go')] : t('pause.resume'), () => ui.close(), { cls: 'primary', id: 'call-start' })));
    },
  });
}

const services = (s: SimState) => h('div', { class: 'call-svcs' }, callServices(s).map((x) => h('span', { class: 'tag ' + (x.up ? 'good' : 'bad'), 'data-id': 'call-svc' }, (x.up ? '✓ ' : '✗ ') + t('svc.' + x.svc))));
/** The tip of the moment, with the server, rack and part it is about. */
function tipText(s: SimState): string {
  const c = s.call!, f = c.hint === null ? null : c.faults[c.hint];
  if (!f) return '';
  const v = s.servers[f.t], rack = FAULT[f.k].on === 'rack' ? f.t : v?.loc.t === 'rack' ? v.loc.rack : '';
  const want = Object.values(s.contracts).find((x) => x.server === f.t || x.id === 'c' + f.t)?.req.svc;
  return t('call.fix.' + f.k, { s: v?.name ?? '', r: rack ? rackLabel(rack) : '', v: want ? t('svc.' + want) : '', p: partOf(v?.gpus.length ? 'psu800' : 'psu300', 'psu')?.name ?? '' });
}

/** The box at the top right: the services, faults repaired, time and the stars still to be had. */
export function callBox(ui: UI, s: SimState): { sig: string; draw: () => HTMLElement } {
  const c = s.call!, ok = callFixed(s), up = callServices(s), time = callTime(s), stars = c.done ? c.stars : callStars(time, c.par), run = c.start !== null && !c.done;
  const limit = stars === 3 ? c.par : stars === 2 ? c.par * CALL_TWO : 0;
  return {
    sig: ['call', c.id, c.done, ok.filter(Boolean).length, up.map((x) => +x.up).join(''), Math.floor(time), c.hint, c.start === null].join('|'),
    draw: () => h('div', { class: 'goal-box call-box', 'data-id': 'call-box' }, h('h4', null, icon('phone'), bizName(c)),
      services(s),
      h('div', { class: 'goal' + (ok.every(Boolean) ? ' done' : '') }, h('span', { class: 'led' }), h('span', null, t('call.fixed')), h('span', { class: 'n', 'data-id': 'call-fixed' }, ok.filter(Boolean).length + ' / ' + ok.length),
        h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((ok.filter(Boolean).length / Math.max(1, ok.length)) * 100)}%` }))),
      h('div', { class: 'goal' }, h('span', { class: 'led' }), h('span', null, starRow(stars)), h('span', { class: 'n' }, fmtDur(Math.floor(time)) + (limit ? ' / ' + fmtDur(Math.floor(limit)) : ''))),
      c.hint !== null && run ? h('p', { class: 'call-tip', 'data-id': 'call-tip' }, tipText(s)) : null,
      run ? h('div', { class: 'row right' }, btn(t('call.order'), () => openCall(ui), { cls: 'small ghost', id: 'call-order' }),
        c.hint === null ? btn(t('call.tip', { t: fmtDur(Math.round(CALL_HINT * c.par)) }), () => ui.game.session?.send({ c: 'call', a: 'hint' }), { cls: 'small', id: 'call-hint' }) : null) : null),
  };
}

/** The end: stars and time, what the job pays when somebody rang, and what next. */
export function openCallEnd(ui: UI, ev: Extract<SimEvent, { e: 'call' }>, best: boolean, row = 0) {
  const app = ui.game.app, ring = app.onRing(), solo = ui.game.session instanceof LocalSession, i = CALLS.findIndex((c) => c.id === ev.id), next = i >= 0 ? CALLS[i + 1] : undefined;
  ui.show({
    id: 'call-end', title: t('call.endTitle'), icon: 'phone', sticky: true,
    render: (body) => {
      const c = ui.game.session?.state.call;
      if (!c) return;
      body.append(h('h3', null, bizName(c)), h('div', { class: 'pz-stars', 'data-id': 'call-end-stars' }, starRow(ev.stars)),
        h('p', null, t('call.endTime', { t: fmtDur(ev.time), p: fmtDur(ev.par) }) + (ev.hints ? ' ' + t(ev.hints === 1 ? 'call.endTip' : 'call.endTips', { n: ev.hints }) : '') + (best ? ' ' + t('pz.endBest') : '')),
        h('p', { class: 'small dim' }, '«' + t('call.thanks.' + ev.stars) + '»'));
      if (row) body.appendChild(h('p', { class: 'good', 'data-id': 'call-day-end' }, t(row > 1 ? 'call.dayDoneRow' : 'call.dayDone', { n: row })));
      // A call somebody has made: was one faster than they were?
      const own = c.own; if (own?.best) body.appendChild(h('p', { class: ev.time < own.best ? 'good' : 'dim', 'data-id': 'call-own' }, t(ev.time < own.best ? 'ow.won' : 'ow.lost', { n: own.by || t('ow.someone'), t: fmtDur(own.best) })));
      if (ring) body.appendChild(h('p', { class: 'good', 'data-id': 'call-pay' }, t('call.pays', { n: fmtMoney(ringPay(ring, ev.lvl, ev.stars)) })));
      const quit = btn(t('sc.menu'), () => { ui.close(); if (ui.game.net && !solo) ui.game.net.leave(); else app.quit(); }, { id: 'call-menu', cls: solo ? '' : 'primary' });
      body.appendChild(h('div', { class: 'row right wrap' }, ring ? btn([icon('door'), t('call.home')], () => { ui.close(); app.endCall(ev.stars); }, { cls: 'primary', id: 'call-home' })
        : !solo ? quit : own ? [quit, btn(t('td.again'), () => { ui.close(); app.startCall({ own }); }, { id: 'call-again' }), btn([icon('folder'), t('pz.share')], () => openOwnCode(ui, () => ui.openCallEnd(ev, best, row), own), { id: 'call-share' }), btn([icon('build'), t('ow.title')], () => { ui.close(); app.quit(); ui.openQuick('call'); openOwnShop(ui, () => ui.openQuick('call')); }, { cls: 'primary', id: 'call-shop' })] : [quit,
          i >= 0 ? btn(t('td.again'), () => { ui.close(); app.startCall(ev.id); }, { id: 'call-again' }) : row ? btn(t('td.again'), () => { ui.close(); app.startCall(dayCall(todayKey(Date.now()))); }, { id: 'call-again' }) : null,
          next ? btn(t('call.next'), () => { ui.close(); app.startCall(next.id); }, { cls: 'primary', id: 'call-next' })
            : btn(t('call.nextRandom'), () => { ui.close(); app.startCall({ seed: 1 + Math.floor(Math.random() * 1e6), lvl: ev.lvl }); }, { cls: 'primary', id: 'call-next' })]));
    },
  });
}

/** The phone rings in a normal game: who it is, what is wrong, what it pays. Returns null when it does not. */
export function ringCard(ui: UI, s: SimState): { sig: string; draw: () => (HTMLElement | null)[] } | null {
  const g = s.ring?.cur;
  if (!g || !(ui.game.session instanceof LocalSession)) return null;
  const def: CallDef = randomCall(g.seed, g.lvl), left = Math.ceil((g.until - s.time) / 15);
  return {
    sig: ['ring', g.seed, left].join('|'),
    draw: () => [h('div', { class: 'row spread' }, h('b', null, icon('phone'), ' ' + bizName(def)), h('span', { class: 'small dim' }, fmtDur(g.until - s.time))),
      h('span', { class: 'small' }, '«' + t('call.sym.' + def.faults[0]) + '»'),
      h('span', { class: 'small good' }, t('call.ringPay', { n: fmtMoney(ringPay(s, g.lvl, 3)) })),
      h('div', { class: 'row' }, btn(t('call.drive'), () => ui.game.app.startCall({ seed: g.seed, lvl: g.lvl }, true), { cls: 'small primary', id: 'ring-yes' }), btn(t('call.noTime'), () => ui.game.session?.send({ c: 'ring', a: 'no' }), { cls: 'small ghost', id: 'ring-no' })),
      h('span', { class: 'small dim' }, t('call.waits'))],
  };
}
