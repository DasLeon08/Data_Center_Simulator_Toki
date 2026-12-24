// The cable-tangle championship: the page among the quick rounds, and the tangle itself. One drags plugs with the mouse
// or a finger; with the keys, Tab chooses a plug and the arrows push it.
import { KNOTS, KNOT_H, KNOT_W, KnotGame, dayKnot, fixedKnot, makeKnot, todayKey, todayLeftMs, type Tangle } from '@dcs/shared';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, fmtDur, h, isTouch } from '../dom';
import { t } from '../i18n';
import { knotBook, knotDayDone, knotDone, knotOpen, knotStars, knotToday } from '../knotbest';
import { music } from '../music';
import { paintKnot } from '../pix/knot';
import { calmNow } from '../pix/pal';
import { starRow } from '../puzzlebest';
import { goOn } from './trio';
import { icon } from './icons';
import type { Trial } from '../trio';
import type { UI } from './ui';

const moves = (n: number) => t(n === 1 ? 'kn.move1' : 'kn.moves', { n });
export function knotPage(ui: UI, body: HTMLElement, back: () => void) {
  const b = knotBook(), day = knotToday(b), date = todayKey(Date.now()), k = dayKnot(date), next = b.l.findIndex((x) => !x);
  body.append(h('div', { class: 'row spread' }, h('p', { class: 'dim grow' }, t('kn.intro')), h('span', { class: 'tag' + (knotStars(b) === KNOTS.length * 3 ? ' good' : ''), 'data-id': 'kn-stars' }, `★ ${knotStars(b)} / ${KNOTS.length * 3}`)),
    h('div', { class: 'item sc-row' + (day.best ? ' won' : ''), 'data-id': 'kn-day' }, h('div', { class: 'grow' }, h('b', null, t('kn.day'), day.best ? h('span', { class: 'tag' }, starRow(day.best.stars), ' ' + moves(day.best.moves)) : null, day.row > 1 ? h('span', { class: 'tag good' }, t('call.row', { n: day.row })) : null), h('span', { class: 'small dim' }, t('kn.dayText', { n: k.n, t: fmtDur(todayLeftMs(Date.now()) / 1000) }))),
      btn([icon('play'), t(day.best ? 'td.again' : 'menu.start')], () => openKnot(ui, 0, back), { cls: 'good small', id: 'kn-go-day' })),
    h('div', { class: 'kn-grid', 'data-id': 'kn-grid' }, KNOTS.map(([n], i) => h('button', { class: 'kn-lvl' + (b.l[i] ? ' won' : '') + (i === next ? ' next' : ''), 'data-id': 'kn-l' + (i + 1), disabled: !knotOpen(i, b), title: t('kn.plugs', { n }), onclick: () => openKnot(ui, i + 1, back) }, h('b', null, String(i + 1)), knotOpen(i, b) ? starRow(b.l[i]) : icon('lock')))));
}

