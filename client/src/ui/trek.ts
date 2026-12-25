// The packet's journey on the screen: eleven stops with a picture, the clock and the same time in slow motion; at the end
// where the time went. Beside it the workshop: eight customers whose sites are too slow.
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, fmtNum, h } from '../dom';
import type { Contract } from '@dcs/shared';
import { t } from '../i18n';
import { music } from '../music';
import { CO_COLORS, calmNow } from '../pix/pal';
import { TK_H, TK_W, paintTrek } from '../pix/trek';
import { starRow } from '../puzzlebest';
import type { Two } from '../quizbank';
import { settings } from '../settings';
import { DISK_TEXT, LEVELS, SAYS, STOPS } from '../trekbank';
import { EXAMPLE, LEVERS, PARTS_OF, STATIONS, Tune, costOf, parOf, pieces, slow, stops, total, trekBook, trekDone, trekOf, trekOpen, trekSeen, withLevers, type Piece, type Trek } from '../trek';
import { eraSaid } from './eraparts';
import { icon } from './icons';
import type { UI } from './ui';

const say = (x: Two) => (typeof x === 'string' ? x : x[settings.lang === 'de' ? 0 : 1]);
/** Milliseconds as people can read them: 128 ms, 4.2 ms, 0.01 ms. */
const ms = (n: number) => fmtNum(n, n >= 20 || !n ? 0 : n >= 1 ? 1 : n >= 0.005 ? 2 : 4) + ' ms';
const slowText = (n: number) => { const q = slow(n); return t('dt.u.' + q.u + (q.n === 1 ? '1' : ''), { n: fmtNum(q.n) }); };
/** Where the time goes, one bar a piece; with `was`, a thin mark shows how long it was before. */
function bars(p: Record<Piece, number>, max: number, was?: Record<Piece, number>): HTMLElement { return h('div', { class: 'dt-bars', 'data-id': 'dt-bars' }, PARTS_OF.map((k) => [h('span', { class: 'small' }, t('dt.p.' + k)), h('div', { class: 'dt-bar' }, was ? h('u', { style: `width:${(100 * was[k]) / max}%` }) : null, h('i', { style: `width:${(100 * p[k]) / max}%` })), h('span', { class: 'small num' }, ms(p[k]))])); }

export function trekPage(ui: UI, body: HTMLElement, back: () => void) {
  const b = trekBook(), n = b.l.reduce((a, x) => a + x, 0);
  body.append(h('div', { class: 'qz-page' }, h('div', { class: 'grow' }, eraSaid('mara', 's', t('dt.intro'), t('tale.who.mara')), h('div', { class: 'row' }, btn([icon('play'), t(b.seen ? 'dt.again' : 'dt.ride')], () => openTrek(ui, EXAMPLE, back), { cls: 'good', id: 'dt-ride' }))), h('div', { class: 'col' }, h('span', { class: 'tag' + (n >= LEVELS.length * 3 ? ' good' : ''), 'data-id': 'dt-stars' }, '★ ' + n + ' / ' + LEVELS.length * 3))),
    h('h4', { style: 'margin:.6rem 0 .2rem' }, t('dt.shop')), h('p', { class: 'small dim' }, t('dt.shopHelp')), h('div', { class: 'list', 'data-id': 'dt-list' }, LEVELS.map((v, i) => { const open = trekOpen(i, b); return h('div', { class: 'item' }, h('div', { class: 'grow' }, h('b', null, `${i + 1} · ` + say(SAYS[v.id].who)), h('div', { class: 'small dim' }, open ? t('dt.sum', { a: ms(total(v.way)), b: ms(v.goal), p: say(v.from.name) }) : t('dt.locked'))), b.l[i] ? starRow(b.l[i]) : null, btn(t(b.l[i] ? 'td.again' : 'dt.help'), () => openTune(ui, i, back), { cls: 'small' + (open && !b.l[i] ? ' primary' : ''), id: 'dt-l-' + i, disabled: !open })); })));
}
/** From a contract card: the way of this customer's question to the server that has it. */
export function followContract(ui: UI, c: Contract) { const s = ui.game.session?.state, z = s && trekOf(s, c); if (z) openTrek(ui, z, () => ui.openMgmt('cust')); }

