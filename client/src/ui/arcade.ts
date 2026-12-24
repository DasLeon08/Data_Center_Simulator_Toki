// The arcade machine on the screen: a cabinet that fills the window, a menu with the three games and the names of the
// best, and the game itself. Arrow keys or WASD and the space bar on a PC; on a phone one swipes, drags or taps.
import { ARCADE_GAMES, type ArcadeGameId } from '@dcs/shared';
import { AH, AW, GOLD, newArcade, type ArcadeGame, type Beep, type Dir } from '../arcade/games';
import { audio } from '../audio';
import { music } from '../music';
import { earn } from '../badges';
import { btn, fmtNum, h, isTouch } from '../dom';
import { t } from '../i18n';
import { R } from '../pix/draw';
import { calmNow } from '../pix/pal';
import { goOn } from './trio';
import { icon } from './icons';
import type { Trial } from '../trio';
import type { UI } from './ui';

const KEYS: Record<string, Dir> = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const SOUND: Record<Beep, Parameters<typeof audio.play>[0]> = { eat: 'beep', good: 'good', bump: 'click', lose: 'error', level: 'cash' };
/** Which games somebody has mastered on this device, for the badge. */
const KEY = 'dcs.arcade';
const mastered = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };

/** `trial`: one of its games as a part of the contest of the day; that works without a data center as well. */
export function openArcade(ui: UI, furn: string, trial?: Trial & { game: ArcadeGameId }) {
  const ses = trial ? null : ui.game.session; if ((!ses && !trial) || ui.game.hold) return; let points: number | null = null;
  const touch = isTouch(), name = () => ses?.state.players[ses.me]?.name || t('ar.you'), list = (g: ArcadeGameId) => ses?.state.furn[furn]?.hs?.[g] ?? [];
  let g: ArcadeGame | null = null, id: ArcadeGameId = 'cable', phase: 'menu' | 'play' | 'pause' | 'over' = 'menu', last = performance.now(), wait = 0, closed = false, demo = newArcade('stack', 7), seenLog = ui.log.length;
  const cv = h('canvas', { width: AW, height: AH, class: 'ar-cv', 'data-id': 'arcade-cv' }) as HTMLCanvasElement, c2 = cv.getContext('2d')!, box = h('div', { class: 'ar-box' }), note = h('div', { class: 'ar-note', 'data-id': 'arcade-note' });
  const pad = touch ? h('div', { class: 'ar-pad' }, (['up', 'left', 'right', 'down'] as Dir[]).map((d) => h('button', { class: 'ar-key ' + d, 'data-id': 'arcade-' + d }, h('i', null)))) : null;
  const screen = h('div', { class: 'ar-screen' }, cv, box), el = h('div', { class: 'arcade', 'data-id': 'arcade' }, h('div', { class: 'ar-head' }, h('b', null, t('fu.arcade')), note, btn(icon('pause'), () => pause(), { cls: 'small ghost', id: 'arcade-pause', title: t('pause.title') })), h('div', { class: 'ar-body' }, screen, pad));
  const show = (...kids: (Node | null | (Node | null)[])[]) => { box.replaceChildren(...(kids.flat().filter(Boolean) as Node[])); box.classList.toggle('on', kids.length > 0); };
  const names = (x: ArcadeGameId, mine = -1) => { const l = list(x); return l.length ? h('ol', { class: 'ar-list' }, l.map(([n, p], i) => h('li', { class: i === mine ? 'good' : '' }, h('span', null, `${i + 1}. ${p || t('fu.nobody')}`), h('b', null, fmtNum(n))))) : h('span', { class: 'small dim' }, t('ar.empty')); };

  const menu = () => {
    phase = 'menu'; g = null; pad?.classList.remove('on');
    show(h('div', { class: 'ar-cards' }, ARCADE_GAMES.map((x) => h('button', { class: 'ar-card', 'data-id': 'arcade-go-' + x, onclick: () => start(x) }, h('b', null, t('ar.' + x), mastered().includes(x) ? ' ★' : ''), h('span', { class: 'small' }, t('ar.d.' + x)), names(x)))),
      h('div', { class: 'row spread' }, h('span', { class: 'small dim' }, t('ar.coin')), btn(t('ui.back'), () => close(), { cls: 'small', id: 'arcade-back' })));
  };
  const start = (x: ArcadeGameId) => { id = x; g = newArcade(x, trial?.seed ?? 1 + Math.floor(Math.random() * 1e6)); phase = 'play'; show(); note.textContent = t(`ar.${touch ? 't' : 'k'}.` + x); wait = 0.6; last = performance.now(); pad?.classList.toggle('on', x === 'cable'); audio.play('cash', 0.5); };
  const pause = () => {
    if (phase === 'play') { phase = 'pause'; g?.dir('left', false); g?.dir('right', false); show(h('h3', null, t('pause.title')), h('p', null, t('ar.d.' + id)), h('p', { class: 'small dim' }, t(`ar.${touch ? 't' : 'k'}.` + id)), h('div', { class: 'row right wrap' }, btn(t('er.quit'), () => menu(), { cls: 'ghost', id: 'arcade-quit' }), btn([icon('play'), t('er.go')], () => pause(), { cls: 'primary', id: 'arcade-resume' }))); }
    else if (phase === 'pause') { phase = 'play'; show(); wait = 0.6; last = performance.now(); }
    else if (phase === 'over' && !trial) menu(); else close();
  };
  const over = () => {
    phase = 'over'; pad?.classList.remove('on');
    const n = g!.score, before = list(id), place = n > 0 ? before.filter(([m]) => m >= n).length : 9, best = place === 0 && n > 0;
    ses?.send({ c: 'furn', a: 'score', id: furn, g: id, n }); points = (n / GOLD[id]) * 100;
    if (n >= GOLD[id]) { const m = mastered(); if (!m.includes(id)) { m.push(id); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* not kept then */ } } won.push('arcade'); if (ARCADE_GAMES.every((x) => m.includes(x))) won.push('arcade3'); }
    const result = () => show(h('div', { class: 'row spread' }, h('h3', null, t('ar.over')), h('b', { class: 'ar-big', 'data-id': 'arcade-score' }, fmtNum(n))), best ? h('span', { class: 'tag good' }, t('fu.best')) : null, names(id, place), n < GOLD[id] ? h('p', { class: 'small dim' }, t('ar.gold', { n: fmtNum(GOLD[id]) })) : h('p', { class: 'small good' }, t('ar.master', { n: name() })),
      trial ? goOn(() => close()) : h('div', { class: 'row right wrap' }, btn(t('ar.menu'), () => menu(), { cls: 'ghost', id: 'arcade-menu' }), btn(t('er.again'), () => start(id), { cls: 'primary', id: 'arcade-again' })));
    // In a co-op room the list comes back from the server a moment later.
    result(); setTimeout(() => { if (!closed && phase === 'over') result(); }, 350);
  };
  const won: string[] = [];
  const close = () => {
    if (closed) return;
    closed = true; ui.game.hold = null; music.play(null);
    removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('resize', size); removeEventListener('blur', away); document.removeEventListener('visibilitychange', away);
    el.remove(); for (const w of new Set(won)) earn(ui, w, ses?.state); trial?.done(points);
  };
  const away = () => { if (phase === 'play') pause(); };
  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) pause(); return; }
    const d = KEYS[e.code], use = e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter';
    if (d || use) e.preventDefault();
    if (e.repeat) return;
    if (phase === 'play' && g) { if (d) g.dir(d, true); else if (use) g.fire(); }
    else if (use) box.querySelector<HTMLButtonElement>(phase === 'menu' ? '.ar-card' : '.btn.primary')?.click();
  };
  const up = (e: KeyboardEvent) => { const d = KEYS[e.code]; if (d) g?.dir(d, false); };
  // A finger or the mouse: drags the firewall, drops the server, and a swipe turns the cable.
  let from: { x: number; y: number } | null = null;
  const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * AW; };
  screen.addEventListener('pointerdown', (e) => { if (phase !== 'play' || !g) return; e.preventDefault(); from = { x: e.clientX, y: e.clientY }; g.point(at(e)); g.fire(); });
  screen.addEventListener('pointermove', (e) => {
    if (phase !== 'play' || !g) return;
    if (from || e.pointerType === 'mouse') g.point(at(e));
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) > 22) { if (id === 'cable') g.dir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up', true); from = { x: e.clientX, y: e.clientY }; }
  });
  const lift = () => { from = null; }; screen.addEventListener('pointerup', lift); screen.addEventListener('pointercancel', lift);
  pad?.querySelectorAll('button').forEach((b, i) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (phase === 'play') g?.dir((['up', 'left', 'right', 'down'] as Dir[])[i], true); }));
  const size = () => { const b = screen.parentElement!.getBoundingClientRect(), dpr = devicePixelRatio || 1, side = pad ? 2 * 8.5 * parseFloat(getComputedStyle(document.documentElement).fontSize) : 0; let k = Math.min(((b.width - side - 24) * dpr) / AW, ((b.height - 16) * dpr) / AH); if (dpr < 1.5 && Math.floor(k) / k > 0.8) k = Math.floor(k); cv.style.width = (AW * k) / dpr + 'px'; cv.style.height = (AH * k) / dpr + 'px'; };
  const frame = () => {
    if (closed) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (phase === 'play' && g) { if (wait > 0) wait -= dt; else g.step(dt); if (g.over) over(); }
    const shown = g ?? demo;
    for (const b of shown.beeps.splice(0)) if (g) audio.play(SOUND[b], b === 'bump' ? 0.25 : 0.45);
    // The machine plays by itself while nobody does.
    if (!g) { demo.step(dt); demo.auto(); if (demo.over || demo.t > 25) demo = newArcade(ARCADE_GAMES[Math.floor(Math.random() * 3)], 1 + Math.floor(Math.random() * 1e6)); }
    shown.paint(c2, calmNow()); if (!calmNow()) for (let y = 0; y < AH; y += 3) R(c2, 'rgba(0,0,0,0.13)', 0, y, AW, 1);
    // In a room the data center goes on: trouble there is told here as well.
    if (ses?.code && ui.log.length > seenLog) { const l = ui.log.slice(seenLog).filter((x) => x.lvl === 'bad').at(-1); if (l) { note.textContent = '! ' + l.text; note.classList.add('bad'); } } seenLog = ui.log.length;
    requestAnimationFrame(frame);
  };
  ui.close();
  ui.game.hold = { get g() { return g; }, get phase() { return phase; } };
  ui.root.append(el); music.play('arcade');
  addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('resize', size); addEventListener('blur', away); document.addEventListener('visibilitychange', away);
  size(); if (trial) start(trial.game); else menu(); requestAnimationFrame(frame);
}
