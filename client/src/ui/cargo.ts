// The container on the screen: the chart, the three lanes to choose from and what goes in; under way how far it is, the
// captain when something has to be decided, and what has happened so far.
import { CARGO_EVENT, CARGO_MIN, CARGO_OFF, CARGO_PIECES, CARGO_ROUTES, PART_LIST, cargoAt, cargoOpen, cargoPath, cargoPrice, cargoSum, cargoTime, partPrice, type CargoRoute, type CargoTrip, type PartKind, type SimEvent, type SimState } from '@dcs/shared';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, fmtGameDur, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { CG_H, CG_W, cargoChart, laneCol } from '../pix/cargo';
import { FACE } from '../pix/faces';
import { CO_COLORS, calmNow } from '../pix/pal';
import { stranger } from '../pix/stranger';
import { partName } from './parts';
import type { UI } from './ui';

let box: Record<string, number> = {}, route: CargoRoute = 'suez', kind: PartKind = 'disk';
const KINDS: PartKind[] = ['disk', 'ram', 'cpu', 'mb', 'case', 'psu', 'nic', 'gpu', 'fan'];
const known = (s: SimState, k: PartKind) => PART_LIST.filter((p) => p.kind === k && (!p.research || s.research.done.includes(p.research)));

/** A line in the shop: what it is, or how far the one under way has come. */
export function cargoCard(ui: UI, s: SimState): HTMLElement | null {
  const c = s.cargo?.cur; if (!cargoOpen(s) && !s.cargo) return null;
  return h('div', { class: 'card', 'data-id': 'cn-card' }, h('div', { class: 'row spread' }, h('b', null, t('cn.title')), c ? h('span', { class: 'small ' + (c.ev ? 'warn' : 'dim') }, c.ev ? t('cn.calls') : t('cn.eta', { t: fmtGameDur(c.eta - s.time) })) : h('span', { class: 'small good' }, t('cn.off', { p: Math.round(CARGO_OFF * 100) }))), h('div', { class: 'row spread' }, h('span', { class: 'small dim grow' }, t(c ? 'cn.under' : 'cn.short')), btn(t(c ? (c.ev ? 'cn.answer' : 'cn.look') : 'cn.plan'), () => openCargo(ui, () => ui.openMgmt('shop')), { cls: 'small' + (c?.ev ? ' primary' : ''), id: 'cn-open' })));
}

