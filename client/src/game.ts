// Glue between session, 3D view, input and interface. Owns the frame loop.
import { ACHIEVEMENT_INFO, C, roomAt, type SimEvent, type SimState } from '@dcs/shared';
import { buildPrompt, partName, rackLabel, type Prompt, type Slot } from './actions';
import { audio } from './audio';
import { fmtMoney } from './dom';
import { demoState } from './gfx/demo';
import { Gfx } from './gfx/renderer';
import { hasKey, t } from './i18n';
import { Input, type ActionKey } from './input';
import { Interact, type Hit } from './interact';
import { EYE, PlayerCtl } from './player';
import { scores, type ScoreNews } from './scores';
import type { Session } from './session';
import { settings } from './settings';
import { toki } from './toki';
import { mgmtTabs } from './ui/mgmt';
import { UI } from './ui/ui';
import type { App } from './app';

/** Co-op networking as the menus see it (see net.ts). */
export interface NetApi { available: boolean; pendingCode: string; host(slot: number): void; hostCurrent(): void; join(code: string): void; leave(): void }
/** The tutorial as the menus see it (see tutorial.ts). */
export interface TutorialApi { offer(): void; skip(): void; readonly active: boolean }

export class Game {
  gfx: Gfx;
  input: Input;
  ui: UI;
  player = new PlayerCtl();
  interact = new Interact();
  session: Session | null = null;
  app!: App;
  net: NetApi | null = null;
  tutorial: TutorialApi | null = null;
  hit: Hit | null = null;
  prompt: Prompt | null = null;
  /** Hooks for modules added on top (saving, tutorial). */
  onFrame: ((dt: number) => void)[] = [];
  onSimEvent: ((ev: SimEvent) => void)[] = [];
  private last = performance.now();
  private lastRev = -1;
  private gfxGen = 0;
  /** What the title screen shows behind the menu. */
  private demo: SimState | null = null;
  private blinkPhase = -1;
  private moveTimer = 0;
  private slowTimer = 0;
  private promptTimer = 0;
  private sentPos = '';
  private wasLocked = false;
  private lastAlarm = -99;
  private fpsAcc = 0;
  private fpsN = 0;
  now = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.gfx = new Gfx(canvas);
    this.ui = new UI(this);
    this.input = new Input(canvas, this.ui.root);
    this.input.onAction = (k) => this.onAction(k);
    this.input.onDigit = (n) => this.openTab(n);
    this.input.onLockChange = (locked) => {
      // Escape ends the pointer lock without telling the page about the key: treat losing the lock as "pause".
      if (!locked && this.wasLocked && this.session && !this.ui.blocking) this.ui.openPause();
      this.wasLocked = locked;
      this.updateLockHint();
    };
    requestAnimationFrame((ts) => this.frame(ts));
  }

  partName = partName;
  rackLabel = rackLabel;

  /** Starts playing in a session (solo or co-op). */
  start(session: Session, spawn = true) {
    this.stop();
    this.session = session;
    this.lastRev = -1;
    this.sentPos = '';
    session.onEvent = (ev) => this.handleEvent(ev);
    if (spawn) {
      const me = session.state.players[session.me];
      this.player = new PlayerCtl();
      if (me) { this.player.x = me.x; this.player.z = me.z; }
    }
    this.ui.close();
    this.ui.hud.setVisible(true);
    this.input.lock();
    this.updateLockHint();
  }

  stop() {
    if (!this.session) return;
    this.session.dispose();
    this.session = null;
    this.hit = null;
    this.ui.hud.setVisible(false);
    this.gfx.view.setHighlight(null);
    this.gfx.view.setGuide(null);
  }

  /** Co-op, after a reconnect: the state object is new and the server has to be told again where we stand. */
  resync() {
    this.lastRev = -1;
    this.sentPos = '';
  }

  private updateLockHint() {
    this.ui.hud.setLockHint(!!this.session && !this.ui.blocking && !this.input.locked && !this.input.touch && !this.input.lockBroken);
  }

  onAction(k: ActionKey) {
    audio.unlock();
    if (k === 'ESC') {
      if (this.ui.blocking) this.ui.escape(); else if (this.session) this.ui.openPause();
      return;
    }
    if (!this.session) return;
    if (k === 'TAB') {
      if (this.ui.open === 'mgmt') this.ui.close(); else if (!this.ui.blocking) this.ui.openMgmt();
      return;
    }
    if (this.ui.blocking) return;
    if (k === 'G') return this.ping();
    this.runAction(k);
  }

  /** Number keys and the tool buttons: opens the tablet on its n-th page. */
  openTab(n: number) {
    audio.unlock();
    if (!this.session || this.ui.blocking) return;
    const tab = mgmtTabs(this.session.state, !!this.session.code)[n - 1];
    if (tab) this.ui.openMgmt(tab);
  }

  /** Runs the context action bound to a slot, if there is one. */
  runAction(slot: Slot) {
    if (!this.session || this.ui.blocking) return;
    this.refreshPrompt();
    const a = this.prompt?.actions.find((x) => x.slot === slot);
    if (!a) return;
    a.run();
    this.promptTimer = 0;
  }

  /** Puts down what the player carries, a step ahead. */
  dropHeld() {
    const p = this.player;
    const d = this.hit && this.hit.dist < 2.2 && this.hit.y < 0.3 ? this.hit.dist : 1.1;
    this.session?.send({ c: 'drop', x: p.x - Math.sin(p.yaw) * d, z: p.z - Math.cos(p.yaw) * d, r: p.yaw });
  }

  private ping() {
    const ses = this.session;
    if (!ses) return;
    const p = this.player;
    const cp = Math.cos(p.pitch);
    const d = this.hit ? this.hit.dist : 3;
    ses.send({ c: 'ping', x: p.x - Math.sin(p.yaw) * cp * d, y: EYE + Math.sin(p.pitch) * d, z: p.z - Math.cos(p.yaw) * cp * d });
  }

  private refreshPrompt() {
    if (!this.session) return;
    const p = this.player;
    const cp = Math.cos(p.pitch);
    this.hit = this.ui.blocking ? null : this.interact.pick(p.x, EYE, p.z, -Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp, this.gfx.building.colliders);
    this.prompt = this.ui.blocking ? null : buildPrompt(this, this.hit);
    this.gfx.view.setHighlight(this.hit && this.prompt?.title ? this.hit.box : null);
    this.ui.hud.setPrompt(this.prompt);
  }

  /** Text of a simulation message in the player's language. */
  formatToast(key: string, p: Record<string, string | number> = {}): string {
    const q: Record<string, string | number> = { ...p };
    if (typeof q.room === 'string') q.room = t('room.' + q.room);
    if (key === 't.researchDone' && typeof q.r === 'string') q.r = t('res.' + q.r);
    else if (typeof q.r === 'string') q.r = rackLabel(q.r);
    if (typeof q.n === 'number' && /^t\.(breach|lost|completed|cancelled)$/.test(key)) q.n = fmtMoney(q.n);
    return hasKey(key) ? t(key, q) : t('r.generic');
  }

  /** Reports an achievement to Toki and shows it. Toki ignores repeats. */
  achievement(id: string) {
    toki.achievement(id);
    const a = ACHIEVEMENT_INFO.find((x) => x.id === id);
    if (a) this.ui.toast(a.icon + ' ' + t('hud.ach') + ': ' + (settings.lang === 'de' ? a.name_de : a.name), 'good');
    audio.play('good', 0.7);
  }

  /** Tells the player about a new personal record; the score itself has gone to Toki already. */
  private scoreNews(n: ScoreNews) {
    if (n.k === 'profit') this.ui.toast('🏆 ' + t('score.record', { n: fmtMoney(n.n), d: n.day }), 'good');
    else this.ui.toast('🏆 ' + t(n.best ? 'score.careerBest' : 'score.career', { n: n.days }), 'good');
  }

  private handleEvent(ev: SimEvent) {
    const ses = this.session;
    if (!ses) return;
    switch (ev.e) {
      case 'toast': this.ui.toast(this.formatToast(ev.key, ev.p), ev.lvl); break;
      case 'sfx': {
        const d = ev.x === undefined ? 0 : Math.hypot(ev.x - this.player.x, (ev.z ?? 0) - this.player.z);
        audio.play(ev.id, Math.max(0, 1 - d / 22));
        break;
      }
      case 'ach': this.achievement(ev.id); break;
      case 'ping': {
        const p = ses.state.players[ev.pid];
        if (p) this.gfx.view.ping(p.name, p.col, ev.x, ev.y, ev.z, this.now);
        audio.play('ping', ev.pid === ses.me ? 0.5 : 1);
        break;
      }
      case 'stage': this.ui.toast('⬆ ' + t('hud.stageUp', { n: Math.min(ev.n, 16), name: t('stage.' + Math.min(ev.n, 17)) }), 'good'); break;
    }
    for (const f of this.onSimEvent) f(ev);
  }

  private frame(ts: number) {
    requestAnimationFrame((x) => this.frame(x));
    const real = (ts - this.last) / 1000, dt = Math.min(0.1, real);
    this.last = ts;
    this.now += dt;
    // The graphics were built anew (quality changed): show the state again.
    if (this.gfx.gen !== this.gfxGen) { this.gfxGen = this.gfx.gen; this.lastRev = -3; }
    const ses = this.session;
    if (ses) {
      const blocked = this.ui.blocking;
      this.input.enabled = !blocked;
      this.input.poll();
      if (blocked) { this.input.mx = this.input.my = 0; this.input.lookX = this.input.lookY = 0; }
      this.player.update(dt, this.input, this.gfx.building.colliders);
      // Solo: time stands still while the pause menu or the settings are open.
      const paused = ses.status === 'local' && PAUSING.has(this.ui.open ?? '');
      if (!paused) ses.update(dt);
      const s = ses.state;
      const cam = this.gfx.camera;
      cam.position.set(this.player.x, EYE + this.player.bobY, this.player.z);
      cam.rotation.set(this.player.pitch, this.player.yaw, 0);
      this.moveTimer -= dt;
      if (this.moveTimer <= 0) {
        this.moveTimer = 0.1;
        const pos = `${this.player.x.toFixed(2)},${this.player.z.toFixed(2)},${this.player.yaw.toFixed(2)},${this.player.pitch.toFixed(1)}`;
        if (pos !== this.sentPos) { this.sentPos = pos; ses.send({ c: 'move', x: this.player.x, z: this.player.z, yaw: this.player.yaw, pitch: this.player.pitch }); }
      }
      const phase = Math.floor(this.now * 2.5);
      if (ses.rev !== this.lastRev || phase !== this.blinkPhase) {
        if (ses.rev !== this.lastRev) { this.gfx.building.sync(s); this.interact.rebuild(s, ses.rev); }
        this.lastRev = ses.rev; this.blinkPhase = phase;
        this.gfx.view.sync(s, ses.me, phase % 2 === 0);
      }
      this.promptTimer -= dt;
      if (this.promptTimer <= 0) { this.promptTimer = 0.08; this.refreshPrompt(); }
      this.gfx.view.frame(s, ses.me, dt, this.now);
      this.gfx.setMood(s.infra.grid ? 1 : 0, dt);
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) {
        this.slowTimer = 0.25;
        this.ui.hud.update();
        this.ui.tick();
        for (const n of scores.watch(ses, s)) this.scoreNews(n);
        this.updateLockHint();
        // Fan noise from the running servers in the room the player stands in.
        const room = roomAt(this.player.x, this.player.z);
        const heat = room ? s.rooms[room.id]?.heat ?? 0 : 0;
        audio.setFan(Math.min(1, heat / 4000) * 0.8 + (heat > 0 ? 0.2 : 0));
        // A quiet repeating alarm while something is acutely wrong.
        const acute = !s.infra.grid || Object.values(s.rooms).some((r) => r.owned && r.temp >= C.T_THROTTLE) || Object.values(s.incidents).some((i) => i.k === 'ddos' && i.ph === 1 && !i.scrub && !s.infra.ddosSub);
        if (acute && this.now - this.lastAlarm > 6 && !paused) { this.lastAlarm = this.now; audio.play('alarm', 0.35); }
      }
      for (const f of this.onFrame) f(dt);
    } else {
      // Title screen: a slow ride along the aisle of a hall in full operation.
      const cam = this.gfx.camera;
      this.gfx.setMood(1, dt);
      const demo = (this.demo ??= demoState());
      const phase = Math.floor(this.now * 2.5);
      if (this.lastRev !== -2 || phase !== this.blinkPhase) {
        if (this.lastRev !== -2) this.gfx.building.sync(demo);
        this.lastRev = -2; this.blinkPhase = phase;
        this.gfx.view.sync(demo, '', phase % 2 === 0);
      }
      const k = this.now * 0.045;
      cam.position.set(18.5 - 5.6 * Math.cos(k), 1.72, 12 + 0.25 * Math.sin(k * 0.7));
      cam.rotation.set(-0.05, -Math.PI / 2 + 0.22 * Math.sin(k * 1.3), 0);
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) { this.slowTimer = 0.25; this.ui.tick(); }
    }
    this.gfx.render();
    this.gfx.watch(real);
    if (settings.fps) {
      this.fpsAcc += dt; this.fpsN++;
      if (this.fpsAcc >= 0.5) { this.ui.hud.setFps(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    }
  }
}

/** Panels that stop the time in a solo game. */
const PAUSING = new Set(['pause', 'settings', 'net', 'tutoffer', 'tutdone']);

export const REACH = C.REACH;
