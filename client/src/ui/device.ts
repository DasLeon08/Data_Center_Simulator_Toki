// Detail panels of the infrastructure: switch, PDU, uplink router, cooling unit and UPS.
import { upsLoad, upsShare, SHIP, atSea, seaLink, MOON, moonCool, moonLink, rackSite, sitePrice, C, COOL_LEVELS, FIBER2, FIBER_LEVELS, LIQUID_LEVELS, PDU_LEVELS, REMOTE, ROOM, SITE_IDS, fiberDev, UPLINK_LEVELS, UPS_LEVELS, fiberMbps, partOf, stageOf, upsRuntime, type Cable, type Cmd, type SimState, type SiteId, siteKind } from '@dcs/shared';
import { rackLabel } from '../actions';
import { btn, fmtDur, fmtMbps, fmtMoney, fmtWatts, h } from '../dom';
import { t } from '../i18n';
import { devName, portSpeed } from './parts';
import { icon } from './icons';
import type { UI } from './ui';

/** `id` is the switch, the rack of a PDU, the room of a cooling unit or the site of a UPS. */
export type DeviceRef = { k: 'switch' | 'pdu' | 'router' | 'fiber' | 'cooler' | 'ups'; id: string };

const meter = (v: number, max: number) => {
  const p = max > 0 ? Math.min(1, v / max) : 0;
  return h('div', { class: 'meter ' + (p > 0.95 ? 'bad' : p > 0.8 ? 'warn' : 'good') }, h('i', { style: `width:${Math.round(p * 100)}%` }));
};

/** The reason an upgrade is not possible right now, or null. */
type Upgrade = 'cool' | 'ups' | 'uplink' | 'pdu' | 'fiber' | 'fiber2' | 'liquid' | 'cluster';
function upgradeBlock(s: SimState, what: Upgrade, next: number, price: number): string | null {
  const cap = stageOf(s);
  if (what === 'ups' && s.watch) return t('sw.upsHow');
  if (what === 'cool' && next > cap.cool) return t('r.need_stage');
  if (what === 'ups' && next > cap.ups) return t('r.need_stage');
  if (what === 'uplink' && next > cap.uplink) return t('r.need_stage');
  if (what === 'cool' && next >= 3 && !s.research.done.includes('cool2')) return t('r.need_research');
  if (what === 'ups' && next >= 3 && !s.research.done.includes('ups2')) return t('r.need_research');
  if (what === 'pdu' && !s.research.done.includes(PDU_LEVELS[next]?.research ?? 'pdu2')) return t('r.need_research');
  if (what === 'liquid' && !s.research.done.includes(LIQUID_LEVELS[next]?.research ?? 'liquid')) return t('r.need_research');
  if (what === 'cluster' && !s.research.done.includes('cluster')) return t('r.need_research');
  if (price > s.money) return t('r.no_money');
  return null;
}

export function upgradeButton(s: SimState, send: (c: Cmd) => void, what: Upgrade, target: string | undefined, next: number, price: number, label: string): HTMLElement {
  const why = upgradeBlock(s, what, next, price);
  return h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, label), why ? h('div', { class: 'small warn' }, why) : null),
    btn(t('dev.upgrade', { n: fmtMoney(price) }), () => send({ c: 'upgrade', what, target }), { cls: 'primary', disabled: !!why, id: 'up-' + what }));
}

