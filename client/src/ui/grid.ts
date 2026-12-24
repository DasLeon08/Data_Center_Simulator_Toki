// The control room of the power grid: the page among the quick rounds, and the day itself. The lever on the left is the
// pumped-storage plant, the two buttons on the right are the battery (held, not switched), and the chart between them
// shows what is coming.
import { BATT, GREEN, GRID_DAYS, GRID_LEN, Grid, HYDRO } from '@dcs/shared';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, h, isTouch } from '../dom';
import { t } from '../i18n';
import { music } from '../music';
import { CHART_H, GZ_H, GZ_W, chartMw, chartY, paintChart, paintGrid } from '../pix/grid';
import { calmNow } from '../pix/pal';
import { starRow } from '../puzzlebest';
import { eraSaid } from './eraparts';
import { goOn } from './trio';
import { icon } from './icons';
import type { Trial } from '../trio';
import type { UI } from './ui';

const KEY = 'dcs.grid', DAYS = GRID_DAYS.length, FACTS = 7;
export function gridBook(): { s: number[]; best: number } { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return { s: GRID_DAYS.map((_, i) => Math.max(0, Math.min(3, Math.floor(Number(v?.s?.[i]) || 0)))), best: Math.max(0, Math.min(100, Number(v?.best) || 0)) }; } catch { return { s: GRID_DAYS.map(() => 0), best: 0 }; } }
const keep = (b: { s: number[]; best: number }) => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* not kept then */ } };
const sum = (b = gridBook()) => b.s.reduce((a, x) => a + x, 0), pct = (x: number) => Math.floor(x * 1000) / 10;
const idOf = (d: number) => GRID_DAYS[d]?.id ?? 'free';

export function gridPage(ui: UI, body: HTMLElement, back: () => void) {
  const b = gridBook(), open = (i: number) => i === 0 || b.s[i - 1] > 0;
  body.append(h('div', { class: 'row spread' }, h('p', { class: 'dim grow' }, t('gz.intro')), h('span', { class: 'tag' + (sum(b) === DAYS * 3 ? ' good' : ''), 'data-id': 'gz-stars' }, `★ ${sum(b)} / ${DAYS * 3}`)),
    h('div', { class: 'list', style: 'margin-bottom:.4rem' }, GRID_DAYS.map((d, i) => h('div', { class: 'item sc-row' + (b.s[i] ? ' won' : '') + (open(i) ? '' : ' locked'), 'data-id': 'gz-' + d.id }, h('div', { class: 'grow' }, h('b', null, i + 1 + '. ' + t('gz.t.' + d.id), b.s[i] ? h('span', { class: 'tag' }, starRow(b.s[i])) : null), h('span', { class: 'small dim' }, open(i) ? t('gz.d.' + d.id) : t('call.locked', { name: t('gz.t.' + GRID_DAYS[i - 1].id) }))), open(i) ? btn([icon('play'), t('menu.start')], () => openGrid(ui, i, back), { cls: 'good small', id: 'gz-go-' + d.id }) : null)),
      h('div', { class: 'item sc-row' + (b.best ? ' won' : ''), 'data-id': 'gz-free' }, h('div', { class: 'grow' }, h('b', null, t('gz.t.free'), b.best ? h('span', { class: 'tag', 'data-id': 'gz-best' }, t('gz.pct', { n: b.best.toFixed(1).replace('.', t('ci.dot')) })) : null), h('span', { class: 'small dim' }, b.s[2] ? t('gz.d.free') : t('call.locked', { name: t('gz.t.' + GRID_DAYS[2].id) }))), b.s[2] ? btn([icon('play'), t('menu.start')], () => openGrid(ui, DAYS, back), { cls: 'good small', id: 'gz-go-free' }) : null)));
}

