// The quiz evening on the screen: the page where it begins, the stage with the question beside it, and what one takes home
// at the end. Four kinds of questions: choose, right or wrong, put in order, and estimate.
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { music } from '../music';
import { R as rect } from '../pix/draw';
import { findUrl } from '../pix/finds';
import { calmNow } from '../pix/pal';
import { QUIZ_H, QUIZ_W, paintQuiz, type QuizShow } from '../pix/quiz';
import { starRow } from '../puzzlebest';
import { ALL, Quiz, UNITS, quizBook, quizNote, quizOver, type Answer, type Joker } from '../quiz';
import { BANK, type Two } from '../quizbank';
import { settings } from '../settings';
import { eraSaid } from './eraparts';
import { goOn } from './trio';
import { icon } from './icons';
import type { Trial } from '../trio';
import type { UI } from './ui';

const say = (x: Two) => (typeof x === 'string' ? x : x[settings.lang === 'de' ? 0 : 1]);
const JOKER_ICON: Record<Joker, string> = { half: 'light', ask: 'phone', swap: 'swap' };
/** The words of a question, and of its answers (for a picture they come from the collection of finds). */
const asks = (z: Quiz) => (z.q.k === 'p' ? t('qz.pic') : say(z.q.q)), word = (z: Quiz, i: number) => (z.q.k === 'p' ? t('fi.' + (z.q.a[i] as string)) : z.q.k === 'f' ? t(i ? 'qz.false' : 'qz.true') : say(z.q.a[i])), why = (z: Quiz) => (z.q.k === 'p' ? t('fi.f.' + z.q.id.slice(4)) : say(z.q.x));
const amount = (e: NonNullable<Quiz['q']['e']>, v: number) => (e.year ? String(v) : fmtNum(v) + ' ' + say(e.u));

export function quizPage(ui: UI, body: HTMLElement, back: () => void) {
  const b = quizBook(), n = b.ok.length;
  body.append(h('div', { class: 'qz-page' }, h('div', { class: 'grow' }, eraSaid('ruth', 's', t(b.games ? 'qz.again' : 'qz.intro'), t('tale.who.ruth'))), h('div', { class: 'col' }, h('span', { class: 'tag' + (b.best >= UNITS ? ' good' : ''), 'data-id': 'qz-best' }, t('qz.best', { n: b.best, m: UNITS })), h('span', { class: 'tag' + (n >= ALL.length ? ' good' : ''), 'data-id': 'qz-known' }, t('qz.known', { n, m: ALL.length })))),
    h('ul', { class: 'small' }, ['r1', 'r2', 'r3'].map((k) => h('li', null, t('qz.' + k)))),
    h('div', { class: 'row wrap' }, btn([icon('play'), t('qz.alone')], () => openQuiz(ui, 1, back), { cls: 'good', id: 'qz-one' }), btn([icon('team'), t('qz.two')], () => openQuiz(ui, 2, back), { id: 'qz-two' })));
}

