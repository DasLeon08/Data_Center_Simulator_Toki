// Tiny helpers for building the HTML interface.
export type Child = Node | string | number | null | undefined | false | Child[];

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Record<string, unknown> | null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'style') el.style.cssText = String(v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && k !== 'list') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, String(v));
  }
  add(el, children);
  return el;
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
export function fmtDur(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return s >= 3600 ? Math.floor(s / 3600) + ' h ' + Math.floor((s % 3600) / 60) + ' min' : s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' s';
}