export function openKnot(ui: UI, level: number, back: () => void, trial?: Trial) {
  let points: number | null = null;
  const date = todayKey(Date.now()), k: Tangle = trial ? makeKnot(trial.seed, trial.lvl, trial.lvl % 3) : level ? fixedKnot(level) : dayKnot(date), cv = h('canvas', { width: KNOT_W, height: KNOT_H, class: 'kn-cv', 'data-id': 'kn-cv' }) as HTMLCanvasElement, g = cv.getContext('2d')!;
  let e = new KnotGame(k), held = -1, mark = -1, from = { x: 0, y: 0 }, closed = false, now = 0, last = performance.now(), won = 0, was = e.state.n, sig = '';
  const stats = h('div', { class: 'era-stats', 'data-id': 'kn-stats' }), line = h('div', { class: 'era-line', 'data-id': 'kn-line' }), box = h('div', { class: 'era-box' }), stage = h('div', { class: 'era-stage' }, cv, box);
  const tip = btn([icon('light'), t('kn.tip')], () => { if (e.tip() < 0) return; audio.play('plug', 0.6); check(); }, { cls: 'small', id: 'kn-tip', title: t('kn.tipHelp') }), again = btn(t('kn.again'), () => restart(), { cls: 'small ghost', id: 'kn-again' });
  const el = h('div', { class: 'era knot', 'data-id': 'knot' }, h('div', { class: 'era-top' }, h('b', null, trial ? t('kn.tab') : level ? t('kn.level', { n: level }) : t('kn.day')), stats, h('span', { class: 'grow' }), tip, again, btn(icon('x'), () => close(), { cls: 'small ghost', id: 'kn-close', title: t('ui.back') })), stage, line);
  const restart = () => { e = new KnotGame(k); held = mark = -1; won = 0; was = e.state.n; box.replaceChildren(); box.classList.remove('on'); say(); };
  const say = () => { line.textContent = e.done ? '' : t(k.fixed.some(Boolean) ? 'kn.helpFixed' : isTouch() ? 'kn.helpTouch' : 'kn.help'); };
  const draw = () => { const s = [e.moves, e.state.n, e.done].join(); if (s === sig) return; sig = s; stats.replaceChildren(h('span', null, icon('swap'), moves(e.moves)), h('span', { class: e.state.n ? 'bad' : 'good', 'data-id': 'kn-left' }, icon(e.state.n ? 'warn' : 'check'), t(e.state.n === 1 ? 'kn.cross1' : 'kn.cross', { n: e.state.n })), h('span', { class: 'dim small' }, '★★★ ≤ ' + k.par[0])); (tip as HTMLButtonElement).disabled = e.done; };
  const check = () => {
    if (e.state.n < was && !e.done) audio.play('click', 0.35); was = e.state.n; draw(); if (!e.done || won) return;
    won = 0.01; held = mark = -1; line.textContent = ''; audio.play('good', 0.7); const n = e.stars(), b = trial ? knotBook() : level ? knotDone(level, n) : knotDayDone(date, n, e.moves); points = Math.max(30, 100 - Math.max(0, e.moves - k.par[0]) * 5 - e.tips * 15);
    earn(ui, 'knot1'); if (b.l.every((x) => x > 0)) earn(ui, 'knot-all'); if (b.l.filter((x) => x === 3).length >= 12) earn(ui, 'knot-stars');
    setTimeout(() => { if (closed || !e.done) return; const next = level && level < KNOTS.length ? level + 1 : 0; box.classList.add('on'); box.replaceChildren(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'kn-end' }, starRow(n)), h('b', null, moves(e.moves))), h('p', null, t('kn.done.' + (e.tips ? 'tip' : n))), h('p', { class: 'small dim' }, n < 3 ? t('kn.need', { n: k.par[0] }) : t('kn.best')),
      trial ? goOn(() => close()) : h('div', { class: 'row right wrap' }, btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'kn-back' }), btn(t('td.again'), () => restart(), { cls: next ? '' : 'primary', id: 'kn-more' }), next ? btn(t('kn.next'), () => { close(true); openKnot(ui, next, back); }, { cls: 'primary', id: 'kn-next' }) : null)); }, calmNow() ? 300 : 1300);
  };
  const close = (on = false) => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); removeEventListener('resize', size); el.remove(); if (trial) trial.done(points); else if (!on) back(); };
  const place = (ev: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * KNOT_W, y: ((ev.clientY - r.top) / r.height) * KNOT_H }; };
  let hand = { x: 0, y: 0 };
  cv.addEventListener('pointerdown', (ev) => { ev.preventDefault(); mark = -1; const p = place(ev), i = e.find(p, isTouch() ? 20 : 14); if (i < 0) return; if (!e.canMove(i)) { if (!e.done) { line.textContent = t('kn.stuck'); audio.play('ui', 0.5); } return; } held = i; from = { ...e.at[i] }; hand = { x: from.x - p.x, y: from.y - p.y }; audio.play('grab', 0.4); try { cv.setPointerCapture(ev.pointerId); } catch { /* without it then */ } });
  cv.addEventListener('pointermove', (ev) => { if (held < 0) { cv.style.cursor = e.canMove(e.find(place(ev), 14)) ? 'grab' : 'default'; return; } const p = place(ev); e.drag(held, { x: p.x + hand.x, y: p.y + hand.y }); draw(); });
  const drop = () => { if (held < 0) return; e.drop(held, from); held = -1; audio.play('drop', 0.35); say(); check(); }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  const DIRS: Record<string, [number, number]> = { ArrowLeft: [-6, 0], KeyA: [-6, 0], ArrowRight: [6, 0], KeyD: [6, 0], ArrowUp: [0, -6], KeyW: [0, -6], ArrowDown: [0, 6], KeyS: [0, 6] };
  const key = (ev: KeyboardEvent) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return; ev.stopImmediatePropagation(); if (ev.code === 'Escape' || ev.code === 'KeyP') { ev.preventDefault(); close(); return; }
    if (e.done) { if (ev.code === 'Enter' || ev.code === 'Space') { ev.preventDefault(); box.querySelector<HTMLButtonElement>('.btn.primary')?.click(); } return; }
    if (ev.code === 'Tab' || ev.code === 'KeyE' || ev.code === 'KeyQ') { ev.preventDefault(); const l = e.at.map((_, i) => i).filter((i) => e.canMove(i)); if (l.length) mark = l[(l.indexOf(mark) + (ev.shiftKey || ev.code === 'KeyQ' ? -1 + l.length : 1) + (mark < 0 && (ev.shiftKey || ev.code === 'KeyQ') ? 1 : 0)) % l.length]; return; }
    const d = DIRS[ev.code]; if (d && mark >= 0) { ev.preventDefault(); const o = { ...e.at[mark] }; e.drag(mark, { x: o.x + d[0], y: o.y + d[1] }); e.drop(mark, o); check(); }
  };
  const size = () => { const r = stage.getBoundingClientRect(), dpr = devicePixelRatio || 1; let z = Math.min((r.width * dpr) / KNOT_W, (r.height * dpr) / KNOT_H); if (dpr < 1.5 && z >= 1 && Math.floor(z) / z > 0.86) z = Math.floor(z); cv.style.width = (KNOT_W * z) / dpr + 'px'; cv.style.height = (KNOT_H * z) / dpr + 'px'; };
  const frame = () => { if (closed) return; const ts = performance.now(), dt = Math.min(0.1, (ts - last) / 1000); last = ts; now += dt; if (won) won += dt; paintKnot(g, e, now, { held, mark, calm: calmNow(), won }); requestAnimationFrame(frame); };
  ui.game.report.mark('knot'); ui.game.hold = { get g() { return e; }, get k() { return k; } }; ui.root.append(el); addEventListener('keydown', key, true); addEventListener('resize', size); music.play('rest'); size(); say(); draw(); requestAnimationFrame(frame);
}
