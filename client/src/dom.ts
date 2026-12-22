// Tiny helpers for building the HTML interface.
import { t } from './i18n';
import { settings } from './settings';
export type Child = Node | string | number | null | undefined | false | Child[];

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Record<string, unknown> | null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'style') el.style.cssText = String(v);
    else if (k.startsWith('on') && typeof v === 'function') on(el, k.slice(2), v as EventListener);
    else if (k in el && k !== 'list') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, String(v));
  }
  add(el, children);
  return el;
}

type Handlers = Record<string, EventListener>;
const HANDLERS = Symbol('handlers');
/** Event handlers sit in a table on the element, behind one listener per event: `morph` can then hand an element
 *  the handlers of its newer copy, whose closures see the current state. */
function on(el: HTMLElement, ev: string, fn: EventListener) {
  const box = el as unknown as { [HANDLERS]?: Handlers };
  const map = (box[HANDLERS] ??= {});
  if (!map[ev]) el.addEventListener(ev, (e) => box[HANDLERS]![ev]?.(e));
  map[ev] = fn;
}

/** Makes `from` look like `to` by changing only what differs, so the browser does not lay out a whole long list again
 *  and scroll positions, focus and hover stay. Canvases are pictures drawn when built, and elements marked `data-atomic`
 *  carry listeners of their own: both are always taken new. */
export function morph(from: Element, to: Element) {
  const a = [...from.childNodes], b = [...to.childNodes];
  for (let i = 0; i < b.length; i++) {
    const x = a[i], y = b[i];
    if (!x) { from.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || x.nodeName === 'CANVAS' || (x.nodeType === 1 && (x as Element).hasAttribute('data-atomic'))) { from.replaceChild(y, x); continue; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    const ex = x as HTMLElement, ey = y as HTMLElement;
    const ax = ex.attributes, ay = ey.attributes;
    for (let k = ax.length - 1; k >= 0; k--) { const n = ax[k].name; if (!ey.hasAttribute(n)) ex.removeAttribute(n); }
    for (let k = 0; k < ay.length; k++) { const at = ay[k]; if (ex.getAttribute(at.name) !== at.value) ex.setAttribute(at.name, at.value); }
    // Form state lives in properties, not in attributes.
    if (ex instanceof HTMLInputElement) { const iy = ey as HTMLInputElement; if (ex.checked !== iy.checked) ex.checked = iy.checked; if (ex.value !== iy.value) ex.value = iy.value; }
    else if (ex instanceof HTMLOptionElement) { if (ex.selected !== (ey as HTMLOptionElement).selected) ex.selected = (ey as HTMLOptionElement).selected; }
    else if (ex instanceof HTMLButtonElement && ex.disabled !== (ey as HTMLButtonElement).disabled) ex.disabled = (ey as HTMLButtonElement).disabled;
    const hy = (ey as unknown as { [HANDLERS]?: Handlers })[HANDLERS];
    if (hy) for (const [ev, fn] of Object.entries(hy)) on(ex, ev, fn);
    const hx = (ex as unknown as { [HANDLERS]?: Handlers })[HANDLERS];
    if (hx) for (const ev of Object.keys(hx)) if (!hy?.[ev]) delete hx[ev];
    morph(ex, ey);
  }
  for (let i = a.length - 1; i >= b.length; i--) from.removeChild(a[i]);
}

function add(el: Node, c: Child) {
  if (c === null || c === undefined || c === false) return;
  if (Array.isArray(c)) { for (const x of c) add(el, x); return; }
  el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
}

export function clear(el: Element) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

/** A button. Touch and mouse both arrive as click. */
export function btn(label: Child, onclick: () => void, opts: { cls?: string; disabled?: boolean; title?: string; id?: string } = {}): HTMLButtonElement {
  return h('button', { class: 'btn ' + (opts.cls ?? ''), onclick: (e: Event) => { e.stopPropagation(); onclick(); }, disabled: opts.disabled, title: opts.title, 'data-id': opts.id }, label);
}

export const isTouch = () => matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

let px = 2, bigOk = false;
/** How many screen pixels one pixel of the interface takes. */
export const uiPx = () => px;
/** Whether «larger text» found room on this screen (a small phone has none to spare). */
export const uiBigOk = () => bigOk;
/** The smallest room, in pixels of the interface, the layout is made for. */
const MIN_W = 520, MIN_H = 240;
/**
 * Sizes the interface. All its measures hang on the root font size, and that is set so that one pixel of the game's font
 * covers a whole number of screen pixels: the letters stay sharp squares on every display.
 */
export function fitUi() {
  const dpr = window.devicePixelRatio || 1, w = innerWidth * dpr, hgt = innerHeight * dpr;
  // Phones are held closer but need thumb-sized buttons; monitors get more room for tables.
  let n = matchMedia('(pointer: coarse)').matches ? Math.ceil(1.2 * dpr) : Math.round(hgt / 450);
  while (n > 1 && (w / n < MIN_W || hgt / n < MIN_H)) n--;
  // Larger text: one step up, as long as the screen still has the room the layout needs at the normal step (the title
  // menu and the top bar are made for that; below it buttons would leave the screen).
  bigOk = settings.bigText && w / (n + 1) >= MIN_W && hgt / (n + 1) >= MIN_H;
  if (bigOk) n++;
  px = Math.max(1, n);
  const root = document.documentElement;
  root.style.fontSize = (10 * px) / dpr + 'px';
  // Little room: the style sheet then tightens the menus and stacks what stands side by side.
  root.classList.toggle('compact', hgt / px < 340);
  // Short: the title menu, with «continue» on top, needs about 440 pixels; below that it tightens (and scrolls if need be).
  root.classList.toggle('short', hgt / px < 440);
  root.classList.toggle('narrow', w / px < 620);
  if (!striped) {
    striped = true;
    root.style.setProperty('--hz', stripes('#e3b505', '#16181b'));
    root.style.setProperty('--hz-bad', stripes('#ff4b3a', '#16181b'));
  }
}

let striped = false;
/** Hazard stripes as a small picture of eight by eight pixels, for use as a background. */
function stripes(a: string, b: string): string {
  let r = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 8 < 4) r += `<rect x='${x}' y='${y}' width='1' height='1'/>`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'><rect width='8' height='8' fill='${b}'/><g fill='${a}'>${r}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / 0.8rem 0.8rem`;
}

