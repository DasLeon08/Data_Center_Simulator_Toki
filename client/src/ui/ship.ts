// The ship in one window: its picture, where it lies or sails, what the port looks for, the autopilot, and the chart with
// every port. A port is picked on the chart or in the table; the table says what it is worth for the customers on board.
import { PORT, PORTS, ROOM, SEA_PRICE, SHIP, atSea, portTemp, portWorth, sailTime, seaLink, shipOpen, shipPays, shipServers, wishOf, type Cmd, type SimState } from '@dcs/shared';
import { btn, fmtGameDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { CO_COLORS } from '../pix/pal';
import { skyAt } from '../pix/scene';
import { SHIP_H, SHIP_W, portAt, shipBanner, shipChart } from '../pix/ship';
import { MAP_H, MAP_W } from '../pix/worldmap';
import type { UI } from './ui';

const portName = (id: string) => t('port.' + id);
/** A power price compared with that at home: −25 %, +10 %, or the same. */
const priceText = (f: number) => { const d = Math.round((f - 1) * 100); return d ? (d > 0 ? '+' : '−') + Math.abs(d) + ' %' : t('ship.same'); };
const signed = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtMoney(Math.abs(n));

export function openShip(ui: UI, back?: () => void) {
  const game = ui.game;
  // The port picked on the chart or in the table.
  let sel = '';
  ui.show({
    id: 'ship', title: t('site.schiff'), icon: 'map', wide: true, back,
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, send = (c: Cmd) => { ses.send(c); ui.renderNow(); }, own = s.rooms.schiff.owned, col = CO_COLORS[s.company.color] ?? CO_COLORS[0];
      const cv = h('canvas', { width: SHIP_W, height: SHIP_H, class: 'moon-pic', 'data-id': 'ship-pic' }) as HTMLCanvasElement;
      shipBanner(cv.getContext('2d')!, s, performance.now() / 1000, col, portName(s.ship.port), skyAt(s.time));
      body.appendChild(cv);
      if (!own) { offer(body, s, send); return; }
      if (atSea(s)) sailing(body, s); else inPort(body, s);
      if (s.stats.wish) body.appendChild(h('p', { class: 'small dim', 'data-id': 'ship-wish-sum' }, t('ship.sum', { n: fmtMoney(s.stats.wish), t: s.ship.trips })));
      auto(body, s, send);
      ports(body, s, send, col);
    },
  });

  function offer(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const ok = shipOpen(s), price = ROOM.schiff.price;
    body.append(h('p', null, t('ship.intro')), h('ul', { class: 'small' }, ['port', 'wish', 'sea', 'auto'].map((k) => h('li', null, t('ship.rule.' + k)))),
      h('div', { class: 'row right' }, ok ? null : h('span', { class: 'small warn grow' }, t('r.need_stage')),
        btn(t('mg.buyRoom', { n: fmtMoney(price) }), () => send({ c: 'buyRoom', room: 'schiff' }), { cls: 'primary', disabled: !ok || price > s.money, id: 'ship-buy' })));
  }

  // (Function declarations: the window draws itself at once, before the lines below have run.)
  function onBoard(s: SimState) { const ids = new Set(shipServers(s).map((v) => v.id)); return Object.values(s.contracts).filter((c) => c.server && ids.has(c.server)); }
  function board(s: SimState) { return h('span', { class: 'small dim' }, t('ship.board', { n: shipServers(s).length, c: onBoard(s).length })); }

  function inPort(body: HTMLElement, s: SimState) {
    const p = PORT[s.ship.port], w = wishOf(s, p.id), yours = onBoard(s).filter((c) => c.req.svc === w.svc && c.up), more = Math.round(yours.reduce((a, c) => a + c.pay, 0) * w.bonus);
    body.appendChild(h('div', { class: 'card sel', 'data-id': 'ship-now' },
      h('div', { class: 'row spread' }, h('h4', null, t('ship.in', { p: portName(p.id) })), board(s)),
      h('div', null, h('b', { class: 'good' }, t('ship.wish', { svc: t('svc.' + w.svc), p: Math.round(w.bonus * 100) })), h('span', { class: 'small dim' }, ' ' + t('ship.left', { t: fmtGameDur(w.until - s.time) }))),
      h('span', { class: 'small' + (yours.length ? ' good' : '') }, yours.length ? t('ship.yours', { n: yours.length, m: fmtMoney(more) }) : t('ship.none')),
      h('span', { class: 'small dim' }, t('ship.local', { p: priceText(p.price), c: portTemp(s, p.id).toFixed(0), n: fmtMoney(p.fee) }))));
  }

  function sailing(body: HTMLElement, s: SimState) {
    const sh = s.ship, f = Math.max(0, Math.min(1, (s.time - sh.at) / Math.max(1, sh.eta - sh.at))), w = wishOf(s, sh.port, sh.eta);
    body.appendChild(h('div', { class: 'card sel', 'data-id': 'ship-now' },
      h('div', { class: 'row spread' }, h('h4', null, t('ship.under', { p: portName(sh.port), t: fmtGameDur(Math.max(1, sh.eta - s.time)) })), board(s)),
      h('div', { class: 'bar acc', style: 'height:.4rem' }, h('i', { style: `width:${Math.round(f * 100)}%` })),
      h('span', { class: 'small' }, t('ship.wishThere', { svc: t('svc.' + w.svc), p: Math.round(w.bonus * 100) })),
      h('span', { class: 'small dim' }, t('ship.sea', { p: priceText(SEA_PRICE), l: Math.round(seaLink(s) * 100) }))));
  }

  function auto(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    body.appendChild(h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('ship.auto')), h('div', { class: 'small dim' }, t('ship.autoSub'))),
      btn(s.ship.auto ? t('ui.on') : t('ui.off'), () => send({ c: 'ship', a: 'auto', on: !s.ship.auto }), { cls: s.ship.auto ? 'on' : '', id: 'ship-auto' })));
  }

  /** The chart and the table: what each port looks for at the time the ship would get there. */
  function ports(body: HTMLElement, s: SimState, send: (c: Cmd) => void, col: string) {
    const here = s.ship.port, sea = atSea(s), pays = shipPays(s);
    const rows = PORTS.map((p) => { const trip = p.id === here ? 0 : sailTime(here, p.id), at = s.time + trip, w = wishOf(s, p.id, at); return { p, trip, at, w, worth: portWorth(s, p.id, pays, at) }; });
    // The most worthwhile first; with nobody on board the nearest.
    const some = Object.keys(pays).length > 0;
    rows.sort((a, b) => Number(b.p.id === here) - Number(a.p.id === here) || (some ? b.worth - a.worth : 0) || a.trip - b.trip);
    const good = new Set(rows.filter((r) => pays[r.w.svc]).map((r) => r.p.id));
    const pick = (id: string) => { sel = sel === id ? '' : id; ui.renderNow(); };
    const map = h('canvas', { width: MAP_W, height: MAP_H, class: 'map', 'data-id': 'ship-map', style: 'width:min(100%,800px,calc(52vh * 2.5));image-rendering:pixelated;cursor:pointer;display:block;margin:.5rem auto' }) as HTMLCanvasElement;
    shipChart(map.getContext('2d')!, s, sel, good, col, portName);
    map.addEventListener('click', (e) => { const b = map.getBoundingClientRect(), id = portAt(((e.clientX - b.left) / b.width) * MAP_W, ((e.clientY - b.top) / b.height) * MAP_H); if (id && id !== sel) pick(id); });
    body.append(h('h3', null, t('ship.ports')), map);
    if (sea) { body.appendChild(h('p', { class: 'small dim' }, t('ship.wait'))); return; }
    const tbl = h('table', { class: 't lines', 'data-id': 'ship-ports' }, h('tr', null, h('th', null, t('ship.th.port')), h('th', null, t('ship.th.wish')), h('th', { class: 'num' }, t('ship.th.trip')), h('th', { class: 'num' }, t('ship.th.power')), h('th', { class: 'num' }, t('ship.th.air')), h('th', { class: 'num' }, t('ship.th.more'))));
    for (const { p, trip, at, w, worth } of rows) {
      const open = sel === p.id;
      tbl.appendChild(h('tr', { class: open ? 'picked' : '', 'data-id': 'port-' + p.id, onclick: () => pick(p.id) },
        h('td', null, open ? '▾ ' : '▸ ', h('b', null, portName(p.id))), h('td', { class: good.has(p.id) ? 'good' : 'dim' }, t('svc.' + w.svc) + ' +' + Math.round(w.bonus * 100) + ' %'),
        h('td', { class: 'num' }, trip ? fmtGameDur(trip) : t('ship.here')), h('td', { class: 'num ' + (p.price > 1 ? 'warn' : '') }, priceText(p.price)), h('td', { class: 'num' }, portTemp(s, p.id).toFixed(0) + ' °C'),
        h('td', { class: 'num ' + (worth > 0 && some ? 'good' : 'dim') }, some ? signed(worth) : '–')));
      if (open) tbl.appendChild(h('tr', null, h('td', { colSpan: 6 }, h('div', { class: 'row' }, h('span', { class: 'small grow' }, t('ship.detail', { svc: t('svc.' + w.svc), t: fmtGameDur(w.until - at), n: fmtMoney(p.fee) })),
        p.id === here ? null : btn(t('ship.go', { t: fmtGameDur(trip) }), () => { sel = ''; send({ c: 'ship', a: 'sail', port: p.id }); }, { cls: 'small primary', id: 'ship-go' })))));
    }
    body.append(tbl, h('p', { class: 'small dim' }, t('ship.tableHelp')));
  }
}