export function openTrek(ui: UI, z: Trek, back: () => void) {
  const s = ui.game.session?.state, w = z.way, time = stops(w), all = total(w), sum = STATIONS.map((_, i) => STATIONS.slice(0, i + 1).reduce((a, k) => a + time[k], 0)); let i = 0, p = 0, closed = false, end = false, last = performance.now(), now = 0, painted = 0;
  const cv = h('canvas', { width: TK_W, height: TK_H, class: 'dt-pic', 'data-id': 'dt-pic' }) as HTMLCanvasElement, g = cv.getContext('2d')!, clock = h('b', { class: 'dt-clock', 'data-id': 'dt-clock' }), side = h('div', { class: 'dt-side', 'data-id': 'dt-side' }), dots = h('div', { class: 'dt-dots', 'data-id': 'dt-dots' }), from = say(z.from.name);
  const el = h('div', { class: 'era trek', 'data-id': 'trek' }, h('div', { class: 'era-top' }, h('b', null, t('dt.title')), h('span', { class: 'small dim' }, z.cust ? t('dt.of', { c: z.cust, s: z.server }) : t('dt.example')), h('span', { class: 'grow' }), btn(icon('x'), () => close(), { cls: 'small ghost', id: 'dt-close', title: t('ui.back') })), h('div', { class: 'dt-main' }, h('div', { class: 'dt-left' }, cv, dots, h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, t('dt.since')), clock)), side));
  const fill = (x: string) => x.replace('{from}', from).replace('{km}', fmtNum(w.km)).replace('{n}', String(STATIONS[i] === 'gate' ? w.trips - 1 : Math.max(1, Math.round(w.reads)))).replace('{server}', z.server ? t('dt.server', { s: z.server }) : '');
  const go = (n: number) => { if (closed) return; if (n >= STATIONS.length) { finish(); return; } i = Math.max(0, n); p = calmNow() ? 1 : 0; end = false; draw(); audio.play('ui', 0.25); };
  const draw = () => {
    const k = STATIONS[i], st = STOPS[k], d = k === 'disk' ? DISK_TEXT[w.disk === 'hdd' ? 'hdd' : 'ssd'] : st; dots.replaceChildren(...STATIONS.map((q, n) => h('button', { class: n === i && !end ? 'on' : n < i || end ? 'was' : '', title: say(STOPS[q].title), 'aria-label': say(STOPS[q].title), 'data-id': 'dt-d-' + q, onclick: () => go(n) })));
    side.replaceChildren(h('h3', { 'data-id': 'dt-head' }, `${i + 1} / ${STATIONS.length} · ` + say(st.title)), h('p', null, fill(say(d.text))), ...(time[k] ? [h('div', { class: 'dt-time' }, h('b', null, '+ ' + ms(time[k])), h('span', { class: 'small dim' }, t('dt.slow', { t: slowText(time[k]) })))] : [h('p', { class: 'small dim' }, t('dt.slowHow'))]), h('p', { class: 'small dt-fact' }, say(d.fact)), h('div', { class: 'row spread' }, btn(t('ui.back'), () => (i ? go(i - 1) : close()), { cls: 'ghost', id: 'dt-back' }), btn(t(i + 1 < STATIONS.length ? 'dt.next' : 'dt.toEnd'), () => go(i + 1), { cls: 'primary', id: 'dt-next' }))); side.scrollTop = 0; side.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true });
  };
  const finish = () => {
    end = true; i = STATIONS.length - 1; p = 1; trekSeen(); earn(ui, 'trek1', s); audio.play('good', 0.5); const b = pieces(w), top = PARTS_OF.reduce((a, k) => (b[k] > b[a] ? k : a)); draw();
    side.replaceChildren(h('h3', { 'data-id': 'dt-end' }, t('dt.end', { n: ms(all) })), h('p', { class: 'small dim' }, t('dt.feel.' + (all <= 100 ? 'fast' : all <= 400 ? 'ok' : 'slow')) + ' ' + t('dt.slow', { t: slowText(all) })), bars(b, Math.max(...Object.values(b))), h('p', { 'data-id': 'dt-tip' }, t('dt.most', { p: t('dt.p.' + top) }) + ' ' + t('dt.tip.' + (top === 'store' && w.disk !== 'hdd' ? 'store2' : top))), h('div', { class: 'row spread' }, btn(t('dt.fromStart'), () => go(0), { cls: 'ghost', id: 'dt-restart' }), btn(t('ui.close'), () => close(), { cls: 'primary', id: 'dt-done' }))); side.scrollTop = 0; side.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true });
  };
  const close = () => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); el.remove(); back(); };
  const key = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); } else if (e.code === 'ArrowRight' && !end) { e.preventDefault(); go(i + 1); } else if (e.code === 'ArrowLeft') { e.preventDefault(); if (end) go(STATIONS.length - 1); else if (i) go(i - 1); } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); if (end) close(); else go(i + 1); } };
  const co = s?.company, view = { col: CO_COLORS[co?.color ?? 0] ?? CO_COLORS[0], logo: co?.logo ?? 0, sign: co?.name || t('dt.house'), server: z.server || 'WEB-01', place: from, from: z.from.at, to: z.to, disk: w.disk };
  const loop = () => { if (closed) return; requestAnimationFrame(loop); const ts = performance.now(), calm = calmNow(), dt = Math.min(0.1, (ts - last) / 1000); last = ts; if (!calm) { now += dt; p = Math.min(1, p + dt / 2.6); } else p = 1; if (ts - painted < (calm ? 300 : 40)) return; painted = ts; const k = STATIONS[i]; paintTrek(g, k, { ...view, p, now, calm }); clock.textContent = ms(end ? all : sum[i] - time[k] * (1 - p)); };
  ui.game.report.mark('trek'); ui.game.hold = { get i() { return i; }, get end() { return end; } }; ui.close(); ui.root.append(el); addEventListener('keydown', key, true); music.play('y2007'); music.setHeat(0.15); go(0); loop();
}

