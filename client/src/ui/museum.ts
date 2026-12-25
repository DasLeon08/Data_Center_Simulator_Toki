// The house museum on the screen: the hall to stroll through, the place one has chosen, what could stand there, what the
// arrangement is worth and why, and the guest book.
import { CUPS, MUSEUM_ENTRY, MUSEUM_FEE, MUSEUM_MIN, MUSEUM_PTS, MUSEUM_SLOTS, MUSEUM_STARS, MUSEUM_THEMES, exhibits, groupPts, kindPts, museumGuests, museumReady, museumScore, tasterName, themeOf, type MuseumTheme, type SimState } from '@dcs/shared';
import { audio } from '../audio';
import { btn, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { MU_H, MU_LEN, MU_SLOT, exhibitUrl, paintMuseum, slotAt, slotX } from '../pix/museum';
import { calmNow } from '../pix/pal';
import { stranger } from '../pix/stranger';
import { FACE } from '../pix/faces';
import { icon } from './icons';
import type { UI } from './ui';

/** What a thing is called. */
export function exhibitName(id: string, s: SimState): string { const [k, x] = id.split(':'); return k === 'f' ? t('fi.' + x) : k === 'c' ? t('fu.' + (x in CUPS ? x : 'cupgate')) : k === 'd' ? t('mu.n.drawing', { n: tasterName(Number(x)) }) : k === 'r' ? (x === 'mond' ? t('mu.n.moon') : t('mu.n.rock', { p: t('sp.n.' + x) })) : x === 'brand' ? t('mu.n.brand', { n: s.brand?.models[0]?.name ?? '' }) : t('mu.n.' + x); }
const signs = (k: MuseumTheme | 'time' | 'row') => t('mu.k.' + k);
let x0 = 0, sel: number | null = 0, only: MuseumTheme | null = null;

/** The way in, on the page of the finds. */
export function museumCard(ui: UI, s: SimState): HTMLElement {
  const n = exhibits(s).length, m = s.museum, r = m ? museumScore(m.slots) : null, back = () => ui.openMgmt('finds');
  return h('div', { class: 'card', 'data-id': 'mu-card' }, h('div', { class: 'row spread' }, h('h4', null, t('mu.title')), r ? h('span', { class: 'tag' + (r.stars >= 4 ? ' good' : '') }, '★'.repeat(r.stars) + '☆'.repeat(MUSEUM_STARS.length - r.stars)) : null), h('span', { class: 'small dim' }, m ? t('mu.sum', { n: fmtNum(m.guests), d: m.last }) : t(n >= MUSEUM_MIN ? 'mu.ready' : 'mu.need', { n, m: MUSEUM_MIN })),
    m || museumReady(s) ? h('div', { class: 'row right' }, btn(t(m ? 'mu.go' : 'mu.look'), () => openMuseum(ui, back), { cls: 'small primary', id: 'mu-open' })) : null);
}

export function openMuseum(ui: UI, back?: () => void) {
  const ses = ui.game.session; if (!ses) return; const s = ses.state; let W = 330, x = x0, want: number | null = null, drag: { x: number; at: number; moved: boolean } | null = null, now = ui.game.now, last = performance.now(), painted = 0; const bound = new WeakSet<HTMLCanvasElement>();
  const clamp = (v: number) => Math.max(0, Math.min(Math.max(0, MU_LEN - W), v)), send = (c: Parameters<typeof ses.send>[0]) => ses.send(c), cv = () => document.querySelector<HTMLCanvasElement>('[data-id="mu-cv"]');
  const choose = (i: number | null) => { sel = i; if (i !== null) { const a = slotX(i); if (a < x + 10 || a + MU_SLOT > x + W - 10) want = clamp(a + MU_SLOT / 2 - W / 2); } ui.renderNow(); };
  const size = () => { const c = cv(); if (!c) return; const r = c.parentElement!.getBoundingClientRect(); if (!r.height) return; const w = Math.max(200, Math.min(MU_LEN, Math.round((MU_H * r.width) / r.height))); if (w !== W) { W = w; x = clamp(x); ui.renderNow(); } };
  const bind = (c: HTMLCanvasElement) => {
    if (bound.has(c)) return; bound.add(c); const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * MU_H] as const; };
    c.addEventListener('pointerdown', (e) => { drag = { x: at(e)[0], at: x, moved: false }; want = null; c.setPointerCapture?.(e.pointerId); e.preventDefault(); }); c.addEventListener('pointermove', (e) => { if (!drag) return; const d = at(e)[0] - drag.x; if (Math.abs(d) > 5) drag.moved = true; if (drag.moved) x = clamp(drag.at - d); });
    c.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (!d || d.moved) return; const [px, py] = at(e), i = slotAt(px + x, py); if (i !== null) choose(i); }); c.addEventListener('pointercancel', () => { drag = null; }); c.addEventListener('wheel', (e) => { e.preventDefault(); want = null; x = clamp(x + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.4); }, { passive: false });
  };
  const key = (e: KeyboardEvent) => { if (!s.museum || (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight')) return; e.preventDefault(); e.stopImmediatePropagation(); choose(Math.max(0, Math.min(MUSEUM_SLOTS - 1, (sel ?? 0) + (e.code === 'ArrowLeft' ? -1 : 1)))); };
  const step = () => {
    if (ui.open !== 'museum' || ui.game.session !== ses) return; requestAnimationFrame(step); const ts = performance.now(), calm = calmNow(); if (ts - painted < (calm && want === null && !drag ? 250 : 31)) return; const dt = Math.min(0.1, (ts - last) / 1000); last = ts; painted = ts; now += dt; const c = cv(); if (!c) return; bind(c);
    if (want !== null) { const d = want - x; if (Math.abs(d) < 1 || calm) { x = want; want = null; } else x += d * Math.min(1, dt * 7); } x = clamp(x); x0 = x; const g = c.getContext('2d'); if (g) paintMuseum(g, s, { x, w: W, now, calm, sel: s.museum ? sel : null, name: signs });
  };
  const put = (id: string | null) => { if (sel === null) return; const had = !!s.museum?.slots[sel]; send({ c: 'museum', a: 'set', i: sel, id }); audio.play(id ? 'drop' : 'click', 0.4); if (id && !had) { const free = s.museum!.slots.findIndex((v, i) => i > sel! && !v); if (free >= 0) { choose(free); return; } } ui.renderNow(); };
  const place = (): HTMLElement => {
    const m = s.museum!, i = sel, id = i === null ? null : m.slots[i]; if (i === null) return h('div', { class: 'card mu-place' }, h('span', { class: 'dim' }, t('mu.pick')));
    const move = (d: number) => btn(d < 0 ? '◀' : '▶', () => { const j = i + d, a = m.slots[i]; if (a) send({ c: 'museum', a: 'set', i: j, id: a }); choose(j); }, { cls: 'small', id: d < 0 ? 'mu-left' : 'mu-right', disabled: !id || i + d < 0 || i + d >= MUSEUM_SLOTS, title: t(d < 0 ? 'mu.left' : 'mu.right') });
    return h('div', { class: 'card mu-place', 'data-id': 'mu-place' }, h('div', { class: 'row spread' }, h('b', null, t(i === 4 || i === 5 ? 'mu.spot' : 'mu.placeN', { n: i + 1 })), h('div', { class: 'row' }, move(-1), move(1), btn(t('mu.clear'), () => put(null), { cls: 'small ghost', id: 'mu-clear', disabled: !id }))),
      id ? h('div', { class: 'mu-item' }, h('img', { src: exhibitUrl(id, s), alt: '' }), h('div', { class: 'grow col' }, h('b', { 'data-id': 'mu-name' }, exhibitName(id, s)), h('span', { class: 'small dim' }, t('mu.k.' + themeOf(id)) + (id.startsWith('f:') ? ' · ' + t('fi.y.' + id.slice(2)) : '')))) : h('span', { class: 'small dim' }, t('mu.empty')));
  };
  const worth = (): HTMLElement => {
    const m = s.museum!, r = museumScore(m.slots), P = MUSEUM_PTS, li = (ok: boolean, text: string, n: number) => h('li', { class: ok ? 'good' : 'dim' }, (ok ? '✔ ' : '· ') + text, ok ? h('b', null, ' +' + n) : null), next = MUSEUM_STARS.find((v) => v > r.pts);
    return h('div', { class: 'card', 'data-id': 'mu-worth' }, h('div', { class: 'row spread' }, h('h4', null, t('mu.worth')), h('span', { class: 'small' }, next ? t('mu.next', { n: r.pts, m: next }) : t('mu.top', { n: r.pts }))), h('ul', { class: 'small mu-list' }, li(r.n > 0, t('mu.w.one', { n: r.n }), r.n * P.one), ...(r.groups.length ? r.groups.map((q) => li(true, t(q.row ? 'mu.w.row' : 'mu.w.group', { k: signs(q.theme), n: q.to - q.from + 1 }), groupPts(q.to - q.from + 1, q.row))) : [li(false, t('mu.w.group0'), 0)]),
      ...(r.lines.length ? r.lines.map((q) => li(true, t('mu.w.time', { n: q.to - q.from + 1 }), (q.to - q.from + 1) * P.time)) : [li(false, t('mu.w.time0'), 0)]), li(r.kinds >= 3, t(r.kinds >= 3 ? 'mu.w.kinds' : 'mu.w.kinds0', { n: r.kinds }), kindPts(r.kinds)), li(r.spots.length > 0, t(r.spots.length ? 'mu.w.spot' : 'mu.w.spot0', { n: r.spots.length }), r.spots.length * P.spot)));
  };
  const store = (): HTMLElement => {
    const m = s.museum!, all = exhibits(s), kinds = MUSEUM_THEMES.filter((k) => all.some((v) => themeOf(v) === k)); if (only && !kinds.includes(only)) only = null; const l = all.filter((v) => !m.slots.includes(v) && (!only || themeOf(v) === only));
    return h('div', { class: 'card', 'data-id': 'mu-store' }, h('div', { class: 'row spread wrap' }, h('h4', null, t('mu.store', { n: all.length - m.slots.filter(Boolean).length })), h('div', { class: 'row chips' }, h('button', { class: 'chip' + (only ? '' : ' on'), 'data-id': 'mu-k-all', onclick: () => { only = null; ui.renderNow(); } }, t('mu.all')), kinds.map((k) => h('button', { class: 'chip' + (only === k ? ' on' : ''), 'data-id': 'mu-k-' + k, onclick: () => { only = k; ui.renderNow(); } }, t('mu.k.' + k))))),
      l.length ? h('div', { class: 'mu-shelf' }, l.map((v) => h('button', { class: 'mu-thing', 'data-id': 'mu-x-' + v.replace(':', '-'), title: exhibitName(v, s), disabled: sel === null, onclick: () => put(v) }, h('span', { class: 'mu-im' }, h('img', { src: exhibitUrl(v, s), alt: '' })), h('span', { class: 'small' }, exhibitName(v, s)), v.startsWith('f:') ? h('span', { class: 'small dim' }, t('fi.y.' + v.slice(2))) : null))) : h('p', { class: 'small dim' }, t('mu.storeEmpty')));
  };
  const book = (): HTMLElement => {
    const m = s.museum!, face = (seed: number) => { const c = h('canvas', { width: FACE, height: FACE, class: 'mu-face' }) as HTMLCanvasElement; stranger(c.getContext('2d')!, seed, 's', 1, false, true); return c; }, best = museumScore(m.slots).stars >= 4 ? 'hi' : 'lo';
    return h('div', { class: 'card', 'data-id': 'mu-book' }, h('h4', null, t('mu.book')), m.book.length ? h('div', { class: 'col' }, m.book.slice(0, 8).map((b) => h('div', { class: 'mu-note' }, face(b.seed), h('div', { class: 'grow col' }, h('span', null, '«' + (b.x ? t(`mu.g.${themeOf(b.x)}.${b.k}`, { x: exhibitName(b.x, s) }) : t(`mu.g.${best}.${b.k}`)) + '»'), h('span', { class: 'small dim' }, t('mu.day', { d: b.d, n: b.n, m: fmtMoney(b.n * MUSEUM_ENTRY) })))))) : h('p', { class: 'small dim' }, t('mu.noBook')));
  };
  ui.show({
    id: 'museum', title: t('mu.title'), icon: 'home', wide: true, cls: 'museum', back, onClose: () => { removeEventListener('keydown', key, true); removeEventListener('resize', size); },
    render: (body) => {
      const m = s.museum, r = m ? museumScore(m.slots) : null; if (m && sel !== null && sel >= MUSEUM_SLOTS) sel = 0;
      body.append(h('div', { class: 'row spread city-top' }, h('div', { class: 'row' }, r ? h('span', { class: 'mu-stars', 'data-id': 'mu-stars', 'data-n': r.stars }, '★'.repeat(r.stars), h('i', null, '★'.repeat(MUSEUM_STARS.length - r.stars))) : null, m ? h('span', { class: 'small', 'data-id': 'mu-guests' }, t('mu.guests', { n: museumGuests(s), m: fmtMoney(museumGuests(s) * MUSEUM_ENTRY) })) : null),
        h('div', { class: 'row' }, m ? btn([icon('team'), t('mu.auto')], () => { send({ c: 'museum', a: 'auto' }); audio.play('drop', 0.4); ui.renderNow(); }, { cls: 'small', id: 'mu-auto', title: t('mu.autoHelp') }) : null, btn('◀', () => { want = clamp((want ?? x) - W * 0.6); }, { cls: 'small', id: 'mu-west' }), btn('▶', () => { want = clamp((want ?? x) + W * 0.6); }, { cls: 'small', id: 'mu-east' }))),
        h('div', { class: 'mu-pic' }, h('canvas', { width: W, height: MU_H, class: 'city-cv', 'data-id': 'mu-cv' })));
      if (!m) { const n = exhibits(s).length, ok = museumReady(s); body.append(h('div', { class: 'card' }, h('p', null, t('mu.intro')), h('p', { class: 'small dim' }, t('mu.need', { n, m: MUSEUM_MIN })), h('div', { class: 'row right' }, btn(t('mu.start', { n: fmtMoney(MUSEUM_FEE) }), () => { send({ c: 'museum', a: 'open' }); sel = 0; ui.renderNow(); }, { cls: 'primary', id: 'mu-start', disabled: !ok || s.money < MUSEUM_FEE })))); return; }
      body.append(h('div', { class: 'mu-cols' }, h('div', { class: 'col' }, place(), worth()), store()), book());
    },
  });
  addEventListener('keydown', key, true); addEventListener('resize', size); requestAnimationFrame(() => { size(); step(); }); ui.game.report.mark('museum');
}
