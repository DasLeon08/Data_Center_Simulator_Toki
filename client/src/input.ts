// Keyboard and mouse on PC, virtual joystick and taps on touch screens.
import { h } from './dom';

export type ActionKey = 'E' | 'F' | 'Q' | 'R' | 'G' | 'TAB' | 'ESC' | 'MAP' | 'FAST' | 'PHOTO' | 'FIND';

export class Input {
  /** Movement wish: x to the right, y up the screen, each -1..1. */
  mx = 0;
  my = 0;
  sprint = false;
  /** False while a menu is open. */
  enabled = false;
  /** True while the rack is open: the movement keys then move the cursor instead of the player. */
  nav = false;
  touch = false;
  /** Where the mouse is over the picture of the world, in window coordinates; null when it is elsewhere. */
  mouse: { x: number; y: number } | null = null;
  onAction: (k: ActionKey) => void = () => {};
  /** Number keys 1 to 9. */
  onDigit: (n: number) => void = () => {};
  /** Movement keys while `nav` is set. */
  onNav: (dx: number, dy: number) => void = () => {};
  /** A click or a tap on the world. */
  onTap: (x: number, y: number, touch: boolean) => void = () => {};
  private keys = new Set<string>();
  private stick: { id: number; ox: number; oy: number } | null = null;
  private taps = new Map<number, { x: number; y: number; t: number }>();
  private stickEl: HTMLElement;
  private knobEl: HTMLElement;

  constructor(canvas: HTMLCanvasElement, layer: HTMLElement) {
    this.knobEl = h('div', { class: 'stick-knob' });
    this.stickEl = h('div', { class: 'stick', style: 'display:none' }, this.knobEl);
    layer.appendChild(this.stickEl);
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => this.release());
    canvas.addEventListener('mousemove', (e) => { if (!this.touch) this.mouse = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('mouseleave', () => (this.mouse = null));
    canvas.addEventListener('mousedown', (e) => {
      // A touch also sends mouse events afterwards: those are not clicks of a mouse.
      if (this.touch || e.button !== 0) return;
      e.preventDefault();
      if (this.enabled) this.onTap(e.clientX, e.clientY, false);
    });
    canvas.addEventListener('touchstart', (e) => this.touchStart(e), { passive: false });
    canvas.addEventListener('touchmove', (e) => this.touchMove(e), { passive: false });
    canvas.addEventListener('touchend', (e) => this.touchEnd(e, true), { passive: false });
    canvas.addEventListener('touchcancel', (e) => this.touchEnd(e, false), { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** Lets go of everything, for when a menu opens or the window loses the keyboard. */
  release() {
    this.keys.clear();
    this.sprint = false;
    this.endStick();
  }

  private key(e: KeyboardEvent, down: boolean) {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const c = e.code;
    if (c === 'Tab') e.preventDefault();
    if (down && this.enabled && this.nav) {
      const dx = (c === 'KeyD' || c === 'ArrowRight' ? 1 : 0) - (c === 'KeyA' || c === 'ArrowLeft' ? 1 : 0);
      const dy = (c === 'KeyW' || c === 'ArrowUp' ? 1 : 0) - (c === 'KeyS' || c === 'ArrowDown' ? 1 : 0);
      if (dx || dy) { e.preventDefault(); this.onNav(dx, dy); }
    }
    // Ctrl+K, as in many programs, or L for looking something up.
    if (down && !e.repeat && ((c === 'KeyK' && (e.ctrlKey || e.metaKey)) || (c === 'KeyL' && !e.ctrlKey && !e.metaKey && !e.altKey))) { e.preventDefault(); this.onAction('FIND'); return; }
    if (down && !e.repeat) {
      if (c === 'Escape') this.onAction('ESC');
      else if (c === 'Tab') this.onAction('TAB');
      else if (c === 'KeyM') this.onAction('MAP');
      else if (c === 'KeyT') this.onAction('FAST');
      else if (c === 'KeyK') this.onAction('PHOTO');
      else if (this.enabled) {
        if (c === 'KeyE' || c === 'Enter' || c === 'Space') { e.preventDefault(); this.onAction('E'); }
        else if (c === 'KeyF') this.onAction('F');
        else if (c === 'KeyQ') this.onAction('Q');
        else if (c === 'KeyR') this.onAction('R');
        else if (c === 'KeyG') this.onAction('G');
        else if (/^Digit[0-9]$/.test(c)) this.onDigit(Number(c.slice(5)) || 10);
      }
    }
    if (down) this.keys.add(c); else this.keys.delete(c);
    this.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  /** Reads the keyboard into the movement wish. Called once per frame. */
  poll() {
    if (!this.enabled || this.nav) { this.mx = this.my = 0; return; }
    if (this.stick) return;
    const k = this.keys;
    this.mx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    this.my = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  }

  private touchStart(e: TouchEvent) {
    this.touch = true;
    this.mouse = null;
    e.preventDefault();
    if (!this.enabled) return;
    for (const t of Array.from(e.changedTouches)) {
      // The left part of the screen is the joystick; a finger put down elsewhere is a tap.
      if (!this.stick && !this.nav && t.clientX < innerWidth * 0.38) {
        this.stick = { id: t.identifier, ox: t.clientX, oy: t.clientY };
        this.stickEl.style.display = 'block';
        // The interface layer is enlarged; its coordinates shrink by the same factor.
        const zoom = Number(getComputedStyle(this.stickEl.parentElement!).zoom) || 1;
        this.stickEl.style.left = t.clientX / zoom + 'px';
        this.stickEl.style.top = t.clientY / zoom + 'px';
        this.knobEl.style.transform = 'translate(-50%,-50%)';
      } else this.taps.set(t.identifier, { x: t.clientX, y: t.clientY, t: performance.now() });
    }
  }
  private touchMove(e: TouchEvent) {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (!this.stick || t.identifier !== this.stick.id) continue;
      const R = 50;
      let dx = t.clientX - this.stick.ox, dy = t.clientY - this.stick.oy;
      const len = Math.hypot(dx, dy);
      if (len > R) { dx *= R / len; dy *= R / len; }
      // A small dead zone, so a resting thumb does not creep.
      this.mx = len < 8 ? 0 : dx / R; this.my = len < 8 ? 0 : -dy / R;
      this.sprint = len > R * 1.7;
      const zoom = Number(getComputedStyle(this.stickEl.parentElement!).zoom) || 1;
      this.knobEl.style.transform = `translate(calc(-50% + ${dx / zoom}px), calc(-50% + ${dy / zoom}px))`;
    }
  }
  private touchEnd(e: TouchEvent, tap: boolean) {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (this.stick && t.identifier === this.stick.id) this.endStick();
      const s = this.taps.get(t.identifier);
      this.taps.delete(t.identifier);
      if (s && tap && this.enabled && performance.now() - s.t < 500 && Math.hypot(t.clientX - s.x, t.clientY - s.y) < 16) this.onTap(t.clientX, t.clientY, true);
    }
  }
  private endStick() {
    this.stick = null;
    this.mx = this.my = 0;
    this.sprint = false;
    this.stickEl.style.display = 'none';
  }
}
