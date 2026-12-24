// Duty at the firewall: the page among the quick rounds, and the duty itself, which fills the window: the belt, the
// packet's papers, the rules on the board, and two big buttons. Arrow keys or A and D on a PC, a swipe or a tap on a phone.
import { DOORS_NET, GATE_ENDLESS, Gate, HEARTS, SHIFTS, type GateRule, type Packet } from '@dcs/shared';
import { audio } from '../audio';
import { music } from '../music';
import { earn } from '../badges';
import { btn, fmtNum, h, isTouch } from '../dom';
import { t } from '../i18n';
import { GA_H, GA_W, gatePic, type Gone } from '../pix/gate';
import { calmNow } from '../pix/pal';
import { starRow } from '../puzzlebest';
import { scores } from '../scores';
import { eraSaid } from './eraparts';
import { goOn } from './trio';
import { icon } from './icons';
import type { Trial } from '../trio';
import type { UI } from './ui';

/** Stars of each shift on this device. */
const KEY = 'dcs.gate';
export function gateBook(): number[] { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return SHIFTS.map((_, i) => Math.max(0, Math.min(3, Math.floor(Number(v?.[i]) || 0)))); } catch { return SHIFTS.map(() => 0); } }
function keep(shift: number, stars: number) { const b = gateBook(); if (stars <= b[shift - 1]) return; b[shift - 1] = stars; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } }
const sum = (b = gateBook()) => b.reduce((a, x) => a + x, 0);
const door = (d: Packet['door']) => t('ga.door.' + d) + ' ' + DOORS_NET[d];
/** A rule as it stands on the board. */
const ruleText = (g: Gate, r: GateRule) => t('ga.r.' + r, { d: g.open.map(door).join(', '), l: (r === 'list' ? g.blocked : g.known).join(', ') });

export function gatePage(ui: UI, body: HTMLElement, back: () => void) {
  const b = gateBook(), best = scores.gateBest(), open = (i: number) => i === 0 || b[i - 1] > 0;
  body.append(h('div', { class: 'row spread' }, h('p', { class: 'dim grow' }, t('ga.intro')), h('span', { class: 'tag' + (sum(b) === SHIFTS.length * 3 ? ' good' : ''), 'data-id': 'ga-stars' }, `★ ${sum(b)} / ${SHIFTS.length * 3}`)),
    h('div', { class: 'list', style: 'margin-bottom:.4rem' }, SHIFTS.map((s, i) => h('div', { class: 'item sc-row' + (b[i] ? ' won' : ''), 'data-id': 'ga-s' + (i + 1) }, h('div', { class: 'grow' }, h('b', null, t('ga.shift', { n: i + 1 }) + ' · ' + t('ga.t.' + (i + 1)), b[i] ? h('span', { class: 'tag' }, starRow(b[i])) : null), h('span', { class: 'small dim' }, t('ga.rules', { l: s.rules.map((r) => t('ga.n.' + r)).join(', ') }))), btn(open(i) ? [icon('play'), t('menu.start')] : t('ga.locked'), () => openGate(ui, i + 1, back), { cls: 'good small', id: 'ga-go-' + (i + 1), disabled: !open(i) }))),
      h('div', { class: 'item sc-row' + (best ? ' won' : ''), 'data-id': 'ga-s0' }, h('div', { class: 'grow' }, h('b', null, t('ga.endless'), best ? h('span', { class: 'tag' }, t('ga.points', { n: fmtNum(best) })) : null), h('span', { class: 'small dim' }, t('ga.endlessd'))), btn(b[1] ? [icon('play'), t('menu.start')] : t('ga.locked2'), () => openGate(ui, GATE_ENDLESS, back), { cls: 'good small', id: 'ga-go-0', disabled: !b[1] }))));
}

