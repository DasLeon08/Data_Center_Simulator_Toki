// «Opened up» on the screen: the device with its five places, what it does wrong, three tools and a screwdriver.
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, fmtMoney, h } from '../dom';
import { ALL_FAULTS, GADGET_MAX, GadgetRound, LOOKS, gadgetBook, gadgetDone, gadgetNote } from '../gadget';
import { TOOLS, type Tool } from '../gadgetbank';
import { JUNK_PAY } from '@dcs/shared';
import { t } from '../i18n';
import { music } from '../music';
import { GD_H, GD_W, gadgetSpot, paintGadget } from '../pix/gadget';
import { calmNow } from '../pix/pal';
import { starRow } from '../puzzlebest';
import type { Two } from '../quizbank';
import { settings } from '../settings';
import { eraSaid } from './eraparts';
import { icon } from './icons';
import type { UI } from './ui';

const say = (x: Two) => (typeof x === 'string' ? x : x[settings.lang === 'de' ? 0 : 1]), ICON: Record<Tool | 'fix', string> = { eye: 'lens', meter: 'power', heat: 'temp', fix: 'gear' };
export function gadgetPage(ui: UI, body: HTMLElement, back: () => void) {
  const b = gadgetBook(), n = b.ok.length; body.append(h('div', { class: 'qz-page' }, h('div', { class: 'grow' }, eraSaid('mara', 's', t(n ? 'as.again' : 'as.intro'), t('tale.who.mara'))), h('div', { class: 'col' }, h('span', { class: 'tag' + (n >= ALL_FAULTS.length ? ' good' : ''), 'data-id': 'as-known' }, t('as.known', { n, m: ALL_FAULTS.length })), h('span', { class: 'tag' }, t('as.best', { n: b.best, m: GADGET_MAX })))), h('div', { class: 'card' }, h('ul', { class: 'small' }, ['r1', 'r2', 'r3'].map((k) => h('li', null, t('as.' + k)))), h('div', { class: 'row' }, btn([icon('gear'), t('as.start')], () => openGadget(ui, back), { cls: 'good', id: 'as-go' }))));
}
export function openGadget(ui: UI, back: () => void) {
  const fresh = () => new GadgetRound(1 + Math.floor(Math.random() * 2e9), gadgetBook().ok); let z = fresh(), closed = false, tool: Tool | 'fix' = 'eye', hover: string | null = null, now = 0, last = performance.now(), painted = 0, paid = 0;
  const cv = h('canvas', { width: GD_W, height: GD_H, class: 'as-pic', 'data-id': 'as-pic' }) as HTMLCanvasElement, g = cv.getContext('2d')!, lamps = h('span', { class: 'ho-lamps' }), tally = h('span', { class: 'small dim', 'data-id': 'as-points' }), side = h('div', { class: 'as-side', 'data-id': 'as-side' }), tools = h('div', { class: 'as-tools', 'data-id': 'as-tools' }), spots = h('div', { class: 'as-spots', 'data-id': 'as-spots' }), box = h('div', { class: 'era-box' });
  const el = h('div', { class: 'era gadget', 'data-id': 'gadget' }, h('div', { class: 'era-top' }, h('b', null, t('as.title')), lamps, tally, h('span', { class: 'grow' }), btn(icon('x'), () => close(), { cls: 'small ghost', id: 'as-close', title: t('ui.back') })), h('div', { class: 'as-main' }, h('div', { class: 'as-left' }, cv, spots, tools), side), box);
  const use = (id: string) => { const j = z.job; if (j.over) return; if (tool === 'fix') { const r = z.fix(id); if (r === null) return; audio.play(r ? 'good' : j.over ? 'trip' : 'error', 0.55); if (j.over) { const b = gadgetNote(j); if (r) earn(ui, 'gadget1'); if (b.ok.length >= ALL_FAULTS.length) earn(ui, 'gadget-all'); } } else { const l = z.look(tool, id); if (!l) return; audio.play(l.hit ? 'ui' : 'click', 0.45); } draw(); if (j.over) side.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true }); };
  const on = () => { if (!z.job.over) return; z.next(); tool = 'eye'; if (z.done) end(); else draw(); };
  const draw = () => {
    const j = z.job, left = LOOKS - j.looks.length; if (!left && tool !== 'fix' && !j.over) tool = 'fix'; tally.textContent = t('as.points', { n: z.points }); lamps.replaceChildren(...z.jobs.map((x, i) => h('i', { class: x.over === 'fixed' ? 'ok' : x.over ? 'no' : i === z.i ? 'on' : '' })));
    tools.replaceChildren(...[...TOOLS, 'fix' as const].map((k, i) => h('button', { class: 'as-tool' + (tool === k ? ' on' : '') + (k === 'fix' ? ' fix' : ''), 'data-id': 'as-t-' + k, disabled: !!j.over || (k !== 'fix' && !left), onclick: () => { tool = k; draw(); } }, icon(ICON[k]), h('span', null, t('as.t.' + k)), h('span', { class: 'small dim' }, String(i + 1)))));
    spots.replaceChildren(...j.g.spots.map((q, i) => h('button', { class: 'chip' + (j.over && q.id === j.f.id ? ' on' : ''), 'data-id': 'as-s-' + q.id, disabled: !!j.over || j.tried.includes(q.id), onclick: () => use(q.id), onpointerenter: () => { hover = q.id; }, onpointerleave: () => { hover = null; } }, 'ABCDE'[i] + ' ' + say(q.name))));
    const name = (id: string) => say(j.g.spots.find((q) => q.id === id)!.name); side.replaceChildren(h('div', { class: 'as-sym' }, h('b', null, say(j.g.name)), h('p', { 'data-id': 'as-sym' }, settings.lang === 'de' ? '«' + say(j.f.sym) + '»' : '“' + say(j.f.sym) + '”')),
      j.over ? h('div', { class: 'qz-why ' + (j.over === 'fixed' ? 'ok' : 'no'), 'data-id': 'as-tip' }, h('b', null, j.over === 'fixed' ? t('as.plus', { n: j.points }) : t('as.was')), h('p', null, name(j.f.id) + ': ' + say(j.f.fix) + '.'), h('p', { class: 'small' }, say(j.f.tip))) : h('p', { class: 'small dim', 'data-id': 'as-help' }, t(tool === 'fix' ? 'as.helpFix' : 'as.help', { t: t('as.t.' + tool), n: left })),
      h('div', { class: 'as-log', 'data-id': 'as-log' }, [...j.looks].reverse().map((l) => h('p', { class: l.hit ? 'hit' : 'dim' }, h('b', null, t('as.t.' + l.tool) + ', ' + name(l.spot) + ': '), l.hit ? say(j.f.read[l.tool + '.' + l.spot]) : t('as.fine.' + l.tool))), j.tried.map((id) => h('p', { class: 'bad' }, t('as.wrong', { s: name(id) })))), j.over ? h('div', { class: 'row right' }, btn(t(z.i + 1 >= z.jobs.length ? 'qz.toEnd' : 'as.next'), on, { cls: 'primary', id: 'as-next' })) : '');
  };
  const end = () => {
    const n = z.stars(), best = z.points > gadgetBook().best, b = gadgetDone(z.points), s = ui.game.session?.state; paid = 0; if (s?.junk && z.fixed) { paid = Math.min(s.junk, z.fixed); ui.game.session!.send({ c: 'junk', n: paid }); } audio.play(n ? 'good' : 'ui', 0.6); box.classList.add('on');
    box.replaceChildren(h('div', { class: 'row spread' }, h('span', { class: 'era-big', 'data-id': 'as-end' }, starRow(n)), h('b', null, t('as.points', { n: z.points }), best ? [' ', h('span', { class: 'tag good' }, t('er.best'))] : null)), eraSaid('mara', n === 3 ? 'l' : n ? 's' : 'n', t('as.end' + n), t('tale.who.mara')), paid ? h('p', { class: 'good', 'data-id': 'as-paid' }, t('as.paid', { n: paid, m: fmtMoney(paid * JUNK_PAY) })) : '',
      h('div', { class: 'list' }, z.jobs.map((j) => h('div', { class: 'item' }, h('div', { class: 'grow' }, h('b', null, say(j.g.name)), h('div', { class: 'small ' + (j.over === 'fixed' ? 'good' : 'bad') }, say(j.f.fix))), h('span', { class: 'tag' }, '+' + j.points)))), h('div', { class: 'row right wrap' }, h('span', { class: 'small dim grow' }, t('as.known', { n: b.ok.length, m: ALL_FAULTS.length })), btn(t('ui.back'), () => close(), { cls: 'ghost', id: 'as-back' }), btn(t('td.again'), () => { box.classList.remove('on'); box.replaceChildren(); z = fresh(); tool = 'eye'; draw(); }, { cls: 'primary', id: 'as-again' }))); box.scrollTop = 0; box.querySelector<HTMLButtonElement>('.btn.primary')?.focus({ preventScroll: true });
  };
  const close = () => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); el.remove(); back(); };
  const key = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.repeat || box.classList.contains('on')) return; const n = /^(Digit|Numpad)([1-4])$/.exec(e.code), a = ['KeyA', 'KeyB', 'KeyC', 'KeyD', 'KeyE'].indexOf(e.code); if (n && !z.job.over) { e.preventDefault(); const k = ([...TOOLS, 'fix'] as const)[Number(n[2]) - 1]; if (k === 'fix' || z.job.looks.length < LOOKS) { tool = k; draw(); } } else if (a >= 0) { e.preventDefault(); use(z.job.g.spots[a].id); } else if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); on(); } };
  const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return gadgetSpot(z.job.g, ((e.clientX - r.left) / r.width) * GD_W, ((e.clientY - r.top) / r.height) * GD_H); }; cv.addEventListener('pointermove', (e) => { hover = at(e); cv.style.cursor = hover && !z.job.over ? 'pointer' : 'default'; }); cv.addEventListener('pointerleave', () => { hover = null; }); cv.addEventListener('click', (e) => { const id = at(e as PointerEvent); if (id) use(id); });
  const loop = () => { if (closed) return; requestAnimationFrame(loop); const ts = performance.now(), calm = calmNow(); if (!calm) now += Math.min(0.1, (ts - last) / 1000); last = ts; if (ts - painted < 60) return; painted = ts; const j = z.job; paintGadget(g, j.g, { fault: j.f.id, tool, hover, now, looks: j.looks, tried: j.tried, over: j.over }); };
  ui.game.report.mark('gadget'); ui.game.hold = { get z() { return z; } }; ui.close(); ui.root.append(el); addEventListener('keydown', key, true); music.play('y1999'); music.setHeat(0.2); draw(); loop();
}
