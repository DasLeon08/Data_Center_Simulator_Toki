// Faults in words: what is wrong and what to do about it. Shown in the tablet.
import { stormGen, upsShare, C, REMOTE, UPLINK_LEVELS, fiberMbps, partOf, raidState, upsRuntime, type Cmd, type SimState, type SiteId, uplinkMbps } from '@dcs/shared';
import { rackLabel } from '../actions';
import { btn, fmtDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { partName } from './parts';

export interface FaultRow { text: string; hint: string; lvl: 'warn' | 'bad'; action?: HTMLElement }

export function faultRows(s: SimState, send: (c: Cmd) => void): FaultRow[] {
  const out: FaultRow[] = [];
  // With two sites, power faults say which one they hit.
  const at = (site: SiteId) => (REMOTE.some((r) => s.rooms[r]?.owned) ? t('site.' + site) + ': ' : '');
  // From version 3 on, the own AI says whether the spare part is in stock, and offers to order it.
  const helps = s.ai.ver >= 3;
  const ordered = (p: string) => Object.values(s.orders).some((o) => (o.parts[p] ?? 0) > 0);
  const tip = (p: string | null | undefined) => (helps && p ? ' ' + t((s.inv[p] ?? 0) > 0 ? 'ai.tipHave' : ordered(p) ? 'ai.tipOrdered' : 'ai.tipNone', { n: s.inv[p] ?? 0 }) : '');
  const order = (p: string | null | undefined) => (helps && p && !(s.inv[p] > 0) && !ordered(p) ? btn(t('ai.order'), () => send({ c: 'order', parts: { [p]: 1 }, express: false }), { cls: 'small primary' }) : undefined);
  const where = (id: string) => { const v = s.servers[id]; return v && v.loc.t === 'rack' ? v.name + ' (' + rackLabel(v.loc.rack) + ')' : v?.name ?? ''; };
  for (const inc of Object.values(s.incidents)) {
    const left = fmtDur((inc.ph === 0 ? inc.at : inc.until) - s.time);
    const sv = s.servers[inc.target];
    if (inc.ph === 0) {
      if (inc.k === 'disk' && sv) out.push({ lvl: 'warn', text: t('al.warn.disk', { s: where(sv.id), t: left }), hint: t('fx.diskWarn', { p: partName(sv.disks[inc.n]?.p), n: inc.n + 1 }) + tip(sv.disks[inc.n]?.p), action: order(sv.disks[inc.n]?.p) });
      else if (inc.k === 'psu' && sv) out.push({ lvl: 'warn', text: t('al.warn.psu', { s: where(sv.id), t: left }), hint: t('fx.psuWarn', { p: partName(sv.psu) }) + tip(sv.psu), action: order(sv.psu) });
      else if (inc.k === 'gpu' && sv) out.push({ lvl: 'warn', text: t('al.warn.gpu', { s: where(sv.id), n: inc.n + 1, t: left }), hint: t('fx.gpuWarn', { p: partName(sv.gpus[inc.n]), n: inc.n + 1 }) + tip(sv.gpus[inc.n]), action: order(sv.gpus[inc.n]) });
      else if (inc.k === 'fan' && sv) out.push({ lvl: 'warn', text: t('al.warn.fan', { s: where(sv.id), t: left }), hint: t('fx.fanWarn') + tip('fan'), action: order('fan') });
      else if (inc.k === 'outage') { const site = inc.target as SiteId; out.push({ lvl: 'warn', text: at(site) + t('al.warn.outage', { t: left }), hint: s.power[site]?.ups > 0 ? t('fx.outageWarn', { r: fmtDur(upsRuntime(s, site)), d: fmtDur(inc.until - inc.at) }) : t('fx.outageNoUps') }); }
      else if (inc.k === 'flare' || inc.k === 'meteor') out.push({ lvl: 'warn', text: t('al.warn.' + inc.k, { t: left }), hint: t(s.moon.shield ? 'fx.shieldOk' : inc.k === 'flare' ? 'fx.flareWarn' : 'fx.meteorWarn') });
      else if (inc.k === 'heat') out.push({ lvl: 'warn', text: t('al.warn.heat', { t: left }), hint: t('fx.heatWarn') });
      else if (inc.k === 'ransom' && sv) out.push({ lvl: 'warn', text: t('al.warn.ransom', { s: where(sv.id), t: left }), hint: t('fx.ransomWarn'),
        action: btn(t('a.secure'), () => send({ c: 'secure', server: sv.id }), { cls: 'small primary' }) });
      else if (inc.k === 'thief') out.push({ lvl: 'warn', text: at(inc.target as SiteId) + t('al.warn.thief', { t: left }), hint: t('fx.thiefWarn') });
      else if (inc.k === 'fiber') out.push({ lvl: 'warn', text: t('al.warn.fiber', { t: left }), hint: t(s.infra.fiber2 ? 'fx.fiberWarn2' : 'fx.fiberWarn') });
      else if (inc.k === 'cooling') out.push({ lvl: 'warn', text: t('al.warn.cooling', { room: t('room.' + inc.target), t: left }), hint: t('fx.coolWarn'),
        action: btn(t('a.service', { n: fmtMoney(C.REPAIR_COST) }), () => send({ c: 'repair', room: inc.target as never }), { cls: 'small primary' }) });
      else if (inc.k === 'ddos') out.push({ lvl: 'warn', text: t('al.warn.ddos', { c: s.contracts[inc.target]?.cust ?? '', t: left }), hint: inc.scrub || s.infra.ddosSub ? t('fx.ddosReady') : t('fx.ddosWarn'),
        action: inc.scrub || s.infra.ddosSub ? undefined : btn(t('dev.scrub', { n: fmtMoney(C.SCRUB_PRICE) }), () => send({ c: 'ddos', a: 'scrub' }), { cls: 'small primary', disabled: C.SCRUB_PRICE > s.money }) });
    } else if (inc.k === 'outage') {
      const site = inc.target as SiteId, pw = s.power[site];
      if (!pw) continue;
      if (stormGen(s)) out.push({ lvl: 'warn', text: at(site) + t('al.outageGen', { t: left }), hint: t('fx.outageGen') });
      else out.push({ lvl: 'bad', text: at(site) + t('al.outage', { t: left, r: pw.ups > 0 && !pw.upsTrip ? fmtDur(upsRuntime(s, site)) : '0 s', p: Math.round(upsShare(s, site) * 100) }), hint: t('fx.outage') });
    } else if (inc.k === 'thief') {
      out.push({ lvl: 'bad', text: at(inc.target as SiteId) + t('al.thief'), hint: t('fx.thief') });
    } else if (inc.k === 'flare') {
      out.push({ lvl: s.moon.shield ? 'warn' : 'bad', text: t('al.flare', { t: left }), hint: t(s.moon.shield ? 'fx.shieldOk' : 'fx.flare') });
    } else if (inc.k === 'heat') {
      out.push({ lvl: 'warn', text: t('al.heat', { t: left }), hint: t('fx.heat') });
    } else if (inc.k === 'fiber') {
      out.push({ lvl: s.infra.fiber2 ? 'warn' : 'bad', text: t(s.infra.fiber2 ? 'al.fiberHalf' : 'al.fiberCut', { t: left, m: Math.round(fiberMbps(s)) }), hint: t(s.infra.fiber2 ? 'fx.fiberHalf' : 'fx.fiberCut') });
    } else if (inc.k === 'ddos') {
      const filtered = inc.scrub || s.infra.ddosSub;
      const victim = s.contracts[inc.target];
      out.push({ lvl: filtered ? 'warn' : 'bad', text: t('al.ddos', { c: victim?.cust ?? '', t: left }) + (filtered ? ' ' + t('al.filtered') : ''), hint: filtered ? t('fx.ddosFiltered') : t('fx.ddos', { s: victim?.server ? where(victim.server) : '–' }),
        action: filtered ? undefined : btn(t('dev.scrub', { n: fmtMoney(C.SCRUB_PRICE) }), () => send({ c: 'ddos', a: 'scrub' }), { cls: 'small danger', disabled: C.SCRUB_PRICE > s.money }) });
    }
  }
  for (const r of Object.values(s.rooms)) {
    if (!r.owned) continue;
    if (r.coolBad === 2) out.push({ lvl: 'bad', text: t('al.coolFail', { room: t('room.' + r.id) }), hint: t('fx.coolFail'), action: btn(t('a.repair', { n: fmtMoney(C.REPAIR_COST) }), () => send({ c: 'repair', room: r.id }), { cls: 'small danger' }) });
    else if (r.coolBad === 3) out.push({ lvl: 'warn', text: t('al.coolRepair', { room: t('room.' + r.id), t: fmtDur(r.fix) }), hint: t('fx.coolRepair') });
    if (r.temp >= C.T_THROTTLE) out.push({ lvl: 'bad', text: t('al.hot', { room: t('room.' + r.id), t: r.temp.toFixed(1) }), hint: t('fx.hot', { a: C.T_SHUTDOWN }) });
  }
  const slow = Object.values(s.servers).filter((v) => v.contracts.length && v.online && v.nf < 0.9);
  if (slow.length) {
    const wan = s.infra.wan > uplinkMbps(s);
    out.push({ lvl: 'bad', text: t(wan ? 'al.wanFull' : 'al.netSlow', { n: slow.length }), hint: t(wan ? 'fx.wanFull' : 'fx.netSlow', { s: slow.slice(0, 3).map((v) => v.name).join(', ') }) });
  }
  for (const k of Object.values(s.racks)) {
    if (k.trip) out.push({ lvl: 'bad', text: t('al.trip', { r: rackLabel(k.id) }), hint: t('fx.trip'), action: btn(t('a.breaker'), () => send({ c: 'breaker', rack: k.id }), { cls: 'small danger' }) });
    else if (k.ov > 0) out.push({ lvl: 'bad', text: t('al.over', { r: rackLabel(k.id), t: fmtDur(C.PDU_TRIP_AFTER - k.ov) }), hint: t('fx.over') });
  }
  for (const v of Object.values(s.servers)) {
    if (v.loc.t !== 'rack') continue;
    const bad = v.disks.findIndex((d) => d.h === 2);
    if (v.lost) out.push({ lvl: 'bad', text: t('al.lost', { s: where(v.id) }), hint: t('fx.lost') });
    else if (bad >= 0) out.push({ lvl: 'bad', text: t('al.disk', { s: where(v.id) }), hint: t('fx.disk', { p: partName(v.disks[bad].p), n: bad + 1 }) + (raidState(v) === 'degraded' ? ' ' + t('fx.degraded') : '') });
    if (v.fanBad) out.push({ lvl: 'bad', text: t('al.fan', { s: where(v.id) }), hint: t('fx.fan') });
    if (v.enc) out.push({ lvl: 'bad', text: t('al.enc', { s: where(v.id) }), hint: t('fx.enc') });
    const gBad = v.gpuH?.findIndex((x) => x === 2) ?? -1;
    if (gBad >= 0) out.push({ lvl: 'bad', text: t('al.gpu', { s: where(v.id) }), hint: t('fx.gpu', { p: partName(v.gpus[gBad]), n: gBad + 1 }) });
    if (v.psuBad > 0) out.push({ lvl: 'bad', text: t('al.psu', { s: where(v.id) }), hint: t(partOf(v.psu, 'psu')?.redundant && v.psuBad < 2 ? 'fx.psuDegraded' : 'fx.psu', { p: partName(v.psu) }) });
    if (v.pw === 'fail') out.push({ lvl: 'warn', text: t('al.post', { s: where(v.id) }), hint: t('scr.fixHint') });
  }
  return out;
}

export function faultList(s: SimState, send: (c: Cmd) => void): HTMLElement | null {
  const rows = faultRows(s, send);
  if (!rows.length) return null;
  return h('div', { class: 'list', 'data-id': 'faults' }, rows.map((r) => h('div', { class: 'item', style: `border-left:.2rem solid var(--${r.lvl})` },
    h('div', { class: 'grow' }, h('b', { class: r.lvl }, r.text), h('span', { class: 'small' }, r.hint)), r.action ?? null)));
}
