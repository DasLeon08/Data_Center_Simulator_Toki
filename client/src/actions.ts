// Turns "what am I looking at" and "what am I carrying" into the context actions on E, F, Q and R.
import { lookAt } from './ui/torch';
import { tasterName, catHearts, FURN_BACK, FURN_BY_ID, atSea, swapFor, MOON, REACTOR_LEVELS, sitePrice, C, COOL_LEVELS, PDU_LEVELS, RACK, ROOM, SITES, SITE_IDS, STAFF, fiberDev, siteOwned, partOf, raidState, roomUnlocked, unitsOf, type Qpu, type SimState } from '@dcs/shared';
import { fmtGameDur, fmtMoney, fmtNum } from './dom';
import type { Game } from './game';
import { t } from './i18n';
import { cableOf, portsFree, type Hit } from './interact';
import { rackLabel } from './pix/geo';

export { rackLabel };

export type Slot = 'E' | 'F' | 'Q' | 'R';
export interface Action { slot: Slot; label: string; run: () => void; warn?: boolean }
export interface Prompt { title: string; sub?: string; actions: Action[] }

/** What a server is doing, in a few words. */
export const serverState = (s: SimState, id: string): string => {
  const sv = s.servers[id];
  if (sv.pw === 'off') return t(sv.nap ? 'st.nap' : 'st.off');
  if (sv.pw === 'boot') return t('st.boot');
  if (sv.pw === 'down') return t('st.down');
  if (sv.pw === 'fail') return t('st.fail');
  if (sv.lost) return t('st.lost');
  if (sv.enc) return t('st.enc');
  if (sv.job) return t('st.job');
  if (!sv.raid) return t('st.noRaid');
  if (!sv.os) return t('st.noOs');
  if (!sv.svc) return t('st.noSvc');
  return t('svc.' + sv.svc) + (sv.contracts.length ? (sv.q >= 0.9 ? ' ✓' : sv.q > 0 ? ' ⚠' : ' ✗') : '');
};

/** While a piece of furniture is being set up: put it down, change its colour, sell it, or leave it. */
export function placePrompt(game: Game, bad: string | null): Prompt {
  const p = game.placing!, s = game.session!.state, d = FURN_BY_ID[p.k], actions: Action[] = [];
  if (!bad) actions.push({ slot: 'E', label: t(d.wall ? 'fu.hang' : 'fu.place'), run: () => game.putFurn() });
  if ((d.cols ?? 1) > 1) actions.push({ slot: 'R', label: t(p.k === 'poster' ? 'fu.motif' : p.k === 'vitrine' ? 'fu.row' : 'fu.color'), run: () => { p.c = (p.c + 1) % d.cols!; } });
  if (p.id) actions.push({ slot: 'Q', label: t('fu.sell', { n: fmtMoney(Math.round(d.price * FURN_BACK)) }), run: () => { game.session?.send({ c: 'furn', a: 'sell', id: p.id! }); game.stopPlacing(); }, warn: true });
  actions.push({ slot: 'F', label: t('fu.done'), run: () => game.stopPlacing() });
  return { title: t('fu.' + p.k), sub: bad ? t('r.' + bad) : p.id ? t('fu.fits') : t('fu.fitsFor', { n: fmtMoney(d.price), m: fmtMoney(s.money) }), actions };
}