/** `trial`: played as a part of the contest of the day, with its seed, and without a second try. */
export function openGate(ui: UI, shift: number, back: () => void, trial?: Trial) {
  let points: number | null = null;
  const touch = isTouch(); let g = new Gate(shift, trial?.seed ?? 1 + Math.floor(Math.random() * 1e6)), phase: 'intro' | 'play' | 'pause' | 'end' = 'intro', last = performance.now(), now = 0, slide = 0, closed = false, shownId = -1, sig = '', wrongUntil = 0; const gone: Gone[] = [], won: string[] = [];
  const cv = h('canvas', { width: GA_W, height: GA_H, class: 'ga-cv', 'data-id': 'ga-cv' }) as HTMLCanvasElement, c2 = cv.getContext('2d')!, stats = h('div', { class: 'era-stats', 'data-id': 'ga-stats' }), time = h('i', null), card = h('div', { class: 'ga-card', 'data-id': 'ga-card' }), rules = h('div', { class: 'ga-rules', 'data-id': 'ga-rules' }), line = h('div', { class: 'era-line', 'data-id': 'ga-line' }), box = h('div', { class: 'era-box' });
  const no = h('button', { class: 'ga-btn no', 'data-id': 'ga-no' }, h('b', null, t('ga.block')), touch ? null : h('span', null, '← A')), yes = h('button', { class: 'ga-btn yes', 'data-id': 'ga-yes' }, h('b', null, t('ga.pass')), touch ? null : h('span', null, 'D →'));
  const el = h('div', { class: 'era gate', 'data-id': 'gate' }, h('div', { class: 'era-top' }, h('b', null, shift ? t('ga.shift', { n: shift }) : t('ga.endless')), stats, h('div', { class: 'era-time' }, time), btn(icon('pause'), () => pause(), { cls: 'small ghost', id: 'ga-pause', title: t('pause.title') })),
    h('div', { class: 'ga-main' }, h('div', { class: 'ga-left' }, cv, line, card), rules), h('div', { class: 'ga-acts' }, no, yes), box);
  const show = (...kids: (Node | null)[]) => { box.replaceChildren(...(kids.filter(Boolean) as Node[])); box.classList.toggle('on', kids.length > 0); };
  const decide = (pass: boolean) => { if (phase !== 'play') return; const p = g.belt[0], r = g.decide(pass); if (r === null || !p) return; gone.push({ p, at: now, pass, right: r }); if (gone.length > 4) gone.shift(); slide = 0; };

  const start = () => { phase = 'play'; show(); last = performance.now(); line.textContent = ''; };
  const again = () => { g = new Gate(shift, 1 + Math.floor(Math.random() * 1e6)); gone.length = 0; now = 0; shownId = -1; sig = ''; wrongUntil = 0; start(); };
  const intro = () => {
    // Only the new rule is explained; the others are known from the shift before.
    const fresh = shift ? SHIFTS[shift - 1].rules.filter((r) => !SHIFTS.slice(0, shift - 1).some((s) => s.rules.includes(r))) : [];
    show(eraSaid('mara', 'n', t('ga.i.' + shift), t('tale.who.mara')), fresh.length ? h('ul', { class: 'small' }, fresh.map((r) => h('li', null, h('b', null, t('ga.n.' + r) + ': '), t('ga.e.' + r)))) : null, h('p', { class: 'small dim' }, t(touch ? 'ga.touch' : 'ga.keys')), h('div', { class: 'row right' }, btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'ga-back' }), btn([icon('play'), t('menu.start')], () => start(), { cls: 'primary', id: 'ga-start' })));
  };
  const pause = () => {
    if (phase === 'play') { phase = 'pause'; show(h('h3', null, t('pause.title')), h('ul', { class: 'small' }, g.rules.map((r) => h('li', null, h('b', null, t('ga.n.' + r) + ': '), t('ga.e.' + r)))), h('div', { class: 'row right wrap' }, btn(t('er.quit'), () => close(), { cls: 'ghost', id: 'ga-quit' }), btn(t('er.again'), () => again(), { id: 'ga-restart' }), btn([icon('play'), t('er.go')], () => start(), { cls: 'primary', id: 'ga-resume' }))); }
    else if (phase === 'pause') start(); else close();
  };
  const end = () => {
    phase = 'end'; const n = g.stars(), alive = g.hearts > 0, fact = g.rules[Math.floor(Math.random() * g.rules.length)]; audio.play(n || (!shift && g.score > 500) ? 'good' : 'error', 0.6);
    let best = false; if (shift) { if (n && !trial) { keep(shift, n); won.push('gate1'); if (sum() === SHIFTS.length * 3) won.push('gate-all'); } } else { best = scores.gateDone(g.score).best; if (g.score >= 2500) won.push('gate-night'); }
    if (g.best >= 25) won.push('gate-streak'); points = (100 * g.right * Math.min(1, g.t / g.len)) / Math.max(1, g.right + g.wrong);
    show(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'ga-end' }, shift ? starRow(n) : fmtNum(g.score)), h('b', null, t('ga.points', { n: fmtNum(g.score) }), best ? [' ', h('span', { class: 'tag good' }, t('er.best'))] : null)),
      eraSaid('mara', n === 3 || (!shift && g.score >= 2500) ? 'l' : alive || !shift ? 's' : 'w', t(!shift ? 'ga.end.0' : !alive ? 'ga.end.bad' : n === 3 ? 'ga.end.3' : 'ga.end.ok'), t('tale.who.mara')), h('p', { class: 'small' }, t('ga.sum', { a: g.right, b: g.right + g.wrong, c: g.best })), h('p', { class: 'small' }, h('b', null, t('er.true') + ' '), t('ga.f.' + fact)), shift && n && n < 3 ? h('p', { class: 'small dim' }, t('ga.need')) : null,
      trial ? goOn(() => close()) : h('div', { class: 'row right wrap' }, btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'ga-back' }), btn(t('er.again'), () => again(), { cls: !shift || n < 2 ? 'primary' : '', id: 'ga-again' }), shift && shift < SHIFTS.length && n ? btn(t('ga.shift', { n: shift + 1 }), () => { close(true); openGate(ui, shift + 1, back); }, { cls: n >= 2 ? 'primary' : '', id: 'ga-next' }) : null));
  };
  const close = (on = false) => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', down, true); removeEventListener('blur', away); document.removeEventListener('visibilitychange', away); el.remove(); for (const w of new Set(won)) earn(ui, w); if (trial) trial.done(points); else if (!on) back(); };
  const away = () => { if (phase === 'play' && (document.hidden || !document.hasFocus())) pause(); };
  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) pause(); return; }
    const l = e.code === 'ArrowLeft' || e.code === 'KeyA', r = e.code === 'ArrowRight' || e.code === 'KeyD', use = e.code === 'Space' || e.code === 'Enter'; if (l || r || use) e.preventDefault(); if (e.repeat) return;
    if (phase === 'play') { if (l) decide(false); else if (r) decide(true); } else if (use) box.querySelector<HTMLButtonElement>('.btn.primary')?.click();
  };
  no.addEventListener('pointerdown', (e) => { e.preventDefault(); decide(false); }); yes.addEventListener('pointerdown', (e) => { e.preventDefault(); decide(true); });
  // The papers can be pushed to one side or the other.
  let from: number | null = null; card.addEventListener('pointerdown', (e) => { from = e.clientX; card.setPointerCapture?.(e.pointerId); }); card.addEventListener('pointermove', (e) => { if (from === null) return; const d = e.clientX - from; card.style.transform = `translateX(${Math.max(-90, Math.min(90, d))}px)`; card.classList.toggle('to-no', d < -45); card.classList.toggle('to-yes', d > 45); }); const drop = (e: PointerEvent) => { if (from === null) return; const d = e.clientX - from; from = null; card.style.transform = ''; card.classList.remove('to-no', 'to-yes'); if (e.type === 'pointerup' && Math.abs(d) > 45) decide(d > 0); }; card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);

  const papers = () => {
    const p = g.belt[0]; if ((p?.id ?? 0) === shownId) return; shownId = p?.id ?? 0;
    const has = (r: GateRule) => g.rules.includes(r), row = (k: string, v: string, cls = '') => h('div', { class: 'ga-row' }, h('span', null, t('ga.c.' + k)), h('b', { class: cls }, v));
    card.classList.toggle('empty', !p); card.replaceChildren(...(p ? [row('from', p.from + '.example'), row('door', door(p.door)), row('seal', t(p.seal ? 'ga.sealOk' : 'ga.sealBad'), p.seal ? '' : 'broken'), has('exe') ? row('file', p.file || '–') : null, has('inside') ? row('addr', p.addr) : null].filter(Boolean) as Node[] : [h('span', { class: 'dim' }, t('ga.wait'))]));
  };
  const board = () => { const s = [g.rules.join(), g.open.join(), g.blocked.join(), g.known.join()].join('|'); if (s === sig) return; const first = !sig; sig = s; rules.replaceChildren(h('b', null, t('ga.board')), ...g.rules.map((r, i) => h('div', { class: 'ga-rule' + (!first && !shift && i === g.rules.length - 1 ? ' new' : '') }, ruleText(g, r)))); };
  const news = () => { for (const n of g.news.splice(0)) {
    if (n.k === 'ok') { audio.play(g.combo % 6 === 0 ? 'good' : 'beep', 0.35); if (now > wrongUntil) line.textContent = g.combo >= 6 ? t('ga.streak', { n: g.combo, x: g.times }) : ''; line.className = 'era-line good'; }
    else if (n.k === 'in' || n.k === 'complain' || n.k === 'jam') { audio.play(n.k === 'in' ? 'trip' : 'error', 0.6); line.textContent = n.k === 'in' ? t('ga.bad.' + n.rule) : t(n.k === 'jam' ? 'ga.jam' : 'ga.complain'); line.className = 'era-line bad'; wrongUntil = now + 2.6; }
    else if (n.k === 'rule' || n.k === 'change') { audio.play('offer', 0.6); line.textContent = n.k === 'rule' ? t('ga.newRule', { r: t('ga.n.' + n.rule) }) : t('ga.change'); line.className = 'era-line can'; wrongUntil = now + 3; }
    else if (n.k === 'end') end();
  } };
  const frame = () => {
    if (closed) return; const ts = performance.now(), dt = Math.min(0.1, (ts - last) / 1000); last = ts; now += dt;
    if (phase === 'play') { g.step(dt); slide += dt; music.setHeat(shift ? 0.1 + 0.6 * (g.t / g.len) : g.t / 160); news(); board(); papers(); time.style.width = shift ? Math.round((g.left / g.len) * 100) + '%' : '100%';
      const hearts = Math.round(g.hearts * 2) / 2, s = '♥'.repeat(Math.ceil(hearts)) + '|' + g.score + '|' + g.times; if (stats.dataset.s !== s) { stats.dataset.s = s; stats.replaceChildren(h('span', { class: 'hearts', 'data-n': hearts }, h('span', { class: 'on' }, '♥'.repeat(Math.floor(hearts))), hearts % 1 ? h('span', { class: 'half' }, '♥') : null, h('span', { class: 'off' }, '♥'.repeat(HEARTS - Math.ceil(hearts)))), h('span', null, icon('rep'), fmtNum(g.score)), g.times > 1 ? h('span', { class: 'good' }, '×' + g.times) : h('span', null)); } }
    gatePic(c2, g, now, slide, gone, calmNow()); requestAnimationFrame(frame);
  };
  ui.game.report.mark('gate'); ui.game.hold = { get g() { return g; }, get phase() { return phase; } }; ui.root.append(el); music.play('gate');
  addEventListener('keydown', down, true); addEventListener('blur', away); document.addEventListener('visibilitychange', away); board(); papers(); intro(); requestAnimationFrame(frame);
}
