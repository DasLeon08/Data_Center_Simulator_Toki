// Keyboard and mouse on PC, virtual joystick and swipe-look on touch screens.
import { h } from './dom';
import { settings } from './settings';

export type ActionKey = 'E' | 'F' | 'Q' | 'R' | 'G' | 'TAB' | 'ESC';

export class Input {
  /** Movement wish: x strafe, y forward, each -1..1. */
  mx = 0;
  my = 0;
  sprint = false;
  /** Look movement since the last frame, in radians. */
  lookX = 0;
  lookY = 0;
  /** False while a menu is open. */
  enabled = false;
  touch = false;
  onAction: (k: ActionKey) => void = () => {};
  /** Number keys 1 to 9. */
  onDigit: (n: number) => void = () => {};
  onLockChange: (locked: boolean) => void = () => {};
  /** True when the browser refused to lock the pointer. */
  lockBroken = false;
  private wantLock = false;
  private keys = new Set<string>();
  private stick: { id: number; ox: number; oy: number } | null = null;
  private lookTouch: { id: number; x: number; y: number } | null = null;
  private dragging = false;
  private stickEl: HTMLElement;
  private knobEl: HTMLElement;

  constructor(private canvas: HTMLCanvasElement, layer: HTMLElement) {
    this.knobEl = h('div', { class: 'stick-knob' });
    this.stickEl = h('div', { class: 'stick', style: 'display:none' }, this.knobEl);
    layer.appendChild(this.stickEl);
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => { this.keys.clear(); this.sprint = false; });
    canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled || this.touch) return;
      if (document.pointerLockElement !== canvas) { this.lock(); this.dragging = true; }
      e.preventDefault();
    });
    addEventListener('mouseup', () => (this.dragging = false));
    addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === canvas || this.dragging) this.addLook(e.movementX * 0.0022, e.movementY * 0.0022);
    });
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === canvas;
      // The browser may grant a lock after a menu has opened in the meantime: give it straight back.
      if (locked && !this.wantLock) { document.exitPointerLock(); return; }
      this.onLockChange(locked);
    });
    // Embedded pages may not be allowed to lock the pointer: then dragging with the mouse looks around.
    document.addEventListener('pointerlockerror', () => { this.lockBroken = true; this.onLockChange(false); });
    canvas.addEventListener('touchstart', (e) => this.touchStart(e), { passive: false });
    canvas.addEventListener('touchmove', (e) => this.touchMove(e), { passive: false });
    canvas.addEventListener('touchend', (e) => this.touchEnd(e), { passive: false });
    canvas.addEventListener('touchcancel', (e) => this.touchEnd(e), { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  get locked() { return document.pointerLockElement === this.canvas; }

  lock() {
    if (this.touch) return;
    this.wantLock = true;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.(() => {});
    } catch { /* pointer lock is optional: dragging with the mouse works too */ }
  }
  unlock() {
    this.wantLock = false;
    if (document.pointerLockElement) document.exitPointerLock();
    this.keys.clear();
    this.sprint = false;
    this.endStick();
  }

  private addLook(dx: number, dy: number) {
    this.lookX += dx * settings.sens;
    this.lookY += dy * settings.sens * (settings.invertY ? -1 : 1);
  }

  private key(e: KeyboardEvent, down: boolean) {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const c = e.code;
    if (c === 'Tab') e.preventDefault();
    if (down && !e.repeat) {
      if (c === 'Escape') this.onAction('ESC');
      else if (c === 'Tab' || c === 'KeyM') this.onAction('TAB');
      else if (this.enabled) {
        if (c === 'KeyE') this.onAction('E');
        else if (c === 'KeyF') this.onAction('F');
        else if (c === 'KeyQ') this.onAction('Q');
        else if (c === 'KeyR') this.onAction('R');
        else if (c === 'KeyG') this.onAction('G');
        else if (/^Digit[1-9]$/.test(c)) this.onDigit(Number(c.slice(5)));
      }
    }
    if (down) this.keys.add(c); else this.keys.delete(c);
    this.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  /** Reads the keyboard into the movement wish. Called once per frame. */
  poll() {
    if (this.stick) return;
    const k = this.keys;
    if (!this.enabled) { this.mx = this.my = 0; return; }
    this.mx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    this.my = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  }

  private touchStart(e: TouchEvent) {
    this.touch = true;
    e.preventDefault();
    if (!this.enabled) return;
    for (const t of Array.from(e.changedTouches)) {
      if (!this.stick && t.clientX < innerWidth * 0.42) {
        this.stick = { id: t.identifier, ox: t.clientX, oy: t.clientY };
        this.stickEl.style.display = 'block';
        // The interface layer is enlarged on big screens; its coordinates shrink by the same factor.
        const zoom = Number(getComputedStyle(this.stickEl.parentElement!).zoom) || 1;
        this.stickEl.style.left = t.clientX / zoom + 'px';
        this.stickEl.style.top = t.clientY / zoom + 'px';
        this.knobEl.style.transform = 'translate(-50%,-50%)';
      } else if (!this.lookTouch) this.lookTouch = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  }
  private touchMove(e: TouchEvent) {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (this.stick && t.identifier === this.stick.id) {
        const R = 55;
        let dx = t.clientX - this.stick.ox, dy = t.clientY - this.stick.oy;
        const len = Math.hypot(dx, dy);
        if (len > R) { dx *= R / len; dy *= R / len; }
        this.mx = dx / R; this.my = -dy / R;
        this.sprint = len > R * 1.6;
        this.knobEl.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      } else if (this.lookTouch && t.identifier === this.lookTouch.id) {
        this.addLook((t.clientX - this.lookTouch.x) * 0.006, (t.clientY - this.lookTouch.y) * 0.006);
        this.lookTouch.x = t.clientX; this.lookTouch.y = t.clientY;
      }
    }
  }
  private touchEnd(e: TouchEvent) {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (this.stick && t.identifier === this.stick.id) this.endStick();
      if (this.lookTouch && t.identifier === this.lookTouch.id) this.lookTouch = null;
    }
  }
  private endStick() {
    this.stick = null;
    this.mx = this.my = 0;
    this.sprint = false;
    this.stickEl.style.display = 'none';
  }
}
