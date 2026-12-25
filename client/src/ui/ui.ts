// The HTML layer above the picture of the world: HUD, toasts and one modal panel at a time.
import { btn, clear, fmtGameDur, fmtMoney, fmtNum, fmtWatts, h, morph } from '../dom';
import { puzzleTitle, starRow } from '../puzzlebest';
import { openPuzzleCode } from './workshop';
import { audio } from '../audio';
import type { Game } from '../game';
import { t } from '../i18n';
import { openBench } from './bench';
import { type FurnGroup, type Ghost, type OwnScen, type FindSet, PUZZLES, genPuzzle, puzzleMarks, type OfflineReport, type PlanetId, type PuzzleDef, type SimEvent, type EraId, type StaffRole } from '@dcs/shared';
import { openShelf } from './shelf';
import { openMoon } from './moon';
import { openShip } from './ship';
import { openSpace, openSpaceEnd } from './space';
import { openTale } from './tale';
import { CHEER } from '../messages';
import { openEra } from './era';
import { openPhoto } from './photo';
import { openRest } from './rest';
import { openFind } from './finds';
import { openSign, showGroup } from './furn';
import { openNews } from './news';
import { openScenEnd } from './ownscen';
import { openFeast } from './feast';
import { openChron } from './chron';
import { openCity } from './city';
import { openSearch } from './search';
import { openGate } from './gate';
import { openCat } from './cat';
import { openCargo } from './cargo';
import { openGadget } from './gadget';
import { openMuseum } from './museum';
import { openTrek, openTune } from './trek';
import { EXAMPLE } from '../trek';
import { openNight } from './torch';
import { openTaster } from './taster';
import { openBrand } from './brand';
import { openCredits } from './credits';
import { openAuctionRoom } from './auction';
import { openArcade } from './arcade';
import { openDuel } from './duel';
import { openCrew } from './crew';
import { openWatchEnd, openWatchPick } from './watch';
import { openCall, openCallEnd } from './calls';
import { openStorm, openStormEnd } from './storm';
import { openTravel } from './travel';
import { openOffline } from './offline';
import { openDevice, type DeviceRef } from './device';
import { Hud } from './hud';
import { icon } from './icons';
import { openMainMenu, openQuick, openPause, startPuzzle, startToday } from './menu';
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
  /** The page shown right now, for windows with several (the tablet). */
  page?: () => string;
  /** Panels that cannot be closed with Escape (main menu). */
  sticky?: boolean;
  /** Icon on the header plate. */
  icon?: string;
  /** Where the close button and Escape lead instead of closing: the menu this window was opened from. */
  back?: () => void;
  /** A button of its own in the header, next to the one that closes. */
  tool?: { icon: string; title: string; id: string; run: () => void };
  /** No frame and no header: the title screen, where the data center shows through. */
  bare?: boolean;
}

/** Milliseconds a message with good news takes further lines. */
const CHEER_FOR = 5000;

