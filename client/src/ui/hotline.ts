// The hotline on the screen: whoever is calling on the left with what is left of their patience, the conversation in the
// middle, the questions below it, and on the right the four things one can advise.
import type { Mood } from '@dcs/shared';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, h } from '../dom';
import { ALL_CASES, Hotline, hotBook, hotDone, hotNote } from '../hotline';
import { t } from '../i18n';
import { music } from '../music';
import { FACE } from '../pix/faces';
import { stranger } from '../pix/stranger';
import { starRow } from '../puzzlebest';
import type { Two } from '../quizbank';
import { settings } from '../settings';
import { eraSaid } from './eraparts';
import { goOn } from './trio';
import { icon } from './icons';
import type { Trial } from '../trio';
import type { UI } from './ui';

const say = (x: Two) => (typeof x === 'string' ? x : x[settings.lang === 'de' ? 0 : 1]);
export function hotPage(ui: UI, body: HTMLElement, back: () => void) {
  const b = hotBook(), n = b.ok.length;
  body.append(h('div', { class: 'qz-page' }, h('div', { class: 'grow' }, eraSaid('luca', 's', t(n ? 'ho.again' : 'ho.intro'), t('tale.who.luca'))), h('div', { class: 'col' }, h('span', { class: 'tag' + (n >= ALL_CASES.length ? ' good' : ''), 'data-id': 'ho-known' }, t('ho.known', { n, m: ALL_CASES.length })), h('span', { class: 'tag' + (b.sharp.length >= ALL_CASES.length ? ' good' : ''), 'data-id': 'ho-sharp' }, t('ho.sharp', { n: b.sharp.length })), b.best ? h('span', { class: 'tag', 'data-id': 'ho-best' }, t('ho.best', { n: b.best })) : null)),
    h('ul', { class: 'small' }, ['r1', 'r2', 'r3'].map((k) => h('li', null, t('ho.' + k)))), h('div', { class: 'row' }, btn([icon('phone'), t('ho.start')], () => openHotline(ui, back), { cls: 'good', id: 'ho-go' })));
}

