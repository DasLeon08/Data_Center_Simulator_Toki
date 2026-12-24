// The town in a window: the picture to look through and to drag, how everybody is doing, and who is waving.
import { cityHash, houseOf, townOf, type Contract, type SimState } from '@dcs/shared';
import { audio } from '../audio';
import { btn, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { CITY_H, SLOT, Town, paintCity, type Spot } from '../pix/city';
import { calmNow } from '../pix/pal';
import { icon } from './icons';
import type { UI } from './ui';

const town = new Town();
let from: string | null = null;
/** What happened at the last door, to be read until another one is chosen. */
export interface Visit { id: string; cust: string; svc: string; k: string; n: number; furn?: string; visits: number }
let visit: Visit | null = null;
export function cityVisit(v: Visit) { visit = v; }

/** The line about the town on the page of the customers. */
export function cityCard(ui: UI, s: SimState, back: () => void): HTMLElement {
  const c = s.city?.who ? s.contracts[s.city.who] : null;
  return h('div', { class: 'item', 'data-id': 'city-card' }, icon('home'), h('div', { class: 'grow' }, h('b', null, t('ci.title')), h('div', { class: 'small ' + (c ? 'good' : 'dim') }, c ? t('ci.waves', { c: c.cust }) : t('ci.sub'))), btn(t('ci.open'), () => openCity(ui, back), { cls: 'small' + (c ? ' good' : ''), id: 'city-open' }));
}

export function openCity(ui: UI, back: () => void) {
  const ses = ui.game.session; if (!ses) return; const s = ses.state;
  let W = 420, x = 0, want: number | null = null, sel: Spot | null = null, drag: { x: number; at: number; moved: boolean } | null = null, painted = 0, last = performance.now(), now = 0; const bound = new WeakSet<HTMLElement>();
  if (from !== ses.meta.gid) { from = ses.meta.gid; town.at.clear(); } visit = null; town.sync(s);
  const most = () => Math.max(0, town.width(s) - W), clamp = (v: number) => Math.max(0, Math.min(most(), v)), look = (v: number) => { want = clamp(v - W / 2); };
  const choose = (z: Spot | null, go = false) => { sel = z; if (z?.k !== 'house' || visit?.id !== z.id) visit = null; if (z && go) look(z.k === 'hq' ? 0 : z.k === 'rival' ? town.rivalX() + 30 : town.x(z.id) + 22); audio.play('click', 0.3); ui.renderNow(); };
  const trouble = () => townOf(s).filter((c) => houseOf(s, c) === 'down' || houseOf(s, c) === 'slow').sort((a, b) => Number(houseOf(s, b) === 'down') - Number(houseOf(s, a) === 'down') || town.x(a.id) - town.x(b.id));
  /** The next one with a problem, from where one is looking now. */
  const next = () => { const l = trouble(); if (!l.length) return; const i = sel?.k === 'house' ? l.findIndex((c) => c.id === (sel as { id: string }).id) : -1; choose({ k: 'house', id: l[(i + 1) % l.length].id }, true); };
  const greet = (c: Contract) => { ses.send({ c: 'city', id: c.id }); ui.renderNow(); };
  const words = (c: Contract) => { const st = houseOf(s, c), q = cityHash(c.id + c.cust); return st === 'ok' ? t(`ci.ok.${c.req.svc}.${q % 2}`) : t(`ci.${st}.${q % (st === 'new' ? 2 : 3)}`); };

  const about = (): HTMLElement[] => {
    const z = sel; if (z?.k === 'hq') return [h('b', null, s.company.name || t('ci.hq')), h('span', { class: 'small' }, t('ci.hqText', { n: townOf(s).filter((c) => c.up).length, t: fmtNum(Math.round(townOf(s).filter((c) => c.up).reduce((a, c) => a + c.traffic, 0))) }))];
    if (z?.k === 'rival' && s.rival?.on) return [h('b', null, s.rival.name), h('span', { class: 'small' }, t('ci.rival', { n: Math.round(s.rival.cust) }))];
    const c = z?.k === 'house' ? s.contracts[z.id] : null; if (!c) return [h('span', { class: 'dim' }, t('ci.pick'))]; const st = houseOf(s, c), wave = s.city?.who === c.id, v = visit?.id === c.id ? visit : null;
    const got = v ? t('ci.r.' + v.k, { n: String(v.n).replace('.', t('ci.dot')), m: fmtMoney(v.n), f: v.furn ? t('fu.' + v.furn) : '' }) : '';
    return [h('div', { class: 'row spread' }, h('b', { 'data-id': 'city-name' }, c.cust), h('span', { class: 'tag ' + (st === 'ok' ? 'good' : st === 'down' ? 'bad' : st === 'slow' ? 'warn' : ''), 'data-id': 'city-state' }, t('ci.s.' + st))),
      v ? h('p', { class: 'city-say', 'data-id': 'city-visit' }, t(`ci.w.${v.svc}.${v.visits % 2}`), ' ', h('b', { class: 'good' }, got)) : h('p', { class: 'city-say' }, wave ? t('ci.waves', { c: c.cust }) : '«' + words(c) + '»'),
      h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, t('svc.' + c.req.svc) + ' · ' + t('ci.pay', { n: fmtMoney(c.pay) })), h('div', { class: 'row' }, wave ? btn([icon('heart'), t('ci.go')], () => greet(c), { cls: 'small good', id: 'city-go' }) : null, btn(t('ci.contract'), () => ui.openMgmt('cust'), { cls: 'small', id: 'city-contract' })))];
  };
  const cv = () => document.querySelector<HTMLCanvasElement>('[data-id="city-cv"]');
  const size = () => { const c = cv(); if (!c) return; const r = c.parentElement!.getBoundingClientRect(); if (!r.height) return; const w = Math.max(200, Math.min(900, Math.round((CITY_H * r.width) / r.height))); if (w !== W) { W = w; x = clamp(x); ui.renderNow(); } };
  const bind = (c: HTMLCanvasElement) => {
    if (bound.has(c)) return; bound.add(c); const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * CITY_H] as const; };
    c.addEventListener('pointerdown', (e) => { drag = { x: at(e)[0], at: x, moved: false }; want = null; c.setPointerCapture?.(e.pointerId); e.preventDefault(); });
    c.addEventListener('pointermove', (e) => { if (!drag) return; const d = at(e)[0] - drag.x; if (Math.abs(d) > 5) drag.moved = true; if (drag.moved) x = clamp(drag.at - d); });
    c.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (!d || d.moved) return; const [px, py] = at(e); choose(town.hit(s, px + x, py)); }); c.addEventListener('pointercancel', () => { drag = null; });
    c.addEventListener('wheel', (e) => { e.preventDefault(); want = null; x = clamp(x + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.4); }, { passive: false });
  };
  const key = (e: KeyboardEvent) => { if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return; e.preventDefault(); e.stopImmediatePropagation(); want = clamp((want ?? x) + (e.code === 'ArrowLeft' ? -SLOT : SLOT) * 2); };
  const step = () => {
    if (ui.open !== 'city' || ui.game.session !== ses) return; requestAnimationFrame(step); const ts = performance.now(), calm = calmNow(); if (ts - painted < (calm && want === null && !drag ? 250 : 31)) return; const dt = Math.min(0.1, (ts - last) / 1000); last = ts; painted = ts; now += dt; const c = cv(); if (!c) return; bind(c);
    if (want !== null) { const d = want - x; if (Math.abs(d) < 1 || calm) { x = want; want = null; } else x += d * Math.min(1, dt * 7); } x = clamp(x); if (sel?.k === 'house' && !s.contracts[sel.id]) sel = null; const g = c.getContext('2d'); if (g) paintCity(g, s, town, { x, w: W, now, calm, sel });
  };
  ui.show({
    id: 'city', title: t('ci.title'), icon: 'home', wide: true, cls: 'city', back, onClose: () => { removeEventListener('keydown', key, true); removeEventListener('resize', size); },
    render: (body) => {
      const l = townOf(s), n = (k: string) => l.filter((c) => houseOf(s, c) === k).length, bad = n('down') + n('slow'), w = s.city?.who && s.contracts[s.city.who] ? s.contracts[s.city.who] : null;
      body.append(h('div', { class: 'row spread city-top' }, h('div', { class: 'row' }, h('span', { class: 'good', 'data-id': 'city-ok' }, t('ci.n.ok', { n: n('ok') })), n('new') ? h('span', { class: 'dim' }, t('ci.n.new', { n: n('new') })) : null, n('slow') ? h('span', { class: 'warn' }, t('ci.n.slow', { n: n('slow') })) : null, n('down') ? h('span', { class: 'bad', 'data-id': 'city-down' }, t('ci.n.down', { n: n('down') })) : null),
        h('div', { class: 'row' }, bad ? btn([icon('warn'), t('ci.next')], next, { cls: 'small', id: 'city-next' }) : null, w ? btn([icon('heart'), t('ci.who')], () => choose({ k: 'house', id: w.id }, true), { cls: 'small good', id: 'city-who' }) : null, btn('◀', () => { want = clamp((want ?? x) - W * 0.7); }, { cls: 'small ghost', id: 'city-left', title: t('ci.left') }), btn('▶', () => { want = clamp((want ?? x) + W * 0.7); }, { cls: 'small ghost', id: 'city-right', title: t('ci.right') }))),
        h('div', { class: 'city-pic' }, h('canvas', { width: W, height: CITY_H, class: 'city-cv', 'data-id': 'city-cv' })), h('div', { class: 'card city-card', 'data-id': 'city-info' }, about()));
    },
  });
  addEventListener('keydown', key, true); addEventListener('resize', size); size(); ui.game.report.mark('city'); const w = s.city?.who; if (w && s.contracts[w]) { look(town.x(w) + 22); x = want ?? 0; want = null; } requestAnimationFrame(step);
}
