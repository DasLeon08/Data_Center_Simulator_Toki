// The jury of the data center award: the running season in the tablet, and the result when it comes.
import { TAKEOVER_LEAD, awardParts, awardTotal, canTakeover, juryIn, medalOf, myServers, takeoverPrice, type AwardParts, type Cmd, type SimState } from '@dcs/shared';
import { btn, fmtGameDur, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import type { UI } from './ui';

const KEYS: (keyof AwardParts)[] = ['up', 'pue', 'green', 'tidy'];
export const MEDAL_COL = ['#8b95a1', '#c27c3a', '#c8d0d8', '#f5c542'];

/** Four marks with their bars. */
function marks(p: AwardParts) {
  return h('div', { class: 'aw-marks' }, KEYS.map((k) => h('div', { class: 'aw-row' },
    h('span', null, t('aw.' + k)),
    h('div', { class: 'bar ' + (p[k] >= 70 ? '' : p[k] >= 45 ? 'warn' : 'bad') }, h('i', { style: `width:${p[k]}%` })),
    h('b', { class: 'num' }, String(p[k])))));
}

/** The weakest mark, with a tip how to do better. */
const tip = (p: AwardParts) => t('aw.tip.' + KEYS.reduce((a, b) => (p[b] < p[a] ? b : a)));

export function awardCard(s: SimState): HTMLElement {
  const p = awardParts(s), score = awardTotal(p), medal = medalOf(score);
  const n = (m: number, k = 'season') => s.awards.filter((a) => a.k === k && (k === 'year' || a.medal === m)).length;
  return h('div', { class: 'card', 'data-id': 'award' },
    h('div', { class: 'row spread' }, h('h4', null, t('aw.title')), h('span', { class: 'small dim' }, t('aw.juryIn', { t: fmtGameDur(juryIn(s)) }))),
    h('span', { class: 'small dim' }, t('aw.help')),
    marks(p),
    h('div', { class: 'row spread' }, h('span', null, t('aw.now', { n: score })), h('b', { style: 'color:' + MEDAL_COL[medal] }, t('aw.medal.' + medal))),
    h('span', { class: 'small' }, tip(p)),
    s.awards.length ? h('div', { class: 'small dim' }, t('aw.tally', { g: n(3), s: n(2), b: n(1), y: n(0, 'year') })) : null);
}

/** The jury's verdict. Shown as a window when nothing else is open, else as a message. */
export function showAward(ui: UI, ev: { k: 'season' | 'year'; medal: number; score: number; prize: number; parts?: AwardParts }) {
  const head = ev.k === 'year' ? t('aw.year') : t('aw.result', { m: t('aw.medal.' + ev.medal) });
  if (ui.blocking) { ui.toast(head + (ev.prize ? ' ' + t('aw.prize', { n: fmtMoney(ev.prize) }) : ''), ev.medal ? 'good' : 'info'); return; }
  ui.show({
    id: 'award', title: t('aw.title'), icon: 'medal',
    render: (body) => {
      body.appendChild(h('h3', { style: 'color:' + MEDAL_COL[ev.medal] }, head));
      body.appendChild(h('p', null, ev.k === 'year' ? t('aw.yearText', { n: ev.score }) : t('aw.score', { n: ev.score }) + (ev.prize ? ' ' + t('aw.prize', { n: fmtMoney(ev.prize) }) : ' ' + t('aw.noPrize'))));
      if (ev.parts) { body.appendChild(marks(ev.parts)); body.appendChild(h('p', { class: 'small' }, tip(ev.parts))); }
      body.appendChild(h('div', { class: 'row right' }, btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'award-ok' })));
    },
  });
}