export function openHotline(ui: UI, back: () => void, trial?: Trial) {
  let points: number | null = null;
  const fresh = () => (trial ? new Hotline(trial.seed) : new Hotline(1 + Math.floor(Math.random() * 2e9), hotBook().ok)); let z = fresh(), closed = false, now = 0, last = performance.now(), talk = 0, painted = 0; const log: { me: boolean; text: string }[] = [];
  const cv = h('canvas', { width: FACE, height: FACE, class: 'ho-face', 'data-id': 'ho-face' }) as HTMLCanvasElement, g = cv.getContext('2d')!, name = h('b', { 'data-id': 'ho-name' }), manner = h('span', { class: 'small dim' }), hearts = h('div', { class: 'hearts', 'data-id': 'ho-hearts' }), chat = h('div', { class: 'ho-chat', 'data-id': 'ho-chat' }), asks = h('div', { class: 'ho-asks', 'data-id': 'ho-asks' }), fixes = h('div', { class: 'ho-fixes', 'data-id': 'ho-fixes' }), lamps = h('div', { class: 'ho-lamps' }), tally = h('span', { class: 'small', 'data-id': 'ho-points' }), box = h('div', { class: 'era-box' });
  const el = h('div', { class: 'era hotline', 'data-id': 'hotline' }, h('div', { class: 'era-top' }, h('b', null, t('ho.title')), lamps, tally, h('span', { class: 'grow' }), btn(icon('x'), () => close(), { cls: 'small ghost', id: 'ho-close', title: t('ui.back') })),
    h('div', { class: 'ho-main' }, h('div', { class: 'ho-who' }, cv, name, manner, hearts), h('div', { class: 'ho-mid' }, chat, asks), h('div', { class: 'ho-side' }, h('b', { class: 'small' }, t('ho.advice')), fixes)), box);
  const mood = (): Mood => { const c = z.call; return c.over === 'solved' ? 'l' : c.over === 'gone' || c.patience <= 1 ? 'a' : c.patience <= 2 ? 'w' : c.tried.length ? 'w' : 'n'; };
  const line = (me: boolean, text: string) => { log.push({ me, text }); if (!me) talk = now + Math.min(3, 0.6 + text.length * 0.03); };
  const begin = () => { log.length = 0; const c = z.call; line(true, t('ho.hello.' + (c.seed % 3))); line(false, say(c.what.says[c.says])); audio.play('phone', 0.5); draw(); };
  const ask = (q: number) => { const c = z.call; if (!z.ask(q)) return; line(true, say(c.what.ask[q])); line(false, say(c.cause.a[q])); audio.play('click', 0.4); if (c.patience === 1 && !c.over) line(false, t('ho.last.' + (c.seed % 2))); draw(); };
  const advise = (k: number) => {
    const c = z.call, r = z.advise(k); if (r === null) return; line(true, say(c.what.causes[k].fix) + '.'); line(false, r ? t('ho.yes.' + (c.seed % 4)) : t((c.over ? 'ho.bye.' : 'ho.no.') + ((c.seed + c.tried.length) % (c.over ? 2 : 4)))); audio.play(r ? 'good' : c.over ? 'trip' : 'error', 0.55);
    if (c.over) { const b = hotNote(c); if (r) earn(ui, 'hot1'); if (b.ok.length >= ALL_CASES.length) earn(ui, 'hot-all'); if (b.sharp.length >= 12) earn(ui, 'hot-sharp'); } draw(); if (c.over) asks.querySelector<HTMLButtonElement>('.btn.primary')?.focus();
  };
  const on = () => { if (!z.call.over) return; z.next(); if (z.done) end(); else begin(); };
  const draw = () => {
    const c = z.call, m = c.what; name.textContent = c.name; manner.textContent = t('ho.m.' + c.manner); tally.textContent = t('ho.points', { n: z.points }); hearts.replaceChildren(h('span', { class: 'on' }, '♥'.repeat(c.patience)), h('span', { class: 'off' }, '♥'.repeat(Math.max(0, { calm: 6, normal: 5, hurry: 4 }[c.manner] - c.patience))));
    lamps.replaceChildren(...z.calls.map((x, i) => h('i', { class: x.over === 'solved' ? 'ok' : x.over ? 'no' : i === z.i ? 'on' : '' }))); chat.replaceChildren(...log.map((l) => h('p', { class: l.me ? 'me' : 'them' }, l.text))); chat.scrollTop = chat.scrollHeight;
    asks.replaceChildren(...(c.over ? [h('div', { class: 'qz-why ' + (c.over === 'solved' ? 'ok' : 'no'), 'data-id': 'ho-tip' }, h('b', null, c.over === 'solved' ? t('ho.plus', { n: c.points }) : t('ho.was', { f: say(c.cause.fix) })), ' ', h('span', null, say(c.cause.tip))), h('div', { class: 'row right' }, btn(t(z.i + 1 >= z.calls.length ? 'qz.toEnd' : 'ho.next'), on, { cls: 'primary', id: 'ho-next' }))] : m.ask.map((q, i) => h('button', { class: 'ho-q', 'data-id': 'ho-q-' + i, disabled: !z.canAsk(i), onclick: () => ask(i) }, h('span', { class: 'qz-key' }, String(i + 1)), h('span', null, say(q))))));
    fixes.replaceChildren(...c.order.map((k, i) => { const x = m.causes[k], wrong = c.tried.includes(k), right = !!c.over && x === c.cause; return h('button', { class: 'ho-f' + (right ? ' right' : wrong ? ' wrong' : ''), 'data-id': 'ho-f-' + k, disabled: !!c.over || wrong, onclick: () => advise(k) }, h('span', { class: 'qz-key' }, right ? '✔' : wrong ? '✖' : 'ABCD'[i]), h('span', null, say(x.fix))); }));
  };
  const end = () => {
    const n = z.stars(), best = z.points > hotBook().best, b = hotDone(z.points); points = (z.points / 24) * 100; audio.play(n ? 'good' : 'ui', 0.6); box.classList.add('on'); box.replaceChildren(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'ho-end' }, starRow(n)), h('b', null, t('ho.points', { n: z.points }), best ? [' ', h('span', { class: 'tag good' }, t('er.best'))] : null)), eraSaid('luca', n > 1 ? 'l' : 's', t('ho.end.' + n), t('tale.who.luca')),
      h('div', { class: 'list', 'data-id': 'ho-list' }, z.calls.map((c) => h('div', { class: 'item' }, h('div', { class: 'grow' }, h('b', null, c.name), h('div', { class: 'small ' + (c.over === 'solved' ? 'good' : 'bad') }, say(c.cause.fix))), h('span', { class: 'small dim' }, t(c.asked.length === 1 ? 'ho.asked1' : 'ho.asked', { n: c.asked.length })), h('span', { class: 'tag' }, '+' + c.points)))),
      h('div', { class: 'row right wrap' }, h('span', { class: 'small dim grow' }, t('ho.known', { n: b.ok.length, m: ALL_CASES.length })), ...(trial ? [goOn(() => close())] : [btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'ho-back' }), btn(t('td.again'), () => { box.classList.remove('on'); box.replaceChildren(); z = fresh(); begin(); }, { cls: 'primary', id: 'ho-again' })]))); box.scrollTop = 0; box.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true });
  };
  const close = () => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); el.remove(); if (trial) trial.done(points); else back(); };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.repeat) return; const open = box.classList.contains('on'), n = /^(Digit|Numpad)([1-5])$/.exec(e.code), a = ['KeyA', 'KeyB', 'KeyC', 'KeyD'].indexOf(e.code);
    if (n && !open) { e.preventDefault(); ask(Number(n[2]) - 1); } else if (a >= 0 && !open) { e.preventDefault(); advise(z.call.order[a]); } else if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); (open ? box : asks).querySelector<HTMLButtonElement>('.btn.primary')?.click(); }
  };
  const loop = () => { if (closed) return; requestAnimationFrame(loop); const ts = performance.now(); now += Math.min(0.1, (ts - last) / 1000); last = ts; if (ts - painted < 60) return; painted = ts; stranger(g, z.call.seed, mood(), now, now < talk); };
  ui.game.report.mark('hotline'); ui.game.hold = { get z() { return z; } }; ui.close(); ui.root.append(el); addEventListener('keydown', key, true); music.play('y2007'); music.setHeat(0.3); begin(); loop();
}