export function openDevice(ui: UI, d: DeviceRef) {
  const game = ui.game;
  const s0 = game.session?.state;
  if (!s0) return;
  const title = d.k === 'switch' ? 'Switch' : d.k === 'pdu' ? t('o.pdu') + ' · ' + t('o.rack', { n: rackLabel(d.id) }) : d.k === 'router' ? t('o.router') : d.k === 'fiber' ? t(d.id === MOON ? 'o.laser' : 'o.fiber') : d.k === 'cooler' ? t(ROOM[d.id]?.moon ? 'o.radiator' : 'o.cooler') + ' · ' + t('room.' + d.id) : t('o.ups') + (REMOTE.some((r) => s0.rooms[r]?.owned) ? ' · ' + t('site.' + (d.id || 'hq')) : '');
  ui.show({
    id: 'device', title, icon: d.k === 'switch' || d.k === 'router' || d.k === 'fiber' ? 'net' : d.k === 'cooler' ? 'temp' : 'power',
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state;
      const send = (c: Cmd) => { ses.send(c); ui.renderNow(); };
      const cablesAt = (dev: string, k: 'pwr' | 'net') => Object.values(s.cables).filter((c) => c.k === k && c.b && (c.a.d === dev || c.b.d === dev));
      const other = (c: Cable, dev: string) => (c.a.d === dev ? c.b!.d : c.a.d);
      const portOf = (c: Cable, dev: string) => (c.a.d === dev ? c.a.p : c.b!.p);
      const portList = (dev: string, k: 'pwr' | 'net', n: number, info: (o: string) => string, lit: (o: string) => boolean) => {
        const el = h('div', { class: 'ports' });
        const cs = cablesAt(dev, k);
        for (let i = 0; i < n; i++) {
          const c = cs.find((x) => portOf(x, dev) === i);
          const o = c ? other(c, dev) : '';
          el.appendChild(h('div', { class: 'port' }, h('span', { class: 'led' + (c && lit(o) ? ' on' : c ? ' warn' : '') }), h('span', { class: 'dim' }, String(i + 1)),
            h('span', { class: 'grow' }, c ? devName(s, o) : '–', c ? h('div', { class: 'small dim' }, info(o)) : null),
            c ? btn(icon('x'), () => send({ c: 'unplug', cable: c.id }), { cls: 'small ghost', title: t('dev.unplug') }) : null));
        }
        return el;
      };

      if (d.k === 'switch') {
        const sw = s.switches[d.id];
        if (!sw) { ui.close(); return; }
        const m = partOf(sw.model, 'switch')!;
        body.append(
          h('div', { class: 'row' }, h('b', null, m.name), h('span', { class: 'tag ' + (sw.hasPw ? 'good' : 'bad') }, sw.hasPw ? t('dev.powered') : t('o.noPower')), h('span', { class: 'tag ' + (sw.up ? 'good' : 'warn') }, sw.up ? t('o.linkUp') : t('o.noUplink'))),
          h('p', { class: 'dim small' }, t('dev.switchHelp')),
          portList(sw.id, 'net', m.ports, (o) => fmtMbps(Math.min(m.mbps, portSpeed(s, o))), (o) => sw.hasPw && (o === 'router' || !!s.switches[o]?.hasPw || s.servers[o]?.pw === 'on')),
        );
      } else if (d.k === 'pdu') {
        const rack = s.racks[d.id];
        if (!rack) { ui.close(); return; }
        const lvl = PDU_LEVELS[rack.pdu];
        body.append(
          h('div', { class: 'row' }, h('span', { class: 'grow' }, meter(rack.load, lvl.cap)), h('b', { class: rack.load > lvl.cap ? 'bad' : '' }, Math.round(rack.load) + ' / ' + lvl.cap + ' W')),
          rack.trip ? h('div', { class: 'row', style: 'margin:.5rem 0' }, h('span', { class: 'bad grow' }, t('dev.tripped')), btn(t('a.breaker'), () => send({ c: 'breaker', rack: rack.id }), { cls: 'danger', id: 'breaker' }))
            : rack.ov > 0 ? h('p', { class: 'bad' }, t('al.over', { r: rackLabel(rack.id), t: fmtDur(C.PDU_TRIP_AFTER - rack.ov) })) : h('p', { class: 'dim small' }, t('dev.pduHelp')),
          portList('pdu:' + rack.id, 'pwr', lvl.outlets, (o) => (s.servers[o] ? Math.round(s.servers[o].draw) + ' W' : (partOf(s.switches[o]?.model, 'switch')?.watts ?? 0) + ' W'), (o) => !rack.trip && (s.servers[o]?.hasPw || !!s.switches[o]?.hasPw)),
        );
        const next = PDU_LEVELS[rack.pdu + 1];
        if (next) body.append(h('div', { class: 'gap' }), upgradeButton(s, send, 'pdu', rack.id, rack.pdu + 1, sitePrice(rackSite(rack.id), next.price), t('dev.pduNext', { o: next.outlets, w: next.cap })));
        // Direct liquid cooling: the rack's heat goes into a water loop instead of the room.
        const liq = LIQUID_LEVELS[rack.liq ?? 0], liqN = LIQUID_LEVELS[(rack.liq ?? 0) + 1];
        body.append(h('h3', null, t('dev.liquid')),
          h('p', { class: 'dim small' }, liq.cap ? t('dev.liquidOn', { w: fmtWatts(liq.cap), n: fmtWatts(Math.min(liq.cap, rack.load)) }) : t('dev.liquidHelp')));
        if (liqN) body.append(upgradeButton(s, send, 'liquid', rack.id, (rack.liq ?? 0) + 1, sitePrice(rackSite(rack.id), liqN.price), t('dev.liquidNext', { w: fmtWatts(liqN.cap) })));
        // The GPU bridge: training servers in this rack work together faster.
        if (s.research.done.includes('cluster') || rack.cluster) {
          const mates = Object.values(s.servers).filter((v) => v.svc === 'train' && v.pw === 'on' && v.loc.t === 'rack' && v.loc.rack === rack.id).length;
          body.append(h('h3', null, t('dev.cluster')), h('p', { class: 'dim small' }, rack.cluster ? t(mates > 1 ? 'dev.clusterOn' : 'dev.clusterIdle', { p: Math.round((C.CLUSTER_BOOST - 1) * 100), n: mates }) : t('dev.clusterHelp', { p: Math.round((C.CLUSTER_BOOST - 1) * 100) })));
          if (!rack.cluster) body.append(upgradeButton(s, send, 'cluster', rack.id, 1, C.CLUSTER_PRICE, t('dev.clusterBuy')));
        }
      } else if (d.k === 'router') {
        const lvl = UPLINK_LEVELS[s.infra.uplink];
        body.append(
          h('div', { class: 'row' }, h('span', null, t('dev.bandwidth')), h('span', { class: 'grow' }, meter(s.infra.wan, lvl.mbps)), h('b', { class: s.infra.wan > lvl.mbps ? 'bad' : '' }, fmtMbps(s.infra.wan) + ' / ' + fmtMbps(lvl.mbps))),
          s.infra.wan > lvl.mbps ? h('p', { class: 'bad' }, t('dev.wanOver')) : h('p', { class: 'dim small' }, t('dev.routerHelp')),
          portList('router', 'net', lvl.ports, (o) => fmtMbps(Math.min(lvl.mbps, portSpeed(s, o))), (o) => !!s.switches[o]?.hasPw || s.servers[o]?.pw === 'on'),
          h('div', { class: 'gap' }),
        );
        const next = UPLINK_LEVELS[s.infra.uplink + 1];
        if (next) body.append(upgradeButton(s, send, 'uplink', undefined, s.infra.uplink + 1, next.price, t('dev.uplinkNext', { s: fmtMbps(next.mbps), p: next.ports, f: fmtMoney(next.fee) })));
        body.append(h('h3', null, t('dev.ddos')), ddosBox(s, send));
      } else if (d.k === 'cooler') {
        const room = s.rooms[d.id];
        const def = ROOM[d.id];
        if (!room || !def) { ui.close(); return; }
        const lvl = COOL_LEVELS[room.cool];
        const cap = lvl.cap * (s.research.done.includes('contain') ? 1.3 : 1) * (def.moon ? moonCool(s.time) : 1);
        body.append(
          h('div', { class: 'row' }, h('span', null, t('dev.heat')), h('span', { class: 'grow' }, meter(room.heat, cap)), h('b', null, fmtWatts(room.heat) + ' / ' + fmtWatts(cap))),
          h('div', { class: 'kv', style: 'margin:.5rem 0' },
            h('span', null, t('hud.temp')), h('span', { class: room.temp >= C.T_THROTTLE ? 'bad' : room.temp >= 30 ? 'warn' : 'good' }, room.temp.toFixed(1) + ' °C'),
            h('span', null, t('dev.level')), h('span', null, room.cool + ' / ' + def.maxCool),
            h('span', null, t('dev.limits')), h('span', null, t('dev.limitsV', { a: C.T_THROTTLE, b: C.T_SHUTDOWN })),
          ),
          room.coolBad === 1 ? h('div', { class: 'row' }, h('span', { class: 'warn grow' }, t('dev.coolWarn')), btn(t('a.service', { n: fmtMoney(C.REPAIR_COST) }), () => send({ c: 'repair', room: room.id }), { cls: 'primary', id: 'repair' }))
            : room.coolBad === 2 ? h('div', { class: 'row' }, h('span', { class: 'bad grow' }, t('dev.coolFail')), btn(t('a.repair', { n: fmtMoney(C.REPAIR_COST) }), () => send({ c: 'repair', room: room.id }), { cls: 'danger', id: 'repair' }))
              : room.coolBad === 3 ? h('p', { class: 'warn' }, t('al.coolRepair', { room: t('room.' + room.id), t: fmtDur(room.fix) })) : h('p', { class: 'dim small' }, t(def.moon ? 'dev.radHelp' : 'dev.coolHelp')),
        );
        const next = COOL_LEVELS[room.cool + 1];
        if (next && room.cool < def.maxCool) body.append(h('div', { class: 'gap' }), upgradeButton(s, send, 'cool', room.id, room.cool + 1, sitePrice(def.site, next.price), t('dev.coolNext', { w: fmtWatts(next.cap) })));
      } else if (d.k === 'fiber') {
        // The end of a remote site's line: the second site's can be cut and has a second route, the others not.
        const site: SiteId = (REMOTE as string[]).includes(d.id) ? (d.id as SiteId) : 'dc2', two = site === 'dc2';
        const lvl = FIBER_LEVELS[s.infra.fiber], f = s.infra, now = site === MOON ? moonLink(s) : two ? fiberMbps(s) : (lvl?.mbps ?? 0) * (siteKind(site) === 'island' ? C.ISLAND_FIBER : site === SHIP ? seaLink(s) : 1), use = two ? f.fiberUse : f.uses?.[site] ?? 0;
        body.append(
          h('div', { class: 'row' }, h('span', null, t('dev.bandwidth')), h('span', { class: 'grow' }, meter(use, now)), h('b', { class: use > now ? 'bad' : '' }, fmtMbps(use) + ' / ' + fmtMbps(now))),
          two && f.fiberCut ? h('p', { class: 'bad' }, t(f.fiber2 ? 'dev.fiberCut2' : 'dev.fiberCut')) : site === SHIP && atSea(s) ? h('p', { class: 'warn small' }, t('ship.link', { l: Math.round(seaLink(s) * 100) })) : h('p', { class: 'dim small' }, t(site === MOON ? 'dev.laserHelp' : 'dev.fiberHelp')),
          portList(fiberDev(site), 'net', lvl?.ports ?? 0, (o) => fmtMbps(Math.min(now, portSpeed(s, o))), (o) => !two || !f.fiberCut || f.fiber2 ? !!s.switches[o]?.hasPw || s.servers[o]?.pw === 'on' : false),
          h('div', { class: 'gap' }),
        );
        const next = FIBER_LEVELS[f.fiber + 1];
        if (next) body.append(upgradeButton(s, send, 'fiber', undefined, f.fiber + 1, next.price, t('dev.fiberNext', { s: fmtMbps(next.mbps), p: next.ports, f: fmtMoney(next.fee) })));
        if (two && !f.fiber2) body.append(upgradeButton(s, send, 'fiber2', undefined, 1, FIBER2.price, t('dev.fiber2', { f: fmtMoney(FIBER2.fee) })));
        else if (two) body.append(h('p', { class: 'good small' }, t('dev.fiber2Have')));
      } else {
        const site: SiteId = (SITE_IDS as string[]).includes(d.id) ? (d.id as SiteId) : 'hq', pw = s.power[site], load = upsLoad(pw);
        const lvl = UPS_LEVELS[pw.ups];
        if (pw.ups === 0) body.append(h('p', null, t('dev.noUps')));
        else body.append(
          h('div', { class: 'row' }, h('span', null, t('dev.upsLoad')), h('span', { class: 'grow' }, meter(load, lvl.cap)), h('b', { class: load > lvl.cap ? 'bad' : '' }, fmtWatts(load) + ' / ' + fmtWatts(lvl.cap))),
          h('div', { class: 'row', style: 'margin-top:.4rem' }, h('span', null, t('dev.battery')), h('span', { class: 'grow' }, h('div', { class: 'meter good' }, h('i', { style: `width:${Math.round(upsShare(s, site) * 100)}%` }))), h('b', null, Math.round(upsShare(s, site) * 100) + ' %')),
          h('div', { class: 'kv', style: 'margin:.5rem 0' },
            h('span', null, t('dev.runtime')), h('span', null, load > 0 ? fmtDur(upsRuntime(s, site)) : '∞'),
            h('span', null, t('dev.grid')), h('span', { class: pw.grid ? 'good' : 'bad' }, pw.grid ? t('dev.gridOk') : t('dev.gridDown')),
          ),
          pw.upsTrip ? h('p', { class: 'bad' }, t('dev.upsTripped')) : load > lvl.cap ? h('p', { class: 'bad' }, t('dev.upsOver')) : h('p', { class: 'dim small' }, t('dev.upsHelp')),
        );
        const next = UPS_LEVELS[pw.ups + 1];
        if (next) body.append(h('div', { class: 'gap' }), upgradeButton(s, send, 'ups', site, pw.ups + 1, next.price, t(pw.ups === 0 ? 'dev.upsBuy' : 'dev.upsNext', { w: fmtWatts(next.cap), m: Math.round(next.wm / next.cap) })));
      }
    },
  });
}