/** The race against the rival: four numbers side by side, and a switch to leave it alone. */
export function rivalCard(s: SimState, send: (c: Cmd) => void): HTMLElement | null {
  const r = s.rival;
  if (!r) return null;
  const mine = { rate: s.rate, srv: myServers(s), cust: Object.values(s.contracts).filter((c) => c.up).length, rep: s.rep };
  const row = (label: string, a: number, b: number, fmt: (n: number) => string) => {
    const share = a + b > 0 ? a / (a + b) : 0.5;
    return h('div', { class: 'aw-row rival' }, h('span', null, label),
      h('div', { class: 'vs' }, h('i', { style: `width:${Math.round(share * 100)}%` })),
      h('b', { class: 'num' }, fmt(a) + ' : ' + fmt(b)));
  };
  return h('div', { class: 'card' + (r.on && r.ahead ? ' sel' : ''), 'data-id': 'rival' },
    h('div', { class: 'row spread' }, h('h4', null, t('rv.title', { co: r.name })),
      btn(r.on ? t('ui.on') : t('ui.off'), () => send({ c: 'rival', on: !r.on }), { cls: 'small ' + (r.on ? 'on' : ''), id: 'rival-toggle' })),
    r.on ? [
      h('span', { class: 'small dim' }, t('rv.help')),
      h('div', { class: 'aw-marks' },
        row(t('rv.rate'), mine.rate, r.rate, (n) => fmtNum(n)), row(t('rv.servers'), mine.srv, Math.floor(r.servers), (n) => fmtNum(n)),
        row(t('rv.cust'), mine.cust, r.cust, (n) => fmtNum(n)), row(t('rv.rep'), Math.round(mine.rep), Math.round(r.rep), (n) => n + ' %')),
      h('b', { class: r.ahead ? 'good' : '' }, r.ahead ? t('rv.ahead') : t('rv.behind')),
      takeover(s, send),
    ] : h('span', { class: 'small dim' }, t('rv.offHelp')),
    (s.subs ?? []).length ? h('div', { class: 'small', 'data-id': 'subs' }, t('rv.subs', { n: fmtMoney(s.subs.reduce((a, x) => a + x.pay, 0)) }) + ' ' + s.subs.map((x) => x.name).join(', ')) : null);
}

/** Buying the rival: the button when it is possible, else how far there is still to go. */
function takeover(s: SimState, send: (c: Cmd) => void): HTMLElement {
  const r = s.rival!, price = takeoverPrice(r);
  if (canTakeover(s, r)) {
    return h('div', { class: 'row spread' }, h('span', { class: 'small' }, t('rv.canBuy', { co: r.name })),
      btn(t('rv.buy', { n: fmtMoney(price) }), () => send({ c: 'takeover' }), { cls: 'small primary', id: 'takeover', disabled: price > s.money }));
  }
  const need = r.rate * TAKEOVER_LEAD, p = need > 0 ? Math.min(1, s.rate / need) : 0;
  return h('div', null, h('span', { class: 'small dim' }, t('rv.buyNeed', { p: Math.round(TAKEOVER_LEAD * 100) })),
    h('div', { class: 'bar acc', style: 'height:.3rem;margin-top:.2rem' }, h('i', { style: `width:${Math.round(p * 100)}%` })));
}

/** Customer reviews: the average, and the latest ones with their stars and sentence. */
export function reviewCard(s: SimState): HTMLElement | null {
  if (!s.revN) return null;
  const avg = s.revSum / s.revN;
  const stars = (n: number) => h('span', { class: 'stars' }, [1, 2, 3, 4, 5].map((i) => h('i', { class: i <= Math.round(n) ? 'on' : '' }, '★')));
  return h('div', { class: 'card', 'data-id': 'reviews' },
    h('div', { class: 'row spread' }, h('h4', null, t('rev.title')), h('span', null, stars(avg), ' ', h('b', null, avg.toFixed(1)), h('span', { class: 'small dim' }, ' · ' + t('rev.count', { n: s.revN })))),
    s.reviews.slice(-5).reverse().map((r) => h('div', { class: 'rev' }, stars(r.stars), ' ', h('b', null, r.cust), h('span', { class: 'small dim' }, ' · ' + t('svc.' + r.svc)),
      h('div', { class: 'small' }, '«' + t('rev.' + r.stars + '.' + r.i) + '»'))));
}
