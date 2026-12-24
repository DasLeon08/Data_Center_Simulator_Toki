// The time travel on the screen: the list of chapters, and the game itself, which fills the window: a line with the
// state of things, the room, and a line that says what the thing in reach does. Keys, mouse and finger all work: a tap
// on a thing walks there and uses it.
import { DUEL_STEP, DuelRun, type Ghost, ERAS, ERA_BY_ID, ERA_H, ERA_W, Millennium, newEra, type EraGame, type EraId, type Mood } from '@dcs/shared';
import { audio } from '../audio';
import { music } from '../music';
import { earn } from '../badges';
import { btn, h, isTouch } from '../dom';
import { keepGhost } from '../ghosts';
import { eraBook, eraRecord, eraStars } from '../erabest';
import { t } from '../i18n';
import { paintEra, type EraFloat } from '../pix/era';
import type { Face } from '../pix/faces';
import { calmNow } from '../pix/pal';
import { starRow } from '../puzzlebest';
import { ERA_SOUND, eraHit, eraLine, eraNames, eraSaid, eraScore, eraStats, eraVars } from './eraparts';
import { openGhostCode } from './ghost';
import { icon } from './icons';
import type { UI } from './ui';

/** Who explains a chapter, and with which face; the last two speak at the end (well done, or not yet). */
const CAST: Record<EraId, [Face, Mood][]> = {
  y1970: [['ruth', 's'], ['hedi', 'n'], ['hedi', 's'], ['hedi', 'l'], ['hedi', 'w']],
  y1986: [['ruthk', 'l'], ['ruthk', 'n'], ['hedi', 'a'], ['ruthk', 'l'], ['hedi', 'w']],
  y1999: [['ruthy', 'w'], ['valey', 'l'], ['ruthy', 'n'], ['valey', 'l'], ['ruthy', 'w']],
  y2007: [['valey', 's'], ['valey', 'n'], ['kolb', 's'], ['vale', 's'], ['kolb', 'a']],
  y2040: [['noax', 'l'], ['noax', 'n'], ['orakel', 's'], ['noax', 's'], ['orakel', 'w']],
};

/** The list of chapters in the window of the quick rounds. */
export function erasPage(ui: UI, body: HTMLElement, back: () => void) {
  const b = eraBook();
  body.append(h('div', { class: 'row spread' }, h('p', { class: 'dim grow' }, t('er.intro')), btn([icon('team'), t('du.title')], () => ui.openDuel(undefined, back), { cls: 'primary', id: 'era-duel' }), h('span', { class: 'tag' + (eraStars(b) === ERAS.length * 3 ? ' good' : ''), 'data-id': 'era-stars' }, '★ ' + eraStars(b) + ' / ' + ERAS.length * 3)),
    h('div', { class: 'list', style: 'margin-bottom:.4rem' }, ERAS.map((e) => h('div', { class: 'item sc-row' + (b[e.id]?.stars ? ' won' : ''), 'data-id': 'era-' + e.id },
      eraThumb(e.id),
      h('div', { class: 'grow' }, h('b', null, e.year + ' · ' + t('er.t.' + e.id), b[e.id] ? h('span', { class: 'tag' }, starRow(b[e.id]!.stars), ' ' + eraScore(e.id, b[e.id]!.score)) : null), h('span', { class: 'small dim' }, t('er.d.' + e.id)), h('span', { class: 'small' }, t('er.len', { n: Math.round(e.len / 60) }))),
      btn([icon('play'), t('menu.start')], () => ui.openEra(e.id, back), { cls: 'good small', id: 'era-go-' + e.id })))));
}
/** A look into the room, a little way into the game. */
const thumbs = new Map<EraId, string>();
function eraThumb(id: EraId): HTMLElement {
  let src = thumbs.get(id);
  if (!src) {
    const c = h('canvas', { width: ERA_W, height: ERA_H }) as HTMLCanvasElement, g = newEra(id, 7);
    for (let i = 0; i < 700; i++) { g.step(0.05); if (!g.busy && !g.heading && i % 8 === 0) { const a = g.advise(); if (a) g.goto(a); } }
    paintEra(c.getContext('2d')!, g, 3, { near: null, arrow: null, calm: true, names: eraNames(), floats: [] });
    thumbs.set(id, (src = c.toDataURL()));
  }
  return h('img', { class: 'era-thumb', src, alt: '' });
}

