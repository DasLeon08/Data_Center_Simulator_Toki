// The auction on the screen: who is there and what is on offer, the room itself with bids shouted in real time, and what
// one takes home.
import { BIDDER, FURN_BY_ID, JUMP, bidPrice, type Auction, type AuctionNews, type BidderId, type Cmd, type Lot, type SimState } from '@dcs/shared';
import { audio } from '../audio';
import { music } from '../music';
import { earn } from '../badges';
import { btn, fmtDur, fmtMoney, h, isTouch } from '../dom';
import { t } from '../i18n';
import { AU_H, AU_W, auctionPic } from '../pix/auction';
import { calmNow } from '../pix/pal';
import { partName } from '../actions';
import { icon } from './icons';
import { animate } from './space';
import type { UI } from './ui';

const nameOf = (s: SimState, id: string | null) => (!id ? '' : id in BIDDER ? t('au.b.' + id, { c: s.rival?.name ?? 'Polaris' }) : s.players[id]?.name || t('ar.you'));
export const lotName = (l: Lot) => (l.k === 'box' ? t('au.box') : l.k === 'furn' ? t('fu.' + l.furn) : `${l.n}× ${partName(l.part!)}`);
const lotInfo = (l: Lot) => (l.k === 'box' ? t('au.d.box', { n: fmtMoney(l.est) }) : t('au.d.' + l.k, { n: fmtMoney(l.est) }));
const since = { bid: 9, sold: 9 }; let said = '', from = 0;

/** What happens in the room: sounds, the auctioneer's words, badges. */
export function auctionNews(ui: UI, ev: AuctionNews) {
  const s = ui.game.session?.state, a = s?.auction.cur; if (!s || !a) return;
  const open = ui.open === 'auction', me = ui.game.session!.me, now = performance.now() / 1000;
  if (ev.k === 'start') { said = t('au.start', { n: (ev.n ?? 0) + 1, l: lotName(a.lots[ev.n ?? 0]) }); since.bid = since.sold = 0; if (open) audio.play('ui', 0.5); }
  else if (ev.k === 'bid') { said = t((ev.steps ?? 1) > 1 ? 'au.leap' : 'au.bid', { p: fmtMoney(ev.n ?? 0), w: nameOf(s, ev.who ?? null) }); since.bid = now; music.setHeat(Math.min(1, a.bids / 10)); if (open) audio.play(ev.who === me ? 'beep' : 'click', 0.5); }
  else if (ev.k === 'out') { said = nameOf(s, ev.who ?? null) + ': ' + t('au.out.' + ev.who); }
  else if (ev.k === 'sold') {
    const r = ev.res!, mine = !!r.who && !!s.players[r.who]; said = r.who ? t('au.sold', { w: nameOf(s, r.who), p: fmtMoney(r.price) }) : t('au.none'); since.sold = now;
    if (open) { audio.play('drop', 0.9); if (mine) audio.play('cash', 0.6); }
    if (mine) { earn(ui, 'au-win', s); if (r.worth >= r.price * 2.2) earn(ui, 'au-bargain', s); } else if (r.who === 'kolb' && r.mine >= 2 && r.price > r.worth) earn(ui, 'au-kolb', s);
  } else if (ev.k === 'end') said = t('au.end');
  if (open) ui.renderNow();
}