export function openTune(ui: UI, no: number, back: () => void) {
  const v = LEVELS[no], x = SAYS[v.id], before = pieces(v.way), max = Math.max(...Object.values(before)); let z = new Tune(v);
  const effect = (k: (typeof v.levers)[number]) => { const a = v.way, b = withLevers(a, [k]); switch (k) { case 'edge': return t('dt.fx.km', { a: fmtNum(a.km), b: fmtNum(b.km) }); case 'open': case 'quic': return t('dt.fx.trips', { a: a.trips, b: b.trips }); case 'ssd': return t(a.disk === 'hdd' ? 'dt.fx.ssd' : 'dt.fx.none'); case 'cache': case 'tidy': return t('dt.fx.reads', { a: Math.round(a.reads), b: Math.round(b.reads) }); case 'code': return t('dt.fx.work', { a: ms(a.work), b: ms(b.work) }); case 'cable': return t('dt.fx.cable', { a: fmtNum(Math.round(a.km * a.detour)), b: fmtNum(Math.round(b.km * b.detour)) }); default: return t('dt.fx.radio', { a: t('dt.radio.' + a.radio), b: t('dt.radio.wifi') }); } };
  ui.show({ id: 'tune', title: t('dt.shop'), icon: 'flag', sticky: true, wide: true, cls: 'menu wide-list', back, render: (body) => {
    const l = z.last, best = trekBook().l[no]; body.append(h('div', { class: 'row spread' }, h('h3', null, `${no + 1} · ` + say(x.who)), best ? starRow(best) : null), h('p', { class: 'dt-ask' }, (settings.lang === 'de' ? '«' : '“') + say(x.ask) + (settings.lang === 'de' ? '»' : '”')),
      h('div', { class: 'dt-cols' }, h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('b', null, l ? t('dt.now') : t('dt.today')), h('span', { class: l ? (l.ok ? 'good' : 'bad') : '', 'data-id': 'dt-total' }, h('b', null, ms(l ? l.ms : total(v.way))), ' ', h('span', { class: 'small dim' }, t('dt.goal', { n: ms(v.goal) })))), bars(l ? l.pieces : before, max, l ? before : undefined)),
        h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('b', null, t('dt.levers')), h('span', { class: 'tag', 'data-id': 'dt-coins' }, t('dt.coins', { n: z.left, m: v.coins }))), h('div', { class: 'dt-levers', 'data-id': 'dt-levers' }, v.levers.map((k) => { const on = z.on.includes(k); return h('button', { class: 'dt-lever' + (on ? ' on' : ''), 'data-id': 'dt-v-' + k, disabled: z.done || (!on && LEVERS[k].cost > z.left), 'aria-pressed': on ? 'true' : 'false', onclick: () => { if (z.flip(k)) { audio.play('click', 0.4); ui.renderNow(); } } }, h('b', null, t('dt.v.' + k)), h('span', { class: 'dt-cost', title: t('dt.cost', { n: LEVERS[k].cost }) }, Array.from({ length: LEVERS[k].cost }, () => h('i'))), h('span', { class: 'small dim' }, effect(k))); })))),
      l ? h('div', { class: 'qz-why ' + (l.ok ? 'ok' : 'no'), 'data-id': 'dt-said' }, h('b', null, l.ok ? [starRow(z.stars), ' ', t('dt.won')] : t('dt.miss', { n: ms(l.ms - v.goal) })), h('p', null, l.ok ? say(x.tip) : t('dt.missHelp')), l.ok && costOf(z.on) > parOf(v) ? h('p', { class: 'small dim' }, t('dt.cheaper', { n: parOf(v) })) : null) : h('p', { class: 'small dim' }, t('dt.how')),
      h('div', { class: 'row right wrap' }, btn(t('ui.back'), back, { cls: 'ghost', id: 'dt-leave' }), z.done ? [btn(t('td.again'), () => { z = new Tune(v); ui.renderNow(); }, { id: 'dt-retry' }), no + 1 < LEVELS.length ? btn(t('dt.nextOne'), () => openTune(ui, no + 1, back), { cls: 'primary', id: 'dt-more' }) : null] : btn(t('dt.try'), () => { const r = z.go(); if (!r) return; audio.play(r.ok ? 'good' : 'error', 0.5); if (r.ok) { const b = trekDone(no, z.stars), s = ui.game.session?.state; if (b.l.every((n) => n > 0)) earn(ui, 'trek2', s); if (b.l.every((n) => n === 3)) earn(ui, 'trek3', s); } ui.renderNow(); }, { cls: 'primary', id: 'dt-try', disabled: !z.on.length })));
  } });
}
