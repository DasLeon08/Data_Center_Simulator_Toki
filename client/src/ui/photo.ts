// The photo mode: the finder in the middle, everything that can be set beside it, and the album. Alone, the game stands
// still meanwhile. Dragging moves the picture, dragging the own figure moves the figure, the wheel or two fingers zoom.
import { siteAt } from '@dcs/shared';
import { ALBUM_MAX, album, dropPhoto, keepPhoto, type Photo } from '../album';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, h, isTouch } from '../dom';
import { t } from '../i18n';
import { S, wx, wy } from '../pix/geo';
import { BUBBLES, FILTERS, FRAMES, LIGHTS, POSES, SHAPES, ZOOMS, enlarge, groupOf, photoRect, photoSize, shoot, standable, writable, type PhotoSet, type Shape } from '../pix/photo';
import { squeeze } from '../pix/renderer';
import type { Facing } from '../pix/sprites';
import { toki } from '../toki';
import { icon } from './icons';
import { openShare } from './share';
import type { UI } from './ui';

type Tab = 'pic' | 'who' | 'frame' | 'album';
/** Kept while the game runs: the next photo starts with the same settings. */
let last: Pick<PhotoSet, 'shape' | 'zoom' | 'light' | 'filter' | 'frame' | 'group'> & { title: string | null } = { shape: 'wide', zoom: 2, light: 'now', filter: 'none', frame: 'none', group: false, title: null };

