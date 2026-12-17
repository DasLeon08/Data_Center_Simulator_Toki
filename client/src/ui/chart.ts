// Line charts for the statistics page. Lines and grid are SVG stretched over the plot; every text is HTML on top,
// so the pixel font stays sharp at any width. One axis, thin lines, and a crosshair that reads out every series.
import { h } from '../dom';

export interface Series { name: string; color: string; values: number[] }
export interface LineChart { title: string; x: string[]; series: Series[]; fmt: (v: number) => string }

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag: string, attrs: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};

/** A step of 1, 2 or 5 times a power of ten that splits the range into about three parts. */
function niceStep(range: number): number {
  if (range <= 0) return 1;
  const raw = range / 3, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

export function lineChart(o: LineChart): HTMLElement {
  const n = o.x.length, all = o.series.flatMap((s) => s.values);
  const step = niceStep(Math.max(...all, 0) - Math.min(0, ...all));
  const top = Math.max(step, Math.ceil(Math.max(...all, 0) / step) * step), bottom = Math.floor(Math.min(0, ...all) / step) * step;
  const xp = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const yp = (v: number) => ((top - v) / (top - bottom)) * 100;
  const many = o.series.length > 1;

  const plot = h('div', { class: 'chart-plot' + (many ? ' labelled' : '') });
  const svg = svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  // Recessive grid with its values on the left; the zero line a little stronger.
  for (let v = bottom; v <= top + step / 2; v += step) {
    svg.appendChild(svgEl('line', { x1: 0, x2: 100, y1: yp(v), y2: yp(v), class: v === 0 ? 'zero' : 'grid' }));
    plot.appendChild(h('span', { class: 'chart-y', style: `top:${yp(v)}%` }, o.fmt(v)));
  }
  // The first, the middle and the last label on the time axis.
  const xs = n <= 2 ? [...Array(n).keys()] : [0, Math.floor((n - 1) / 2), n - 1];
  // The outer labels align with the ends of the axis so they never stick out of the chart.
  for (const i of xs) plot.appendChild(h('span', { class: 'chart-x' + (n > 1 && i === 0 ? ' first' : n > 1 && i === n - 1 ? ' last' : ''), style: `left:${xp(i)}%` }, o.x[i]));
  for (const s of o.series) {
    const d = s.values.map((v, i) => (i ? 'L' : 'M') + xp(i).toFixed(2) + ' ' + yp(v).toFixed(2)).join(' ');
    svg.appendChild(svgEl('path', { d, stroke: s.color, class: 'line' }));
  }
  plot.prepend(svg);
  // With two series, each line carries its name at its end (spread apart when they meet).
  if (many) {
    const ends = o.series.map((s) => ({ s, y: yp(s.values[n - 1] ?? 0) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
    for (const e of ends) plot.appendChild(h('span', { class: 'chart-end', style: `top:${e.y}%` }, h('i', { style: 'background:' + e.s.color }), e.s.name));
  }

  // Hover and keyboard: a crosshair snaps to the nearest sample and one tooltip lists every series there.
  const hair = h('div', { class: 'chart-hair' });
  const dots = o.series.map((s) => h('div', { class: 'chart-dot', style: 'background:' + s.color }));
  const tip = h('div', { class: 'chart-tip' });
  plot.append(hair, ...dots, tip);
  let cur = -1;
  const show = (i: number) => {
    if (i < 0 || i >= n) return;
    cur = i;
    plot.classList.add('hover');
    hair.style.left = xp(i) + '%';
    o.series.forEach((s, k) => { dots[k].style.left = xp(i) + '%'; dots[k].style.top = yp(s.values[i]) + '%'; });
    tip.replaceChildren(h('div', { class: 'dim' }, o.x[i]),
      ...o.series.map((s) => h('div', { class: 'row-tip' }, h('i', { style: 'background:' + s.color }), h('b', null, o.fmt(s.values[i])), many ? h('span', { class: 'dim' }, s.name) : null)));
    tip.style.left = xp(i) + '%';
    tip.classList.toggle('left', xp(i) > 60);
  };
  const hide = () => { cur = -1; plot.classList.remove('hover'); };
  const at = (clientX: number) => { const r = plot.getBoundingClientRect(); show(Math.round(((clientX - r.left) / r.width) * (n - 1))); };
  plot.addEventListener('pointermove', (e) => at(e.clientX));
  plot.addEventListener('pointerdown', (e) => at(e.clientX));
  plot.addEventListener('pointerleave', hide);
  const box = h('div', { class: 'chart', tabindex: 0, 'aria-label': o.title, 'data-atomic': '' },
    h('div', { class: 'chart-title' }, o.title),
    many ? h('div', { class: 'chart-legend' }, o.series.map((s) => h('span', null, h('i', { style: 'background:' + s.color }), s.name))) : null,
    plot);
  box.addEventListener('focus', () => show(n - 1));
  box.addEventListener('blur', hide);
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { show(Math.max(0, (cur < 0 ? n : cur) - 1)); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { show(Math.min(n - 1, cur + 1)); e.preventDefault(); }
  });
  return box;
}