export class UI {
  root: HTMLElement;
  hud: Hud;
  private host: HTMLElement;
  private toasts: HTMLElement;
  private panel: PanelDef | null = null;
  private body: HTMLElement | null = null;
  private pointerDown = false;
  private lastRender = 0;
  /** How long the last refresh of the panel took: a heavy panel is refreshed less often, so the game keeps running smoothly. */
  private renderCost = 0;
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
    this.host.addEventListener('pointerdown', (e) => { if (e.target === this.host) this.escape(); });
  }

  get open(): string | null { return this.panel?.id ?? null; }
  /** The open window with its page, for the test report. */
  get place(): string | null { return this.panel ? this.panel.id + (this.panel.page ? '.' + this.panel.page() : '') : null; }
  /** True while a panel takes the input away from the world. */
  get blocking(): boolean { return !!this.panel; }

  show(def: PanelDef) {
    if (this.panel) this.panel.onClose?.();
    this.panel = def;
    clear(this.host);
    this.body = h('div', { class: 'panel-body' });
    const head = def.bare ? null : h('div', { class: 'panel-head' }, icon(def.icon ?? 'info'), h('div', { class: 'panel-title' }, def.title), def.tool ? btn(icon(def.tool.icon), def.tool.run, { cls: 'tool', title: def.tool.title, id: def.tool.id }) : null, def.sticky && !def.back ? null : btn(icon('x'), () => this.escape(), { cls: 'close', title: t('ui.close'), id: 'close' }));
    this.host.appendChild(h('div', { class: 'panel ' + (def.wide ? 'wide ' : '') + (def.bare ? 'bare ' : '') + (def.cls ?? ''), 'data-panel': def.id }, head, this.body));
    this.host.classList.toggle('title-host', !!def.bare);
    this.host.style.display = 'flex';
    this.root.classList.add('has-panel');
    this.game.input.release();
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
  }

  /** Re-renders the open panel. The page is only touched when something changed, so buttons stay put while idle. */
  renderNow() {
    if (!this.panel || !this.body) return;
    const body = this.body, t0 = performance.now();
    const next = h('div');
    this.panel.render(next);
    // A panel may close itself (or open another one) while rendering.
    if (this.body !== body) return;
    this.lastRender = performance.now();
    this.renderCost = this.lastRender - t0;
    // The page is drawn into a new element; whether it fills the window (the shop) belongs to the one on screen.
    body.classList.toggle('fill', next.classList.contains('fill'));
    const html = next.innerHTML;
    if (html === this.lastHtml) return;
    this.lastHtml = html;
    // Only what changed is touched: long lists are not laid out anew, scroll positions and focus stay where they are.
    morph(body, next);
  }

  /** Called from the game loop: refreshes the panel a few times per second unless the player is mid-click or typing. */
  tick() {
    if (!this.panel) return;
    const now = performance.now();
    if (now - this.lastRender < Math.max(400, this.renderCost * 8) || this.pointerDown) return;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'SELECT' || a.tagName === 'TEXTAREA')) return;
    this.renderNow();
  }

  /** Every message, newest last (the tablet shows them as a history). Each game has its own: a service call in between does not mix with the own data center. */
  get log(): { text: string; lvl: string; at: number | null }[] {
    const ses = this.game.session;
    if (!ses) return [];
    let l = this.logs.get(ses);
    if (!l) this.logs.set(ses, (l = []));
    return l;
  }
  private logs = new WeakMap<object, { text: string; lvl: string; at: number | null }[]>();

  /** The last message on screen, to merge a burst of the same kind into it. */
  private lastToast: { key: string; el: HTMLElement; first: string; n: number; at: number } | null = null;
  /** The message with good news on the screen, which takes more lines for a while. */
  private cheer: { el: HTMLElement; n: number; at: number; off: () => void } | null = null;

  /** A message: always into the log, and on screen unless `show` is false. Several of the same kind (`key`) within
   *  two seconds – challenges done at once, badges, a row of deliveries – become one message with a count. */
  toast(text: string, lvl: 'info' | 'good' | 'warn' | 'bad' = 'info', show = true, key = '') {
    const log = this.log;
    log.push({ text, lvl, at: this.game.session?.state.time ?? null });
    if (log.length > 200) log.shift();
    if (!show) return;
    const now = performance.now(), last = this.lastToast;
    if (key && last && last.key === key && now - last.at < 2000 && last.el.isConnected) {
      last.n++; last.at = now;
      last.el.lastChild!.textContent = last.first + '  (+' + (last.n - 1) + ')';
      return;
    }
    const c = this.cheer;
    if (CHEER.has(key) && c && now - c.at < CHEER_FOR && c.el.isConnected && !c.el.classList.contains('out')) {
      // One more line; from the fifth on only their number (all of them are in the log).
      c.n++; c.at = now;
      if (c.n <= 4) c.el.append(h('span', { class: 'line' }, text));
      else { let more = c.el.querySelector('.more'); if (!more) c.el.append((more = h('span', { class: 'line more' }))); more.textContent = t('ui.moreNews', { n: c.n - 4 }); }
      c.off(); c.off = this.expire(c.el, 4200 + Math.min(4, c.n) * 700);
      return;
    }
    // Warnings and faults carry their sign, so they are not told apart by colour alone.
    const el = h('div', { class: 'toast ' + lvl }, lvl === 'warn' || lvl === 'bad' ? icon(lvl === 'bad' ? 'stop' : 'warn') : null, h('span', null, text));
    this.lastToast = key ? { key, el, first: text, n: 1, at: now } : null;
    this.toasts.appendChild(el);
    // On a small screen at most three at once, so they do not cover the game.
    const max = document.documentElement.classList.contains('compact') ? 3 : 5;
    while (this.toasts.children.length > max) this.toasts.firstChild!.remove();
    const off = this.expire(el, lvl === 'bad' || lvl === 'warn' ? 6500 : 4200);
    if (CHEER.has(key)) this.cheer = { el, n: 1, at: now, off };
  }
  /** Takes a message off the screen after a while; the result calls that off. */
  private expire(el: HTMLElement, ms: number): () => void {
    const a = setTimeout(() => el.classList.add('out'), ms), b = setTimeout(() => el.remove(), ms + 500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }

  /** Escape, the close button and a click beside the panel: back to the menu before, or close unless the panel has to stay (title screen). */
  escape() {
    if (this.panel?.back) this.panel.back();
    else if (this.panel && !this.panel.sticky) this.close();
  }

  openServer(id: string) { openServer(this, id); }
  openBench(serverId?: string) { openBench(this, serverId); }
  openShelf() { openShelf(this); }
  /** The order of a service call. In a customer's room it stands in for the tablet and the map. */
  openCall() { openCall(this); }
  openCallEnd(ev: Extract<SimEvent, { e: 'call' }>, best: boolean, row = 0) { openCallEnd(this, ev, best, row); }
  openTravel() { if (this.game.session?.state.call) this.openCall(); else openTravel(this); }
  openMoon(back?: () => void) { openMoon(this, back); }
  openShip(back?: () => void) { openShip(this, back); }
  openCrew(role: StaffRole, back?: () => void) { openCrew(this, role, back); }
  /** The duel in the time travel; with a code it joins that one at once. */
  openDuel(code?: string, back?: () => void) { openDuel(this, code, back); }
  openGhost(g: Ghost, back: () => void) { openDuel(this, undefined, back, g); }
  openPhoto() { openPhoto(this); }
  openRest() { openRest(this); }
  openTaster() { openTaster(this); }
  openNight() { openNight(this); }
  openTrek(back: () => void) { openTrek(this, EXAMPLE, back); }
  openTune(no: number, back: () => void) { openTune(this, no, back); }
  openGadget(back: () => void) { openGadget(this, back); }
  openCargo(back?: () => void) { openCargo(this, back); }
  openMuseum(back?: () => void) { openMuseum(this, back); }
  openCat() { openCat(this); }
  openBrand() { openBrand(this); }
  openCredits(second: boolean, back?: () => void) { openCredits(this, second, back); }
  openAuction() { openAuctionRoom(this); }
  openGate(shift: number, back: () => void) { openGate(this, shift, back); }
  openFind(id: string, row: FindSet | null) { openFind(this, id, row); }
  openFeast(id: string, year: number) { openFeast(this, id, year); }
  openChron(back: () => void) { openChron(this, back); }
  openSign(id: string) { openSign(this, id); }
  /** The furniture catalogue at a certain group. */
  openFurn(g: FurnGroup) { showGroup(g); this.openMgmt('deco'); }
  openNews(back: () => void) { openNews(this, back); }
  openSearch() { openSearch(this); }
  openCity(back?: () => void) { openCity(this, back ?? (() => this.openMgmt('cust'))); }
  openArcade(id: string) { openArcade(this, id); }
  openEra(id: EraId, back: () => void) { openEra(this, id, back); }
  openTale(id: string, again?: () => void) { openTale(this, id, again); }
  openSpace(back?: () => void, at?: PlanetId) { openSpace(this, back, at); }
  openSpaceEnd(ev: Extract<SimEvent, { e: 'space' }>, after?: () => void) { openSpaceEnd(this, ev, after); }
  openWatchPick(e?: Parameters<typeof openWatchPick>[1]) { openWatchPick(this, e); }
  openWatchEnd(n: number, score: number, sent: boolean, best: boolean) { openWatchEnd(this, n, score, sent, best); }
  openStorm() { openStorm(this); }
  openStormEnd(e: Parameters<typeof openStormEnd>[1]) { openStormEnd(this, e); }
  /** A rival bought: what it brings, and who comes next. */
  openTakeover(name: string, pay: number) {
    const next = this.game.session?.state.rival?.name ?? '';
    this.show({
      id: 'takeover', title: t('rv.boughtTitle'), icon: 'medal',
      render: (body) => {
        body.appendChild(h('h3', null, t('rv.boughtHead', { co: name })));
        body.appendChild(h('p', null, t('rv.boughtText', { n: fmtMoney(pay), co: next })));
        body.appendChild(h('div', { class: 'row right' }, btn(t('ui.ok'), () => this.close(), { cls: 'primary', id: 'takeover-ok' })));
      },
    });
  }
  /** The end of the daily challenge: the points, whether they went to today's list, and what next. */
  openTodayEnd(date: string, score: number, sent: boolean, best: boolean, solo: boolean) {
    this.show({
      id: 'today-end', title: t('td.endTitle'), icon: 'flag',
      render: (body) => {
        body.appendChild(h('h3', { 'data-id': 'td-score' }, t('td.endScore', { n: fmtNum(score) })));
        body.appendChild(h('p', null, sent ? t('td.endSent') + (best ? ' ' + t('td.endBest') : '') : !solo ? t('td.endCoop') : t('td.endOld', { d: date.split('-').reverse().join('.') })));
        body.appendChild(h('div', { class: 'row right' },
          btn(t('sc.goOn'), () => this.close(), { id: 'td-go-on' }),
          btn(t('td.again'), () => { this.close(); if (!solo) this.game.net?.leave(); startToday(this); }, { id: 'td-again' }),
          btn(t('sc.menu'), () => { this.close(); if (this.game.net) this.game.net.leave(); else this.game.app.quit(); }, { cls: 'primary', id: 'td-menu' })));
      },
    });
  }
  /** The own one of somebody that just ended; `early`: the strict rule ended it. */
  openScenEnd(o: OwnScen, done: boolean, minutes: number, best: boolean, early: boolean) { openScenEnd(this, o, done, minutes, best, early); }
  /** The end of a scenario: reached or not, and what next. */
  openScenarioEnd(id: string, done: boolean, minutes: number, best: boolean) {
    this.show({
      id: 'scenario-end', title: t(done ? 'sc.won' : 'sc.lost'), icon: done ? 'medal' : 'warn',
      render: (body) => {
        body.appendChild(h('h3', null, t('sc.name.' + id)));
        body.appendChild(h('p', null, done ? t('sc.wonText', { t: fmtGameDur(minutes) }) + (best ? ' ' + t('sc.best') : '') : t('sc.lostText')));
        body.appendChild(h('div', { class: 'row right' },
          btn(t('sc.goOn'), () => this.close(), { id: 'sc-go-on' }),
          btn(t('sc.menu'), () => { this.close(); if (this.game.net) this.game.net.leave(); else this.game.app.quit(); }, { cls: 'primary', id: 'sc-menu' })));
      },
    });
  }
  /** A build puzzle solved: the stars, the value against the marks, the daily list, and what next. */
  openPuzzleEnd(d: PuzzleDef, stars: number, val: number, best: boolean, daily: { sent: boolean; best: boolean } | null) {
    const i = PUZZLES.findIndex((x) => x.id === d.id), next = d.kind === 'fixed' ? PUZZLES[i + 1] : undefined;
    const [three, two] = puzzleMarks(d), f = d.metric === 'watts' ? fmtWatts : fmtMoney;
    this.show({
      id: 'puzzle-end', title: t('pz.endTitle'), icon: 'build',
      render: (body) => {
        body.appendChild(h('h3', null, puzzleTitle(d)));
        body.appendChild(h('div', { class: 'pz-stars', 'data-id': 'pz-end-stars' }, starRow(stars)));
        body.appendChild(h('p', null, t(d.metric === 'watts' ? 'pz.endW' : 'pz.endS', { v: f(val) }) + (best ? ' ' + t('pz.endBest') : '')));
        if (d.kind === 'daily') body.appendChild(h('p', { class: 'small', 'data-id': 'pz-end-daily' }, daily?.sent ? t('pz.endSent') + (daily.best ? ' ' + t('pz.endDayBest') : '') : daily ? t('pz.endOld') : t('pz.endCoop')));
        // What the next star would have needed: never only «try again», always the mark.
        if (stars < 3) body.appendChild(h('p', { class: 'small dim' }, t(stars === 2 ? 'pz.next3' : 'pz.next2', { v: f(stars === 2 ? three : two) }) + ' ' + (d.kind === 'fixed' ? t('pz.hint.' + d.id) : t('pz.hintGen'))));
        body.appendChild(h('div', { class: 'row right wrap' },
          btn(t('pz.goOn'), () => this.close(), { id: 'pz-go-on' }),
          btn(t('pz.share'), () => openPuzzleCode(this, () => this.openPuzzleEnd(d, stars, val, false, daily), d, { stars, val }), { id: 'pz-end-share' }),
          btn(t('pz.again'), () => { this.close(); startPuzzle(this, d.kind === 'fixed' ? d.id : d); }, { id: 'pz-again' }),
          next ? btn(t('pz.nextOne'), () => { this.close(); startPuzzle(this, next.id); }, { cls: 'primary', id: 'pz-next' })
            : d.kind === 'random' ? btn(t('pz.random'), () => { this.close(); startPuzzle(this, genPuzzle((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)); }, { cls: 'primary', id: 'pz-new-random' })
            : btn(t('sc.menu'), () => { this.close(); this.game.app.quit(); }, { cls: 'primary', id: 'pz-menu' })));
      },
    });
  }
  openOffline(r: OfflineReport) { openOffline(this, r); }
  openMgmt(tab?: MgmtTab, atTerminal = false) { if (this.game.session?.state.call) this.openCall(); else openMgmt(this, tab, atTerminal); }
  openDevice(d: DeviceRef) { openDevice(this, d); }
  openPause() { openPause(this); }
  openMainMenu() { openMainMenu(this); }
  openQuick(tab: Parameters<typeof openQuick>[1], sub?: string) { openQuick(this, tab, sub); }
}
