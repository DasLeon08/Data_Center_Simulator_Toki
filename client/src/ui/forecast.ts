// The weather station in the tablet, at the top of the energy page: four days with what they mean for sun, wind and cooling,
// and at most three hints.
import { C, SKY_CLEAR, SKY_DULL, castTips, forecast, type DayCast, type SimState, type Tip } from '@dcs/shared';
import { fmtNum, h } from '../dom';
import { t } from '../i18n';
import { FC_H, FC_W, dayUrl } from '../pix/forecast';
import { icon } from './icons';

const when = (off: number) => t('fc.day.' + off), sky = (c: DayCast) => t(c.heat ? 'fc.s.heat' : c.sky >= SKY_CLEAR ? 'fc.s.clear' : c.sky > SKY_DULL ? 'fc.s.mixed' : c.season === 3 ? 'fc.s.snow' : 'fc.s.rain');
const wind = (c: DayCast) => t(c.wind >= 0.65 ? 'fc.w.gale' : c.wind > 0.3 ? 'fc.w.breeze' : 'fc.w.calm');
/** Electricity for cooling against a mild day of 18 °C: less when it is cool outside. */
const cooling = (c: DayCast) => { const p = Math.round((1 / c.cop - 1) * 100); return (p > 0 ? '+' : p < 0 ? '−' : '±') + Math.abs(p) + ' %'; };
function tip(x: Tip): string {
  switch (x.k) {
    case 'cool': return t('fc.t.cool', { d: when(x.off), r: t('room.' + x.room), t: x.t });
    case 'storm': return t('fc.t.storm', { d: when(x.off) });
    case 'season': return t('fc.t.season.' + x.season, { d: when(x.off), p: C.HEAT_PRICE[3].toFixed(2) });
    case 'gale': return t('fc.t.gale', { d: when(x.off), n: fmtNum(x.n) });
    case 'lull': return t('fc.t.lull', { d: when(x.off), n: fmtNum(x.n) });
    case 'dull': return t('fc.t.dull');
    case 'bright': return t('fc.t.bright', { d: when(x.off), s: t('site.' + x.site) });
    default: return t('fc.t.fine');
  }
}
export function castPanel(s: SimState): HTMLElement {
  const l = forecast(s), own = l.some((c) => c.sunKwh || c.windKwh);
  return h('div', { class: 'fc', 'data-id': 'forecast' }, h('h3', null, t('fc.title')), h('div', { class: 'fc-days' }, l.map((c) => h('div', { class: 'fc-day' + (c.off ? '' : ' now'), 'data-id': 'fc-' + c.off }, h('div', { class: 'row spread' }, h('b', null, when(c.off)), h('span', { class: 'small dim', title: t('fc.sureHelp') }, c.off ? t('fc.sure', { p: c.sure }) : '')), h('img', { src: dayUrl(c), alt: '', width: FC_W, height: FC_H }),
    h('span', { class: 'small' }, sky(c) + ', ' + wind(c)), h('span', { class: 'fc-t' }, h('b', { class: c.hi >= 30 ? 'bad' : '' }, Math.round(c.hi) + '°'), h('span', { class: 'dim' }, ' / ' + Math.round(c.lo) + '°')),
    h('span', { class: 'small', title: t('fc.coolHelp') }, h('span', { class: 'dim' }, t('fc.cool') + ' '), h('span', { class: c.cop > 1 ? 'good' : c.cop < 1 ? 'warn' : '' }, cooling(c))), own ? h('span', { class: 'small' }, h('span', { class: 'dim' }, t('fc.own') + ' '), fmtNum(c.sunKwh + c.windKwh) + ' kWh') : null))),
    h('ul', { class: 'fc-tips', 'data-id': 'fc-tips' }, castTips(s, l).map((x) => h('li', { class: x.k === 'cool' ? 'warn' : '' }, icon(x.k === 'cool' ? 'temp' : x.k === 'storm' ? 'warn' : x.k === 'fine' ? 'check' : 'info'), h('span', null, tip(x))))));
}
