// The cookbook of mishaps on the screen: a page with ten cases that really happened, and the case itself with its picture
// on the left, the clock of the outage, the trust of the customers, and three choices three times.
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { music } from '../music';
import { PANNEN, type Panne } from '../pannenbank';
import { PANNE_MAX, SILVER_TRUST, GOLD_TRUST, Shift, bestOf, panneBook, panneDone, panneStars, starsOf } from '../pannen';
import { PN_H, PN_W, paintPanne, panneUrl } from '../pix/panne';
import { starRow } from '../puzzlebest';
import type { Two } from '../quizbank';
import { settings } from '../settings';
import { calmNow } from '../pix/pal';
import { eraSaid } from './eraparts';
import { icon } from './icons';
import type { UI } from './ui';

const say = (x: Two) => (typeof x === 'string' ? x : x[settings.lang === 'de' ? 0 : 1]);
/** Minutes as people say them: 45 min, 2 h 10 min, 3 days. */
const span = (min: number) => (min >= 2880 ? t('pn.days', { n: Math.round(min / 1440) }) : min >= 60 ? (min % 60 ? t('pn.hm', { h: Math.floor(min / 60), m: min % 60 }) : t('pn.h', { h: min / 60 })) : t('pn.m', { m: min }));

export function pannePage(ui: UI, body: HTMLElement, back: () => void) {
  const b = panneBook(), n = Object.keys(b).length;
  body.append(h('div', { class: 'qz-page' }, h('div', { class: 'grow' }, eraSaid('ruth', 's', t(n >= PANNEN.length ? 'pn.again' : 'pn.intro'), t('tale.who.ruth'))), h('div', { class: 'col' }, h('span', { class: 'tag' + (n >= PANNEN.length ? ' good' : ''), 'data-id': 'pn-read' }, t('pn.read', { n, m: PANNEN.length })), h('span', { class: 'tag' + (panneStars(b) >= PANNE_MAX ? ' good' : ''), 'data-id': 'pn-stars' }, t('pn.stars', { n: panneStars(b), m: PANNE_MAX })))),
    h('div', { class: 'cards pn-cards', 'data-id': 'pn-cards' }, PANNEN.map((p) => h('button', { class: 'card pn-card' + (b[p.id] ? ' read' : ''), 'data-id': 'pn-' + p.id, onclick: () => openPanne(ui, p, back) }, h('img', { src: panneUrl(p.id, !!b[p.id]), alt: '', width: PN_W, height: PN_H }), h('b', null, say(p.title)), h('span', { class: 'row spread' }, h('span', { class: 'small dim' }, String(p.year)), b[p.id] ? h('span', { class: 'small' }, starRow(b[p.id])) : h('span', { class: 'small dim' }, t('pn.new')))))));
}

