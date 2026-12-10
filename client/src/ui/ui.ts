// The HTML layer above the 3D view: HUD, toasts and one modal panel at a time.
import { btn, clear, h } from '../dom';
import { audio } from '../audio';
import type { Game } from '../game';
import { t } from '../i18n';
import { openBench } from './bench';
import { openDevice, type DeviceRef } from './device';
import { Hud } from './hud';
import { openMainMenu, openPause } from './menu';
import { openMgmt, type MgmtTab } from './mgmt';
import { openServer } from './server';

export interface PanelDef {
  id: string;
  title: string;
  /** Fills the body. Called again whenever the game state may have changed. */
  render: (body: HTMLElement) => void;
  wide?: boolean;
  cls?: string;
  onClose?: () => void;
  /** Panels that cannot be closed with Escape (main menu). */
  sticky?: boolean;
}

export class UI {
  root: HTMLElement;
  hud: Hud;
  private host: HTMLElement;
  private toasts: HTMLElement;
  private panel: PanelDef | null = null;
  private body: HTMLElement | null = null;
  private pointerDown = false;
  private lastRender = 0;
  private lastHtml = '';

  constructor(public game: Game) {
    this.root = document.getElementById('ui')!;
    this.hud = new Hud(game, this.root);
    this.host = h('div', { class: 'panel-host', style: 'display:none' });
    this.toasts = h('div', { class: 'toasts' });
    this.root.append(this.host, this.toasts);
    addEventListener('pointerdown', () => { this.pointerDown = true; audio.unlock(); }, true);
    addEventListener('pointerup', () => { this.pointerDown = false; }, true);
    addEventListener('pointercancel', () => { this.pointerDown = false; }, true);
    this.host.addEventListener('pointerdown', (e) => { if (e.target === this.host && this.panel && !this.panel.sticky) this.close(); });
  }

  get open(): string | null { return this.panel?.id ?? null; }
  /** True while a panel takes the input away from the 3D view. */
  get blocking(): boolean { return !!this.panel; }

  show(def: PanelDef) {
    if (this.panel) this.panel.onClose?.();
    this.panel = def;
    clear(this.host);
    this.body = h('div', { class: 'panel-body' });
    const head = h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, def.title), def.sticky ? null : btn('✕', () => this.close(), { cls: 'ghost close', title: t('ui.close') }));
    this.host.appendChild(h('div', { class: 'panel ' + (def.wide ? 'wide ' : '') + (def.cls ?? ''), 'data-panel': def.id }, head, this.body));
    this.host.style.display = 'flex';
    this.root.classList.add('has-panel');
    this.game.input.unlock();
    this.lastHtml = '';
    this.renderNow();
    this.hud.setVisible(false);
  }

  close() {
    if (!this.panel) return;
    const p = this.panel;
    this.panel = null; this.body = null;
    this.host.style.display = 'none';
    this.root.classList.remove('has-panel');
    clear(this.host);
    p.onClose?.();
    this.hud.setVisible(!!this.game.session);
    if (this.game.session && !this.panel) this.game.input.lock();
  }

  /** Re-renders the open panel. The page is only touched when something changed, so buttons stay put while idle. */
  renderNow() {
    if (!this.panel || !this.body) return;
    const body = this.body;
    const next = h('div');
    this.panel.render(next);
    // A panel may close itself (or open another one) while rendering.
    if (this.body !== body) return;
    this.lastRender = performance.now();
    const html = next.innerHTML;
    if (html === this.lastHtml) return;
    this.lastHtml = html;
    const scroll = new Map<string, number>();
    body.querySelectorAll<HTMLElement>('[data-scroll]').forEach((el) => scroll.set(el.dataset.scroll!, el.scrollTop));
    const top = body.scrollTop;
    clear(body);
    while (next.firstChild) body.appendChild(next.firstChild);
    body.scrollTop = top;
    body.querySelectorAll<HTMLElement>('[data-scroll]').forEach((el) => { const v = scroll.get(el.dataset.scroll!); if (v) el.scrollTop = v; });
  }

  /** Called from the game loop: refreshes the panel a few times per second unless the player is mid-click or typing. */
  tick() {
    if (!this.panel) return;
    const now = performance.now();
    if (now - this.lastRender < 400 || this.pointerDown) return;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA')) return;
    this.renderNow();
  }

  toast(text: string, lvl: 'info' | 'good' | 'warn' | 'bad' = 'info') {
    const el = h('div', { class: 'toast ' + lvl }, text);
    this.toasts.appendChild(el);
    while (this.toasts.children.length > 5) this.toasts.firstChild!.remove();
    setTimeout(() => el.classList.add('out'), lvl === 'bad' || lvl === 'warn' ? 6500 : 4200);
    setTimeout(() => el.remove(), lvl === 'bad' || lvl === 'warn' ? 7000 : 4700);
  }

  /** Escape: closes the panel unless it is one that has to stay (main menu). */
  escape() { if (this.panel && !this.panel.sticky) this.close(); }

  openServer(id: string) { openServer(this, id); }
  openBench(serverId?: string) { openBench(this, serverId); }
  openMgmt(tab?: MgmtTab, atTerminal = false) { openMgmt(this, tab, atTerminal); }
  openDevice(d: DeviceRef) { openDevice(this, d); }
  openPause() { openPause(this); }
  openMainMenu() { openMainMenu(this); }
}