export function openGrid(ui: UI, day: number, back: () => void, trial?: Trial) {
  let points: number | null = null;
  const touch = isTouch(), fresh = () => new Grid(day, trial?.seed ?? 1 + Math.floor(Math.random() * 1e6)); let z = fresh(), phase: 'intro' | 'play' | 'pause' | 'end' = 'intro', clock = 0, now = 0, last = performance.now(), closed = false, W = 300, mem: [number, number, number][] = [], until = 0, drag = false; const keys = new Set<string>(), held = { up: false, down: false }, won: string[] = [];
  const cv = h('canvas', { width: GZ_W, height: GZ_H, class: 'gz-cv', 'data-id': 'gz-cv' }) as HTMLCanvasElement, ch = h('canvas', { width: W, height: CHART_H, class: 'gz-chart', 'data-id': 'gz-chart' }) as HTMLCanvasElement, g = cv.getContext('2d')!, line = h('div', { class: 'era-line', 'data-id': 'gz-line' }), time = h('i', null), green = h('span', { 'data-id': 'gz-green' }), lake = h('span', { 'data-id': 'gz-lake' }), box = h('div', { class: 'era-box' });
  const knob = h('div', { class: 'gz-knob' }), power = h('b', null), lever = h('div', { class: 'gz-lever', 'data-id': 'gz-lever', role: 'slider', 'aria-label': t('gz.plant') }, h('span', { class: 'gz-cap' }, t('gz.plant')), h('div', { class: 'gz-rail' }, knob));
  const hold = (id: 'up' | 'down', label: string, key: string) => { const b = h('button', { class: 'gz-b ' + id, 'data-id': 'gz-b-' + id }, h('b', null, label), touch ? null : h('span', null, key)); const off = () => { held[id] = false; b.classList.remove('on'); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); held[id] = true; b.classList.add('on'); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); b.addEventListener('contextmenu', (e) => e.preventDefault()); return b; };
  const slow = h('button', { class: 'gz-b slow', 'data-id': 'gz-hold', onclick: () => throttle() }, h('b', null, t('gz.hold')), touch ? null : h('span', null, t('gz.space'))), fill = h('i', null), batt = h('div', { class: 'gz-batt' }, h('span', null, t('gz.batt')), h('div', { class: 'gz-charge' }, fill));
  const acts = h('div', { class: 'gz-acts' }, batt, hold('up', t('gz.give'), 'D'), hold('down', t('gz.take'), 'A'), slow);
  const el = h('div', { class: 'era grid', 'data-id': 'grid' }, h('div', { class: 'era-top' }, h('b', null, t('gz.t.' + idOf(day))), h('div', { class: 'era-stats' }, green, lake, power), h('div', { class: 'era-time' }, time), btn(icon('pause'), () => pause(), { cls: 'small ghost', id: 'gz-pause', title: t('pause.title') })), h('div', { class: 'gz-scene' }, cv), line, h('div', { class: 'gz-main' + (z.def.batt ? '' : ' solo') }, lever, h('div', { class: 'gz-mid' }, ch), acts), box);
  const show = (...kids: (Node | null)[]) => { box.replaceChildren(...(kids.filter(Boolean) as Node[])); box.classList.toggle('on', kids.length > 0); };
  const say = (text: string, cls: string, s: number) => { line.textContent = text; line.className = 'era-line ' + cls; until = now + s; };
  const throttle = () => { if (phase === 'play' && z.hold()) audio.play('offer', 0.5); };

  const rules = () => h('ul', { class: 'small' }, ['r1', 'r2', ...(z.def.batt ? ['r3'] : []), ...(z.def.hold ? ['r4'] : [])].map((k) => h('li', null, t(`gz.${k}${k === 'r2' || k === 'r3' ? (touch ? '.touch' : '.keys') : ''}`))));
  const start = () => { phase = 'play'; show(); last = performance.now(); };
  const again = () => { z = fresh(); clock = 0; mem = []; until = 0; line.textContent = ''; look(); start(); };
  const intro = () => { show(eraSaid('mara', 'n', t('gz.i.' + idOf(day)), t('tale.who.mara')), rules(), h('div', { class: 'row right' }, btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'gz-quit' }), btn([icon('play'), t('er.go')], () => start(), { cls: 'primary', id: 'gz-begin' }))); box.querySelector<HTMLButtonElement>('.btn.primary')?.focus(); };
  const pause = () => { if (phase === 'play') { phase = 'pause'; keys.clear(); held.up = held.down = false; show(h('h3', null, t('pause.title')), rules(), h('div', { class: 'row right wrap' }, btn(t('er.quit'), () => close(), { cls: 'ghost', id: 'gz-quit' }), btn([icon('play'), t('er.go')], () => start(), { cls: 'primary', id: 'gz-resume' }))); } else if (phase === 'pause') start(); else close(); };
  const end = () => {
    phase = 'end'; const n = z.stars(), b = gridBook(), p = pct(z.share), record = day === DAYS && p > b.best; if (day < DAYS) b.s[day] = Math.max(b.s[day], n); else if (record) b.best = p; keep(b); points = z.share * 100 - z.falls * 8; audio.play(n ? 'good' : 'error', 0.6);
    if (n) won.push('grid1'); if (sum(b) === DAYS * 3) won.push('grid-all'); if (day === DAYS && p >= 95 && !z.falls) won.push('grid-free');
    setTimeout(() => { if (closed || phase !== 'end') return; show(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'gz-end' }, starRow(n)), h('b', null, t('gz.inGreen', { n: p.toFixed(1).replace('.', t('ci.dot')) }), record ? [' ', h('span', { class: 'tag good' }, t('er.best'))] : null)), eraSaid('mara', n === 3 ? 'l' : n ? 's' : 'w', t(z.falls && n < 3 ? 'gz.end.dark' : 'gz.end.' + n, { n: z.falls }), t('tale.who.mara')), h('p', { class: 'small', 'data-id': 'gz-fact' }, h('b', null, t('fe.true') + ' '), t('gz.f.' + (day < DAYS ? day : Math.floor(Math.random() * FACTS)))), n < 3 ? h('p', { class: 'small dim' }, t('gz.need')) : null,
      trial ? goOn(() => close()) : h('div', { class: 'row right wrap' }, btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'gz-back' }), btn(t('er.again'), () => again(), { cls: n < 2 || day >= DAYS - 1 ? 'primary' : '', id: 'gz-again' }), n && day < DAYS - 1 ? btn(t('gz.next'), () => { close(true); openGrid(ui, day + 1, back); }, { cls: n > 1 ? 'primary' : '', id: 'gz-next' }) : null)); box.querySelector<HTMLButtonElement>('.btn.primary')?.focus(); }, 700);
  };
  const close = (on = false) => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('resize', size); removeEventListener('blur', away); document.removeEventListener('visibilitychange', away); el.remove(); for (const w of new Set(won)) earn(ui, w); if (trial) trial.done(points); else if (!on) back(); };
  const away = () => { if (phase === 'play' && (document.hidden || !document.hasFocus())) pause(); };

  // ------------------------------------------------------------------------------------------------ hands
  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) pause(); return; }
    if (phase !== 'play') { if ((e.code === 'Enter' || e.code === 'Space') && !(document.activeElement instanceof HTMLButtonElement) && !e.repeat) { e.preventDefault(); box.querySelector<HTMLButtonElement>('.btn.primary')?.click(); } return; }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Space') throttle(); else keys.add(e.code);
  };
  const up = (e: KeyboardEvent) => { keys.delete(e.code); };
  const set = (e: PointerEvent) => { const r = ch.getBoundingClientRect(); z.setHydro(chartMw(((e.clientY - r.top) / r.height) * CHART_H)); };
  for (const x of [lever, ch] as HTMLElement[]) { x.addEventListener('pointerdown', (e) => { if (phase !== 'play') return; e.preventDefault(); drag = true; x.setPointerCapture?.(e.pointerId); set(e); }); x.addEventListener('pointermove', (e) => { if (drag && phase === 'play') set(e); }); for (const k of ['pointerup', 'pointercancel'] as const) x.addEventListener(k, () => { drag = false; }); }

  // ------------------------------------------------------------------------------------------------ every frame
  const size = () => { const r = ch.parentElement!.getBoundingClientRect(); if (!r.height) return; const w = Math.max(160, Math.min(520, Math.round((CHART_H * r.width) / r.height))); if (w !== W) { W = w; ch.width = w; } };
  const look = () => {
    knob.style.top = (chartY(z.want) / CHART_H) * 100 + '%'; const p = Math.round(z.hydro); if (power.textContent !== t('gz.mw', { n: p })) power.textContent = t('gz.mw', { n: p }); const s = t('gz.green', { n: Math.floor(z.share * 100) }); if (green.textContent !== s) green.textContent = s; green.className = Math.abs(z.f - 50) <= GREEN ? 'good' : 'bad'; const l = t('gz.lake', { n: Math.round(z.lake * 100) }); if (lake.textContent !== l) lake.textContent = l; lake.className = z.lake < 0.12 ? 'bad' : '';
    time.style.width = 100 - (z.t / GRID_LEN) * 100 + '%'; fill.style.width = Math.round(z.charge * 100) + '%'; fill.className = z.charge < 0.2 ? 'low' : ''; slow.style.display = z.def.hold ? '' : 'none'; slow.disabled = !z.canHold; slow.classList.toggle('on', z.heldAt(z.t) < 0);
  };
  const news = () => { for (const n of z.news.splice(0)) {
    if (n.k === 'soon') { audio.play('offer', 0.4); say(t('gz.s.' + n.e), 'can', 4); } else if (n.k === 'now') { if (z.def.ev.some((e) => e.k === n.e && e.quiet)) { audio.play('error', 0.5); say(t('gz.n.' + n.e), 'bad', 4); } }
    else if (n.k === 'dark' || n.k === 'high') { audio.play('trip', 0.7); say(t('gz.' + n.k), 'bad', 4); } else if (n.k === 'light') { audio.play('good', 0.5); say(t('gz.light'), 'good', 3); } else if (n.k === 'lake' || n.k === 'batt') { audio.play('error', 0.4); say(t(n.k === 'lake' ? 'gz.lakeDry' : 'gz.battDry'), 'bad', 3); } else if (n.k === 'hold') say(t('gz.held'), 'good', 3); else if (n.k === 'end') end();
  } };
  const frame = () => {
    if (closed) return; requestAnimationFrame(frame); const ts = performance.now(), dt = Math.min(0.1, (ts - last) / 1000); last = ts; now += dt;
    if (phase === 'play') {
      const y = Number(keys.has('ArrowUp') || keys.has('KeyW')) - Number(keys.has('ArrowDown') || keys.has('KeyS')); if (y) { want = Math.max(HYDRO[0], Math.min(HYDRO[1], (Math.abs(want - z.want) > 2 ? z.want : want) + y * 26 * dt)); z.setHydro(want); } else want = z.want;
      const b = Number(held.up || keys.has('ArrowRight') || keys.has('KeyD')) - Number(held.down || keys.has('ArrowLeft') || keys.has('KeyA')); z.setBatt(b * BATT); clock += dt; z.to(clock); if (!mem.length || z.t - mem[mem.length - 1][0] >= 0.1) { mem.push([z.t, z.need(z.t), z.give]); if (mem.length > 180) mem.shift(); } news(); music.setHeat(Math.min(1, 0.15 + Math.abs(z.f - 50) * 0.8)); if (now > until && line.textContent) line.textContent = '';
    }
    look(); paintGrid(g, z, now, calmNow()); paintChart(ch.getContext('2d')!, z, W, mem, calmNow());
  };
  let want = z.want;
  ui.game.report.mark('grid'); ui.game.hold = { get z() { return z; }, get phase() { return phase; } }; ui.close(); ui.root.append(el); music.play('gate'); addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('resize', size); addEventListener('blur', away); document.addEventListener('visibilitychange', away); size(); look(); intro(); requestAnimationFrame(frame);
}
