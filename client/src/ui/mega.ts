// Megaprojects in the tablet: what each brings, its stages, and the one being built.
import { MEGAS, MEGA_STAGES, CABLE_UP, FUSION_W, HYDROGEN_W, RING_UP, SAT_PAY, SUPER_RES, SUPER_TRAIN, TOWER_PAY, WINDPARK_W, GEO_W, ACADEMY_RES, CDN_UP, PARK_PAY, SOLARPARK_W, MUSEUM_PAY, TIDAL_W, OBS_RES, PUMPED_W, STATION_PAY, RADIO_UP, ARENA_PAY, TECH_RES, AIPARK_TRAIN, SUBST_KWH, HUB_UP, RIVER_KWH, EXPOCENTER_PAY, HOSPITAL_PAY, BIOGAS_W, CHIP_TRAIN, BATTPARK_KWH, type Cmd, type SimState } from '@dcs/shared';
import { btn, fmtGameDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';

/** The bonus a project gives after `n` finished stages. */
function bonus(id: string, n: number): string {
  if (id === 'cable') return t('mega.b.cable', { p: Math.round(CABLE_UP * 100 * n) }) + (n >= MEGA_STAGES ? ' ' + t('mega.b.cableIs') : '');
  if (id === 'fusion') return t('mega.b.fusion', { p: (FUSION_W / 1e6) * n });
  if (id === 'satellite') return t('mega.b.satellite', { p: fmtMoney(SAT_PAY * n) });
  if (id === 'hydrogen') return t('mega.b.fusion', { p: Math.round((HYDROGEN_W / 1e6) * n * 10) / 10 });
  if (id === 'ring') return t('mega.b.cable', { p: Math.round(RING_UP * 100 * n) });
  if (id === 'windpark') return t('mega.b.fusion', { p: Math.round((WINDPARK_W / 1e6) * n * 10) / 10 });
  if (id === 'tower') return t('mega.b.satellite', { p: fmtMoney(TOWER_PAY * n) });
  if (id === 'geothermal') return t('mega.b.fusion', { p: Math.round((GEO_W / 1e6) * n * 10) / 10 });
  if (id === 'academy') return t('mega.b.academy', { p: Math.round(ACADEMY_RES * 100 * n) });
  if (id === 'cdn') return t('mega.b.cable', { p: Math.round(CDN_UP * 100 * n) });
  if (id === 'techpark') return t('mega.b.satellite', { p: fmtMoney(PARK_PAY * n) });
  if (id === 'solarpark') return t('mega.b.fusion', { p: Math.round((SOLARPARK_W / 1e6) * n * 10) / 10 });
  if (id === 'museum') return t('mega.b.satellite', { p: fmtMoney(MUSEUM_PAY * n) });
  if (id === 'tidal') return t('mega.b.fusion', { p: Math.round((TIDAL_W / 1e6) * n * 10) / 10 });
  if (id === 'observatory') return t('mega.b.academy', { p: Math.round(OBS_RES * 100 * n) });
  if (id === 'pumped') return t('mega.b.fusion', { p: Math.round((PUMPED_W / 1e6) * n * 10) / 10 });
  if (id === 'station') return t('mega.b.satellite', { p: fmtMoney(STATION_PAY * n) });
  if (id === 'radiolink') return t('mega.b.cable', { p: Math.round(RADIO_UP * 100 * n) });
  if (id === 'arena') return t('mega.b.satellite', { p: fmtMoney(ARENA_PAY * n) });
  if (id === 'techcenter') return t('mega.b.academy', { p: Math.round(TECH_RES * 100 * n) });
  if (id === 'aipark') return t('mega.b.train', { p: Math.round(AIPARK_TRAIN * 100 * n) });
  if (id === 'substation') return t('mega.b.kwh', { p: Math.round(SUBST_KWH * 100 * n) });
  if (id === 'datahub') return t('mega.b.cable', { p: Math.round(HUB_UP * 100 * n) });
  if (id === 'riverwater') return t('mega.b.kwh', { p: Math.round(RIVER_KWH * 100 * n) });
  if (id === 'expocenter') return t('mega.b.satellite', { p: fmtMoney(EXPOCENTER_PAY * n) });
  if (id === 'hospital') return t('mega.b.satellite', { p: fmtMoney(HOSPITAL_PAY * n) });
  if (id === 'chipfab') return t('mega.b.train', { p: Math.round(CHIP_TRAIN * 100 * n) });
  if (id === 'batterypark') return t('mega.b.kwh', { p: Math.round(BATTPARK_KWH * 100 * n) });
  if (id === 'biogas') return t('mega.b.fusion', { p: Math.round((BIOGAS_W / 1e6) * n * 10) / 10 });
  return t('mega.b.super', { p: Math.round(SUPER_RES * 100 * n), q: Math.round(SUPER_TRAIN * 100 * n) });
}

/** Sort key: 0 being built, 1 open, 2 finished. */
/** The megaprojects: being built first, then the open ones (cheapest next stage first), the finished ones in one line.
 *  All open ones stay visible: hiding the dear ones behind «show more» hid the four big projects people save up for. */
export function megaCards(s: SimState, send: (c: Cmd) => void): HTMLElement {
  const stage = (id: string) => s.mega[id]?.stage ?? 0, busyNow = (id: string) => s.mega[id]?.until != null;
  const busy = MEGAS.filter((d) => busyNow(d.id));
  const open = MEGAS.filter((d) => !busyNow(d.id) && stage(d.id) < MEGA_STAGES).sort((a, b) => a.cost[stage(a.id)] - b.cost[stage(b.id)]);
  const done = MEGAS.filter((d) => !busyNow(d.id) && stage(d.id) >= MEGA_STAGES);
  const shown = [...busy, ...open];
  return h('div', { 'data-id': 'mega' }, h('h3', null, t('mega.title')), h('p', { class: 'small dim' }, t('mega.help')),
    h('div', { class: 'cards' }, shown.map((d) => {
      const m = s.mega[d.id], st = m?.stage ?? 0, isBusy = m?.until != null;
      const pips = h('div', { class: 'pips', title: t('mega.stages', { n: st, m: MEGA_STAGES }) }, [0, 1, 2].map((i) => h('i', { class: i < st ? 'on' : i === st && isBusy ? 'busy' : '' })));
      const left = isBusy ? m!.until! - s.time : 0, prog = isBusy ? 1 - left / (d.hours[st] * 60) : 0;
      return h('div', { class: 'card', 'data-id': 'mega-' + d.id },
        h('div', { class: 'row spread' }, h('h4', null, t('mega.n.' + d.id)), pips),
        h('span', { class: 'small' }, t('mega.d.' + d.id)),
        h('span', { class: 'small ' + (st ? 'good' : 'dim') }, st ? t('mega.now', { b: bonus(d.id, st) }) : t('mega.full', { b: bonus(d.id, MEGA_STAGES) })),
        isBusy ? [h('div', { class: 'bar acc', style: 'height:.4rem' }, h('i', { style: `width:${Math.round(prog * 100)}%` })), h('span', { class: 'small' }, t('mega.building', { n: st + 1, t: fmtGameDur(left) }))]
          : h('div', { class: 'row right' }, btn(t('mega.start', { n: st + 1, c: fmtMoney(d.cost[st]), t: fmtGameDur(d.hours[st] * 60) }), () => send({ c: 'mega', id: d.id }), { cls: 'small primary', disabled: d.cost[st] > s.money, id: 'mega-go-' + d.id })));
    })),
    done.length ? h('p', { class: 'small', 'data-id': 'mega-done' }, h('b', { class: 'good' }, t('mega.doneList', { n: done.length }) + ' '), done.map((d) => t('mega.n.' + d.id)).join(' · ')) : null);
}