export function buildPrompt(game: Game, hit: Hit | null): Prompt | null {
  const ses = game.session!;
  const s = ses.state;
  const me = s.players[ses.me];
  if (!me) return null;
  const send = ses.send.bind(ses);
  const hold = me.hold;
  const heldServer = hold?.k === 'server' ? s.servers[hold.id] : null;
  const heldItem = hold?.k === 'item' ? s.items[hold.id] : null;
  const heldCable = hold?.k === 'cable' ? s.cables[hold.id] : null;
  const heldPart = heldItem?.kind === 'part' ? partOf(heldItem.part, 'switch') ?? partOf(heldItem.part, 'disk') ?? partOf(heldItem.part, 'psu') ?? partOf(heldItem.part, 'fan') ?? partOf(heldItem.part, 'gpu') : null;
  const actions: Action[] = [];
  let title = '', sub: string | undefined;

  const dropAction = () => {
    if (heldCable) actions.push({ slot: 'F', label: t('a.dropCable'), run: () => send({ c: 'cableCancel' }) });
    else if (hold) actions.push({ slot: 'F', label: t('a.drop'), run: () => game.dropHeld() });
  };
  const plug = (dev: string) => actions.push({ slot: 'E', label: t('a.plugIn'), run: () => send({ c: 'cableEnd', dev }) });
  const cableToggle = (dev: string, k: 'pwr' | 'net', slot: Slot) => {
    const c = cableOf(s, dev, k);
    if (c) actions.push({ slot, label: t(k === 'pwr' ? 'a.unplugPwr' : 'a.unplugNet'), run: () => send({ c: 'unplug', cable: c.id }), warn: true });
    else actions.push({ slot, label: t(k === 'pwr' ? 'a.cablePwr' : 'a.cableNet'), run: () => send({ c: 'cableStart', dev, k }) });
  };

  const tg = hit?.t;
  if (!tg) {
    if (!hold) return null;
    dropAction();
    return { title: '', actions };
  }

  switch (tg.k) {
    case 'item': {
      const it = s.items[tg.id];
      if (!it) return null;
      title = it.kind === 'crate' ? t('o.crate') : partOf(it.part, 'switch')?.name ?? partName(it.part);
      if (it.kind === 'crate') sub = Object.entries(it.parts ?? {}).map(([p, n]) => n + '× ' + partName(p)).slice(0, 4).join(', ') + (Object.keys(it.parts ?? {}).length > 4 ? ' …' : '');
      if (!hold) actions.push({ slot: 'F', label: t('a.pickUp'), run: () => send({ c: 'grab', id: it.id }) });
      else dropAction();
      break;
    }
    case 'server': {
      const sv = s.servers[tg.id];
      if (!sv) return null;
      title = sv.name;
      if (sv.loc.t === 'rack') {
        sub = serverState(s, sv.id) + ' · ' + unitsOf(sv.case) + 'U';
        const rs = raidState(sv);
        if (rs === 'degraded' || rs === 'lost' || rs === 'rebuild') sub += ' · ' + t('raid.' + rs);
        if (heldServer || partOf(heldItem?.part, 'switch')) {
          actions.push({ slot: 'E', label: t('a.insert', { u: sv.loc.u }), run: () => send({ c: 'rackInsert', rack: (sv.loc as { rack: string }).rack, u: (sv.loc as { u: number }).u }) });
          dropAction();
        } else if (heldCable) {
          plug(sv.id);
          dropAction();
        } else if (heldPart && heldPart.kind !== 'switch') {
          actions.push({ slot: 'E', label: t('a.swap.' + heldPart.kind), run: () => send({ c: 'swap', server: sv.id }) });
          dropAction();
        } else if (!hold) {
          actions.push({ slot: 'E', label: t('a.screen'), run: () => game.ui.openServer(sv.id) });
          if (sv.pw === 'off') actions.push({ slot: 'F', label: t('a.pull'), run: () => send({ c: 'grab', id: sv.id }) });
          cableToggle(sv.id, 'pwr', 'Q');
          cableToggle(sv.id, 'net', 'R');
        } else dropAction();
      } else {
        sub = t(sv.loc.t === 'bench' ? 'o.onBench' : 'o.onFloor');
        if (!hold) {
          if (sv.loc.t === 'bench') actions.push({ slot: 'E', label: t('a.bench'), run: () => game.ui.openBench(sv.id) });
          actions.push({ slot: 'F', label: t('a.pickUp'), run: () => send({ c: 'grab', id: sv.id }) });
        } else dropAction();
      }
      break;
    }
    case 'switch': {
      const sw = s.switches[tg.id];
      if (!sw) return null;
      const p = portsFree(s, sw.id, 'net');
      title = partOf(sw.model, 'switch')?.name ?? 'Switch';
      sub = t('o.ports', { a: p.used, b: p.cap }) + (sw.hasPw ? (sw.up ? ' · ' + t('o.linkUp') : ' · ' + t('o.noUplink')) : ' · ' + t('o.noPower'));
      if (heldCable) { plug(sw.id); dropAction(); }
      else if (heldServer || partOf(heldItem?.part, 'switch')) { actions.push({ slot: 'E', label: t('a.insert', { u: sw.u }), run: () => send({ c: 'rackInsert', rack: sw.rack, u: sw.u }) }); dropAction(); }
      else if (!hold) {
        actions.push({ slot: 'E', label: t('a.ports'), run: () => game.ui.openDevice({ k: 'switch', id: sw.id }) });
        actions.push({ slot: 'F', label: t('a.remove'), run: () => send({ c: 'grab', id: sw.id }), warn: true });
        cableToggle(sw.id, 'pwr', 'Q');
        actions.push({ slot: 'R', label: t('a.cableNet'), run: () => send({ c: 'cableStart', dev: sw.id, k: 'net' }) });
      } else dropAction();
      break;
    }
    case 'rack': {
      const rack = s.racks[tg.id];
      if (!rack) return null;
      const used = Object.values(s.servers).reduce((a, v) => a + (v.loc.t === 'rack' && v.loc.rack === rack.id ? unitsOf(v.case) : 0), 0) + Object.values(s.switches).filter((w) => w.rack === rack.id).length;
      if (tg.u === 0) {
        // Seen in the hall: the rack opens large, and everything in it is done there.
        title = t('o.rack', { n: rackLabel(rack.id) });
        sub = (rack.trip ? t('o.tripped') + ' · ' : '') + t('o.rackUse', { a: used, b: RACK.units }) + ' · ' + Math.round(rack.load) + ' / ' + PDU_LEVELS[rack.pdu].cap + ' W';
        const here = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && v.loc.rack === rack.id);
        // The right spare part in the hand: straight into the server that needs it.
        const sick = heldPart ? swapFor(here, heldPart.id) : undefined;
        if (sick && heldPart) actions.push({ slot: 'E', label: t('a.swapIn', { p: t('a.swap.' + heldPart.kind), s: sick.name }), run: () => send({ c: 'swap', server: sick.id }) });
        actions.push({ slot: sick ? 'F' : 'E', label: t('a.openRack'), run: () => game.openRack(rack.id) });
        // After a power cut: everything in this rack that could run, at once.
        const off = hold ? [] : here.filter((v) => v.pw === 'off' && v.hasPw && !v.nap && v.mb && v.psu && v.psuBad === 0);
        if (off.length) actions.push({ slot: 'F', label: t('a.rackOn', { n: off.length }), run: () => { for (const v of off) send({ c: 'power', server: v.id, on: true }); } });
      } else {
        title = t('o.unit', { u: tg.u });
        sub = t('o.unitFree');
        if (heldServer || partOf(heldItem?.part, 'switch')) actions.push({ slot: 'E', label: t('a.insert', { u: tg.u }), run: () => send({ c: 'rackInsert', rack: rack.id, u: tg.u }) });
      }
      dropAction();
      break;
    }
    case 'pdu': {
      const rack = s.racks[tg.rack];
      if (!rack) return null;
      const used = Object.values(s.cables).filter((c) => c.k === 'pwr' && (c.a.d === 'pdu:' + rack.id || c.b?.d === 'pdu:' + rack.id)).length;
      title = t('o.pdu');
      sub = (rack.trip ? t('o.tripped') : Math.round(rack.load) + ' / ' + PDU_LEVELS[rack.pdu].cap + ' W') + ' · ' + t('o.outlets', { a: used, b: PDU_LEVELS[rack.pdu].outlets });
      if (heldCable) { plug('pdu:' + rack.id); dropAction(); }
      else if (!hold) {
        actions.push({ slot: 'E', label: t('a.details'), run: () => game.ui.openDevice({ k: 'pdu', id: rack.id }) });
        if (rack.trip) actions.push({ slot: 'F', label: t('a.breaker'), run: () => send({ c: 'breaker', rack: rack.id }) });
        actions.push({ slot: 'Q', label: t('a.cablePwr'), run: () => send({ c: 'cableStart', dev: 'pdu:' + rack.id, k: 'pwr' }) });
      } else dropAction();
      break;
    }
    case 'router': {
      const p = portsFree(s, 'router', 'net');
      title = t('o.router');
      sub = t('o.ports', { a: p.used, b: p.cap });
      if (heldCable) { plug('router'); dropAction(); }
      else if (!hold) {
        actions.push({ slot: 'E', label: t('a.details'), run: () => game.ui.openDevice({ k: 'router', id: '' }) });
        actions.push({ slot: 'R', label: t('a.cableNet'), run: () => send({ c: 'cableStart', dev: 'router', k: 'net' }) });
      } else dropAction();
      break;
    }
    case 'bench': {
      title = t('o.bench');
      if (heldItem?.kind === 'crate') actions.push({ slot: 'E', label: t('a.unpack'), run: () => send({ c: 'unpack' }) });
      else if (heldItem) actions.push({ slot: 'E', label: t('a.store'), run: () => send({ c: 'unpack' }) });
      else if (heldServer) actions.push({ slot: 'E', label: t('a.putBench'), run: () => send({ c: 'benchPlace', slot: 0 }) });
      else if (!hold) actions.push({ slot: 'E', label: t('a.bench'), run: () => game.ui.openBench() });
      dropAction();
      break;
    }
    case 'terminal':
      title = t('o.terminal');
      if (!hold) actions.push({ slot: 'E', label: t('a.use'), run: () => game.ui.openMgmt('shop', true) });
      else dropAction();
      break;
    case 'cooler': {
      const room = s.rooms[tg.room];
      title = t(ROOM[tg.room]?.moon ? 'o.radiator' : 'o.cooler');
      sub = room.coolBad === 2 ? t('o.failed') : room.coolBad === 3 ? t('o.repairing') : room.coolBad === 1 ? t('o.needsService') : Math.round(room.heat) + ' / ' + COOL_LEVELS[room.cool].cap + ' W · ' + room.temp.toFixed(1) + ' °C';
      actions.push({ slot: 'E', label: t('a.details'), run: () => game.ui.openDevice({ k: 'cooler', id: tg.room }) });
      if (room.coolBad === 1 || room.coolBad === 2) actions.push({ slot: 'F', label: t(room.coolBad === 1 ? 'a.service' : 'a.repair', { n: fmtMoney(C.REPAIR_COST) }), run: () => send({ c: 'repair', room: room.id }) });
      break;
    }
    case 'ups':
      if (tg.site === MOON) {
        title = t('o.reactor');
        sub = REACTOR_LEVELS[s.moon.reactor].kw + ' kW';
        actions.push({ slot: 'E', label: t('mo.open'), run: () => game.ui.openMoon() });
        if (hold) dropAction();
        break;
      }
      title = t('o.ups');
      sub = s.power[tg.site].ups > 0 ? '' : t('o.noUps');
      actions.push({ slot: 'E', label: t('a.details'), run: () => game.ui.openDevice({ k: 'ups', id: tg.site }) });
      if (hold) dropAction();
      break;
    case 'fiber': {
      const dev = fiberDev(tg.site), p = portsFree(s, dev, 'net');
      title = t(tg.site === MOON ? 'o.laser' : 'o.fiber');
      sub = tg.site === 'dc2' && s.infra.fiberCut ? t(s.infra.fiber2 ? 'o.fiberHalf' : 'o.fiberCut') : t('o.ports', { a: p.used, b: p.cap });
      if (heldCable) { plug(dev); dropAction(); }
      else if (!hold) {
        actions.push({ slot: 'E', label: t('a.details'), run: () => game.ui.openDevice({ k: 'fiber', id: tg.site }) });
        actions.push({ slot: 'R', label: t('a.cableNet'), run: () => send({ c: 'cableStart', dev, k: 'net' }) });
      } else dropAction();
      break;
    }
    case 'shelf':
      title = t('o.shelf');
      sub = t('o.shelfSub');
      if (heldItem) actions.push({ slot: 'E', label: t(heldItem.kind === 'crate' ? 'a.unpack' : 'a.store'), run: () => send({ c: 'unpack' }) });
      else if (!hold) actions.push({ slot: 'E', label: t('a.open'), run: () => game.ui.openShelf() });
      dropAction();
      break;
    case 'exit': {
      // Every other site one can drive to, the headquarters first; one key each.
      const dests = SITE_IDS.filter((id) => id !== tg.site && siteOwned(s, id));
      title = t('o.exit');
      sub = dests.length > 3 ? t('tv.count', { n: dests.length }) : dests.map((d) => t('site.' + d)).join(' · ');
      // With many sites the door opens a list to choose from; with a few, one key each.
      if (dests.length > 3) actions.push({ slot: 'E', label: t('a.travelPick'), run: () => game.ui.openTravel() });
      else dests.forEach((to, i) => actions.push({ slot: (['E', 'F', 'Q'] as const)[i], label: to === MOON ? t('mo.go') : to === 'mars' ? t('ms.goLong') : t('a.travel', { n: t('site.' + to) }), run: () => game.travel(to) }));
      if (hold && !heldCable) sub += ' · ' + t('o.travelCarry');
      if (heldCable) sub += ' · ' + t('o.travelCable');
      break;
    }
    case 'dock': {
      const mine = Object.values(s.robots).filter((r) => r.site === tg.site);
      title = t('o.dock');
      sub = t('o.dockSub', { n: mine.length, m: C.ROBOTS_PER_SITE });
      actions.push({ slot: 'E', label: t('a.robots'), run: () => game.ui.openMgmt('robots') });
      if (hold) dropAction();
      break;
    }
    case 'door': {
      const def = ROOM[tg.room];
      title = t('room.' + tg.room);
      sub = roomUnlocked(s, def.id) ? t('o.forSale', { n: fmtMoney(def.price) }) : t('o.lockedStage');
      actions.push({ slot: 'E', label: t('a.expand'), run: () => game.ui.openMgmt('build') });
      if (hold) dropAction();
      break;
    }
    case 'qpu': {
      const q = s.qpus[tg.id];
      title = t('q.name');
      sub = q ? qpuStatus(s, q) : '';
      actions.push({ slot: 'E', label: t('a.details'), run: () => game.ui.openMgmt('quantum') });
      if (hold) dropAction();
      break;
    }
    case 'helm':
      title = t('ship.helm');
      sub = atSea(s) ? t('ship.under', { p: t('port.' + s.ship.port), t: fmtGameDur(s.ship.eta - s.time) }) : t('ship.in', { p: t('port.' + s.ship.port) });
      actions.push({ slot: 'E', label: t('ship.open'), run: () => game.ui.openShip() });
      if (hold) dropAction();
      break;
    case 'load': {
      const j = s.team.cur, held = j?.hold ?? [], mine = held.includes(game.session!.me);
      title = t('tm.load');
      sub = mine ? t(held.length === 2 ? 'tm.carry' : 'tm.wait') : t('tm.loadSub', { n: held.length });
      if (mine || (!hold && held.length < 2)) actions.push({ slot: 'E', label: t(mine ? 'tm.letGo' : 'tm.grab'), run: () => send({ c: 'team', a: 'hold' }) });
      else if (hold) dropAction();
      break;
    }
    case 'coffee': {
      title = t('o.coffee');
      const left = (s.players[game.session!.me]?.coffee ?? 0) - s.time;
      sub = left > 0 ? t('o.coffeeLeft', { t: Math.ceil(left / 60) }) : t('o.coffeeHelp');
      if (!hold) actions.push({ slot: 'E', label: t('a.coffee'), run: () => send({ c: 'coffee' }) });
      else dropAction();
      break;
    }
    case 'desk': {
      const role = STAFF[tg.i].id;
      title = t('staff.' + role);
      sub = s.staff[role] ? t('staff.name.' + role) + ' · ' + t('cw.level', { n: s.crew.m[role].lvl }) : t('staff.free');
      actions.push({ slot: 'E', label: t(s.staff[role] ? 'cw.talk' : 'a.details'), run: () => game.ui.openCrew(role) });
      if (hold) dropAction();
      break;
    }
    case 'cat': return { title: (s.cat.name || t('cat.name')) + ' ' + '♥'.repeat(catHearts(s.cat.love)), actions: [{ slot: 'E', label: t('cat.pet'), run: () => send({ c: 'cat', a: 'pet' }) }, { slot: 'F', label: t('cat.look'), run: () => game.ui.openCat() }] };
    case 'night': { const q = game.torch?.stops[tg.i]; return q ? { title: t('nt.something'), actions: [{ slot: 'E', label: t('nt.look'), run: () => lookAt(game, q) }] } : null; }
    case 'taster': { const d = s.taster?.cur, who = d ?? s.taster?.ask; return who ? { title: tasterName(who.seed), actions: [{ slot: 'E', label: t(!d ? 'sd.a.talk' : d.end ? 'sd.a.bye' : d.q ? 'sd.a.answer' : 'sd.a.chat'), run: () => game.ui.openTaster() }] } : null; }
    case 'find': return { title: t('fi.something'), actions: [{ slot: 'E', label: t('fi.take'), run: () => send({ c: 'find' }) }] };
    case 'furn': {
      const f = s.furn[tg.id], d = f && FURN_BY_ID[f.k];
      if (!f || !d) return null;
      title = t('fu.' + f.k);
      sub = f.hi !== undefined ? t('fu.hi', { n: fmtNum(f.hi), p: f.by || t('fu.nobody') }) : undefined;
      if (hold) { dropAction(); break; }
      if (d.use) actions.push({ slot: 'E', label: t(d.use === 'toggle' ? 'fu.u.toggle' : 'fu.u.' + f.k), run: () => (d.use === 'play' ? game.ui.openArcade(f.id) : d.use === 'text' ? game.ui.openSign(f.id) : send({ c: 'furn', a: 'use', id: f.id })) });
      actions.push({ slot: 'F', label: t('fu.move'), run: () => game.startPlacing(f.k, f.id) });
      break;
    }
    case 'slot':
      title = t('o.slot');
      sub = fmtMoney(sitePrice(ROOM[tg.room].site, C.RACK_PRICE));
      if (!hold) actions.push({ slot: 'E', label: t('a.buyRack'), run: () => send({ c: 'buyRack', room: tg.room as never, slot: tg.slot }) });
      else dropAction();
      break;
  }
  return { title, sub, actions };
}

import { PARTS } from '@dcs/shared';
export function partName(id: string | undefined | null): string {
  if (!id) return '';
  if (id === 'fan') return t('part.fan');
  return PARTS[id]?.name ?? id;
}

/** One line about a quantum computer: cooling down, ready, computing, or warm without power. */
export function qpuStatus(s: SimState, q: Qpu): string {
  if (q.draw <= 0 && q.cold < 1) return t('q.warm');
  if (q.cold < 1) return t('q.cooling', { p: Math.floor(q.cold * 100) });
  const j = s.quantum.jobs.find((x) => x.id === q.job);
  return (j ? t('q.running', { c: j.cust }) : t('q.ready')) + ' · ' + Math.round(q.q * 100) + ' %';
}
