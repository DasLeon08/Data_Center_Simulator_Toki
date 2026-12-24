// The quiet mode: one's own data center through a window in the rain, with sounds to mix, a timer for work or a nap, and
// the cat on the sill. Alone the game stands still meanwhile; only the people, the lights and the cat go on.
import { siteAt } from '@dcs/shared';
import { AMBI, Ambience, type AmbiId } from '../ambience';
import { audio } from '../audio';
import { earn } from '../badges';
import { btn, h } from '../dom';
import { t } from '../i18n';
import { music } from '../music';
import { wx, wy } from '../pix/geo';
import { calmNow } from '../pix/pal';
import { REST_H, RestCam, SCENES, Weather, paintRest, restCat, type Scene } from '../pix/rest';
import { icon } from './icons';
import type { UI } from './ui';

const KEY = 'dcs.rest', TIMES = [0, 15, 25, 45];
/** What one hears in which weather, until one chooses otherwise. */
const MIX: Record<Scene, AmbiId[]> = { rain: ['rain'], snow: ['wind'], summer: ['crickets'], fire: ['fire'] };
interface Kept { scene: Scene; on: AmbiId[]; song: boolean; min: number; /** Minutes of rest with a timer that ran out, all in all. */ sum: number }
function load(): Kept { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (v && SCENES.includes(v.scene) && Array.isArray(v.on)) return { scene: v.scene, on: v.on.filter((x: AmbiId) => AMBI.includes(x)), song: !!v.song, min: TIMES.includes(v.min) ? v.min : 0, sum: Math.max(0, Number(v.sum) || 0) }; } catch { /* as at first */ } return { scene: 'rain', on: ['rain', 'hum'], song: true, min: 0, sum: 0 }; }

export function openRest(ui: UI) {
  const game = ui.game, ses = game.session; if (!ses || game.hold || ses.state.call || ses.state.mode === 'tutorial') return;
  const s = ses.state, k = load(), p = game.player, cam = new RestCam(s, siteAt(p.x, p.z), wx(p.x), wy(p.z)), calm = () => calmNow();
  let W = 356, weather = new Weather(W), closed = false, last = performance.now(), now = game.now, hearts = 0, awake = 0, end = 0, seen = performance.now(), told = '', painted = 0;
  const cv = h('canvas', { width: W, height: REST_H, class: 'rest-cv', 'data-id': 'rest-cv' }) as HTMLCanvasElement; let g = cv.getContext('2d')!; const bar = h('div', { class: 'rest-bar', 'data-id': 'rest-bar' }), say = h('div', { class: 'rest-say', 'data-id': 'rest-say' });
  const el = h('div', { class: 'era rest', 'data-id': 'rest' }, cv, say, bar), store = () => { try { localStorage.setItem(KEY, JSON.stringify(k)); } catch { /* not kept then */ } };
  const amb = audio.ambience((c, o) => new Ambience(c, o)); audio.keep = true;
  const sound = () => { for (const a of AMBI) amb?.set(a, k.on.includes(a)); music.play(k.song ? 'rest' : null); music.on = k.song && music.on; };
  const chip = (id: string, on: boolean, text: string, f: () => void) => h('button', { class: 'chip' + (on ? ' on' : ''), 'data-id': 'rest-' + id, onclick: () => { f(); store(); draw(); } }, text);
  const draw = () => bar.replaceChildren(h('div', { class: 'row chips' }, SCENES.map((x) => chip('s-' + x, k.scene === x, t('re.s.' + x), () => { k.scene = x; k.on = [...MIX[x], ...(k.on.includes('hum') ? (['hum'] as AmbiId[]) : [])]; weather = new Weather(W); sound(); }))),
    h('div', { class: 'row chips' }, AMBI.map((x) => chip('a-' + x, k.on.includes(x), t('re.a.' + x), () => { k.on = k.on.includes(x) ? k.on.filter((y) => y !== x) : [...k.on, x]; sound(); })), chip('song', k.song, t('re.a.song'), () => { k.song = !k.song; sound(); })),
    h('div', { class: 'row chips' }, h('span', { class: 'small dim' }, icon('time')), TIMES.map((m) => chip('t-' + m, k.min === m, m ? t('re.min', { n: m }) : t('re.noTime'), () => { k.min = m; end = m ? Date.now() + m * 60_000 : 0; told = ''; })), h('span', { class: 'grow' }), btn(t('re.back'), () => close(), { cls: 'small primary', id: 'rest-back' })));
  const wake = () => { seen = performance.now(); };
  const close = () => { if (closed) return; closed = true; game.hold = null; audio.keep = false; amb?.stop(); music.play(null); audio.applyVolume(); clearInterval(beat); removeEventListener('keydown', key, true); removeEventListener('resize', size); el.remove(); };
  const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); wake(); if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); close(); } else if (e.code === 'KeyE') pet(); };
  const pet = () => { hearts = 1.8; awake = 7; audio.play('purr', 0.8); ses.send({ c: 'cat', a: 'pet' }); };
  const size = () => { const r = el.getBoundingClientRect(), w = Math.max(240, Math.min(520, Math.round((REST_H * r.width) / Math.max(1, r.height)))); if (w === W && cv.width === W) return; W = cv.width = w; g = cv.getContext('2d')!; weather = new Weather(W); };
  cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * REST_H, c = restCat(W); wake(); if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) pet(); }); el.addEventListener('pointermove', wake); el.addEventListener('pointerdown', wake);
  const done = () => { end = 0; k.sum += k.min; told = t('re.done', { n: k.min, c: s.cat.name || t('cat.name') }); if (k.min >= 25) earn(ui, 'rest', s); k.min = 0; store(); draw(); awake = 12; audio.play('gong', 0.5); wake(); };
  const clock = () => { if (end) { const n = Math.max(0, Math.ceil((end - Date.now()) / 1000)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); } const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const step = () => {
    if (closed) return; const ts = performance.now(), dt = Math.min(0.1, (ts - last) / 1000); last = ts; now += dt;
    if (end && Date.now() >= end) done(); hearts = Math.max(0, hearts - dt); awake = Math.max(0, awake - dt); if (told && !awake) told = ''; cam.step(calm() ? dt * 0.4 : dt); if (!calm()) weather.step(k.scene, dt);
    // Thirty pictures a second are plenty for somebody who is resting, and gentle to a battery.
    if (ts - painted > 31) { game.gfx.scene.sync(s, cam.site); game.gfx.view.frame(s, ses.me, Math.min(0.1, (ts - painted) / 1000)); painted = ts; paintRest(g, W, game.gfx, s, cam, weather, { scene: k.scene, now, calm: calm(), cat: awake > 0 ? 'sit' : 'sleep', hearts, clock: clock(), coat: s.cat.coat, name: s.cat.name }); }
    const idle = ts - seen > 5000; el.classList.toggle('idle', idle); if (say.textContent !== told) { say.textContent = told; say.classList.toggle('on', !!told); }
    requestAnimationFrame(step);
  };
  // A slow heart for hidden tabs, in which no pictures are asked for: the sounds and the timer go on.
  const beat = setInterval(() => { amb?.pump(); if (end && Date.now() >= end) done(); }, 400);
  if (k.min) end = Date.now() + k.min * 60_000;
  game.report.mark('rest'); game.hold = { cam, weather, get end() { return end; }, set end(v: number) { end = v; }, get kept() { return k; }, amb }; ui.root.append(el); addEventListener('keydown', key, true); addEventListener('resize', size); size(); draw(); sound(); requestAnimationFrame(step);
}