export function openPanne(ui: UI, p: Panne, back: () => void) {
  let z = new Shift(p), closed = false, begun = false, now = 0, last = performance.now(), painted = 0, k = 0, aim = 0;
  const cv = h('canvas', { width: PN_W, height: PN_H, class: 'pn-pic', 'data-id': 'pn-pic' }) as HTMLCanvasElement, g = cv.getContext('2d')!, clock = h('b', { class: 'pn-clock', 'data-id': 'pn-clock' }), bar = h('i'), trust = h('span', { class: 'small', 'data-id': 'pn-trust' }), text = h('div', { class: 'pn-text', 'data-id': 'pn-text' }), lamps = h('span', { class: 'ho-lamps' });
  const el = h('div', { class: 'era panne', 'data-id': 'panne' }, h('div', { class: 'era-top' }, h('b', null, say(p.title)), h('span', { class: 'small dim' }, say(p.date)), lamps, h('span', { class: 'grow' }), btn(icon('x'), () => close(), { cls: 'small ghost', id: 'pn-close', title: t('ui.back') })),
    h('div', { class: 'pn-main' }, h('div', { class: 'pn-side' }, cv, h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, t('pn.down')), clock), h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, t('pn.trust')), trust), h('div', { class: 'bar pn-bar' }, bar)), text));
  const status = () => { const w = z.now; clock.textContent = span(w.min); trust.textContent = w.tr + ' %'; bar.style.width = w.tr + '%'; bar.className = w.tr >= GOLD_TRUST ? 'good' : w.tr >= SILVER_TRUST ? '' : 'bad'; lamps.replaceChildren(...p.steps.map((_, i) => h('i', { class: i < z.way.length ? 'ok' : i === z.way.length && begun ? 'on' : '' }))); };
  const plus = (min: number, tr: number) => h('div', { class: 'row pn-plus' }, h('span', { class: 'tag' + (min <= 60 ? ' good' : min >= 300 ? ' bad' : '') }, '+ ' + span(min)), tr ? h('span', { class: 'tag ' + (tr > 0 ? 'good' : 'bad') }, t('pn.trust') + ' ' + (tr > 0 ? '+' : '−') + Math.abs(tr)) : null);
  const show = (...kids: (HTMLElement | null)[]) => { text.replaceChildren(...kids.filter((x): x is HTMLElement => !!x)); text.scrollTop = 0; status(); text.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true }); };
  const draw = () => {
    if (!begun) { show(h('p', { class: 'pn-lead' }, say(p.intro)), h('p', { class: 'small dim' }, t('pn.how')), h('div', { class: 'row right' }, btn(t('pn.begin'), () => { begun = true; audio.play('alarm', 0.35); draw(); }, { cls: 'primary', id: 'pn-begin' }))); return; }
    if (z.done) { end(); return; }
    const s = z.step; if (z.told) { const w = z.now, fx = w.fx[z.way.length - 1], o = s.opts[z.way[z.way.length - 1]]; show(h('p', { class: 'small dim' }, say(s.text)), h('p', { class: 'pn-did' }, '→ ' + say(o.say)), h('p', { class: 'pn-lead', 'data-id': 'pn-out' }, say(fx.out)), plus(fx.min, fx.tr), w.late ? h('p', { class: 'warn', 'data-id': 'pn-late' }, h('b', null, t('pn.late') + ' '), say(p.late!.out)) : null, w.late ? plus(p.late!.min, p.late!.tr) : null, h('div', { class: 'row right' }, btn(t(z.way.length >= p.steps.length ? 'pn.how2' : 'pn.next'), () => { z.next(); draw(); }, { cls: 'primary', id: 'pn-next' }))); return; }
    show(h('p', { class: 'pn-lead' }, say(s.text)), h('div', { class: 'pn-opts', 'data-id': 'pn-opts' }, z.order[z.way.length].map((q, i) => h('button', { class: 'ho-f', 'data-id': 'pn-o-' + q, onclick: () => pick(q) }, h('span', { class: 'qz-key' }, String(i + 1)), h('span', null, say(s.opts[q].say))))));
  };
  const pick = (q: number) => { if (!z.pick(q)) return; const fx = z.now.fx[z.way.length - 1]; aim = z.way.length / 3 - (fx.tr < 0 ? 0.12 : 0); audio.play(fx.tr < 0 ? 'error' : 'click', 0.45); draw(); };
  const end = () => {
    const n = starsOf(p, z.way), w = z.now, b = panneDone(p.id, n), best = bestOf(p); aim = 1; audio.play(n >= 2 ? 'good' : 'ui', 0.6); if (Object.keys(b).length >= PANNEN.length) earn(ui, 'panne-all'); if (panneStars(b) >= PANNE_MAX) earn(ui, 'panne-gold');
    const hint = n === 3 ? 'pn.end3' : w.tr < GOLD_TRUST && w.min <= best * 1.15 ? 'pn.endT' : n === 2 ? 'pn.end2' : 'pn.end1';
    show(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'pn-end' }, starRow(n)), h('b', null, t('pn.you', { t: span(w.min) }))), eraSaid('ruth', n === 3 ? 'l' : n === 2 ? 's' : 'n', t(hint), t('tale.who.ruth')), h('div', { class: 'qz-why ok pn-truth', 'data-id': 'pn-truth' }, h('b', null, t('pn.truth') + ' '), say(p.truth), h('p', { class: 'small' }, h('b', null, t('pn.real') + ' '), typeof p.real === 'number' ? span(p.real) : say(p.real))), h('p', { class: 'pn-lesson', 'data-id': 'pn-lesson' }, icon('book'), h('span', null, h('b', null, t('pn.lesson') + ' '), say(p.lesson))),
      h('div', { class: 'row right wrap' }, btn(t('pn.book'), () => close(), { cls: n === 3 ? 'primary' : '', id: 'pn-back' }), btn(t('td.again'), () => { z = new Shift(p); aim = k = 0; draw(); }, { cls: n === 3 ? 'ghost' : 'primary', id: 'pn-again' })));
  };
  const close = () => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); el.remove(); back(); };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.repeat) return; const n = /^(Digit|Numpad)([1-3])$/.exec(e.code);
    if (n && begun && !z.told && !z.done) { e.preventDefault(); pick(z.order[z.way.length][Number(n[2]) - 1]); } else if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); text.querySelector<HTMLButtonElement>('.btn.primary')?.click(); }
  };
  const loop = () => { if (closed) return; requestAnimationFrame(loop); const ts = performance.now(), dt = Math.min(0.1, (ts - last) / 1000); now += dt; last = ts; k += Math.max(-dt, Math.min(dt * 0.6, aim - k)); if (ts - painted < 60) return; painted = ts; paintPanne(g, p.id, { k: Math.max(0, Math.min(1, k)), now, calm: calmNow() }); };
  ui.game.report.mark('panne'); ui.game.hold = { get z() { return z; } }; ui.close(); ui.root.append(el); addEventListener('keydown', key, true); music.play(p.year <= 1980 ? 'y1970' : p.year <= 1990 ? 'y1986' : 'y2007'); music.setHeat(0.25); draw(); loop();
}
