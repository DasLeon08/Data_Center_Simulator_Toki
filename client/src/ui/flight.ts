// The flight between the earth and the moon: a rocket crosses the sky for two seconds. Any click or key ends it at once,
// and whoever asked for calm pictures does not see it at all.
import { h } from '../dom';
import { t } from '../i18n';
import { R } from '../pix/draw';
import { earthBall, moonDisc, rocket, stars } from '../pix/moon';
import { calmNow } from '../pix/pal';
import { planetBall } from '../pix/space';

const W = 320, H = 180, LAST = 2200;

/** `mars`: the long way to the red planet instead of the hop to the moon. */
export function flight(root: HTMLElement, toMoon: boolean, time: number, mars = false) {
  if (calmNow()) return;
  const cv = h('canvas', { width: W, height: H }) as HTMLCanvasElement;
  const el = h('div', { class: 'flight', 'data-id': 'flight' }, cv, h('b', null, t(!toMoon ? 'mo.flyHome' : mars ? 'ms.fly' : 'mo.fly')));
  const g = cv.getContext('2d')!, t0 = performance.now();
  let over = false;
  const end = () => { if (over) return; over = true; removeEventListener('keydown', end, true); el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  const E: [number, number] = [58, 132], M: [number, number] = [262, 44];
  const step = () => {
    if (over) return;
    const now = performance.now(), k = (now - t0) / LAST;
    if (k >= 1) { end(); return; }
    // Slow at both ends, on a bow from one ball to the other.
    const e = k * k * (3 - 2 * k), f = toMoon ? e : 1 - e;
    const pos = (q: number): [number, number] => [E[0] + (M[0] - E[0]) * q, E[1] + (M[1] - E[1]) * q - Math.sin(q * Math.PI) * 34];
    const [x, y] = pos(f), [nx, ny] = pos(f + (toMoon ? 0.02 : -0.02));
    R(g, '#05070d', 0, 0, W, H);
    stars(g, 0, 0, W, H, 130, 2);
    earthBall(g, E[0], E[1], 26, time);
    if (mars) { moonDisc(g, 150, 38, 4); planetBall(g, 'mars', M[0], M[1], 19); } else moonDisc(g, M[0], M[1], 17);
    for (let i = 1; i < 14; i++) { const q = f - (toMoon ? 1 : -1) * i * 0.022; if (q > 0 && q < 1) { const [a, b] = pos(q); R(g, `rgba(253,224,71,${(0.4 - i * 0.028).toFixed(2)})`, a - 1, b - 1, 2, 2); } }
    rocket(g, x, y, Math.atan2(ny - y, nx - x) + Math.PI / 2, true, now / 1000);
    requestAnimationFrame(step);
  };
  el.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); end(); });
  addEventListener('keydown', end, true);
  root.appendChild(el);
  step();
  // A tab in the background gets no frames: the sky goes away on its own anyway.
  setTimeout(end, LAST + 400);
}
