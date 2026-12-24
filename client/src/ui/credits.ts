// The credits at the end of the career and of the second book: everybody who was in it, numbers from this very data
// center, its customers by name, and photos of its own rooms. It rolls by itself, faster while one holds on to it, and
// stands still as a list for whoever wants less movement.
import { MARS, MOON, ROOMS, SHIP, STAFF, bookDone, crewWho, type SimState, type SiteId, type Who } from '@dcs/shared';
import { btn, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { music } from '../music';
import { FACE, face } from '../pix/faces';
import { wx, wy } from '../pix/geo';
import { CAT_COLS, cat } from '../pix/life';
import { calmNow } from '../pix/pal';
import { shoot, type PhotoSet } from '../pix/photo';
import type { UI } from './ui';

/** Pixels a second (of a window 400 high), and how much faster it goes while held. */
const ROLL = 26, FAST = 5, PIC = 6.5;

/** Photos for the way: the closet, the office with everybody in it, the cat, the fullest room, and what is farthest away. */
function photos(ui: UI, s: SimState): string[] {
  const owned = ROOMS.filter((r) => s.rooms[r.id]?.owned), hq = owned.filter((r) => r.site === 'hq'), racks = (id: string) => Object.values(s.racks).filter((r) => r.room === id).length, me = s.players[ui.game.session!.me];
  const full = [...owned].sort((a, b) => racks(b.id) - racks(a.id))[0], far = [MARS, MOON, SHIP].map((x) => owned.find((r) => r.site === x)).find(Boolean) ?? owned.find((r) => r.site !== 'hq'), office = hq.find((r) => r.office), out: string[] = [];
  const take = (r: (typeof ROOMS)[number] | undefined, key: string, zoom: number, more: Partial<PhotoSet> = {}, nobody = false) => {
    if (!r) return; const x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2;
    const o: PhotoSet = { site: r.site as SiteId, shape: 'wide', zoom, cx: wx(x), cy: wy(z) - 8, light: 'day', filter: 'none', frame: 'instant', title: '', me: { x, z: z + 0.6, facing: 'down', pose: 'wave', bubble: '', on: true }, group: false, ...more, ...(nobody ? { me: { x, z, facing: 'down', pose: 'stand', bubble: '', on: false } } : {}) };
    try { out.push(shoot(ui.game.gfx, s, { col: me?.col ?? 0, look: me?.look }, o, 1, { title: t('cr.p.' + key), greet: '', date: '' }).toDataURL('image/png')); } catch { /* a photo less */ }
  };
  take(hq.find((r) => r.id === 'closet'), 'closet', 2); if (office) take(office, 'office', 1, { group: true, light: 'dusk' });
  take(office ?? hq[0], 'cat', 0, { cat: true }, true); if (full && full.id !== 'closet') take(full, 'racks', 3, { light: 'neon' }, true); take(far, 'far', 3);
  return out;
}

const portrait = (who: Who) => { const c = h('canvas', { width: FACE, height: FACE }) as HTMLCanvasElement; face(c.getContext('2d')!, who, who === 'kolb' ? 'n' : 's'); return c; };
const catFace = (s: SimState) => { const c = h('canvas', { width: 20, height: 20 }) as HTMLCanvasElement, g = c.getContext('2d')!; g.fillStyle = '#374151'; g.fillRect(0, 0, 20, 20); g.translate(5, 8); cat(g, 0, 0, 'right', 0, 'sit', CAT_COLS[s.cat.coat]); return c; };
/** Everything that rolls by, from the top. */
export function creditRoll(s: SimState, second: boolean): HTMLElement[] {
  const f = s.tale?.f ?? {}, out: HTMLElement[] = [], head = (k: string) => out.push(h('h3', null, t(k))), line = (x: string, cls = '') => out.push(h('p', { class: cls }, x));
  out.push(h('h1', null, s.company.name || t('tale.firm')), h('h2', null, t(second ? 'cr.title2' : 'cr.title')));
  head('cr.cast');
  const role = (pic: HTMLElement, name: string, k: string) => out.push(h('div', { class: 'cr-role' }, pic, h('div', null, h('b', null, name), h('span', null, t(k)))));
  const who = (w: Exclude<Who, ''>, k: string = w) => role(portrait(w), t('tale.who.' + w), 'cr.r.' + k);
  for (const p of Object.values(s.players)) if (p.name) out.push(h('div', { class: 'cr-role me' }, h('div', null, h('b', null, p.name), h('span', null, t('cr.you')))));
  who('ruth'); who('toni'); if (second) who('flora'); who('kim', f.kim ? 'kim' : 'kim0'); who('vale', f.vale ? 'vale' : 'vale0');
  for (const r of STAFF) if (s.staff[r.id]) who(crewWho(r.id));
  who('kolb', f.mercy ? 'kolb1' : 'kolb'); if (second) who('noa'); role(catFace(s), s.cat.name || t('cat.name'), 'cr.r.cat');
  head('cr.nums');
  const n = (k: string, x: string | number) => { if (x !== 0) out.push(h('div', { class: 'cr-num' }, h('span', null, t('cr.n.' + k)), h('b', null, typeof x === 'number' ? fmtNum(x) : x))); };
  n('days', Math.floor(s.time / 1440) + 1); n('built', s.stats.built); n('done', s.stats.done); n('swaps', s.stats.swaps + s.stats.rswaps); n('out', s.stats.outOk); n('ddos', s.stats.ddosOk); n('calls', s.ring.n); n('finds', s.finds.got.length); n('pets', s.cat.all); if (s.brand?.sold) n('brand', s.brand.sold); n('earned', fmtMoney(Math.round(s.stats.earned)));
  if (second && s.tale?.book?.yes) n('vote', s.tale.book.yes + ' : ' + (100 - s.tale.book.yes));
  const cust = [...new Set(Object.values(s.contracts).filter((c) => c.up).map((c) => c.cust))].slice(0, 18); if (cust.length) { head('cr.thanks'); line(cust.join(' · '), 'cr-cust'); }
  line(s.stats.lost ? t('cr.lost', { n: fmtNum(s.stats.lost) }) : t('cr.lost0'), 'cr-note'); line(t('cr.cable'), 'cr-note'); line(t('cr.friday'), 'cr-note');
  out.push(h('h2', { class: 'cr-end' }, t('cr.end'))); line(t('cr.more')); if (!second) line(t('cr.next'), 'dim cr-late');
  return out;
}

export function openCredits(ui: UI, second: boolean, back?: () => void) {
  const ses = ui.game.session; if (!ses || document.querySelector('[data-id="credits"]')) return;
  const s = ses.state, still = calmNow(), pics = photos(ui, s), roll = h('div', { class: 'cr-roll', 'data-id': 'cr-roll' }, creditRoll(s, second)), view = h('div', { class: 'cr-view' + (still ? ' still' : '') }, roll), wall = h('div', { class: 'cr-wall' }, pics.map((src, i) => h('img', { src, alt: '', class: i ? '' : 'on' })));
  const skip = btn(t('cr.skip'), () => close(), { cls: 'small', id: 'cr-skip' }), tip = h('span', { class: 'small dim' }, still ? '' : t('cr.fast'));
  const el = h('div', { class: 'era credits', 'data-id': 'credits' }, h('div', { class: 'cr-main' }, wall, view), h('div', { class: 'row spread' }, tip, skip));
  let closed = false, fast = false, y = 0, last = performance.now(), shown = 0, since = 0, end = false;
  const close = () => { if (closed) return; closed = true; ui.game.hold = null; music.play(null); removeEventListener('keydown', key, true); removeEventListener('keyup', up, true); el.remove(); back?.(); };
  const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.code === 'Escape' || (end && (e.code === 'Enter' || e.code === 'Space'))) { e.preventDefault(); close(); } else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') { e.preventDefault(); fast = true; } };
  const up = (e: KeyboardEvent) => { e.stopImmediatePropagation(); fast = false; };
  const atEnd = () => { if (end) return; end = true; skip.textContent = t('cr.home'); skip.classList.add('primary'); tip.textContent = ''; };
  view.addEventListener('pointerdown', () => { fast = true; }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) view.addEventListener(k, () => { fast = false; });
  addEventListener('keydown', key, true); addEventListener('keyup', up, true);
  ui.game.report.mark('credits'); ui.game.hold = { get y() { return y; }, get end() { return end; }, pics: pics.length }; ui.root.append(el); music.play('credits');
  if (still) atEnd(); else { y = -view.clientHeight * 0.55; roll.style.transform = `translateY(${-y}px)`; }
  const step = (now: number) => {
    if (closed) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now; since += dt;
    if (!still) {
      // It ends with the last words in the middle of the picture.
      const bye = roll.querySelector<HTMLElement>('.cr-end'), stop = (bye?.offsetTop ?? roll.scrollHeight) - view.clientHeight * 0.3; y = Math.min(stop, y + dt * ROLL * Math.max(0.8, view.clientHeight / 400) * (fast ? FAST : 1)); roll.style.transform = `translateY(${-Math.round(y)}px)`; if (y >= stop) atEnd();
    }
    if (pics.length > 1 && since > PIC) { since = 0; shown = (shown + 1) % pics.length; [...wall.children].forEach((x, i) => x.classList.toggle('on', i === shown)); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
