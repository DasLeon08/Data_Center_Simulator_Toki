// The moon base in one window: its picture, the build-up plan, power through the night, the shield, and the rocket with
// supplies. Everything about the moon is here, so the other pages stay as they are.
import { spaceOpen, BATTERY_LEVELS, C, COOL_LEVELS, ROOM, moonCool, CARGO, CARGO_KINDS, MOON, MOON_STEPS, PARTS, PART_LIST, REACTOR_LEVELS, SHIELD_PRICE, SOLAR_LEVELS, moonCustomers, moonDay, moonLeft, moonOpen, moonProgress, moonServers, moonSun, moonSupply, nightNeed, reactorW, sitePrice, type Cmd, type SimState } from '@dcs/shared';
import { btn, fmtDur, fmtGameDur, fmtMoney, fmtWatts, h } from '../dom';
import { t } from '../i18n';
import { BANNER_H, BANNER_W, moonBanner } from '../pix/moon';
import { upgradeButton } from './device';
import { partInfo, partName } from './parts';
import type { UI } from './ui';

export function openMoon(ui: UI, back?: () => void) {
  const game = ui.game;
  // What is to go onto the next rocket.
  const load: Record<string, number> = {};
  let storeOpen = false;
  ui.show({
    id: 'moon', title: t('site.mond'), icon: 'flag', wide: true, back,
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, send = (c: Cmd) => { ses.send(c); ui.renderNow(); };
      const cv = h('canvas', { width: BANNER_W, height: BANNER_H, class: 'moon-pic', 'data-id': 'moon-pic' }) as HTMLCanvasElement;
      moonBanner(cv.getContext('2d')!, s, performance.now() / 1000);
      body.appendChild(cv);
      if (!s.rooms.mond.owned) { offer(body, s, send); return; }
      const day = moonDay(s.time), left = moonLeft(s.time);
      body.appendChild(h('p', { class: 'row spread' }, h('b', null, t(day ? 'mo.day' : 'mo.night', { t: fmtGameDur(left) })),
        h('span', { class: 'small dim' }, t('mo.stat', { n: moonServers(s).filter((v) => v.pw === 'on').length, c: moonCustomers(s) }))));
      if (s.moon.flare) body.appendChild(h('p', { class: s.moon.shield ? 'warn' : 'bad' }, t(s.moon.shield ? 'mo.flare2' : 'mo.flare')));
      plan(body, s);
      power(body, s, send);
      cooling(body, s, send);
      shield(body, s, send);
      cargo(body, s, send);
      body.appendChild(h('div', { class: 'card', 'data-id': 'moon-space' }, h('div', { class: 'row spread' }, h('h4', null, t('sp.title')), btn(t('acc.open'), () => ui.openSpace(() => openMoon(ui, back)), { cls: 'small' + (spaceOpen(s) ? ' primary' : ''), id: 'moon-to-space' })), h('span', { class: 'small dim' }, t(spaceOpen(s) ? 'sp.fromMoon' : 'sp.need'))));
    },
  });

  function offer(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const ok = moonOpen(s), price = 1_500_000;
    body.append(h('p', null, t('mo.intro')), h('ul', { class: 'small' }, ['power', 'cool', 'cust', 'cargo'].map((k) => h('li', null, t('mo.rule.' + k)))),
      h('div', { class: 'row right' }, ok ? null : h('span', { class: 'small warn grow' }, t('r.need_moon')),
        btn(t('mg.buyRoom', { n: fmtMoney(price) }), () => send({ c: 'buyRoom', room: MOON as never }), { cls: 'primary', disabled: !ok || price > s.money, id: 'moon-buy' })));
  }

  /** The build-up plan: the running step with its reward; finished ones only as lit squares. */
  function plan(body: HTMLElement, s: SimState) {
    const step = MOON_STEPS[s.moon.step], at = moonProgress(s);
    body.appendChild(h('div', { class: 'card' + (step ? ' sel' : ' done'), 'data-id': 'moon-plan' },
      h('div', { class: 'row spread' }, h('h4', null, t('mo.plan')), h('div', { class: 'pips' }, MOON_STEPS.map((_, i) => h('i', { class: i < s.moon.step ? 'on' : i === s.moon.step ? 'busy' : '' })))),
      step ? [h('b', null, t('mo.step.' + step.id)), h('span', { class: 'small dim' }, t('mo.stepd.' + step.id)),
        h('div', { class: 'bar acc', style: 'height:.4rem' }, h('i', { style: `width:${Math.round((at.cur / at.max) * 100)}%` })),
        h('span', { class: 'small' }, at.cur + ' / ' + at.max + (s.sandbox ? '' : ' · ' + t('car.rewardL') + ' ' + fmtMoney(step.reward)))]
        : h('span', { class: 'good' }, t('mo.planDone'))));
  }

  function buyRow(s: SimState, label: string, sub: string, price: number, id: string, run: () => void, block = '') {
    const why = block || (price > s.money ? t('r.no_money') : '');
    return h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, label), h('div', { class: 'small ' + (why ? 'warn' : 'dim') }, why || sub)),
      btn(t('mg.buyRoom', { n: fmtMoney(price) }), run, { cls: 'small primary', disabled: !!why, id }));
  }

  function power(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const p = s.power.mond, m = s.moon, have = moonSupply(s), bat = BATTERY_LEVELS[p.battery], need = nightNeed(s, p.load), day = moonDay(s.time);
    const naps = moonServers(s).filter((v) => v.nap).length;
    // By day: will the full battery last the night? By night: does what is left last until sunrise?
    const rest = day ? need : (Math.max(0, p.load - reactorW(s)) * moonLeft(s.time)) / 60000, has = day ? bat.kwh : p.bat, fine = rest <= has + 0.5;
    const card = h('div', { class: 'card', 'data-id': 'moon-power' }, h('h4', null, t('mo.power')),
      h('div', { class: 'kv' },
        h('span', null, t('mo.use')), h('span', { class: p.load > have && day ? 'warn' : '' }, fmtWatts(p.load)),
        h('span', null, t('mo.solar')), h('span', null, SOLAR_LEVELS[p.solar].kw ? fmtWatts(moonSun(s)) + (day ? '' : ' · ' + t('mo.dark')) : t('en.none')),
        h('span', null, t('mo.reactor')), h('span', null, fmtWatts(reactorW(s))),
        h('span', null, t('en.battery')), h('span', null, bat.kwh ? bat.kwh + ' kWh · ' + Math.round((p.bat / bat.kwh) * 100) + ' %' : t('en.none')),
        h('span', null, t('mo.nightL')), h('span', { class: fine ? 'good' : 'warn' }, fine ? t('mo.nightOk') : t('mo.nightLow', { n: Math.ceil(rest), b: Math.floor(has) }))),
      naps ? h('p', { class: 'small warn' }, t('mo.naps', { n: naps })) : null,
      h('p', { class: 'small dim' }, t('mo.powerHelp')));
    const en = s.research.done.includes('energy') ? '' : t('r.need_research');
    const sn = SOLAR_LEVELS[p.solar + 1], bn = BATTERY_LEVELS[p.battery + 1], rn = REACTOR_LEVELS[m.reactor + 1];
    if (sn) card.appendChild(buyRow(s, t('mo.solarNext', { n: sn.kw }), t('mo.solarSub'), sitePrice(MOON, sn.price), 'moon-solar', () => send({ c: 'energy', what: 'solar', site: MOON }), en));
    if (bn) card.appendChild(buyRow(s, t('en.batteryNext', { n: bn.kwh, k: bn.kw }), t('mo.batterySub'), sitePrice(MOON, bn.price), 'moon-battery', () => send({ c: 'energy', what: 'battery', site: MOON }), en));
    if (rn) card.appendChild(buyRow(s, t('mo.reactorNext', { n: rn.kw }), t('mo.reactorSub'), rn.price, 'moon-reactor', () => send({ c: 'moon', what: 'reactor' })));
    body.appendChild(card);
  }

  /** The radiators: how much heat they have to get rid of, and how much they can right now. */
  function cooling(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const r = s.rooms.mond, factor = s.research.done.includes('contain') ? 1.3 : 1, cap = COOL_LEVELS[r.cool].cap * factor * moonCool(s.time), next = COOL_LEVELS[r.cool + 1];
    body.appendChild(h('div', { class: 'card', 'data-id': 'moon-cool' }, h('h4', null, t('mo.cool')),
      h('div', { class: 'kv' }, h('span', null, t('dev.heat')), h('span', { class: r.heat > cap ? 'bad' : '' }, fmtWatts(r.heat) + ' / ' + fmtWatts(cap)),
        h('span', null, t('hud.temp')), h('span', { class: r.temp >= C.T_THROTTLE ? 'bad' : r.temp >= 30 ? 'warn' : 'good' }, r.temp.toFixed(1) + ' °C')),
      r.coolBad === 2 ? h('div', { class: 'row' }, h('span', { class: 'bad grow' }, t('mo.coolBad')), btn(t('a.repair', { n: fmtMoney(C.REPAIR_COST) }), () => send({ c: 'repair', room: MOON as never }), { cls: 'small danger', id: 'moon-repair' }))
        : r.coolBad === 3 ? h('span', { class: 'warn small' }, t('al.coolRepair', { room: t('room.mond'), t: fmtDur(r.fix) })) : h('p', { class: 'small dim' }, t('mo.coolHelp')),
      next && r.cool < ROOM.mond.maxCool ? upgradeButton(s, send, 'cool', MOON, r.cool + 1, sitePrice(MOON, next.price), t('mo.coolNext', { w: fmtWatts(next.cap * factor * 0.8), n: fmtWatts(next.cap * factor * 1.15) })) : null));
  }

  function shield(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    body.appendChild(h('div', { class: 'card' + (s.moon.shield ? ' done' : ''), 'data-id': 'moon-shield' }, h('h4', null, t('mo.shield')),
      s.moon.shield ? h('span', { class: 'good small' }, t('mo.shieldOn') + (s.moon.hits ? ' ' + t('mo.hits', { n: s.moon.hits }) : ''))
        : buyRow(s, t('mo.shieldBuy'), t('mo.shieldSub'), SHIELD_PRICE, 'moon-shield-buy', () => send({ c: 'moon', what: 'shield' }))));
  }

  function cargo(body: HTMLElement, s: SimState, send: (c: Cmd) => void) {
    const m = s.moon, card = h('div', { class: 'card', 'data-id': 'moon-cargo' }, h('h4', null, t('mo.cargo')), h('p', { class: 'small dim' }, t('mo.cargoHelp', { m: CARGO.max })));
    const have = Object.entries(m.stock).filter(([, n]) => n > 0);
    card.appendChild(h('div', { class: 'small' }, h('b', null, t('mo.stock') + ' '), have.length ? have.map(([id, n]) => partName(id) + ' ×' + n).join(', ') : t('mo.stockNone')));
    card.appendChild(h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('mo.auto')), h('div', { class: 'small dim' }, t('mo.autoSub', { n: fmtMoney(CARGO.price) }))),
      btn(m.auto ? t('ui.on') : t('ui.off'), () => send({ c: 'moon', what: 'auto', on: !m.auto }), { cls: m.auto ? 'on' : '', id: 'moon-auto' })));
    if (m.ship) {
      const f = Math.max(0, Math.min(1, (s.time - m.ship.at) / (m.ship.eta - m.ship.at)));
      card.append(h('b', null, t('mo.flying', { n: Object.values(m.ship.parts).reduce((a, b) => a + b, 0), t: fmtGameDur(Math.max(1, m.ship.eta - s.time)) })),
        h('div', { class: 'bar acc', style: 'height:.4rem' }, h('i', { style: `width:${Math.round(f * 100)}%` })));
      body.appendChild(card);
      return;
    }
    // The parts of the store on the earth that make sense up there, chosen one by one.
    const parts = PART_LIST.filter((p) => (CARGO_KINDS as readonly string[]).includes(p.kind) && (s.inv[p.id] ?? 0) > 0);
    for (const id of Object.keys(load)) { load[id] = Math.min(load[id], s.inv[id] ?? 0); if (load[id] <= 0 || !PARTS[id]) delete load[id]; }
    const total = Object.values(load).reduce((a, b) => a + b, 0);
    if (!storeOpen) card.appendChild(h('div', { class: 'row right' }, btn(t('mo.loadOpen'), () => { storeOpen = true; ui.renderNow(); }, { cls: 'small', id: 'moon-load' })));
    else {
      if (!parts.length) card.appendChild(h('p', { class: 'small dim' }, t('mo.storeEmpty')));
      for (const p of parts) card.appendChild(h('div', { class: 'item' },
        h('div', { class: 'grow' }, h('b', null, partName(p.id)), h('span', { class: 'small dim' }, t('mo.inStore', { n: s.inv[p.id] }) + ' · ' + partInfo(p))),
        btn('−', () => { load[p.id] = Math.max(0, (load[p.id] ?? 0) - 1); ui.renderNow(); }, { cls: 'small', disabled: !load[p.id], id: 'less-' + p.id }),
        h('b', null, String(load[p.id] ?? 0)),
        btn('+', () => { load[p.id] = (load[p.id] ?? 0) + 1; ui.renderNow(); }, { cls: 'small', disabled: total >= CARGO.max || (load[p.id] ?? 0) >= (s.inv[p.id] ?? 0), id: 'more-' + p.id })));
      const go = (express: boolean) => { const parts2 = { ...load }; for (const id of Object.keys(load)) delete load[id]; send({ c: 'moonShip', parts: parts2, express }); };
      card.appendChild(h('div', { class: 'row right' }, h('span', { class: 'small grow' }, t('mo.loaded', { n: total, m: CARGO.max })),
        btn(t('mo.launch', { n: fmtMoney(CARGO.price), t: fmtGameDur(CARGO.time) }), () => go(false), { cls: 'small primary', disabled: !total || CARGO.price > s.money, id: 'moon-launch' }),
        btn(t('mo.express', { n: fmtMoney(CARGO.fast), t: fmtGameDur(CARGO.fastTime) }), () => go(true), { cls: 'small', disabled: !total || CARGO.fast > s.money, id: 'moon-express' })));
    }
    body.appendChild(card);
  }
}