/** DDoS counter-measures: protection subscription and one-off traffic scrubbing. */
export function ddosBox(s: SimState, send: (c: Cmd) => void): HTMLElement {
  const attack = Object.values(s.incidents).find((i) => i.k === 'ddos' && i.ph === 1);
  const has = s.research.done.includes('ddos');
  return h('div', { class: 'col' },
    attack ? h('div', { class: 'row' }, h('span', { class: 'bad grow' }, t('al.ddos', { c: s.contracts[attack.target]?.cust ?? '', t: fmtDur(attack.until - s.time) }) + (attack.scrub || s.infra.ddosSub ? ' ' + t('al.filtered') : '')),
      btn(t('dev.scrub', { n: fmtMoney(C.SCRUB_PRICE) }), () => send({ c: 'ddos', a: 'scrub' }), { cls: 'danger', disabled: attack.scrub || s.infra.ddosSub || C.SCRUB_PRICE > s.money, id: 'scrub' })) : h('span', { class: 'dim small' }, t('dev.noAttack')),
    h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('dev.ddosSub')), h('div', { class: 'small dim' }, has ? t('dev.ddosSubHelp', { n: fmtMoney(C.DDOS_SUB_FEE) }) : t('r.need_research'))),
      btn(s.infra.ddosSub ? t('ui.on') : t('ui.off'), () => send({ c: 'ddos', a: s.infra.ddosSub ? 'unsub' : 'sub' }), { cls: s.infra.ddosSub ? 'on' : '', disabled: !has, id: 'ddos-sub' })),
    h('p', { class: 'dim small' }, t('dev.ddosThrottle')));
}
