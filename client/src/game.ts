// Glue between session, picture, input and interface. Owns the frame loop.
import { nightNo, nightOn, FEAST_BY_ID, feastHad, paperOn, BOOK_CH, catHearts, catsOn, dayCall, todayKey, FINDS, FIND_SETS, findsOf, COLONY, COLONY_NEEDS, MARS, CALLS, WATCH_SHOES, HEAVY_ALONE, HEAVY_WALK, TEAM_LEVELS, TEAM_PAY, ACHIEVEMENT_INFO, MOON, stormGen, stormNow, PUZZLES, SCENARIOS, puzzleDefOf, SITES as VSITES, VISIT_START, fromShowcase, isSiteOwned, remixGame, type ShowcaseStats, C, PDU_LEVELS, RACK, REMOTE, SITES, SITE_IDS, siteOwned, seasonOf, roleOf, ROLE_WALK, sameLook, roomAt, siteAt, unitsOf, type SimEvent, type SimState, type SiteId, FURN_BY_ID, furnBad, furnSpot } from '@dcs/shared';
import { calmWarn, popsUp } from './messages';
import { lightningNo } from './pix/storm';
import { flight } from './ui/flight';
import { placePrompt, buildPrompt, partName, rackLabel, serverState, type Prompt, type Slot } from './actions';
import { audio } from './audio';
import { music } from './music';
import { scenarioBest, scenarioRecord } from './ui/menu';
import { showAward } from './ui/award';
import { freshPaper, paperHead } from './ui/paper';
import { auctionNews } from './ui/auction';
import { badgesEarned, checkBadges, earn } from './badges';
import { puzzleBest, puzzleKey, puzzleRecord } from './puzzlebest';
import { openPuzzleCode, puzzleFromCreation } from './ui/workshop';
import { callFromCreation, openOwnCode, ownDone } from './ui/owncall';
import type { TorchRound } from './torch';
import { paintDark } from './pix/torch';
import { endTorch } from './ui/torch';
import { cargoNews } from './ui/cargo';
import { tasterNews } from './ui/taster';
import { openScenCode, scenDone, scenFromCreation, scenTitle } from './ui/ownscen';
import { wearable } from './look';
import { allColliders, blocked, wallColliders, type Collider } from './colliders';
import { fmtDur, fmtGameDur, fmtMoney } from './dom';
import { callBook, callRecord, callStarSum } from './callbest';
import { hasKey, t } from './i18n';
import { Input, type ActionKey } from './input';
import { Interact, cableOf, type Hit, type Target } from './interact';
import { demoState, demoWalk } from './pix/demo';
import { rackRect, wx, wy } from './pix/geo';
import { RackView, cursorTarget, deviceAt, rackDevices, type RackCursor } from './pix/rackview';
import { Gfx } from './pix/renderer';
import { PlayerCtl } from './player';
import { Pace, SELF_OPENED, handsFull } from './pace';
import { feastNow, feastNowYear } from './feast';
import { cityVisit } from './ui/city';
import { Reporter } from './report';
import { scores, type ScoreNews } from './scores';
import { LocalSession, type Session } from './session';
import { settings } from './settings';
import { firstFreeSlot } from './storage';
import { toki, tokiError } from './toki';
import { btn, fmtNum, h } from './dom';
import { groupPage, mgmtGroups } from './ui/mgmt';
import { UI } from './ui/ui';
import type { App } from './app';

/** Co-op networking as the menus see it (see net.ts). */
export interface NetApi { available: boolean; pendingCode: string; host(slot: number): void; hostCurrent(): void; join(code: string): void; leave(): void }
/** The tutorial as the menus see it (see tutorial.ts). */
export interface TutorialApi { offer(): void; skip(): void; readonly active: boolean }

