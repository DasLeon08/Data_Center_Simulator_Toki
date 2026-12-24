// The solar system in one window: the map with its moving planets on the left, the chosen place on the right – how far it is,
// when to leave, what to pack, and what an outpost there brings. The town on Mars has its own part.
import {
  COLONY, COLONY_MAX, FLIGHTS, GOOD_WINDOW, MARS, MODULES, NEEDS, PLANET, PLANETS, colonyId, colonyNeeds, colonyPop, colonyUp, cargoSlots, carried, covered, flightPrice, flightTime, inFlight, lightMin, marsPrice, marsServers, mioKm,
  missionTo, nextWindow, outpost, outposts, planetOpen, siteAt, spaceOpen, spaceStars, starsFor, suggest, windowOf, STAR_PAY, type Cmd, type ModuleId, type PlanetId, type SimEvent, type SimState,
} from '@dcs/shared';
import { btn, fmtGameDur, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { LAND_H, LAND_W, SPACE_H, SPACE_W, landing, placeAt, spaceMap, spaceNames } from '../pix/space';
import { TOWN_H, TOWN_W, townPic } from '../pix/mars';
import { calmNow } from '../pix/pal';
import { starRow } from '../puzzlebest';
import { icon } from './icons';
import type { UI } from './ui';

export const planetName = (id: string) => t('sp.n.' + id);
/** Draws into a picture of the open window as long as that window is there: the page itself only changes a few times a second. */
const running = new Map<string, number>();
export function animate(ui: UI, win: string, id: string, draw: (g: CanvasRenderingContext2D, now: number) => void) {
  let last = -1;
  // The same window opened anew has a painter of its own: the one before it stops.
  const no = (running.get(id) ?? 0) + 1;
  running.set(id, no);
  const step = () => {
    if (ui.open !== win || running.get(id) !== no) return;
    const now = performance.now() / 1000, cv = document.querySelector<HTMLCanvasElement>(`[data-id="${id}"]`);
    // Twenty pictures a second are plenty, and one is for whoever asked for calm.
    if (cv && now - last > (calmNow() ? 1 : 0.05)) { last = now; draw(cv.getContext('2d')!, now); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function openSpace(ui: UI, back?: () => void, start?: PlanetId) {
  const game = ui.game, s0 = game.session?.state;
  if (!s0) return;
  let sel: PlanetId = start ?? (s0.rooms.mars.owned ? 'mars' : PLANETS.find((p) => planetOpen(s0, p.id) && !outpost(s0, p.id))?.id ?? 'mars'), load: ModuleId[] | null = null;
  const choose = (id: PlanetId) => { if (id === sel) return; sel = id; load = null; ui.renderNow(); };
  ui.show({
    id: 'space', title: t('sp.title'), icon: 'atom', wide: true, back,
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, send = (c: Cmd) => { ses.send(c); ui.renderNow(); };
      const cv = h('canvas', { width: SPACE_W, height: SPACE_H, class: 'space-map', 'data-id': 'space-map' }) as HTMLCanvasElement;
      cv.addEventListener('click', (e) => { const b = cv.getBoundingClientRect(), id = placeAt(((e.clientX - b.left) / b.width) * SPACE_W, ((e.clientY - b.top) / b.height) * SPACE_H, game.session?.state.time ?? 0); if (id) choose(id); });
      paint(cv.getContext('2d')!, performance.now() / 1000);
      const n = outposts(s);
      body.appendChild(h('div', { class: 'space-grid' },
        h('div', { class: 'col' }, cv,
          h('div', { class: 'row chips', 'data-id': 'space-places' }, PLANETS.map((p) => h('button', { class: 'chip' + (p.id === sel ? ' on' : '') + (planetOpen(s, p.id) || outpost(s, p.id) ? '' : ' off'), 'data-id': 'sp-' + p.id, onclick: () => choose(p.id) }, planetName(p.id), outpost(s, p.id) ? ' ' + '★'.repeat(outpost(s, p.id)) : missionTo(s, p.id) ? ' ▸' : null))),
          h('p', { class: 'small dim' }, n ? t('sp.sum', { n, m: PLANETS.length, s: spaceStars(s), p: fmtMoney(STAR_PAY * spaceStars(s)) }) : t(spaceOpen(s) ? 'sp.intro' : s.rooms.mond.owned || s.sandbox ? 'sp.need' : 'sp.needMoon'))),
        h('div', { class: 'col', 'data-id': 'space-side' }, place(s, send), sel === 'mars' && (s.rooms.mars.owned || outpost(s, 'mars') || s.sandbox) ? mars(s, send) : null)));
    },
  });
  function paint(g: CanvasRenderingContext2D, now: number) { const s = game.session?.state; if (!s) return; spaceMap(g, s, sel, now); if (g.canvas.getBoundingClientRect().width > SPACE_W * 1.25) spaceNames(g, s, planetName); }
  animate(ui, 'space', 'space-map', paint);
  animate(ui, 'space', 'town-pic', (g, now) => { const s = game.session?.state; if (s) townPic(g, s, now); });

  /** The chosen place: what it is, what it brings, how to get there. */
  function place(s: SimState, send: (c: Cmd) => void): HTMLElement {
    const id = sel, def = PLANET[id], own = outpost(s, id), m = missionTo(s, id), now = s.time, w = windowOf(id, now), next = nextWindow(id, now);
    const card = h('div', { class: 'card', 'data-id': 'space-place' }, h('div', { class: 'row spread' }, h('h4', null, planetName(id)), own ? starRow(own) : null),
      load ? null : h('span', { class: 'small' }, t('sp.f.' + id)), h('span', { class: 'small good' }, t('sp.e.' + id)));
    if (!m && !load) card.append(h('div', { class: 'kv' },
      h('span', null, t('sp.dist')), h('span', null, t('sp.km', { n: fmtNum(Math.round(mioKm(id, now))) })),
      h('span', null, t('sp.light')), h('span', null, fmtGameDur(lightMin(id, now))),
      h('span', null, t('sp.flight')), h('span', null, fmtGameDur(flightTime(s, id, now))),
      h('span', null, t('sp.window')), h('span', { class: w <= GOOD_WINDOW ? 'good' : 'warn' }, w <= GOOD_WINDOW ? t('sp.windowGood') : t('sp.windowBad', { t: fmtGameDur(next - now), f: fmtGameDur(flightTime(s, id, next)) }))));
    if (m) {
      const fly = inFlight(s, m), f = fly ? Math.min(1, (now - m.at) / Math.max(1, m.eta - m.at)) : 0;
      card.append(h('div', { class: 'row spread' }, h('b', null, t(fly ? 'sp.flying' : 'sp.waiting')), h('span', { class: 'dim', 'data-id': 'space-eta' }, t(fly ? 'sp.arrives' : 'sp.starts', { t: fmtGameDur((fly ? m.eta : m.at) - now) }))),
        h('div', { class: 'meter good' }, h('i', { style: `width:${Math.round(f * 100)}%` })),
        h('span', { class: 'small dim' }, t('sp.cargo') + ': ' + cargoText(m.mods)));
      if (!fly) card.appendChild(h('div', { class: 'row right' }, btn(t('sp.cancel', { n: fmtMoney(m.paid) }), () => send({ c: 'space', a: 'stop', id: m.id }), { cls: 'small ghost', id: 'space-stop' })));
      return card;
    }
    if (!planetOpen(s, id)) { card.appendChild(h('span', { class: 'small warn' }, spaceOpen(s) ? t('sp.after', { n: def.after, m: outposts(s) }) : t('r.need_space'))); return card; }
    if (own >= 3) { card.appendChild(h('span', { class: 'small dim' }, t('sp.full'))); return card; }
    const busy = s.space.fly.length >= FLIGHTS;
    if (!load) {
      card.appendChild(h('div', { class: 'row right' }, busy ? h('span', { class: 'small warn grow' }, t('r.space_busy')) : null,
        btn([icon('shop'), t(own ? 'sp.again' : 'sp.pack')], () => { load = []; ui.renderNow(); }, { cls: 'primary', id: 'space-pack', disabled: busy })));
      return card;
    }
    pack(card, s, send, id);
    return card;
  }

  /** The hold: four needs to cover, a few places, and what goes into them. */
  function pack(card: HTMLElement, s: SimState, send: (c: Cmd) => void, id: PlanetId) {
    const mods = load!, slots = cargoSlots(s), have = carried(id, mods), need = PLANET[id].need, stars = starsFor(covered(id, mods)), now = s.time, w = windowOf(id, now), next = nextWindow(id, now), good = w <= 0.03;
    card.append(h('div', { class: 'row spread' }, h('b', null, t('sp.hold', { n: mods.length, m: slots })), starRow(stars)),
      h('div', { class: 'needs', 'data-id': 'space-needs' }, NEEDS.map((k) => h('div', { class: 'need' }, h('span', { class: 'small' }, t('sp.k.' + k)), h('div', { class: 'meter ' + (have[k] >= need[k] ? 'good' : 'warn') }, h('i', { style: `width:${Math.min(100, Math.round((have[k] / need[k]) * 100))}%` })), h('span', { class: 'small ' + (have[k] >= need[k] ? 'good' : 'dim') }, have[k] + ' / ' + need[k])))));
    card.appendChild(h('div', { class: 'row wrap right' }, btn(t('ui.back'), () => { load = null; ui.renderNow(); }, { cls: 'small ghost', id: 'space-unpack' }), btn(t('sp.suggest'), () => { load = suggest(id, slots); ui.renderNow(); }, { cls: 'small', id: 'space-suggest' })));
    for (const md of MODULES) {
      const n = mods.filter((x) => x === md.id).length, gives = md.id === 'solar' ? t('sp.gives', { n: PLANET[id].sun, k: t('sp.k.p') }) : md.id === 'tank' ? t('sp.tank') : md.id === 'bot' ? t('sp.bot') : t('sp.gives', { n: 2, k: t('sp.k.' + NEEDS.find((k) => md.gives[k])!) });
      card.appendChild(h('div', { class: 'row mod', 'data-id': 'mod-' + md.id }, h('span', { class: 'grow' }, h('b', { class: 'small' }, t('sp.m.' + md.id)), h('span', { class: 'small dim' }, ' ' + gives + ' · ' + t('sp.k1000', { n: md.price / 1000 }))),
        h('span', { class: 'qty' }, btn('−', () => { mods.splice(mods.lastIndexOf(md.id), 1); ui.renderNow(); }, { cls: 'small', disabled: !n, id: 'mod-less-' + md.id }), h('b', null, n), btn('+', () => { mods.push(md.id); ui.renderNow(); }, { cls: 'small', disabled: mods.length >= slots, id: 'mod-more-' + md.id }))));
    }
    const cost = flightPrice(id, now, mods), later = flightPrice(id, next, mods);
    card.append(h('span', { class: 'small dim' }, t('sp.risk')),
      h('div', { class: 'col' },
        btn([icon('play'), t('sp.go', { n: fmtMoney(cost), t: fmtGameDur(flightTime(s, id, now, mods)) })], () => { load = null; send({ c: 'space', a: 'go', to: id, mods }); }, { cls: 'primary', id: 'space-go', disabled: !stars || cost > s.money }),
        good ? null : btn([icon('time'), t('sp.wait', { n: fmtMoney(later), w: fmtGameDur(next - now), t: fmtGameDur(flightTime(s, id, next, mods)) })], () => { load = null; send({ c: 'space', a: 'go', to: id, mods, wait: true }); }, { id: 'space-wait', disabled: !stars || later > s.money })),
      !stars ? h('span', { class: 'small warn' }, t('r.space_weak')) : cost > s.money ? h('span', { class: 'small warn' }, t('r.no_money')) : h('span', { class: 'small dim' }, ''));
  }

  /** The town on Mars: what it asks for, and how it grows. */
  function mars(s: SimState, send: (c: Cmd) => void): HTMLElement {
    const m = s.mars, own = s.rooms.mars.owned, price = marsPrice(s), cv = h('canvas', { width: TOWN_W, height: TOWN_H, class: 'moon-pic', 'data-id': 'town-pic' }) as HTMLCanvasElement;
    townPic(cv.getContext('2d')!, s, performance.now() / 1000);
    const card = h('div', { class: 'card', 'data-id': 'mars-card' }, h('h4', null, t('site.mars')), cv);
    if (!own) {
      card.append(h('span', { class: 'small' }, t('ms.intro')), h('ul', { class: 'small' }, ['town', 'lag', 'power'].map((k) => h('li', null, t('ms.rule.' + k)))),
        h('div', { class: 'row right' }, btn(t('mg.buyRoom', { n: fmtMoney(price) }), () => send({ c: 'buyRoom', room: MARS as never }), { cls: 'primary', disabled: price > s.money, id: 'mars-buy' })));
      return card;
    }
    const need = colonyNeeds(s), up = colonyUp(s), last = m.lvl >= COLONY_MAX, lv = COLONY[Math.max(1, m.lvl)];
    card.append(h('div', { class: 'row spread' }, h('b', null, t('ms.pop', { n: fmtNum(colonyPop(s)) })), h('span', { class: 'dim' }, t('ms.lvl', { n: Math.max(1, m.lvl), m: COLONY_MAX }))));
    if (!s.power.mars.grid) card.appendChild(h('span', { class: 'bad small' }, t('ms.storm')));
    if (!last) card.append(h('div', { class: 'meter ' + (up === need.length ? 'good' : 'warn') }, h('i', { style: `width:${Math.round((m.prog / Math.max(1, lv.time)) * 100)}%` })),
      h('span', { class: 'small ' + (up === need.length ? 'dim' : 'warn') }, up === need.length ? t('ms.grows', { t: fmtGameDur(lv.time - m.prog), n: fmtNum(COLONY[m.lvl + 1].pop) }) : t('ms.waits', { n: need.length - up })));
    else card.append(h('span', { class: 'small good' }, t('ms.done')));
    card.appendChild(h('div', { class: 'list', 'data-id': 'mars-needs' }, need.map((n) => { const c = s.contracts[colonyId(n.id)]; return h('div', { class: 'row spread small' }, h('span', { class: c?.up ? 'good' : 'warn' }, (c?.up ? '✓ ' : '! ') + n.name), h('span', { class: 'dim' }, t('svc.' + n.req.svc) + ' · ' + t('ms.pay', { n: fmtMoney(c?.pay ?? n.pay) }))); })));
    const there = siteAt(game.player.x, game.player.z) === MARS;
    card.append(h('span', { class: 'small dim' }, t('tv.servers', { n: marsServers(s).filter((v) => v.pw === 'on').length, m: marsServers(s).length })), h('div', { class: 'row right wrap' },
      up < need.length ? btn(t('ms.assign'), () => ui.openMgmt('jobs'), { cls: 'small', id: 'mars-jobs' }) : null, there ? null : btn([icon('door'), t('ms.go')], () => { ui.close(); game.travel(MARS, true); }, { cls: 'small primary', id: 'mars-go' })));
    return card;
  }
}

const cargoText = (mods: ModuleId[]) => MODULES.map((m) => ({ m: m.id, n: mods.filter((x) => x === m.id).length })).filter((x) => x.n).map((x) => (x.n > 1 ? x.n + '× ' : '') + t('sp.m.' + x.m)).join(', ');

/** An expedition has arrived: the picture of the place, its stars, what happened on the way, and what it brings now. */
export function openSpaceEnd(ui: UI, ev: Extract<SimEvent, { e: 'space' }>, after?: () => void) {
  const color = ui.game.session?.state.company?.color ?? 0, draw = (g: CanvasRenderingContext2D, now: number) => landing(g, ev.to, Math.max(ev.stars, ev.was), color, ui.game.session?.state.time ?? 0, now);
  ui.show({
    id: 'space-end', title: t('sp.arrived', { p: planetName(ev.to) }), icon: 'atom', onClose: after,
    render: (body) => {
      const cv = h('canvas', { width: LAND_W, height: LAND_H, class: 'moon-pic', 'data-id': 'land-pic' }) as HTMLCanvasElement;
      draw(cv.getContext('2d')!, performance.now() / 1000);
      body.append(cv, h('div', { class: 'pz-stars', 'data-id': 'space-stars' }, starRow(ev.stars)), h('p', null, t('sp.a.' + ev.to)));
      if (ev.broke) body.appendChild(h('p', { class: 'small ' + (ev.saved ? 'good' : 'warn'), 'data-id': 'space-broke' }, t(ev.saved ? 'sp.saved' : 'sp.broke', { m: t('sp.m.' + ev.broke) })));
      body.appendChild(h('p', { class: 'small ' + (ev.stars > ev.was ? 'good' : 'dim') }, ev.stars > ev.was ? t('sp.e.' + ev.to) : t('sp.noBetter', { n: ev.was })));
      if (ev.prize) body.appendChild(h('p', { class: 'good' }, t('sp.prize', { n: fmtMoney(ev.prize) })));
      if (ev.stars < 3 && ev.was < 3) body.appendChild(h('p', { class: 'small dim' }, t('sp.better')));
      body.appendChild(h('div', { class: 'row right wrap' }, btn(t('sp.title'), () => openSpace(ui, undefined, ev.to), { id: 'space-more' }), btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'space-ok' })));
    },
  });
  animate(ui, 'space-end', 'land-pic', draw);
}