export function openPhoto(ui: UI) {
  const game = ui.game, ses = game.session;
  if (!ses || game.hold || ses.state.call || ses.state.mode === 'tutorial') return;
  const s = ses.state, p = game.player, own = () => s.players[ses.me], site = siteAt(p.x, p.z), touch = isTouch(), day = Math.floor(s.time / 1440) + 1;
  const o: PhotoSet = { ...last, title: last.title ?? '', site, cx: wx(p.x), cy: wy(p.z) - 10, me: { x: p.x, z: p.z, facing: 'down', pose: 'stand', bubble: '', on: true } };
  const words = () => ({ title: o.title, greet: t('ph.greet', { p: t('site.' + site) }), date: '' }), plain = () => s.company.name || ses.meta.name;
  let tab: Tab = 'pic', shown: Photo | null = null, photos: Photo[] = [], closed = false, now = game.now, was = performance.now(), painted = 0, dirty = true;
  const cv = h('canvas', { class: 'ph-cv', 'data-id': 'ph-cv' }) as HTMLCanvasElement, c2 = cv.getContext('2d')!, flash = h('div', { class: 'ph-flash' }), view = h('div', { class: 'ph-view' }, cv, flash), side = h('div', { class: 'ph-side' });
  const el = h('div', { class: 'photo', 'data-id': 'photo' }, view, side);

  // ------------------------------------------------------------------------------------------------ what can be set
  const pick = <T extends string>(name: string, all: readonly T[], cur: T, set: (v: T) => void, label: (v: T) => string) => h('div', { class: 'ph-field' }, h('span', { class: 'small dim' }, t('ph.' + name)), h('div', { class: 'row chips' }, all.map((v) => h('button', { class: 'chip' + (v === cur ? ' on' : ''), 'data-id': `ph-${name}-${v || 'none'}`, onclick: () => { set(v); dirty = true; draw(); } }, label(v)))));
  const zoom = (d: number) => { o.zoom = Math.max(0, Math.min(ZOOMS.length - 1, o.zoom + d)); last.zoom = o.zoom; dirty = true; draw(); };
  const draw = () => {
    const at = side.scrollTop, tabs = h('div', { class: 'seg ph-tabs' }, (['pic', 'who', 'frame', 'album'] as Tab[]).map((k) => h('button', { class: tab === k ? 'on' : '', 'data-id': 'ph-tab-' + k, onclick: () => { tab = k; shown = null; dirty = true; draw(); } }, t('ph.tab.' + k) + (k === 'album' && photos.length ? ' ' + photos.length : ''))));
    const body = h('div', { class: 'ph-body' });
    if (tab === 'pic') body.append(pick('shape', Object.keys(SHAPES) as Shape[], o.shape, (v) => { last.shape = o.shape = v; }, (v) => t('ph.shape.' + v)),
      h('div', { class: 'ph-field' }, h('span', { class: 'small dim' }, t('ph.zoom')), h('div', { class: 'row' }, btn('−', () => zoom(1), { cls: 'small', id: 'ph-out', disabled: o.zoom >= ZOOMS.length - 1 }), btn('+', () => zoom(-1), { cls: 'small', id: 'ph-in', disabled: o.zoom <= 0 }))),
      pick('light', LIGHTS, o.light, (v) => { last.light = o.light = v; }, (v) => t('ph.light.' + v)), pick('filter', FILTERS, o.filter, (v) => { last.filter = o.filter = v; }, (v) => t('ph.filter.' + v)), h('p', { class: 'small dim' }, t(touch ? 'ph.touch' : 'ph.mouse')));
    else if (tab === 'who') body.append(pick('me', ['on', 'off'] as const, o.me.on ? 'on' : 'off', (v) => { o.me.on = v === 'on'; if (!o.me.on) o.group = false; }, (v) => t('ph.me.' + v)),
      ...(o.me.on ? [pick('pose', POSES, o.me.pose, (v) => { o.me.pose = v; if (v !== 'stand') o.me.facing = 'down'; }, (v) => t('ph.pose.' + v)), pick('face', ['down', 'left', 'right', 'up'] as const, o.me.facing, (v: Facing) => { o.me.facing = v; if (v !== 'down') o.me.pose = o.me.pose === 'jump' ? 'jump' : 'stand'; }, (v) => t('ph.face.' + v)), pick('bubble', BUBBLES, o.me.bubble, (v) => { o.me.bubble = v; }, (v) => v || t('ph.none')),
        groupOf(s).length ? pick('group', ['no', 'yes'] as const, o.group ? 'yes' : 'no', (v) => { last.group = o.group = v === 'yes'; }, (v) => t('ph.group.' + v)) : h('p', { class: 'small dim' }, t('ph.groupLater'))] : []));
    else if (tab === 'frame') { const f = h('input', { type: 'text', maxLength: 36, value: o.title, placeholder: t('ph.titleHint'), 'data-id': 'ph-title', oninput: (e: Event) => { last.title = o.title = (e.target as HTMLInputElement).value; dirty = true; } }); body.append(pick('frame', FRAMES, o.frame, (v) => { last.frame = o.frame = v; if (v !== 'none' && v !== 'tv' && !o.title) o.title = writable(plain()); }, (v) => t('ph.frame.' + v)), h('div', { class: 'ph-field' }, h('span', { class: 'small dim' }, t('ph.title')), f), h('div', { class: 'row chips' }, [plain(), t('ph.day', { n: day }), t('ph.sample1'), t('ph.sample2')].map((x, i) => h('button', { class: 'chip', 'data-id': 'ph-word-' + i, onclick: () => { last.title = o.title = writable(x).slice(0, 36); dirty = true; draw(); } }, x)))); }
    else body.append(photos.length ? h('div', { class: 'ph-album' }, photos.map((x) => h('button', { class: 'ph-thumb' + (shown?.id === x.id ? ' on' : ''), 'data-id': 'ph-photo', onclick: () => { shown = x; dirty = true; draw(); } }, h('img', { src: x.url, alt: x.title })))) : h('p', { class: 'dim' }, t('ph.empty')), h('p', { class: 'small dim' }, t('ph.albumHelp', { n: ALBUM_MAX })));
    const foot = shown ? h('div', { class: 'row wrap ph-foot' }, btn([icon('down'), t('ph.save')], () => save(shown!), { cls: 'primary', id: 'ph-save' }), canSend() ? btn([icon('ping'), t('ph.send')], () => void send(shown!), { id: 'ph-send' }) : null, toki.shareState === 'ready' ? btn(t('ph.toki'), () => void onToki(shown!), { id: 'ph-toki' }) : null, btn(t('ph.drop'), () => { const x = shown!; shown = null; void dropPhoto(x.id).then(fresh); }, { cls: 'ghost danger', id: 'ph-drop' }), btn(t('ph.more'), () => { shown = null; if (tab === 'album') tab = 'pic'; dirty = true; draw(); }, { id: 'ph-more' }))
      : h('div', { class: 'row ph-foot' }, btn(t('ui.back'), () => close(), { id: 'ph-back' }), h('button', { class: 'ph-shoot', 'data-id': 'ph-shoot', title: t('ph.shoot'), onclick: () => shootNow() }, h('i', null)));
    side.replaceChildren(tabs, body, foot); side.scrollTop = at;
  };

  // ------------------------------------------------------------------------------------------------ taking, keeping, handing on
  const fresh = async () => { photos = await album(); if (!closed) { dirty = true; draw(); } };
  const look = () => ({ col: own()?.col ?? 0, look: own()?.look }), take = () => shoot(game.gfx, s, look(), o, now, words());
  const shootNow = () => {
    const c = take(); audio.play('click', 0.9); flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    void keepPhoto(c.toDataURL('image/png'), o.title || plain()).then(async (x) => { if (closed) return; shown = x; earn(ui, 'photo1', s); if (o.group && groupOf(s).length === 4) earn(ui, 'photo-group', s); if (groupOf(s).length && o.me.pose === 'jump' && o.group) earn(ui, 'photo-jump', s); await fresh(); });
  };
  const picture = (x: Photo) => new Promise<HTMLCanvasElement>((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); ok(c); }; i.onerror = no; i.src = x.url; });
  const file = async (x: Photo) => { const c = enlarge(await picture(x)), b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); return new File([b!], 'data-center-' + (x.title.replace(/[äöüÄÖÜ]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue' })[c]!).replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || 'foto') + '.png', { type: 'image/png' }); };
  const save = async (x: Photo) => { try { const f = await file(x), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); ui.toast(t('ph.saved'), 'good'); } catch { ui.toast(t('ph.failed'), 'bad'); } };
  const canSend = () => { try { return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; } };
  const send = async (x: Photo) => { try { await navigator.share({ files: [await file(x)], title: x.title }); } catch (e) { if ((e as Error).name !== 'AbortError') ui.toast(t('ph.failed'), 'bad'); } };
  const onToki = async (x: Photo) => { const c = await picture(x), k = Math.max(1, Math.round(720 / Math.max(c.width, c.height))), pic = squeeze(enlarge(c, k * Math.max(c.width, c.height))); close(); openShare(ui, pic); };

  // ------------------------------------------------------------------------------------------------ finder
  /** Pixels of the world for one pixel of the screen, without the frame. */
  const scale = () => { const [w] = photoSize(o), r = cv.getBoundingClientRect(); return (w / cv.width) * (cv.width / r.width) * (cv.width / w) || 1; };
  const size = () => { const r = view.getBoundingClientRect(), k = Math.min((r.width - 12) / cv.width, (r.height - 12) / cv.height); cv.style.width = Math.floor(cv.width * k) + 'px'; cv.style.height = Math.floor(cv.height * k) + 'px'; };
  const fingers = new Map<number, { x: number; y: number }>(); let grab: 'me' | 'view' | null = null, spread = 0;
  const worldAt = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), v = photoRect(game.gfx, o), [w, hh] = photoSize(o), k = cv.width / r.width, fx = (e.clientX - r.left) * k, fy = (e.clientY - r.top) * k; const edge = o.frame === 'none' ? [0, 0] : o.frame === 'strip' ? [0, (cv.height - hh) / 2] : o.frame === 'tv' ? [(cv.height - hh) / 2, (cv.height - hh) / 2] : [(cv.width - w) / 2, (cv.width - w) / 2]; return { x: v.x + fx - edge[0], y: v.y + fy - edge[1] }; };
  cv.addEventListener('pointerdown', (e) => { if (shown) return; e.preventDefault(); cv.setPointerCapture?.(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) { const [a, b] = [...fingers.values()]; spread = Math.hypot(a.x - b.x, a.y - b.y); grab = null; return; } const w = worldAt(e); grab = o.me.on && Math.abs(w.x - wx(o.me.x)) < 14 && w.y > wy(o.me.z) - 26 && w.y < wy(o.me.z) + 8 ? 'me' : 'view'; });
  cv.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f || shown) return;
    const dx = (e.clientX - f.x) * scale(), dy = (e.clientY - f.y) * scale(); f.x = e.clientX; f.y = e.clientY;
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > spread * 1.25) { spread = d; zoom(-1); } else if (d < spread * 0.8) { spread = d; zoom(1); } return; }
    if (grab === 'me') { const x = o.me.x + dx / S, z = o.me.z + dy / S; if (standable(x, z, site)) { o.me.x = x; o.me.z = z; } }
    // The middle never runs away further than the picture can follow.
    else if (grab === 'view') { const r = photoRect(game.gfx, o); o.cx = r.x + r.w / 2 - dx; o.cy = r.y + r.h / 2 - dy; }
    dirty = true;
  });
  const lift = (e: PointerEvent) => { fingers.delete(e.pointerId); if (!fingers.size) grab = null; }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  view.addEventListener('wheel', (e) => { e.preventDefault(); if (!shown) zoom(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  const down = (e: KeyboardEvent) => {
    const typing = (e.target as HTMLElement)?.tagName === 'INPUT'; e.stopImmediatePropagation();
    if (e.code === 'Escape') { e.preventDefault(); if (shown) { shown = null; dirty = true; draw(); } else close(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    const m = ({ ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] } as Record<string, number[]>)[e.code];
    if (m && !shown) { e.preventDefault(); const r = photoRect(game.gfx, o); o.cx = r.x + r.w / 2 + m[0] * r.w * 0.06; o.cy = r.y + r.h / 2 + m[1] * r.h * 0.06; dirty = true; }
    else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && (e.target as HTMLElement)?.tagName !== 'BUTTON') { e.preventDefault(); if (shown) { shown = null; dirty = true; draw(); } else shootNow(); }
  };
  const close = () => { if (closed) return; closed = true; game.hold = null; removeEventListener('keydown', down, true); removeEventListener('resize', again); el.remove(); };
  const again = () => { dirty = true; };
  let showing = 0;
  const frame = () => {
    if (closed) return;
    const ts = performance.now(); now += Math.min(0.1, (ts - was) / 1000); was = ts;
    if (shown) { if (dirty || showing !== shown.id) { const x = shown; showing = x.id; dirty = false; void picture(x).then((c) => { if (closed || shown?.id !== x.id) return; cv.width = c.width; cv.height = c.height; c2.drawImage(c, 0, 0); size(); }); } }
    // The lights blink and the fish swim, but twelve pictures a second are plenty for that.
    else if (dirty || ts - painted > 80) { showing = 0; dirty = false; painted = ts; const c = take(); if (cv.width !== c.width || cv.height !== c.height) { cv.width = c.width; cv.height = c.height; } c2.drawImage(c, 0, 0); size(); }
    requestAnimationFrame(frame);
  };
  ui.close();
  game.hold = { get set() { return o; }, get shown() { return shown; } };
  game.report.mark('photo');
  ui.root.append(el); addEventListener('keydown', down, true); addEventListener('resize', again);
  draw(); void fresh(); requestAnimationFrame(frame);
}