export function openQuiz(ui: UI, players: 1 | 2, back: () => void, trial?: Trial) {
  let points: number | null = null;
  const fresh = () => (trial ? new Quiz(1, trial.seed) : new Quiz(players, 1 + Math.floor(Math.random() * 2e9), quizBook().seen)), names = [ui.game.app.playerName(), t('qz.guest')]; let z = fresh(), closed = false, mood: QuizShow['mood'] = 'ask', at = 0, now = 0, last = performance.now(), order: number[] = [], value = 0;
  const cv = h('canvas', { width: QUIZ_W, height: QUIZ_H, class: 'qz-cv', 'data-id': 'qz-stage' }) as HTMLCanvasElement, g = cv.getContext('2d')!, panel = h('div', { class: 'qz-panel', 'data-id': 'qz-panel' }), box = h('div', { class: 'era-box' }), who = h('b', { 'data-id': 'qz-who' }), count = h('span', { class: 'small', 'data-id': 'qz-count' });
  const el = h('div', { class: 'era quiz', 'data-id': 'quiz' }, h('div', { class: 'era-top' }, who, count, h('span', { class: 'grow' }), btn(icon('x'), () => close(), { cls: 'small ghost', id: 'qz-close', title: t('ui.back') })), h('div', { class: 'qz-main' }, h('div', { class: 'qz-stage' }, cv), panel), box);
  const set = (m: QuizShow['mood']) => { mood = m; at = now; };
  const start = () => { const e = z.q.e; order = z.q.k === 'o' ? z.q.right.slice(0, z.q.fixed) : []; value = e ? Math.round((e.lo + e.hi) / 2 / e.step) * e.step : 0; set('ask'); draw(); };
  const give = (a: Answer) => {
    if (z.last || z.done) return; const id = z.q.id, ok = z.answer(a), b = quizNote(id, ok); set(ok ? 'ok' : 'no'); audio.play(ok ? 'good' : 'trip', 0.6);
    if (ok && b.ok.length >= 60) earn(ui, 'quiz-60'); draw(); panel.querySelector<HTMLButtonElement>('.btn.primary')?.focus();
  };
  const joke = (j: Joker) => { if (!z.joker(j)) return; audio.play(j === 'ask' ? 'phone' : 'offer', 0.45); if (j === 'swap') { start(); return; } if (z.q.k === 'o' && z.q.fixed) order = z.q.right.slice(0, z.q.fixed); if (z.q.e) value = Math.max(z.q.e.lo, Math.min(z.q.e.hi, value)); draw(); };
  const on = () => { if (!z.last) return; if (z.done) { end(); return; } z.next(); start(); };

  // ------------------------------------------------------------------------------------------------ the question
  const choices = () => {
    const q = z.q, l = z.last, n = q.k === 'f' ? 2 : q.a.length;
    return h('div', { class: 'qz-answers' + (n === 2 ? ' two' : ''), 'data-id': 'qz-answers' }, Array.from({ length: n }, (_, i) => { const out = q.out.includes(i), right = i === q.right[0], cls = l ? (right ? ' right' : l.a === i ? ' wrong' : ' faded') : out ? ' faded' : ''; return h('button', { class: 'qz-a' + cls, 'data-id': 'qz-a-' + i, disabled: !!l || out, onclick: () => give(i) }, h('span', { class: 'qz-key' }, l && right ? '✔' : l && l.a === i ? '✖' : String(i + 1)), h('span', null, word(z, i))); }));
  };
  const sorting = () => {
    const q = z.q, l = z.last, tap = (i: number) => { const k = order.indexOf(i); if (k >= 0) { if (k < q.fixed) return; order = order.slice(0, k); } else order.push(i); audio.play('click', 0.35); if (order.length === q.a.length - 1) order.push(q.a.findIndex((_, x) => !order.includes(x))); draw(); };
    return [h('div', { class: 'qz-answers', 'data-id': 'qz-answers' }, (l ? q.right : q.a.map((_, i) => i)).map((i, row) => { const k = order.indexOf(i), ok = k === q.right.indexOf(i); return h('button', { class: 'qz-a' + (l ? (ok ? ' right' : ' wrong') : k >= 0 ? ' set' : ''), 'data-id': 'qz-a-' + i, disabled: !!l || (k >= 0 && k < q.fixed), onclick: () => tap(i) }, h('span', { class: 'qz-key' }, l ? String(row + 1) : k < 0 ? '·' : String(k + 1)), h('span', { class: 'grow' }, word(z, i)), l && !ok ? h('span', { class: 'small' }, t('qz.yours', { n: k + 1 })) : null); })),
      l ? null : h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, t('qz.sort')), btn(t('qz.done'), () => give([...order]), { cls: 'primary', id: 'qz-done', disabled: order.length < q.a.length }))];
  };
  const guess = () => {
    const e = z.q.e!, l = z.last, show = h('b', { class: 'qz-value', 'data-id': 'qz-value' }, amount(e, value)), put = (v: number) => { value = Math.max(e.lo, Math.min(e.hi, Math.round(v / e.step) * e.step)); show.textContent = amount(e, value); bar.value = String(value); };
    const bar = h('input', { type: 'range', class: 'qz-range', min: String(e.lo), max: String(e.hi), step: String(e.step), 'data-id': 'qz-range', disabled: !!l, oninput: () => put(Number(bar.value)) }) as HTMLInputElement; bar.value = String(value); const at_ = (v: number) => Math.max(0, Math.min(100, ((v - e.lo) / (e.hi - e.lo)) * 100)) + '%';
    if (l) return h('div', { class: 'col', 'data-id': 'qz-answers' }, h('div', { class: 'qz-scale' }, h('i', { class: 'zone', style: `left:${at_(e.n - e.tol)};right:calc(100% - ${at_(e.n + e.tol)})` }), h('i', { class: 'mark' + (l.ok ? ' ok' : ''), style: 'left:' + at_(l.a as number) }), h('i', { class: 'aim', style: 'left:' + at_(e.n) })), h('div', { class: 'row spread' }, h('span', { class: l.ok ? 'good' : 'bad' }, t('qz.guess', { v: amount(e, l.a as number) })), h('b', { 'data-id': 'qz-real' }, t('qz.real', { v: amount(e, e.n) }))));
    return h('div', { class: 'col', 'data-id': 'qz-answers' }, h('div', { class: 'row center' }, btn('−', () => put(value - e.step), { cls: 'small', id: 'qz-less' }), show, btn('+', () => put(value + e.step), { cls: 'small', id: 'qz-more' })), bar, h('div', { class: 'row spread small dim' }, h('span', null, amount(e, e.lo)), h('span', null, amount(e, e.hi))), h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, t('qz.near', { v: (e.year ? String(e.tol) : fmtNum(e.tol)) })), btn(t('qz.done'), () => give(value), { cls: 'primary', id: 'qz-done' })));
  };
  const draw = () => {
    const q = z.q, l = z.last, p = z.p; who.textContent = players > 1 ? t('qz.turn', { p: names[z.turn] }) : t('qz.title'); count.textContent = t('qz.count', { n: p.units, m: UNITS });
    const y = q.says, said = y && !l ? h('div', { class: 'qz-says', 'data-id': 'qz-says' }, eraSaid(y.who as 'mara', y.sure ? 's' : 'n', t((y.sure ? 'qz.sure.' : 'qz.maybe.') + (q.k === 'o' ? 'o' : 'c'), { a: q.e ? amount(q.e, y.v) : word(z, y.v) }), t('tale.who.' + y.who))) : null;
    panel.replaceChildren(...([h('div', { class: 'row spread' }, h('span', { class: 'tag' }, t('qz.t.' + q.t)), h('span', { class: 'small dim' }, t('qz.l.' + q.l))),
      q.k === 'p' ? h('div', { class: 'qz-pic' }, h('img', { src: findUrl(q.id.slice(4)), alt: '', 'data-id': 'qz-pic' }), h('p', { class: 'qz-q', 'data-id': 'qz-q' }, asks(z))) : h('p', { class: 'qz-q', 'data-id': 'qz-q' }, asks(z)),
      ...[q.k === 'o' ? sorting() : q.e ? guess() : choices()].flat(), said,
      l ? h('div', { class: 'qz-why ' + (l.ok ? 'ok' : 'no'), 'data-id': 'qz-why' }, h('b', null, t((l.ok ? 'qz.ok.' : 'qz.no.') + (z.asked.length % 5))), ' ', h('span', null, why(z))) : null,
      l ? h('div', { class: 'row right' }, !l.ok && p.fuses > 0 ? h('span', { class: 'small bad grow' }, t(p.fuses > 1 ? 'qz.fuses' : 'qz.fuse', { n: p.fuses })) : null, btn(t(z.done ? 'qz.toEnd' : 'qz.next'), on, { cls: 'primary', id: 'qz-next' }))
        : h('div', { class: 'row wrap qz-jokers', 'data-id': 'qz-jokers' }, (['half', 'ask', 'swap'] as Joker[]).map((j) => btn([icon(JOKER_ICON[j]), t(`qz.j.${j}${j === 'half' ? '.' + (q.k === 'o' ? 'o' : q.e ? 'e' : 'c') : ''}`)], () => joke(j), { cls: 'small' + (p.jokers.includes(j) ? '' : ' used'), id: 'qz-j-' + j, disabled: !z.can(j) })))] as (HTMLElement | null)[]).filter((x): x is HTMLElement => !!x)); panel.scrollTop = 0;
  };

  // ------------------------------------------------------------------------------------------------ the end
  const end = () => {
    const best = Math.max(...z.players.map((p) => p.units)), mine = players > 1 ? best : z.p.units, n = z.stars(z.players.find((p) => p.units === best)), w = z.winner(), b = quizOver(players > 1 ? z.players[0].units : mine); set(n || players > 1 ? 'end' : 'ask'); audio.play(n ? 'good' : 'ui', 0.6);
    points = (z.p.units / UNITS) * 100; const full = z.players[0].units >= UNITS; if (full) { earn(ui, 'quiz1'); if (!z.players[0].wrong.length && z.players[0].jokers.length === 3) earn(ui, 'quiz-clean'); }
    const miss = [...new Set(z.players.flatMap((p) => p.wrong))].slice(0, 6), text = (id: string) => { if (id.startsWith('pic-')) return [t('qz.pic'), t('fi.' + id.slice(4))]; const q = BANK.find((x) => x.id === id)!; return [say(q.q), q.k === 'c' ? say(q.a[0]) : q.k === 'f' ? t(q.a ? 'qz.true' : 'qz.false') : q.k === 'o' ? q.a.map(say).join(' → ') : amount({ ...q, step: 1, year: !!q.year }, q.n)]; };
    box.classList.add('on'); box.replaceChildren(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'qz-end' }, players > 1 ? (w < 0 ? t('du.draw') : t('du.wins', { p: names[w] })) : starRow(n)), h('b', null, players > 1 ? z.players.map((p) => p.units).join(' : ') : t('qz.count', { n: mine, m: UNITS }))), eraSaid('ruth', n > 1 ? 's' : 'n', t('qz.end.' + n), t('tale.who.ruth')),
      ...(miss.length ? [h('h3', null, t('qz.learned')), h('div', { class: 'list', 'data-id': 'qz-learned' }, miss.map((id) => { const [q, a] = text(id); return h('div', { class: 'item' }, h('div', { class: 'grow' }, h('span', { class: 'small dim' }, q), h('div', { class: 'good' }, a))); }))] : []),
      h('div', { class: 'row right wrap' }, h('span', { class: 'small dim grow' }, t('qz.known', { n: b.ok.length, m: ALL.length })), ...(trial ? [goOn(() => close())] : [btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'qz-back' }), btn(t('td.again'), () => { box.classList.remove('on'); box.replaceChildren(); z = fresh(); start(); }, { cls: 'primary', id: 'qz-again' })]))); box.scrollTop = 0; box.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true });
  };
  const close = () => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); removeEventListener('resize', size); el.remove(); if (trial) trial.done(points); else back(); };
  const key = (e: KeyboardEvent) => {
    e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.repeat && e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return;
    const n = /^(Digit|Numpad)([1-4])$/.exec(e.code); if (n && !box.classList.contains('on')) { e.preventDefault(); const l = panel.querySelectorAll<HTMLButtonElement>('.qz-a'); l[Number(n[2]) - 1]?.click(); return; }
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && z.q.e && !z.last && document.activeElement !== panel.querySelector('.qz-range')) { e.preventDefault(); panel.querySelector<HTMLButtonElement>(`[data-id="${e.code === 'ArrowLeft' ? 'qz-less' : 'qz-more'}"]`)?.click(); return; }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); (box.classList.contains('on') ? box : panel).querySelector<HTMLButtonElement>('.btn.primary:not(:disabled)')?.click(); }
  };
  const size = () => { const f = cv.parentElement!, d = devicePixelRatio || 1; let k = Math.min(f.clientWidth / QUIZ_W, f.clientHeight / QUIZ_H) * d; if (d < 1.5 && k >= 1 && Math.floor(k) / k > 0.8) k = Math.floor(k); cv.style.width = (QUIZ_W * k) / d + 'px'; cv.style.height = (QUIZ_H * k) / d + 'px'; };
  const loop = () => { if (closed) return; const ts = performance.now(); now += Math.min(0.1, (ts - last) / 1000); last = ts; rect(g, '#000000', 0, 0, QUIZ_W, QUIZ_H); paintQuiz(g, { players: z.players, turn: z.turn, mood, since: now - at, calm: calmNow(), me: names[0] }, now); requestAnimationFrame(loop); };
  ui.game.report.mark('quiz'); ui.game.hold = { get z() { return z; } }; ui.close(); ui.root.append(el); addEventListener('keydown', key, true); addEventListener('resize', size); music.play('y1970'); music.setHeat(0.35); start(); size(); loop();
}