export function fmtMoney(n: number): string {
  const v = Math.round(n);
  return 'CHF ' + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '’').replace(/^/, v < 0 ? '−' : '');
}
export function fmtNum(n: number, digits = 0): string {
  return n.toFixed(digits).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
}
export function fmtMbps(n: number): string {
  return n >= 1000 ? (n / 1000).toFixed(n % 1000 ? 1 : 0) + ' Gbit/s' : Math.round(n) + ' Mbit/s';
}
export function fmtWatts(n: number): string {
  return n >= 1000 ? (n / 1000).toFixed(1) + ' kW' : Math.round(n) + ' W';
}
/** Game time as "day, hh:mm". */
export function fmtClock(min: number): { day: number; hm: string } {
  const day = Math.floor(min / 1440) + 1;
  const m = Math.floor(min % 1440);
  return { day, hm: String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') };
}
/** A span of game time (minutes) in days, hours and minutes: «2 Tage 5 h», «3 h 20 min». */
export function fmtGameDur(min: number): string {
  const m = Math.max(0, Math.round(min)), d = Math.floor(m / 1440), hr = Math.floor((m % 1440) / 60);
  if (d > 0) return t(d === 1 ? 'gd.day' : 'gd.days', { n: d }) + (hr ? ' ' + hr + ' h' : '');
  return hr > 0 ? hr + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : (m % 60) + ' min';
}
export function fmtDur(sec: number): string {
  // (Something that never ends has an end far away.)
  if (sec > 1e8) return '∞';
  const s = Math.max(0, Math.round(sec));
  const mins = Math.floor((s % 3600) / 60);
  return s >= 3600 ? Math.floor(s / 3600) + ' h' + (mins ? ' ' + mins + ' min' : '') : s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' s';
}