/** Incidents that make the music tense while they run; a single worn part does not. */
const BIG_INCIDENTS = new Set(['outage', 'cooling', 'ddos', 'fiber', 'heat', 'ransom', 'thief']);
export class Game {
  gfx: Gfx;
  input: Input;
  ui: UI;
  player = new PlayerCtl();
  interact = new Interact();
  rackView = new RackView();
  session: Session | null = null;
  app!: App;
  /** When the own look was last sent (game clock of the frame loop). */
  private lookSent = -10;
  net: NetApi | null = null;
  tutorial: TutorialApi | null = null;
  hit: Hit | null = null;
  prompt: Prompt | null = null;
  /** The rack that is open in front of the player, with the cursor in it. */
  rack: RackCursor | null = null;
  /** What the tutorial wants used next. The world and the open rack point at it. */
  guide: ((t: Target) => boolean) | null = null;
  /** Hooks for modules added on top (saving, tutorial). */
  onFrame: ((dt: number) => void)[] = [];
  onSimEvent: ((ev: SimEvent) => void)[] = [];
  /** Counts for the test report, on this device only. */
  report = new Reporter();
  /** Something else has the screen (the time travel). */
  hold: object | null = null;
  private reported = 0;
  /** How long nothing has been in the way of a scene of the story. */
  private taleCalm = 0;
  /** Keeps a distance between the things that ask for attention. */
  readonly pace = new Pace();
  private feastAt = 0;
  /** The last record of a day's profit that popped up. */
  private shownProfit = 0;
  /** When the player last did something (game clock): longer ago means waiting. */
  private acted = 0;
  private walls: Collider[] = [];
  private colliders: Collider[] = [];
  /** Where the player last tapped, on the picture of the world, and where they stood then. */
  private tap: { x: number; y: number; px: number; pz: number } | null = null;
  private last = performance.now();
  private lastRev = -1;
  /** Paints the racks anew on the next frame, after the light colours changed. */
  repaint() { this.lastRev = -99; this.blinkPhase = -1; }
  /** What the title screen shows behind the menu. */
  private demo: SimState | null = null;
  /** A shared data center being visited: its state, the numbers it came with, and who shared it. */
  visit: { s: SimState; st: ShowcaseStats; data: string; id: string; name: string; by: string; mine: boolean; colliders: Collider[] } | null = null;
  private visitBar: HTMLElement | null = null;
  private blinkPhase = -1;
  private moveTimer = 0;
  private badgeTick = 0;
  private slowTimer = 0;
  private promptTimer = 0;
  private sentPos = '';
  private snap = true;
  private lastBolt = -1;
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
    this.input.onNav = (dx, dy) => this.moveCursor(dx, dy);
    this.input.onTap = (x, y, touch) => this.onTap(x, y, touch);
    // In the open rack the mouse moves the cursor and a click uses what it is on; a finger only chooses.
    const rc = this.rackView.canvas;
    const point = (x: number, y: number) => {
      const at = this.rackView.at(x, y);
      if (!at || !this.rack || !this.session) return false;
      this.setCursor(at.col, at.u);
      return true;
    };
    rc.addEventListener('mousemove', (e) => { if (!this.input.touch) point(e.clientX, e.clientY); });
    rc.addEventListener('mousedown', (e) => { if (!this.input.touch && e.button === 0 && point(e.clientX, e.clientY)) this.runAction('E'); });
    rc.addEventListener('touchstart', (e) => { this.input.touch = true; e.preventDefault(); const f = e.changedTouches[0]; if (f) point(f.clientX, f.clientY); }, { passive: false });
    for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const) addEventListener(e, () => { this.acted = this.now; }, { capture: true, passive: true });
    addEventListener('pagehide', () => this.report.save());
    addEventListener('visibilitychange', () => { if (document.hidden) this.report.save(); });
    addEventListener('error', (e) => { if (e.error) this.report.error((e.error.message ?? e.message) + ' ' + (String(e.error.stack ?? '').split('\n')[1] ?? '').trim()); });
    addEventListener('unhandledrejection', (e) => this.report.error(String(e.reason?.message ?? e.reason)));
    requestAnimationFrame((ts) => this.frame(ts));
  }

  partName = partName;
  rackLabel = rackLabel;

  /** Starts playing in a session (solo or co-op). */
  start(session: Session, spawn = true) {
    this.stop();
    this.session = session;
    this.pace.reset(); this.feastAt = 0; this.shownProfit = 0;
    endTorch(this); this.gfx.over = null; this.stopPlacing(); this.gfx.view.furnUsed.clear(); this.catHeart = this.session?.state.cat ? catHearts(this.session.state.cat.love) : -1;
    this.lastRev = -1;
    this.sentPos = '';
    this.snap = true;
    session.onEvent = (ev) => this.handleEvent(ev);
    if (spawn) {
      const me = session.state.players[session.me];
      this.player = new PlayerCtl();
      if (me) { this.player.x = me.x; this.player.z = me.z; }
    }
    this.ui.close();
    this.ui.hud.setVisible(true);
  }

  stop() {
    if (!this.session) return;
    this.session.dispose();
    this.session = null;
    this.hit = null;
    this.guide = null;
    this.tap = null;
    this.closeRack();
    this.ui.hud.setVisible(false);
    this.gfx.view.highlight = null;
    this.gfx.view.guide = null;
    this.lastRev = -1;
    this.snap = true;
  }

  /** Co-op, after a reconnect: the state object is new and the server has to be told again where we stand. */
  resync() {
    this.lastRev = -1;
    this.sentPos = '';
  }

  /** The time-lapse of solo games: off in co-op (the server keeps the time) and in the tutorial. */
  canSpeed(): boolean {
    const ses = this.session;
    return !!ses && ses.status === 'local' && ses.state.mode !== 'tutorial' && !ses.state.watch && !ses.state.call;
  }
  /** 1× → 2× → 3× → 1×. */
  cycleSpeed() {
    const ses = this.session;
    if (!ses || !this.canSpeed()) return;
    const sp = ses.speed ?? 1;
    ses.speed = sp >= 3 ? 1 : sp + 1;
    this.ui.toast(ses.speed > 1 ? t('spd.on', { n: ses.speed }) : t('spd.off'), 'info');
    this.ui.hud.update();
  }
  /** Back to normal speed, with a word why. */
  slowDown() {
    const ses = this.session;
    if (!ses || (ses.speed ?? 1) <= 1) return;
    ses.speed = 1;
    this.ui.toast(t('spd.auto'), 'info');
    this.ui.hud.update();
  }

  /** Opens a shared data center from Toki (from the gallery, or when Toki opened the game to show one). */
  openCreation(id: string) {
    toki.creation(id)
      .then((c) => {
        // A shared build puzzle opens as a puzzle to play; everything else is a data center to visit.
        const pz = puzzleFromCreation(String(c?.data ?? ''));
        const call = callFromCreation(String(c?.data ?? ''));
        const scen = scenFromCreation(String(c?.data ?? '')), home = () => (this.session ? this.ui.close() : this.ui.openMainMenu());
        if (scen) { openScenCode(this.ui, home, () => this.ui.toast(t('menu.noFreeSlot'), 'bad'), scen, true); return; }
        if (call) { openOwnCode(this.ui, () => (this.session ? this.ui.close() : this.ui.openMainMenu()), call, true); return; }
        if (pz) { openPuzzleCode(this.ui, () => (this.session ? this.ui.close() : this.ui.openMainMenu()), pz, undefined, true); return; }
        this.startVisit(String(c?.data ?? ''), { id, name: String(c?.name ?? '').slice(0, 40), by: String(c?.by ?? '').slice(0, 40), mine: !!c?.mine });
      })
      .catch((e) => this.ui.toast(t('sh.err.' + tokiError(e)), 'bad'));
  }

  /** Starts a visit from a showcase; a running game is saved and left first. */
  startVisit(data: string, meta: { id: string; name: string; by: string; mine: boolean }) {
    const got = fromShowcase(data);
    if (!got) { this.ui.toast(t('sh.broken'), 'bad'); return; }
    if (this.session) this.app.quit();
    this.ui.close();
    const vs = got.s;
    vs.players.v = { id: 'v', name: '', col: 0, x: VISIT_START.x, z: VISIT_START.z, yaw: 0, pitch: 0, on: true, hold: null };
    this.player.x = VISIT_START.x; this.player.z = VISIT_START.z;
    this.snap = true;
    this.lastRev = -4;
    this.visit = { s: vs, st: got.st, data, ...meta, colliders: allColliders(vs, wallColliders(vs)) };
    this.ui.hud.setVisible(false);
    this.showVisitBar();
    if (!meta.mine) earn(this.ui, 'visitor');
  }

  endVisit(menu = true) {
    this.visit = null;
    this.visitBar?.remove();
    this.visitBar = null;
    if (menu) this.ui.openMainMenu();
  }

  /**
   * Builds the visited data center as a new sandbox game in a free slot: a remix on Toki. Sharing it later names
   * the original.
   */
  remixVisit() {
    const v = this.visit;
    if (!v) return;
    const slot = firstFreeSlot();
    if (slot < 0) { this.ui.toast(t('sh.remixNoSlot'), 'warn'); return; }
    const s = remixGame(v.data, { from: v.id || null });
    if (!s) { this.ui.toast(t('sh.broken'), 'bad'); return; }
    const name = t('sh.remixName', { n: v.name || t('sh.defaultName') }).slice(0, 24);
    this.endVisit(false);
    this.app.startState(slot, s, name);
    this.ui.toast(t('sh.remixStarted'), 'good');
  }

  /** The bar over a visit: whose data center, its numbers, its sites, and the way out. */
  private showVisitBar() {
    const v = this.visit!;
    this.visitBar?.remove();
    const sites = SITE_IDS.filter((id) => isSiteOwned(v.s, id));
    const st = v.st;
    this.visitBar = h('div', { class: 'visit-bar', 'data-id': 'visit-bar' },
      h('div', null, h('b', null, v.name || t('sh.defaultName')), ' ', h('span', { class: 'small dim' }, v.by ? t('sh.by', { n: v.by }) : '')),
      h('span', { class: 'small' }, t('sh.stats', { s: fmtNum(st.srv), c: fmtNum(st.cust), r: fmtMoney(st.rate), rep: st.rep, d: st.day }) + (st.rev ? ' · ' + (st.rev / 10).toFixed(1) + ' ★' : '')),
      sites.length > 1 ? h('div', { class: 'row' }, sites.map((id) => btn(t('map.short.' + id), () => {
        const e = VSITES[id].exit;
        this.player.x = e.x + 1.2; this.player.z = e.z; this.snap = true;
      }, { cls: 'small' }))) : null,
      h('div', { class: 'row' },
        v.id && !v.mine ? btn(t('sh.report'), () => { toki.report(v.id).catch((e) => this.ui.toast(t('sh.err.' + tokiError(e)), 'bad')); }, { cls: 'small ghost' }) : null,
        btn(t('sh.remix'), () => this.remixVisit(), { cls: 'small', id: 'visit-remix', title: t('sh.remixHelp') }),
        btn(t('sh.leave'), () => this.endVisit(), { cls: 'small primary', id: 'visit-leave' })));
    this.ui.root.appendChild(this.visitBar);
    this.ui.toast(t('sh.visitHelp'), 'info');
  }

  onAction(k: ActionKey) {
    audio.unlock();
    if (k === 'ESC') {
      if (this.ui.blocking) this.ui.escape(); else if (this.torch) endTorch(this); else if (this.placing) this.stopPlacing(); else if (this.rack) this.closeRack(); else if (this.session) this.ui.openPause(); else if (this.visit) this.endVisit();
      return;
    }
    if (!this.session) return;
    if (k === 'TAB') {
      if (this.ui.open === 'mgmt' || this.ui.open === 'call') this.ui.close(); else if (!this.ui.blocking) this.ui.openMgmt();
      return;
    }
    if (k === 'MAP') {
      if (this.ui.open === 'travel') this.ui.close(); else if (!this.ui.blocking) this.ui.openTravel();
      return;
    }
    if (k === 'FAST') { this.cycleSpeed(); return; }
    if (k === 'FIND') { if (this.session.state.call || this.hold || this.placing) return; if (this.ui.open === 'search') this.ui.close(); else if (!this.ui.blocking || this.ui.open === 'mgmt') this.ui.openSearch(); return; }
    if (k === 'PHOTO') { if (this.session && !this.ui.blocking && !this.rack && !this.placing) this.ui.openPhoto(); return; }
    if (this.ui.blocking) return;
    if (k === 'G') return this.ping();
    this.runAction(k);
  }

  /** Number keys and the tool buttons: opens the tablet on its n-th page. */
  openTab(n: number) {
    audio.unlock();
    if (!this.session || this.ui.blocking) return;
    const pages = mgmtGroups(this.session.state, !!this.session.code)[n - 1];
    if (pages) this.ui.openMgmt(groupPage(this.session.state, pages));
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

  /** A click or a tap on the world: uses what is there, if it is within reach. */
  private onTap(x: number, y: number, _touch: boolean) {
    audio.unlock();
    if (!this.session || this.ui.blocking || this.rack) return;
    const at = this.gfx.pick(x, y);
    this.tap = { ...at, px: this.player.x, pz: this.player.z };
    this.refreshPrompt();
    // Setting up furniture: a tap says where, a click of the mouse puts it there.
    if (this.placing) { if (!_touch) this.prompt?.actions.find((v) => v.slot === 'E')?.run(); return; }
    const r = this.hit?.rect;
    if (!r || at.x < r.x - 2 || at.x > r.x + r.w + 2 || at.y < r.y - 2 || at.y > r.y + r.h + 2) return;
    // The main action follows at once; with empty hands that may also be picking the thing up.
    const free = !this.session.state.players[this.session.me]?.hold;
    const a = this.prompt?.actions.find((v) => v.slot === 'E') ?? (free ? this.prompt?.actions.find((v) => v.slot === 'F') : undefined);
    if (a) { a.run(); this.promptTimer = 0; }
  }

  /** Opens a rack large, with the cursor where the next step most likely is. */
  openRack(id: string) {
    const ses = this.session, s = ses?.state;
    if (!ses || !s?.racks[id]) return;
    const devs = rackDevices(s, id), hold = s.players[ses.me]?.hold;
    const lowestFree = (n: number) => {
      for (let u = 1; u + n - 1 <= RACK.units; u++) if (!devs.some((d) => d.u < u + n && d.u + d.n > u)) return u;
      return 1;
    };
    let col: 0 | 1 = 1, u = devs[0]?.u ?? 1;
    const g = this.guide;
    const hint = g ? devs.find((d) => g(d.sw ? { k: 'switch', id: d.id } : { k: 'server', id: d.id })) : undefined;
    if (hold?.k === 'server') u = lowestFree(unitsOf(s.servers[hold.id]?.case ?? ''));
    else if (hold?.k === 'item') u = lowestFree(1);
    else if (hint) u = hint.u;
    else if (g?.({ k: 'pdu', rack: id })) col = 0;
    else if (hold?.k === 'cable') {
      const c = s.cables[hold.id];
      if (c?.k === 'pwr' && !c.a.d.startsWith('pdu:')) col = 0;
      else if (c) {
        const fromSwitch = !!s.switches[c.a.d];
        const d = devs.find((v) => (c.k === 'pwr' ? !cableOf(s, v.id, 'pwr') : fromSwitch ? !v.sw && !cableOf(s, v.id, 'net') : v.sw));
        if (d) u = d.u;
      }
    }
    this.rack = { id, col, u };
    this.input.release();
    this.promptTimer = 0;
    audio.play('ui');
  }

  closeRack() {
    if (!this.rack) return;
    this.rack = null;
    this.ui.hud.setRack(null);
    this.promptTimer = 0;
  }

  private setCursor(col: 0 | 1, u: number) {
    const r = this.rack, s = this.session?.state;
    if (!r || !s) return;
    const d = col === 1 ? deviceAt(rackDevices(s, r.id), u) : null;
    const nu = d ? d.u : u;
    if (r.col === col && (col === 0 || r.u === nu)) return;
    r.col = col;
    if (col === 1) r.u = nu;
    this.promptTimer = 0;
  }

  /** Movement keys in the open rack: up and down step through units and devices, left and right change to the power strip and back. */
  private moveCursor(dx: number, dy: number) {
    const r = this.rack, s = this.session?.state;
    if (!r || !s || this.ui.blocking) return;
    if (dx) r.col = dx < 0 ? 0 : 1;
    if (dy && r.col === 1) {
      const devs = rackDevices(s, r.id), d = deviceAt(devs, r.u);
      const u = dy > 0 ? (d ? d.u + d.n : r.u + 1) : (d ? d.u : r.u) - 1;
      if (u >= 1 && u <= RACK.units) r.u = deviceAt(devs, u)?.u ?? u;
    }
    this.promptTimer = 0;
  }

  /** Puts down what the player carries: a step ahead, or at the feet when there is no room. */
  dropHeld() {
    const p = this.player, [fx, fz] = p.dir;
    let x = p.x, z = p.z;
    for (const d of [0.9, 0.55]) {
      const tx = p.x + fx * d, tz = p.z + fz * d;
      if (blocked(p.x, p.z, tx, tz, this.walls) || this.colliders.some((c) => tx > c.x0 - 0.2 && tx < c.x1 + 0.2 && tz > c.z0 - 0.2 && tz < c.z1 + 0.2)) continue;
      x = tx; z = tz;
      break;
    }
    this.session?.send({ c: 'drop', x, z, r: p.yaw });
  }

  /** Drives to the other site: the player stands at its entrance at once, the camera jumps along. */
  travel(to: SiteId, fast = false) {
    const ses = this.session;
    if (!ses) return;
    // The command goes first, so the simulation still sees the player at the exit; then the player stands at the other one.
    ses.send({ c: 'travel', to, fast });
    // To the moon and back one takes the rocket.
    const here = siteAt(this.player.x, this.player.z);
    if ((to === MARS) !== (here === MARS)) { flight(this.ui.root, to === MARS, ses.state.time, true); audio.play('launch', 0.8); }
    else if ((to === MOON) !== (here === MOON)) { flight(this.ui.root, to === MOON, ses.state.time); audio.play('launch', 0.8); }
    const a = SITES[to].arrive;
    this.player.x = a.x; this.player.z = a.z;
    this.player.facing = 'right';
    this.snap = true;
    this.sentPos = '';
    audio.play('click', 0.5);
  }

  /** Marks a spot for the others: where the mouse points, else a little ahead of the player. */
  private ping() {
    const ses = this.session;
    if (!ses || this.rack) return;
    const p = this.player, [fx, fz] = p.dir, m = this.aim();
    const at = m ? this.gfx.toWorld(m.x, m.y) : { x: p.x + fx * 1.2, z: p.z + fz * 1.2 };
    ses.send({ c: 'ping', x: at.x, y: 1, z: at.z });
  }

  /** The point the player aims at on the picture: the mouse while it moves, on touch screens the last tap until they walk on. */
  private aim(): { x: number; y: number } | null {
    if (this.input.touch) {
      if (this.tap && Math.hypot(this.player.x - this.tap.px, this.player.z - this.tap.pz) > 0.25) this.tap = null;
      return this.tap;
    }
    const m = this.input.mouse;
    return m ? this.gfx.pick(m.x, m.y) : null;
  }

  /** The beam follows the mouse, or the way one looks; at dawn, or outside the headquarters, the round is over. */
  private torchStep(s: SimState, dt: number) {
    const r = this.torch; if (!r) { this.gfx.over = null; return; } const p = this.player; if (!nightOn(s) || siteAt(p.x, p.z) !== 'hq' || nightNo(s.time) !== r.night) { endTorch(this); this.ui.toast(t('nt.dawn'), 'info'); return; }
    const m = this.input.touch ? null : this.aim(), [fx, fz] = p.dir, w = m ? this.gfx.toWorld(m.x, m.y + 9) : null; if (w) r.turn(w.x - p.x, w.z - p.z, dt); else r.turn(fx, fz, dt);
    this.gfx.over = (g, cx, cy, W, H) => paintDark(g, s, { x: p.x, z: p.z, angle: r.angle, spots: r.left, now: this.now }, this.walls, cx, cy, W, H);
  }

  private refreshPrompt() {
    const ses = this.session;
    if (!ses) return;
    if (this.placing) { this.placeStep(); return; }
    const p = this.player, [fx, fz] = p.dir;
    if (this.ui.blocking) this.hit = null;
    else if (this.rack) this.hit = { t: cursorTarget(ses.state, this.rack), rect: rackRect(this.rack.id) ?? { x: 0, y: 0, w: 0, h: 0 }, dist: 0 };
    else if (this.torch) { const q = this.torch.near(p.x, p.z); this.hit = q ? { t: { k: 'night', i: this.torch.stops.indexOf(q) }, rect: { x: wx(q.x) - 6, y: wy(q.z) - 14, w: 12, h: 12 }, dist: 0 } : null; }
    else {
      const movers: { t: Target; x: number; z: number; rect: { x: number; y: number; w: number; h: number } }[] = [], l = this.gfx.view.life;
      if (settings.life && !ses.state.call && siteAt(p.x, p.z) === 'hq') { const c = catsOn(ses.state) ? l.catAt() : null, v = ses.state.taster?.ask || ses.state.taster?.cur ? l.pupilAt() : null; if (c) movers.push({ t: { k: 'cat' }, ...c }); if (v) movers.push({ t: { k: 'taster' }, ...v }); }
      this.hit = this.interact.pick(p.x, p.z, fx, fz, this.aim(), this.walls, movers);
    }
    this.prompt = this.ui.blocking ? null : buildPrompt(this, this.hit);
    this.gfx.view.highlight = this.hit && !this.rack && this.prompt?.title ? this.hit.rect : null;
    this.ui.hud.setPrompt(this.prompt, !!this.rack);
  }

  /** The cat's hearts as last seen, to tell when there is one more. */
  private catHeart = -1;
  /** Furniture being set up: what, in which colour, and which piece when an old one is moved. */
  placing: { k: string; c: number; id?: string } | null = null;
  private spot: { sig: string; bad: string | null; x: number; z: number } = { sig: '', bad: null, x: 0, z: 0 };
  /** The round with the torch, while it lasts. */
  torch: TorchRound | null = null;
  startPlacing(k: string, id?: string, c = 0) {
    const ses = this.session, me = ses?.state.players[ses.me];
    if (!ses || !me) return;
    if (me.hold) { this.ui.toast(t('fu.handsFull'), 'warn'); return; }
    this.ui.close(); this.closeRack();
    this.placing = { k, c: id ? ses.state.furn[id]?.c ?? 0 : c, ...(id ? { id } : {}) };
    this.tap = null; this.spot.sig = ''; this.promptTimer = 0;
  }
  stopPlacing() { this.placing = null; this.gfx.view.ghost = null; this.promptTimer = 0; }
  /** Where the piece would stand: under the mouse or the last tap, else in front of the player; and whether it may. */
  private placeStep() {
    const ses = this.session!, s = ses.state, pl = this.placing!, d = FURN_BY_ID[pl.k], p = this.player, room = roomAt(p.x, p.z);
    if (this.ui.blocking) { this.ui.hud.setPrompt(null, false); return; }
    if (pl.id && !s.furn[pl.id]) { this.stopPlacing(); return; }
    const m = this.aim(), [fx, fz] = p.dir, w = m ? this.gfx.toWorld(m.x, m.y) : { x: p.x + fx * (d.hx + 0.45), z: p.z + fz * (d.hz + 0.45) };
    // Pictures belong to the wall behind the point; a tall piece is held by its foot, not by its middle.
    const inside = (v: number, a: number, b: number) => Math.max(a + 0.01, Math.min(b - 0.01, v));
    const x = room ? inside(w.x, room.x0, room.x1) : w.x, z = room ? inside(d.wall ? room.z0 + 0.1 : w.z, room.z0, room.z1) : w.z, at = furnSpot(pl.k, x, z);
    const far = !at || Math.hypot(at.x - p.x, d.wall ? 0 : at.z - p.z) > 4.2, sig = [at?.x, at?.z, room?.id, far, ses.rev].join();
    if (sig !== this.spot.sig) this.spot = { sig, x, z, bad: far ? 'too_far' : furnBad(s, pl.k, x, z, pl.id) ?? (!pl.id && !s.auction.free[pl.k] && d.price > s.money ? 'no_money' : null) };
    this.gfx.view.ghost = at ? { k: pl.k, c: pl.c, x: at.x, z: at.z, ok: !this.spot.bad, ...(pl.id ? { id: pl.id } : {}) } : null;
    this.gfx.view.highlight = null; this.hit = null;
    this.prompt = placePrompt(this, this.spot.bad);
    this.ui.hud.setPrompt(this.prompt, false);
  }
  putFurn() {
    const pl = this.placing, ses = this.session; if (!pl || !ses || this.spot.bad) return;
    const d = FURN_BY_ID[pl.k], { x, z } = this.spot;
    if (pl.id) ses.send({ c: 'furn', a: 'move', id: pl.id, x, z, col: pl.c }); else ses.send({ c: 'furn', a: 'put', k: pl.k, x, z, col: pl.c });
    // Small things one often wants more than one of; a big piece is done.
    if (pl.id || d.price >= 300) this.stopPlacing(); else this.spot.sig = '';
  }

  /** Text of a simulation message in the player's language. */
  formatToast(key: string, p: Record<string, string | number> = {}): string {
    const q: Record<string, string | number> = { ...p };
    if (typeof q.room === 'string') q.room = t('room.' + q.room);
    if (key === 't.researchDone' && typeof q.r === 'string') q.r = t('res.' + q.r);
    else if (typeof q.r === 'string' && !key.startsWith('t.robot') && key !== 't.hired' && key !== 't.crewUp') q.r = rackLabel(q.r);
    if (key === 't.crewUp') q.r = t('staff.name.' + q.r);
    if (key === 't.crewIdea') q.n = fmtMoney(Number(q.n));
    if (typeof q.p === 'string' && key.startsWith('t.robot')) q.p = t('rk.' + q.p);
    if (typeof q.n === 'number' && /^t\.(breach|lost|completed|cancelled|tenderDone|rushEnd|jobDone|jobLate|stolen|chalDone|marketSold|dailyDone|dailyAll|qDone|qLate|storyDone|decInvestWin|decHeatPaid|decInvestLoss|decBetWin|decBetLoss|rival\.bought)$/.test(key)) q.n = fmtMoney(q.n);
    if (typeof q.k === 'string' && key.startsWith('t.rush')) q.k = t('rush.' + q.k);
    if (typeof q.ch === 'string') q.ch = t('ch.' + q.ch);
    if (key === 't.teamStart') q.k = t('tm.k.' + q.k);
    if (typeof q.port === 'string') q.port = t('port.' + q.port);
    if (key.startsWith('t.space')) { q.p = t('sp.n.' + q.p); if (typeof q.t === 'number') q.t = fmtGameDur(q.t); }
    if (key.startsWith('t.ship')) { if (typeof q.svc === 'string') q.svc = t('svc.' + q.svc); if (typeof q.t === 'number') q.t = fmtGameDur(q.t); }
    if (key === 't.ringPaid') q.n = fmtMoney(Number(q.n));
    if (key === 't.moonStep') { q.k = t('mo.step.' + q.k); q.n = fmtMoney(Number(q.n)); }
    if (typeof q.k === 'string' && (key === 't.scDone' || key === 't.scFail')) { const own = this.session?.state.scenario?.own; q.k = own ? scenTitle(own) : t('sc.name.' + q.k); }
    if (typeof q.k === 'string' && /^t\.dec(New|Gone|Yes|No)$/.test(key)) q.k = t('dec.t.' + q.k);
    if (typeof q.k === 'string' && /^t\.mega(Start|Stage|Done)$/.test(key)) q.k = t('mega.n.' + q.k);
    if (key === 't.newTitle' && typeof q.k === 'number') q.k = t('title.' + q.k);
    if (key === 't.hired' && typeof q.r === 'string') q.r = t('staff.name.' + q.r) + ' (' + t('staff.' + q.r) + ')';
    if (typeof q.k === 'string' && key.startsWith('t.fair')) q.k = t('kind.' + q.k);
    if (key === 't.marketSold' && typeof q.p === 'string') q.p = partName(q.p);
    // With two sites, a message about power says which one it means.
    let site = '';
    if (typeof q.site === 'string') q.site = site = t('site.' + q.site);
    const text = hasKey(key) ? t(key, q) : t('r.generic');
    const away = REMOTE.some((r) => this.session?.state.rooms[r]?.owned);
    return site && away && !text.includes(site) ? site + ': ' + text : text;
  }

  /** Reports an achievement to Toki and shows it. Toki ignores repeats. */
  achievement(id: string) {
    toki.achievement(id);
    const a = ACHIEVEMENT_INFO.find((x) => x.id === id);
    if (a) this.ui.toast('★ ' + t('hud.ach') + ': ' + (settings.lang === 'de' ? a.name_de : a.name), 'good', true, 'ach');
    audio.play('good', 0.7);
  }

  /** Tells the player about a new personal record; the score itself has gone to Toki already. */
  private scoreNews(n: ScoreNews) {
    // A growing company beats its record nearly every day: only a clear jump is worth a word on the screen.
    if (n.k === 'profit') { const jump = n.n >= this.shownProfit * 1.5; if (jump) this.shownProfit = n.n; this.ui.toast('★ ' + t('score.record', { n: fmtMoney(n.n), d: n.day }), 'good', jump, 'record'); }
    else this.ui.toast('★ ' + t(n.best ? 'score.careerBest' : 'score.career', { n: n.days }), 'good');
  }

  private handleEvent(ev: SimEvent) {
    const ses = this.session;
    if (!ses) return;
    switch (ev.e) {
      case 'toast':
        // With «only important messages», plain information goes to the log without popping up.
        this.ui.toast(this.formatToast(ev.key, ev.p), ev.lvl, popsUp(ev.key, this.session?.state, !!this.ui.open) && !(settings.quiet && ev.lvl === 'info'), ev.key);
        // Something needs attention: the time-lapse stops, so nothing runs away while the player looks.
        this.report.toast(ev.key, ev.lvl);
        if (ev.lvl === 'bad' || (ev.lvl === 'warn' && !calmWarn(ev.key, this.session?.state))) this.slowDown();
        if (ev.key === 't.rival.passed') earn(this.ui, 'overtake', this.session?.state);
        if (ev.key === 't.decYes') earn(this.ui, 'decider', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'tour') earn(this.ui, 'tour', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'openday') earn(this.ui, 'openday', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'teamparty') earn(this.ui, 'teamparty', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'coffee') earn(this.ui, 'coffee', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'pizza') earn(this.ui, 'pizza', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'trainee') earn(this.ui, 'trainee', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'streamshow') earn(this.ui, 'streamshow', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'researchprize') earn(this.ui, 'researchprize', this.session?.state);
        if (ev.key === 't.decYes' && ev.p?.k === 'mascot') earn(this.ui, 'mascot', this.session?.state);
        // A press tour: the visitors come at once.
        if (ev.key === 't.decYes' && (ev.p?.k === 'press' || ev.p?.k === 'tour' || ev.p?.k === 'openday') && this.session) this.gfx.view.life.visit(this.session.state);
        break;
      case 'sfx': {
        const d = ev.x === undefined ? 0 : Math.hypot(ev.x - this.player.x, (ev.z ?? 0) - this.player.z);
        audio.play(ev.id, Math.max(0, 1 - d / 22));
        break;
      }
      case 'ach': this.achievement(ev.id); break;
      case 'ping': {
        const p = ses.state.players[ev.pid];
        if (p) this.gfx.view.ping(p.name, p.col, ev.x, ev.z, this.now);
        audio.play('ping', ev.pid === ses.me ? 0.5 : 1);
        break;
      }
      case 'stage': this.ui.toast('⬆ ' + t('hud.stageUp', { n: Math.min(ev.n, 16), name: t('stage.' + Math.min(ev.n, 17)) }), 'good', true, 'stage'); break;
      case 'brand': {
        const st = ses.state, b = st.brand;
        if (ev.k === 'launch') { this.ui.toast(t('br.t.launch', { m: ev.m ?? '' }), 'good', true, 'brand'); if (ev.pid === ses.me) earn(this.ui, 'brand1', st); if (b?.models.some((m) => m.grades.filter((g) => g >= 5.5).length >= 3)) earn(this.ui, 'brand-six', st); }
        else this.ui.toast(t('br.t.' + ev.k, { n: ev.n ?? 0, m: ev.m ?? '' }), ev.k === 'late' ? 'bad' : ev.k === 'gone' ? 'info' : 'good', true, 'brand');
        if ((b?.sold ?? 0) >= 500) earn(this.ui, 'brand-500', st);
        break;
      }
      case 'book': {
        const st = ses.state, b = st.tale?.book;
        // Whoever has switched the story off is left in peace.
        if (!settings.tale) break;
        if (ev.k === 'done') { this.ui.toast(t(ev.pay ? 'bk.t.donePay' : 'bk.t.done', { c: t('tale.t.b' + ev.ch), m: fmtMoney(ev.pay) }), 'good', true, 'book'); if (ev.ch === 5 && (b?.yes ?? 0) >= 75) earn(this.ui, 'bk-vote', st); if (ev.ch === BOOK_CH) earn(this.ui, 'bk-key', st); }
        else if (ev.k === 'open') this.ui.toast(t('bk.t.open'), 'good', true, 'book');
        else if (ev.k === 'doors') { this.ui.toast(t(ev.bad ? 'bk.t.doorsBad' : 'bk.t.doors', { n: ev.n }), 'good', true, 'book'); if (!ev.bad) earn(this.ui, 'bk-doors', st); }
        else this.ui.toast(t('bk.t.gym'), 'good', true, 'book');
        break;
      }
      case 'cat': {
        const st = ses.state, name = st.cat.name || t('cat.name'), here = siteAt(this.player.x, this.player.z) === 'hq';
        if (ev.k === 'pet') { this.gfx.view.life.petted(); if (here) audio.play('purr', 0.8); if (ev.pid === ses.me) { earn(this.ui, 'cat1', st); const n = catHearts(st.cat.love); if (n > this.catHeart && this.catHeart >= 0) this.ui.toast(t('cat.heart.' + n, { n: name }), 'good', true, 'cat'); this.catHeart = n; if (n >= 5) earn(this.ui, 'cat5', st); } }
        else { if (here) audio.play('meow', 0.5); this.ui.toast(t('cat.gift.' + ev.id, { n: name, p: ev.part ? partName(ev.part) : '' }), 'good', true, 'cat'); if (st.cat.gifts >= 10) earn(this.ui, 'cat-gifts', st); }
        break;
      }
      case 'taster': tasterNews(this.ui, ev); break;
      case 'cargo': cargoNews(this.ui, ev); break;
      case 'auction': auctionNews(this.ui, ev.ev); break;
      case 'city': {
        const st = this.session?.state; if (ev.pid !== ses.me) break;
        cityVisit(ev); audio.play(ev.k === 'tip' ? 'cash' : 'good', 0.6); earn(this.ui, 'city1', st); if (ev.visits >= 10) earn(this.ui, 'city10', st);
        break;
      }
      case 'feast': {
        const f = FEAST_BY_ID[ev.id]; earn(this.ui, 'feast1', this.session?.state); if (!f || this.ui.open === 'feast') break;
        this.ui.toast(t('fe.toast', { f: t('fe.t.' + f.id), g: t('fu.' + f.gift) }), 'good', true, 'feast');
        break;
      }
      case 'find': {
        const st = this.session?.state, mine = ev.pid === ses.me;
        if (mine) { this.ui.openFind(ev.id, ev.row); audio.play(ev.row ? 'cash' : 'good', 0.7); } else this.ui.toast(t('fi.other', { p: st?.players[ev.pid]?.name ?? '', f: t('fi.' + ev.id) }), 'good', true, 'find');
        earn(this.ui, 'find1', st); if (st && FIND_SETS.some((x) => findsOf(x).every((q) => st.finds.got.includes(q.id)))) earn(this.ui, 'find-row', st); if (st && st.finds.got.length >= FINDS.length) earn(this.ui, 'find-all', st);
        break;
      }
      case 'paper': freshPaper(); if (this.session) this.ui.toast(t('np.here', { h: paperHead(this.session.state.paper.issues[0]?.st[0]) }), 'info', true, 'paper'); break;
      case 'award':
        showAward(this.ui, ev);
        if (ev.k === 'year') earn(this.ui, 'dc-year', this.session?.state); else if (ev.medal === 3) earn(this.ui, 'gold', this.session?.state);
        break;
      case 'team': {
        const k = t('tm.k.' + ev.kind);
        if (!ev.ok) { this.ui.toast(t('tm.fail', { k }), 'warn'); break; }
        this.ui.toast('★ ' + t(ev.fast ? 'tm.doneFast' : 'tm.done', { k, n: fmtMoney(ev.reward), t: fmtDur(ev.time) }), 'good');
        if (ev.up) this.ui.toast(t('tm.levelUp', { n: ev.level, p: Math.round(ev.level * TEAM_PAY * 100) }), 'good');
        const st = this.session?.state;
        earn(this.ui, 'team1', st);
        if (ev.fast) earn(this.ui, 'team-fast', st);
        if (st && Object.values(st.team.done).every((n) => n > 0)) earn(this.ui, 'team-all', st);
        if (ev.level >= TEAM_LEVELS.length) earn(this.ui, 'team-top', st);
        break;
      }
      case 'storm':
        if (ev.stars >= 1) earn(this.ui, 'storm', this.session?.state);
        if (ev.stars === 3) earn(this.ui, 'storm3', this.session?.state);
        if (ev.stars === 3 && !ev.prep) earn(this.ui, 'storm-own', this.session?.state);
        this.ui.openStormEnd(ev);
        audio.play(ev.stars ? 'good' : 'warn', 0.8);
        break;
      case 'mega': if (ev.stage >= 3) earn(this.ui, 'mega', this.session?.state); break;
      case 'space': {
        const st = this.session?.state;
        // The badges come when the picture is put away: they would cover it.
        const badges = () => { if (ev.stars > ev.was && !ev.was) earn(this.ui, 'space1', st); if (ev.stars === 3) earn(this.ui, 'space3', st); if (ev.saved) earn(this.ui, 'space-bot', st); };
        // Whoever is in the middle of something reads it in a message, the others see the place.
        if (!this.ui.blocking && !this.rack) this.ui.openSpaceEnd(ev, badges);
        else { badges(); this.ui.toast('★ ' + t('sp.arrived', { p: t('sp.n.' + ev.to) }) + ' ' + '★'.repeat(ev.stars), 'good'); }
        audio.play('good', 0.8);
        break;
      }
      case 'furn': {
        this.gfx.view.furnUsed.set(ev.id, this.now);
        const f = this.session?.state.furn[ev.id], d = FURN_BY_ID[ev.k], mine = ev.pid === ses.me, near = !!f && siteAt(f.x, f.z) === siteAt(this.player.x, this.player.z);
        if (near) audio.play(ev.k === 'gong' ? 'gong' : ev.k === 'watercooler' || ev.k === 'aquarium' ? 'drop' : d?.use === 'toggle' ? 'plug' : 'ui', 0.7);
        // The cabinet shows its own result; the others hear of a new best score.
        if (ev.k === 'arcade') { if (!mine && ev.best) this.ui.toast(t('fu.s.arcade', { p: ses.state.players[ev.pid]?.name ?? '', g: t('ar.' + ev.g), n: fmtNum(ev.n) }), 'info', true, 'furn'); break; }
        if (mine && d?.use === 'say') this.ui.toast(t(`fu.s.${ev.k}.${ev.n}`), 'info', true, 'furn');
        else if (d?.use === 'score' && (mine || ev.best)) this.ui.toast((mine ? '' : (ses.state.players[ev.pid]?.name ?? '') + ': ') + t('fu.s.' + ev.k, { n: fmtNum(ev.n) }) + (ev.best ? ' ' + t('fu.best') : ''), ev.best ? 'good' : 'info', true, 'furn');
        break;
      }
      case 'colony': this.ui.toast('★ ' + t('ms.up', { n: fmtNum(COLONY[ev.lvl].pop), s: COLONY_NEEDS.filter((n) => n.lvl === ev.lvl).map((n) => n.name).join(', ') }) + (ev.prize ? ' ' + t('sp.prize', { n: fmtMoney(ev.prize) }) : ''), 'good'); break;
      case 'takeover': if (!this.ui.blocking) this.ui.openTakeover(ev.name, ev.pay); earn(this.ui, 'takeover', this.session?.state); break;
      case 'today': {
        // Only a solo game reports: in a co-op room the points belong to everybody.
        const solo = this.session instanceof LocalSession;
        const r = solo ? scores.today(ev.date, ev.score) : { sent: false, best: false };
        this.ui.openTodayEnd(ev.date, ev.score, r.sent, r.best, solo);
        audio.play('good', 0.8);
        break;
      }
      case 'watchStorm': {
        const st = this.session?.state;
        if (ev.n >= 3) earn(this.ui, 'watch3', st);
        if (ev.n >= 6) earn(this.ui, 'watch6', st);
        if (ev.n >= 9) earn(this.ui, 'watch9', st);
        if (ev.share >= 0.999 && ev.n >= 2) earn(this.ui, 'watch-clean', st);
        this.ui.openWatchPick(ev);
        audio.play('good', 0.7);
        break;
      }
      case 'watchEnd': {
        // Only a solo game reports: in a co-op room the points belong to everybody.
        const r = this.session instanceof LocalSession ? scores.watchDone(ev.score, ev.n) : { sent: false, best: false };
        this.ui.openWatchEnd(ev.n, ev.score, r.sent, r.best);
        break;
      }
      case 'call': {
        // Calls people have made are kept apart: anybody can make an easy one.
        const own = ses.state.call?.own;
        if (own) { if (own.best && ev.time < own.best && own.by !== this.app.playerName()) earn(this.ui, 'own-beat', ses.state); ownDone(own, ev.time); this.ui.openCallEnd(ev, false); break; }
        const best = callRecord(ev.id, ev.lvl, ev.stars, ev.time), b = callBook();
        earn(this.ui, 'call1', ses.state);
        if (ev.lvl >= 5 && ev.stars === 3 && !ev.hints) earn(this.ui, 'call5', ses.state);
        if (CALLS.every((x) => b.fixed[x.id])) earn(this.ui, 'calls-all', ses.state);
        if (callStarSum(b) >= CALLS.length * 3) earn(this.ui, 'calls-stars', ses.state);
        // The call of the day counts alone, while it is still that day.
        const today = todayKey(Date.now()), day = ses instanceof LocalSession && !this.app.onRing() && ev.id === 'r' + dayCall(today).seed ? scores.callDayDone(today, ev.time, ev.stars) : null;
        if (day && day.row >= 3) earn(this.ui, 'call-row3', ses.state); if (day && day.row >= 7) earn(this.ui, 'call-row7', ses.state);
        this.ui.openCallEnd(ev, best || !!day?.best, day?.row ?? 0);
        break;
      }
      case 'puzzle': {
        const d = ses ? puzzleDefOf(ses.state) : null;
        if (!d) break;
        const best = puzzleRecord(puzzleKey(d), ev.stars, ev.val), all = puzzleBest();
        if (PUZZLES.every((x) => all[x.id])) earn(this.ui, 'puzzles', this.session?.state);
        if (PUZZLES.every((x) => all[x.id]?.stars === 3)) earn(this.ui, 'puzzle-stars', this.session?.state);
        if (d.kind === 'daily' && ev.stars === 3) earn(this.ui, 'puzzle-daily', this.session?.state);
        // Only a solo game reports to today's list: in a co-op room the result belongs to everybody.
        const daily = d.kind === 'daily' ? (this.session instanceof LocalSession ? scores.puzzleDay(d.date!, ev.val) : null) : null;
        this.ui.openPuzzleEnd(d, ev.stars, ev.val, best, daily);
        audio.play('good', 0.8);
        break;
      }
      case 'scenario': {
        // Somebody's own making: its time counts on its own, and the badges of the scenarios of the game stay out of it.
        const own = this.session?.state.scenario?.own;
        if (own) {
          const first = ev.done && scenDone(own, ev.time); if (ev.done && own.by && own.by !== this.app.playerName() && (!own.best || ev.time < own.best)) earn(this.ui, 'scen-beat', this.session?.state);
          const s = this.session!.state; this.ui.openScenEnd(own, ev.done, ev.time, first, !ev.done && s.time < s.scenario!.until); audio.play(ev.done ? 'good' : 'alarm', 0.8); break;
        }
        const best = ev.done && scenarioRecord(ev.id, ev.time);
        if (ev.done) earn(this.ui, 'sc-first', this.session?.state);
        if (ev.done && ev.time < C.DAY) earn(this.ui, 'sc-fast', this.session?.state);
        if (ev.done && Object.keys(scenarioBest()).length >= 10) earn(this.ui, 'sc-ten', this.session?.state);
        if (ev.done && SCENARIOS.every((x) => scenarioBest()[x.id])) earn(this.ui, 'scenarios', this.session?.state);
        this.ui.openScenarioEnd(ev.id, ev.done, ev.time, !!best);
        audio.play(ev.done ? 'good' : 'alarm', 0.8);
        break;
      }
    }
    for (const f of this.onSimEvent) f(ev);
  }

  /** Nothing serious is going on, and the player is not in the middle of work at a rack or in the tutorial. */
  private quietNow(): boolean {
    const s = this.session?.state;
    return !!s && !this.rack && !this.tutorial?.active && !handsFull(s);
  }
  /** May something new ask for attention now? (A card or a note; what is on the screen already stays.) */
  mayAsk(): boolean {
    // Nothing pushes in on the night round.
    if (this.torch) return false;
    // A scene of the career that is due goes first: it belongs to the moment a new level is reached.
    const scene = settings.tale && !!this.session?.state.tale?.wait.length && this.pace.freeForScene(this.now, false);
    return this.quietNow() && !scene && this.pace.free(this.now) && !(this.ui.open && SELF_OPENED.has(this.ui.open));
  }

  /** A scene of the story waits: it comes when the player has a quiet moment, and never two in a row at once. */
  private story(ses: Session) {
    const s = ses.state, id = s.tale?.wait[0] ?? s.crew.tale.wait[0];
    if (!id) { this.taleCalm = 0; return; }
    // Switched off: the scene counts as skipped, but in a room it stays for the others.
    if (!settings.tale) { if (!ses.code) ses.send({ c: 'tale', id }); return; }
    const busy = this.ui.blocking || !this.quietNow() || !this.pace.freeForScene(this.now, !s.tale?.wait[0], !s.tale?.wait[0] && id.endsWith('1'));
    this.taleCalm = busy ? 0 : this.taleCalm + 0.25;
    if (this.taleCalm < 1.5) return;
    this.taleCalm = 0; this.pace.sceneAt(this.now);
    this.ui.openTale(id);
  }

  /** Today is a real holiday, and this company has not had its present yet. */
  private holiday(ses: Session) {
    const s = ses.state, f = feastNow(), y = feastNowYear();
    // Not in the first minutes of a new company: there is enough to look at.
    if (!f || !paperOn(s) || feastHad(s, f.id, y) || s.time < 720 || !this.mayAsk() || this.ui.blocking || this.now < this.feastAt) return;
    this.feastAt = this.now + 20;
    // Whoever has switched the story off finds the present in the catalogue, with a short note.
    if (settings.tale) this.ui.openFeast(f.id, y); else ses.send({ c: 'feast', id: f.id, y });
  }

  private frame(ts: number) {
    requestAnimationFrame((x) => this.frame(x));
    // The time travel fills the screen with a game of its own: nothing is painted behind it.
    if (this.hold) { this.last = ts; return; }
    const dt = Math.min(0.1, (ts - this.last) / 1000);
    if (this.session) this.report.frame(dt);
    this.last = ts;
    this.now += dt;
    const ses = this.session;
    const phase = settings.calm ? 0 : Math.floor(this.now * 2.5);
    if (ses) {
      const s = ses.state;
      const busy = this.ui.blocking;
      // The rack was sold or taken away by someone else: back to the hall.
      if (this.rack && !s.racks[this.rack.id]) this.closeRack();
      this.input.enabled = !busy;
      this.input.nav = !!this.rack;
      this.input.poll();
      const coffee = (s.players[ses.me]?.coffee ?? 0) > s.time ? C.COFFEE_SPEED : 1;
      // Logistics in co-op walks a little faster.
      const role = roleOf(s, ses.me) === 'logi' ? ROLE_WALK : 1;
      // One end of the heavy load in the hands: slowly together, hardly at all alone.
      const load = s.players[ses.me]?.hold?.k === 'load' ? ((s.team.cur?.hold?.length ?? 0) >= 2 ? HEAVY_WALK : HEAVY_ALONE) : 1;
      this.player.update(dt, this.input, this.colliders, coffee * role * load * (1 + WATCH_SHOES * (s.watch?.boons.shoes ?? 0)));
      // Solo: time stands still while the pause menu or the settings are open.
      const paused = ses.status === 'local' && PAUSING.has(this.ui.open ?? '');
      if (!paused) ses.update(dt);
      this.gfx.follow(this.player.x, this.player.z, dt, this.snap);
      this.snap = false;
      this.moveTimer -= dt;
      if (this.moveTimer <= 0) {
        this.moveTimer = 0.1;
        const pos = `${this.player.x.toFixed(2)},${this.player.z.toFixed(2)},${this.player.yaw.toFixed(2)}`;
        if (pos !== this.sentPos) { this.sentPos = pos; this.acted = this.now; ses.send({ c: 'move', x: this.player.x, z: this.player.z, yaw: this.player.yaw, pitch: 0 }); }
      }
      this.gfx.scene.sync(s, siteAt(this.player.x, this.player.z));
      if (ses.rev !== this.lastRev || phase !== this.blinkPhase) {
        if (ses.rev !== this.lastRev) {
          this.walls = wallColliders(s);
          this.colliders = allColliders(s, this.walls);
          this.interact.rebuild(s, ses.rev);
        }
        this.lastRev = ses.rev; this.blinkPhase = phase;
        this.gfx.view.sync(s, phase % 2 === 0);
      }
      this.promptTimer -= dt;
      if (this.promptTimer <= 0) { this.promptTimer = 0.08; this.refreshPrompt(); }
      const lf = this.gfx.view.life, tc = s.taster?.cur; lf.me = { x: this.player.x, z: this.player.z }; lf.mine = ses.me; lf.tasterSign = s.taster?.ask ? '!' : tc?.end ? '!' : tc?.q ? '?' : ''; lf.apprSeed = s.taster?.app?.seed ?? 1;
      this.gfx.view.frame(s, ses.me, dt);
      this.gfx.setMood(s.power[siteAt(this.player.x, this.player.z)].grid || stormGen(s) ? 1 : 0, dt);
      // Thunder after every lightning of a disaster night.
      if (stormNow(s) && !paused) { const no = lightningNo(this.now); if (no !== this.lastBolt) { this.lastBolt = no; audio.play('thunder', 0.35); } }
      this.torchStep(s, dt);
      this.gfx.render(s, ses.me, { x: this.player.x, z: this.player.z, facing: this.player.facing, step: this.player.step }, this.now);
      if (this.rack && !busy) {
        const rack = s.racks[this.rack.id];
        const used = rackDevices(s, rack.id).reduce((a, d) => a + d.n, 0);
        this.ui.hud.setRack({ title: t('o.rack', { n: rackLabel(rack.id) }), sub: t('o.rackUse', { a: used, b: RACK.units }) + ' · ' + Math.round(rack.load) + ' / ' + PDU_LEVELS[rack.pdu].cap + ' W' });
        this.rackView.draw(s, ses.me, this.rack, this.guide, (id) => serverState(s, id), this.now);
      }
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) {
        this.slowTimer = 0.25;
        this.report.tick(Math.min(1, this.now - this.reported), this.ui.place ?? (this.rack ? 'rack' : this.now - this.acted < 10 ? 'walk' : 'wait'), s, ses.meta.gid);
        this.reported = this.now;
        if (this.ui.open && SELF_OPENED.has(this.ui.open)) this.pace.touch(this.now);
        this.story(ses);
        this.holiday(ses);
        this.ui.hud.update();
        this.gfx.box = this.ui.hud.goalBox();
        this.ui.tick();
        for (const n of scores.watch(ses, s)) this.scoreNews(n);
        // Badges that follow from the state: every two seconds is enough.
        if ((this.badgeTick = (this.badgeTick + 1) % 8) === 0) checkBadges(this.ui, s, ses.speed ?? 1);
        // Fan noise from the running servers in the room the player stands in.
        const room = roomAt(this.player.x, this.player.z);
        const heat = room ? s.rooms[room.id]?.heat ?? 0 : 0;
        audio.setFan(Math.min(1, heat / 4000) * 0.8 + (heat > 0 ? 0.2 : 0));
        // A quiet repeating alarm while something is acutely wrong.
        const acute = (!stormGen(s) && SITE_IDS.some((id) => !s.power[id].grid && siteOwned(s, id))) || Object.values(s.rooms).some((r) => r.owned && r.temp >= C.T_THROTTLE) || Object.values(s.incidents).some((i) => i.k === 'ddos' && i.ph === 1 && !i.scrub && !s.infra.ddosSub);
        if (acute && this.now - this.lastAlarm > 6 && !paused) { this.lastAlarm = this.now; audio.play('alarm', 0.35); }
        // The own look, sent whenever it differs from what the game shows (also after joining or a reconnect).
        const want = wearable(settings.look, badgesEarned()), mine = s.players[ses.me];
        if (mine && !sameLook(mine.look, want) && this.now - this.lookSent > 3) { this.lookSent = this.now; ses.send({ c: 'look', look: want }); }
        // The music: tense while something big is wrong or a customer is in breach, livelier during a rush.
        const tense = acute || stormNow(s) || Object.values(s.contracts).some((c) => c.breach) || Object.values(s.incidents).some((i) => i.ph === 1 && BIG_INCIDENTS.has(i.k));
        const busy = s.events.some((e) => s.time >= e.at && s.time < e.until);
        music.setMood(tense ? 2 : busy ? 1 : 0, seasonOf(s.time));
        if (acute) this.slowDown();
      }
      for (const f of this.onFrame) f(dt);
    } else if (this.visit) {
      // A visit: walk through someone else's data center; nothing can be changed there.
      const v = this.visit, vs = v.s;
      this.input.enabled = !this.ui.blocking;
      this.input.nav = false;
      this.input.poll();
      this.player.update(dt, this.input, v.colliders, 1);
      const me = vs.players.v;
      me.x = this.player.x; me.z = this.player.z;
      this.gfx.follow(this.player.x, this.player.z, dt, this.snap);
      this.snap = false;
      this.gfx.scene.sync(vs, siteAt(this.player.x, this.player.z));
      if (this.lastRev !== -3 || phase !== this.blinkPhase) { this.lastRev = -3; this.blinkPhase = phase; this.gfx.view.sync(vs, phase % 2 === 0); }
      this.gfx.view.frame(vs, 'v', dt);
      this.gfx.setMood(1, dt);
      this.gfx.render(vs, 'v', { x: this.player.x, z: this.player.z, facing: this.player.facing, step: this.player.step }, this.now);
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) { this.slowTimer = 0.25; this.ui.tick(); }
    } else {
      // Title screen: the view drifts through a hall in full operation.
      const demo = (this.demo ??= demoState());
      demoWalk(demo, this.now);
      this.gfx.scene.sync(demo, 'hq');
      if (this.lastRev !== -2 || phase !== this.blinkPhase) {
        this.lastRev = -2; this.blinkPhase = phase;
        this.gfx.view.sync(demo, phase % 2 === 0);
      }
      this.gfx.view.frame(demo, '', dt);
      this.gfx.setMood(1, dt);
      const k = this.now * 0.05;
      this.gfx.follow(19 + 4.2 * Math.sin(k), 12.6 + 3.4 * Math.sin(k * 0.63 + 1), dt, this.snap);
      this.snap = false;
      this.gfx.render(demo, '', null, this.now);
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) { this.slowTimer = 0.25; this.ui.tick(); }
    }
    if (settings.fps) {
      this.fpsAcc += dt; this.fpsN++;
      if (this.fpsAcc >= 0.5) { this.ui.hud.setFps(this.fpsN / this.fpsAcc); this.fpsAcc = 0; this.fpsN = 0; }
    }
  }
}

/** Panels that stop the time in a solo game. */
const PAUSING = new Set(['tale', 'crew', 'pause', 'settings', 'net', 'tutoffer', 'tutdone', 'access', 'badges', 'look', 'retro', 'share', 'report']);

export const REACH = C.REACH;