export function openEra(ui: UI, id: EraId, back: () => void) {
  const def = ERA_BY_ID[id], cast = CAST[id], touch = isTouch();
  // Played in the same even steps as a duel: that way a round can be kept as a ghost.
  let run = new DuelRun(id, 1 + Math.floor(Math.random() * 1e6)), g: EraGame = run.g, clock = 0, ghost: Ghost | null = null, phase: 'intro' | 'play' | 'pause' | 'end' = 'intro', at = 0, last = performance.now(), now = 0, idle = 0, floats: EraFloat[] = [], won: string[] = [], closed = false, msgUntil = 0, hud = 0;
  const known = () => (eraBook()[id]?.stars ?? 0) > 0;
  const cv = h('canvas', { width: ERA_W, height: ERA_H, class: 'era-cv', 'data-id': 'era-cv' }) as HTMLCanvasElement, c2 = cv.getContext('2d')!;
  const stats = h('div', { class: 'era-stats', 'data-id': 'era-stats' }), line = h('div', { class: 'era-line', 'data-id': 'era-line' }), box = h('div', { class: 'era-box' }), time = h('i', null);
  const stage = h('div', { class: 'era-stage' }, cv, box);
  const el = h('div', { class: 'era', 'data-id': 'era' },
    h('div', { class: 'era-top' }, h('b', null, String(def.year)), stats, h('div', { class: 'era-time' }, time), btn(icon('pause'), () => pause(), { cls: 'small ghost', id: 'era-pause', title: t('pause.title') })), stage, line);

  // ------------------------------------------------------------------------------------------------ boxes over the room
  const show = (...kids: (Node | null)[]) => { box.replaceChildren(...(kids.filter(Boolean) as Node[])); box.classList.toggle('on', kids.length > 0); };
  const intro = () => {
    phase = 'intro';
    const [who, mood] = cast[at];
    show(eraSaid(who, mood, t(`er.${id}.${at + 1}`)), h('div', { class: 'row right' }, h('span', { class: 'small dim grow' }, at + 1 + ' / 3'), at < 2 ? btn(t('tale.skip'), () => play(), { cls: 'small ghost', id: 'era-skip' }) : null, btn(at < 2 ? t('tale.next') : [icon('play'), t('menu.start')], () => { at++; if (at < 3) intro(); else play(); }, { cls: 'primary', id: 'era-next' })));
  };
  const play = () => { phase = 'play'; show(); last = performance.now(); };
  const pause = () => {
    if (phase === 'play') {
      phase = 'pause'; run.steer(0, 0); keys.clear();
      show(h('h3', null, t('er.howto')), h('ul', { class: 'small' }, [1, 2, 3, 4].map((i) => h('li', null, t(`er.${id}.r${i}`)))), h('p', { class: 'small dim' }, t(touch ? 'er.touch' : 'er.keys')),
        h('div', { class: 'row right wrap' }, btn(t('er.quit'), () => close(), { cls: 'ghost', id: 'era-quit' }), btn(t('er.again'), () => restart(), { id: 'era-restart' }), btn([icon('play'), t('er.go')], () => play(), { cls: 'primary', id: 'era-resume' })));
    } else if (phase === 'pause') play();
    else if (phase === 'end' || phase === 'intro') close();
  };
  const restart = () => { run = new DuelRun(id, 1 + Math.floor(Math.random() * 1e6)); g = run.g; clock = 0; ghost = null; floats = []; line.textContent = ''; msgUntil = 0; idle = 0; play(); };
  const end = () => {
    phase = 'end';
    ghost = keepGhost(run, ui.game.app.playerName());
    const n = g.stars(), best = eraRecord(id, g.score, n), b = eraBook(), i = ERAS.findIndex((e) => e.id === id), next = ERAS[(i + 1) % ERAS.length];
    audio.play(n ? 'good' : 'error', 0.6);
    // Badges are handed over on the way out: their notes would be hidden behind this screen.
    if (n) won.push('era-' + id);
    if (ERAS.every((e) => b[e.id]?.stars === 3)) won.push('era-all');
    line.textContent = '';
    const [who, mood] = cast[n >= 2 ? 3 : 4], need = def.stars[n];
    show(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'era-end' }, starRow(n)), h('b', null, eraScore(id, g.score), best ? [' ', h('span', { class: 'tag good' }, t('er.best'))] : null)),
      eraSaid(who, mood, t(`er.${id}.${n >= 2 ? 'good' : 'bad'}`)),
      h('p', { class: 'small' }, h('b', null, t('er.true') + ' '), t(`er.${id}.f${1 + Math.floor(Math.random() * 2)}`)),
      need ? h('p', { class: 'small dim' }, t('er.need', { n: eraScore(id, need) })) : null,
      h('div', { class: 'row right wrap' }, btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'era-back' }), ghost && n ? btn([icon('folder'), t('gh.send')], () => { const c = ghost!; close(true); openGhostCode(ui, back, c, true); }, { cls: 'ghost', id: 'era-ghost' }) : null, btn(t('er.again'), () => restart(), { cls: n < 2 ? 'primary' : '', id: 'era-again' }), btn(next.year + ' · ' + t('er.t.' + next.id), () => { close(true); openEra(ui, next.id, back); }, { cls: n >= 2 ? 'primary' : '', id: 'era-more' })));
  };
  const close = (on = false) => {
    if (closed) return;
    closed = true; ui.game.hold = null; music.play(null);
    removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('resize', size); removeEventListener('blur', away); document.removeEventListener('visibilitychange', away);
    el.remove();
    for (const w of won) earn(ui, w);
    if (!on) back();
  };

  // ------------------------------------------------------------------------------------------------ keys, mouse, finger
  const keys = new Set<string>();
  const DIRS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  const steer = () => { let x = 0, z = 0; for (const k of keys) { x += DIRS[k][0]; z += DIRS[k][1]; } run.steer(x, z); };
  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) pause(); return; }
    const use = e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter';
    if (use || DIRS[e.code]) e.preventDefault();
    if (e.repeat) return;
    if (phase !== 'play') { if (use) box.querySelector<HTMLButtonElement>('.btn.primary')?.click(); return; }
    if (DIRS[e.code]) { keys.add(e.code); steer(); idle = 0; } else if (use) { idle = 0; if (g.near()) audio.play('click', 0.35); run.use(); }
  };
  const up = (e: KeyboardEvent) => { if (keys.delete(e.code)) steer(); };
  const away = () => { if (phase === 'play' && (document.hidden || !document.hasFocus())) pause(); };
  cv.addEventListener('pointerdown', (e) => {
    if (phase !== 'play') return;
    e.preventDefault(); idle = 0;
    const { hit, x, y } = eraHit(g, cv, e); if (hit) run.goto(hit); else run.walk(x, y);
  });

  // ------------------------------------------------------------------------------------------------ every frame
  const size = () => {
    const r = stage.getBoundingClientRect(), dpr = devicePixelRatio || 1;
    let k = Math.min((r.width * dpr) / ERA_W, (r.height * dpr) / ERA_H);
    // Whole pixels where that costs little room; on fine screens nobody sees the difference.
    if (dpr < 1.5 && k >= 1 && Math.floor(k) / k > 0.86) k = Math.floor(k);
    cv.style.width = (ERA_W * k) / dpr + 'px'; cv.style.height = (ERA_H * k) / dpr + 'px';
  };
  const drawStats = () => {
    stats.replaceChildren(...eraStats(g));
    time.style.width = Math.round((g.left / def.len) * 100) + '%'; time.classList.toggle('low', g.left < 30);
  };
  const news = () => {
    for (const n of g.news.splice(0)) {
      line.textContent = t('er.n.' + n.k, eraVars(id, n.p)); line.className = 'era-line ' + n.lvl; msgUntil = now + (n.lvl === 'info' ? 3 : 4);
      const s = ERA_SOUND[n.k] ?? (n.k.startsWith('no.') ? 'ui' : n.lvl === 'bad' ? 'error' : n.lvl === 'good' ? 'beep' : 'ui'); audio.play(s, 0.5);
      if (n.at && (n.k === 'done' || n.k === 'mended' || n.k === 'midOk' || n.k === 'early')) { const b = g.station(n.at).box; floats.push({ text: '+' + n.p!.n, x: b[0] + b[2] / 2, y: b[1], at: now, c: '#fde047' }); }
    }
    floats = floats.filter((f) => now - f.at < 1.6);
  };
  const frame = () => {
    if (closed) return;
    const ts = performance.now(), dt = Math.min(0.1, (ts - last) / 1000), hold = g.hands;
    last = ts; now += dt;
    if (phase === 'play') {
      clock += dt; run.to(Math.max(run.n, Math.floor(clock / DUEL_STEP))); if (g.hands !== hold) audio.play(g.hands ? 'grab' : 'drop', 0.4);
      idle = g.busy || g.walking ? 0 : idle + dt; news();
      if (g.over) { end(); }
    }
    // The arrow helps in the first minute of the first round, and later only somebody who stands still for a while.
    const tip = phase === 'play' && !g.busy && ((!known() && g.t < 60) || idle > 6) ? g.advise() : null, near = phase === 'play' && !g.busy && !(g instanceof Millennium && g.mid >= 0) ? g.near() : null;
    paintEra(c2, g, now, { near, arrow: tip !== near ? tip : null, calm: calmNow(), names: eraNames(), floats });
    if (now > hud) {
      hud = now + 0.15; drawStats(); music.setHeat(phase === 'play' ? 0.2 + 0.8 * (g.t / def.len) : 0);
      if (now > msgUntil && phase === 'play') {
        const act = near ? g.does(near) : null, text = eraLine(g, near, tip, touch ? '' : 'E');
        if (line.textContent !== text) line.textContent = text;
        line.className = 'era-line' + (act?.go ? ' can' : '');
      }
    }
    requestAnimationFrame(frame);
  };
  ui.game.report.mark('era');
  ui.game.hold = { get g() { return g; }, get phase() { return phase; } };
  ui.root.append(el);
  addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('resize', size); addEventListener('blur', away); document.addEventListener('visibilitychange', away);
  music.play(id); size(); intro(); drawStats(); requestAnimationFrame(frame);
}