export function openCargo(ui: UI, back?: () => void) {
  const ses = ui.game.session; if (!ses) return; const s = ses.state, send = (c: Parameters<typeof ses.send>[0]) => { ses.send(c); ui.renderNow(); }; let now = 0, last = performance.now(), painted = 0, told: { id: string; i: number; lost: number } | null = null, asked = -1, sent = false;
  const step = () => { if (ui.open !== 'cargo' || ui.game.session !== ses) return; requestAnimationFrame(step); const ts = performance.now(), calm = calmNow(); if (ts - painted < (calm ? 400 : 60)) return; now += Math.min(0.2, (ts - last) / 1000); last = painted = ts; const g = document.querySelector<HTMLCanvasElement>('[data-id="cn-map"]')?.getContext('2d'); if (g) cargoChart(g, { sel: route, cur: s.cargo?.cur ?? null, time: s.time, now, calm, col: CO_COLORS[s.company.color] ?? CO_COLORS[0], from: 'BUSAN', to: 'HAMBURG' }); };
  const face = () => { const c = h('canvas', { width: FACE, height: FACE, class: 'sd-face small' }) as HTMLCanvasElement; stranger(c.getContext('2d')!, 1187, 's', 1, false, true); return c; };
  /** The captain: what the matter is and what can be done, or how it turned out. */
  const call = (c: CargoTrip): HTMLElement | null => {
    // In a room the answer comes back a moment later, so the outcome is the entry after those that were there before.
    if (asked >= 0 && c.log.length > asked) { const l = c.log[asked]; asked = -1; told = { id: l[0], i: l[1], lost: l[2] }; audio.play(l[2] ? 'error' : 'good', 0.4); }
    if (told) { const e = told; return h('div', { class: 'card sel', 'data-id': 'cn-told' }, h('div', { class: 'sd-talk' }, face(), h('div', { class: 'grow col' }, h('b', null, t('cn.captain')), h('span', null, t(`cn.r.${e.id}.${e.i}`)), e.lost ? h('b', { class: 'bad' }, t('cn.lost', { n: e.lost })) : null, h('div', { class: 'row right' }, btn(t('cn.thanks'), () => { told = null; ui.renderNow(); }, { cls: 'small primary', id: 'cn-ok' }))))); }
    const e = c.ev && CARGO_EVENT[c.ev.id]; if (!c.ev || !e) return null;
    return h('div', { class: 'card sel', 'data-id': 'cn-call' }, h('div', { class: 'sd-talk' }, face(), h('div', { class: 'grow col' }, h('div', { class: 'row spread' }, h('b', null, t('cn.captain')), h('span', { class: 'small dim' }, t('cn.until', { t: fmtGameDur(Math.max(1, c.ev.until - s.time)) }))), h('span', null, t('cn.e.' + e.id)),
      h('div', { class: 'pn-opts' }, e.opts.map((o, i) => { const poor = (o.cost ?? 0) > s.money; return h('button', { class: 'ho-f', 'data-id': 'cn-o-' + i, disabled: poor, onclick: () => { asked = c.log.length; send({ c: 'cargo', a: 'pick', opt: i }); } }, h('span', { class: 'qz-key' }, String(i + 1)), h('span', { class: 'grow' }, t(`cn.o.${e.id}.${i}`), h('span', { class: 'small dim' }, ' ' + effects(o)))); })))));
  };
  const effects = (o: { min: number; cost?: number; risk?: number }) => [o.min ? t(o.min > 0 ? 'cn.fx.min' : 'cn.fx.less', { t: fmtGameDur(Math.abs(o.min)) }) : t('cn.fx.none'), o.cost ? t('cn.fx.cost', { n: fmtMoney(o.cost) }) : '', o.risk ? t('cn.fx.risk') : ''].filter(Boolean).join(' · ');
  const list = (parts: Record<string, number>) => h('div', { class: 'row chips' }, Object.entries(parts).map(([id, n]) => h('span', { class: 'chip on' }, n + ' × ' + partName(id))));
  const log = (l: [string, number, number][]) => (l.length ? h('ul', { class: 'small', 'data-id': 'cn-log' }, l.map(([id, i, lost]) => h('li', null, t('cn.t.' + id) + ': ' + t(`cn.o.${id}.${i}`) + (lost ? ' (' + t('cn.lost', { n: lost }) + ')' : '')))) : null);
  const under = (body: HTMLElement, c: CargoTrip) => {
    const f = cargoAt(c, s.time), q = call(c); if (q) body.append(q); body.append(h('div', { class: 'card', 'data-id': 'cn-now' }, h('div', { class: 'row spread' }, h('h4', null, t('cn.r.' + c.route)), h('span', { class: 'small' }, t('cn.eta', { t: fmtGameDur(Math.max(1, c.eta - s.time)) }))), h('div', { class: 'bar acc', style: 'height:.4rem' }, h('i', { style: `width:${Math.round(f * 100)}%` })), h('span', { class: 'small dim' }, t('cn.km', { n: fmtNum(Math.round(cargoPath(c.route).km * f)), m: fmtNum(cargoPath(c.route).km) })), list(c.parts), log(c.log)));
  };
  const plan = (body: HTMLElement) => {
    const q = cargoSum(s, box), r = CARGO_ROUTES.find((x) => x.id === route)!, ok = typeof q !== 'string', total = ok ? q.price + r.freight : 0, shop = Object.entries(box).reduce((a, [id, n]) => a + partPrice(s, id) * n, 0), pieces = Object.values(box).reduce((a, b) => a + b, 0), kinds = KINDS.filter((k) => known(s, k).length); if (!kinds.includes(kind)) kind = kinds[0];
    if (s.cargo?.last) body.append(h('div', { class: 'card', 'data-id': 'cn-last' }, h('b', { class: 'good' }, t('cn.arrived')), list(s.cargo.last.parts), log(s.cargo.last.log)));
    body.append(h('p', { class: 'small dim' }, t('cn.intro', { p: Math.round(CARGO_OFF * 100), n: CARGO_PIECES, m: fmtMoney(CARGO_MIN) })), h('div', { class: 'cn-routes', 'data-id': 'cn-routes' }, CARGO_ROUTES.map((x) => h('button', { class: 'opt' + (x.id === route ? ' on' : ''), 'data-id': 'cn-r-' + x.id, onclick: () => { route = x.id; ui.renderNow(); } }, h('b', null, h('i', { class: 'cn-dot', style: 'background:' + laneCol(x.id) }), t('cn.r.' + x.id)), h('span', { class: 'small' }, t('cn.rd', { t: fmtGameDur(cargoTime(x.id)), n: fmtMoney(x.freight), k: fmtNum(cargoPath(x.id).km) })), h('span', { class: 'small dim' }, t('cn.rt.' + x.id))))));
    const set = (id: string, n: number) => { const v = Math.max(0, Math.min(CARGO_PIECES, n)); if (v) box[id] = v; else delete box[id]; ui.renderNow(); };
    body.append(h('div', { class: 'cn-cols' }, h('div', { class: 'card' }, h('div', { class: 'row chips', 'data-id': 'cn-kinds' }, kinds.map((k) => h('button', { class: 'chip' + (k === kind ? ' on' : ''), 'data-id': 'cn-k-' + k, onclick: () => { kind = k; ui.renderNow(); } }, t('kind.' + k)))),
      h('div', { class: 'cn-list' }, known(s, kind).map((p) => { const n = box[p.id] ?? 0; return h('div', { class: 'cn-part', 'data-id': 'cn-p-' + p.id }, h('span', { class: 'grow' }, partName(p.id), h('div', { class: 'small dim' }, h('s', null, fmtMoney(p.price)), ' ', h('b', { class: 'good' }, fmtMoney(cargoPrice(p.id))))), h('div', { class: 'stepper' }, btn('−5', () => set(p.id, n - 5), { cls: 'small', id: 'cn-less-' + p.id, disabled: !n }), h('b', { class: 'cn-n' }, String(n)), btn('+5', () => set(p.id, n + 5), { cls: 'small', id: 'cn-more-' + p.id }), btn('+25', () => set(p.id, n + 25), { cls: 'small', id: 'cn-lots-' + p.id }))); }))),
      h('div', { class: 'card', 'data-id': 'cn-sum' }, h('h4', null, t('cn.box', { n: pieces, m: CARGO_PIECES })), pieces ? h('div', { class: 'cn-list' }, Object.entries(box).map(([id, n]) => h('div', { class: 'row spread small' }, h('span', null, n + ' × ' + partName(id)), h('span', null, fmtMoney(cargoPrice(id) * n))))) : h('p', { class: 'small dim' }, t('cn.empty')), ok ? h('div', { class: 'kv' }, h('span', null, t('cn.freight')), h('span', null, fmtMoney(r.freight)), h('span', null, t('cn.total')), h('b', null, fmtMoney(total)), h('span', null, t('cn.shop')), h('span', { class: 'dim' }, fmtMoney(shop)), h('span', null, t('cn.saves')), h('b', { class: shop > total ? 'good' : 'warn' }, fmtMoney(shop - total))) : pieces ? h('p', { class: 'small warn', 'data-id': 'cn-why' }, t('r.' + q, { n: fmtMoney(CARGO_MIN) })) : null,
        h('div', { class: 'row right wrap' }, btn(t('cn.clear'), () => { box = {}; ui.renderNow(); }, { cls: 'small ghost', disabled: !pieces, id: 'cn-clear' }), btn(t('cn.go'), () => { sent = true; send({ c: 'cargo', a: 'go', parts: { ...box }, route }); }, { cls: 'primary', id: 'cn-go', disabled: !ok || total > s.money || !cargoOpen(s) })))));
  };
  ui.show({ id: 'cargo', title: t('cn.title'), icon: 'map', wide: true, cls: 'cargo', back, render: (body) => { const c = s.cargo?.cur; body.append(h('canvas', { width: CG_W, height: CG_H, class: 'cn-map', 'data-id': 'cn-map' })); if (c) { if (sent) { box = {}; sent = false; } under(body, c); } else { asked = -1; told = null; plan(body); } if (s.cargo?.n) body.append(h('p', { class: 'small dim', 'data-id': 'cn-all' }, t('cn.all', { n: s.cargo.n, m: fmtMoney(s.cargo.saved) }))); } });
  requestAnimationFrame(step); ui.game.report.mark('cargo');
}
export function cargoNews(ui: UI, ev: Extract<SimEvent, { e: 'cargo' }>) {
  const s = ui.game.session?.state; if (!s) return; if (ev.k === 'call') { ui.toast(t('cn.n.call', { e: t('cn.t.' + ev.id) }), 'info', true, 'cargo'); audio.play('phone', 0.35); } else { ui.toast(t('cn.n.in', { n: ev.n ?? 0 }), 'good', true, 'cargo'); audio.play('drop', 0.6); earn(ui, 'cargo1', s); if ((s.cargo?.n ?? 0) >= 10) earn(ui, 'cargo10', s); }
}