export function openAuctionRoom(ui: UI) {
  const game = ui.game, ses = game.session; if (!ses?.state.auction.cur) return;
  const send = (c: Cmd) => { ses.send(c); ui.renderNow(); }, live = () => { const a = ses.state.auction.cur; return a?.ph === 'live' ? a : null; };
  const bid = (jump: boolean) => { const a = live(); if (a) send({ c: 'auction', a: 'bid', jump, at: bidPrice(a, jump ? JUMP : 1) }); };
  const leave = () => { ui.close(); };
  const key = (e: KeyboardEvent) => { const a = live(); if (!a || e.repeat || e.ctrlKey || e.metaKey || !a.in.includes(ses.me)) return; if (e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); e.stopImmediatePropagation(); bid(false); } else if (e.code === 'KeyF') { e.stopImmediatePropagation(); bid(true); } else if (e.code === 'KeyQ') { e.stopImmediatePropagation(); if (a.asks > 0 && !a.hint) send({ c: 'auction', a: 'ask' }); } };
  addEventListener('keydown', key, true); music.play('auction');
  const paint = (g: CanvasRenderingContext2D, now: number) => { const s = game.session?.state, a = s?.auction.cur; if (!s || !a) return; const me = s.players[ses.me]; auctionPic(g, s, a, { col: me?.col ?? 0, look: me?.look, id: ses.me }, now, { bid: performance.now() / 1000 - since.bid, sold: performance.now() / 1000 - since.sold }, calmNow()); };
  ui.show({
    id: 'auction', title: t('au.title'), icon: 'medal', wide: true, sticky: false,
    onClose: () => { music.play(null); removeEventListener('keydown', key, true); if (live()?.in.includes(ses.me)) ses.send({ c: 'auction', a: 'leave' }); },
    render: (body) => {
      const s = ses.state, a = s.auction.cur; if (!a) { body.append(h('p', null, t('au.over')), h('div', { class: 'row right' }, btn(t('ui.ok'), leave, { cls: 'primary', id: 'au-ok' }))); return; }
      if (a.ph === 'open') { waiting(body, s, a, () => { from = s.auction.saved; if (ses.speed) ses.speed = 1; send({ c: 'auction', a: 'join' }); }); return; }
      if (a.ph === 'done') { done(body, s, a, leave); return; }
      const l = a.lots[a.i], cv = h('canvas', { width: AU_W, height: AU_H, class: 'au-cv', 'data-id': 'auction-cv' }) as HTMLCanvasElement; paint(cv.getContext('2d')!, performance.now() / 1000);
      const inside = a.in.includes(ses.me), sold = a.gap > 0, r = sold ? a.res.at(-1)! : null, mine = a.lead === ses.me, p1 = bidPrice(a), p2 = bidPrice(a, JUMP), call = sold || a.lead === null ? '' : a.hammer < 1.7 ? t('au.twice') : a.hammer < 3.3 ? t('au.once') : '';
      const got = r?.who && s.players[r.who] ? (r.furn ? t('au.gotFurn', { f: t('fu.' + r.furn) }) : Object.keys(r.got ?? {}).length ? t('au.got', { l: Object.entries(r.got!).map(([id, n]) => `${n}× ${partName(id)}`).join(', '), n: fmtMoney(r.worth) }) : t('au.junk')) : '';
      const hint = a.hint ? [a.hint.who ? t('au.air.' + a.hint.r, { w: nameOf(s, a.hint.who) }) : t('au.air.none'), a.hint.q === null ? '' : t('au.q.' + a.hint.q)].filter(Boolean).join(' ') : '';
      body.append(cv, h('div', { class: 'au-say', 'data-id': 'au-say' }, h('b', null, call || said || t('au.start', { n: a.i + 1, l: lotName(l) }))),
        h('div', { class: 'au-grid' }, h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h4', { 'data-id': 'au-lot' }, `${a.i + 1} / ${a.lots.length} · ${lotName(l)}`)), h('span', { class: 'small dim' }, lotInfo(l)), h('div', { class: 'row spread' }, h('span', { class: 'au-price', 'data-id': 'au-price' }, fmtMoney(a.price)), h('span', { class: mine ? 'good' : a.lead ? 'warn' : 'dim', 'data-id': 'au-lead' }, a.lead ? nameOf(s, a.lead) : t('au.nobody')))),
          h('div', { class: 'card' }, got ? h('p', { class: r!.worth >= r!.price ? 'good' : 'warn', 'data-id': 'au-got' }, got) : hint ? h('p', { class: 'acc', 'data-id': 'au-hint' }, 'Nina: ' + hint) : h('div', { class: 'au-who' }, a.who.map((id) => h('span', { class: 'small' + (a.out[id] ? ' dim' : '') }, nameOf(s, id) + (a.out[id] ? ' – ' + t('au.isOut') : '')))))),
        h('div', { class: 'row wrap au-act' }, btn([t('au.doBid'), ' ', h('b', null, fmtMoney(p1))], () => bid(false), { cls: 'big good', id: 'au-bid', disabled: !inside || sold || mine || p1 > s.money }), btn([t('au.doLeap'), ' ', h('b', null, fmtMoney(p2))], () => bid(true), { cls: 'big', id: 'au-leap', disabled: !inside || sold || mine || p2 > s.money, title: t('au.leapHelp') }),
          btn(s.staff.buy ? t('au.ask', { n: a.asks }) : t('au.noNina'), () => send({ c: 'auction', a: 'ask' }), { id: 'au-ask', disabled: !inside || sold || a.asks < 1 || !!a.hint }), btn(t('au.leave'), leave, { cls: 'ghost', id: 'au-leave' })),
        h('p', { class: 'small dim au-keys' }, t(isTouch() ? 'au.till' : 'au.keys', { n: fmtMoney(s.money) })));
      if (!inside) body.append(h('div', { class: 'row center' }, btn(t('au.join'), () => send({ c: 'auction', a: 'join' }), { cls: 'primary', id: 'au-join' })));
    },
  });
  animate(ui, 'auction', 'auction-cv', paint);
}
function waiting(body: HTMLElement, s: SimState, a: Auction, go: () => void) {
  body.append(h('p', { class: 'dim' }, t('au.intro')), h('div', { class: 'row right' }, h('span', { class: 'dim grow small' }, t('au.until', { t: fmtDur(Math.max(0, a.until - s.time)) })), btn(t('au.join'), go, { cls: 'primary', id: 'au-join' })), h('div', { class: 'au-grid' }, h('div', { class: 'col' }, h('h3', null, t('au.lots')), h('div', { class: 'list' }, a.lots.map((l, i) => h('div', { class: 'item' }, h('b', null, i + 1), h('div', { class: 'grow col au-b' }, h('span', null, lotName(l)), h('span', { class: 'small dim' }, lotInfo(l))))))),
    h('div', { class: 'col' }, h('h3', null, t('au.room')), a.who.map((id: BidderId) => h('div', { class: 'item col au-b' }, h('b', null, nameOf(s, id)), h('span', { class: 'small dim' }, t('au.bd.' + id)))))),
    h('p', { class: 'small' }, t(s.staff.buy ? 'au.ninaYes' : 'au.ninaNo')));
}
function done(body: HTMLElement, s: SimState, a: Auction, leave: () => void) {
  const mine = a.res.filter((r) => r.who && s.players[r.who]), sum = s.auction.saved - from;
  body.append(h('h3', null, t('au.end')), h('div', { class: 'list' }, a.res.map((r) => h('div', { class: 'item' }, h('span', { class: 'grow' }, lotName(a.lots[r.lot])), h('span', { class: 'small ' + (mine.includes(r) ? 'good' : 'dim') }, r.who ? nameOf(s, r.who) + ' · ' + fmtMoney(r.price) : t('au.none')), h('span', { class: 'small dim' }, t('au.worth', { n: fmtMoney(r.worth) }))))),
    h('p', { class: mine.length && sum >= 0 ? 'good' : 'dim', 'data-id': 'au-sum' }, !mine.length ? t('au.nothing') : sum >= 0 ? t('au.saved', { n: fmtMoney(sum) }) : t('au.lost', { n: fmtMoney(-sum) })), mine.some((r) => r.furn) ? h('p', { class: 'small' }, t('au.furnHint')) : '', h('div', { class: 'row right' }, btn(t('ui.ok'), leave, { cls: 'primary', id: 'au-ok' })));
}
/** The card in the shop while an auction is open. */
export function auctionCard(ui: UI, s: SimState): HTMLElement | null {
  const a = s.auction.cur; if (!a || a.ph === 'done') return null;
  return h('div', { class: 'card sel', 'data-id': 'auction', style: 'margin-bottom:.5rem' }, h('div', { class: 'row spread' }, h('h4', null, t('au.title')), h('span', { class: 'good' }, t('ev.running', { t: fmtDur(Math.max(0, a.until - s.time)) }))), h('span', { class: 'small' }, a.lots.map(lotName).join(' · ')), h('div', { class: 'row right' }, btn([icon('medal'), t('au.go')], () => openAuctionRoom(ui), { cls: 'small primary', id: 'au-go' })));
}
export const furnFree = (s: SimState, k: string) => (FURN_BY_ID[k] ? s.auction.free[k] ?? 0 : 0);
