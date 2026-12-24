// Starts, loads, saves and ends games. Sits between the menus and the Game.
import { GYM_CALL, applyOffline, offlineReport, type NewGameOpts, type SaveGame, type SimState } from '@dcs/shared';
import type { Game } from './game';
import { t } from './i18n';
import { LocalSession, type Session } from './session';
import { saveSettings, settings } from './settings';
import { firstFreeSlot, readSlot, resumeSlot, slotForCopy, writeSlot } from './storage';

const AUTOSAVE_SECONDS = 60;

export class App {
  /** Slot the running game saves into, or -1 (tutorial, or no free slot for a co-op copy). */
  slot = -1;
  private sinceSave = 0;
  private dirty = false;
  /** When the page was hidden: a long break counts as time away, like closing the game. */
  private hiddenAt = 0;

  constructor(public game: Game) {
    game.app = this;
    game.onFrame.push((dt) => {
      this.sinceSave += dt;
      // Important events save soon; otherwise once a minute.
      if (this.sinceSave >= AUTOSAVE_SECONDS || (this.dirty && this.sinceSave >= 2)) this.save();
    });
    game.onSimEvent.push((ev) => { if (ev.e === 'save') this.dirty = true; });
    addEventListener('pagehide', () => this.save());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.save(); this.hiddenAt = Date.now(); }
      else if (this.hiddenAt) { const away = Date.now() - this.hiddenAt; this.hiddenAt = 0; this.away(away); }
    });
  }

  playerName(): string {
    return settings.name.trim() || t('menu.defaultName');
  }

  /** New solo game in a slot. */
  newGame(slot: number, opts: NewGameOpts, name: string) {
    const ses = LocalSession.create(opts, name, this.playerName());
    this.begin(ses, slot);
    this.save();
  }

  /** New solo game in a slot from a prepared state (a remix of a shared data center). */
  startState(slot: number, state: SimState, name: string) {
    this.begin(LocalSession.fromState(state, name, this.playerName()), slot);
    this.save();
  }

  /** Continues the game stored in a slot. False when the slot is empty or unreadable. */
  load(slot: number): boolean {
    const save = readSlot(slot);
    if (!save) return false;
    this.begin(new LocalSession(save, this.playerName()), slot);
    this.away(Date.now() - save.meta.updated);
    return true;
  }

  /**
   * Solo only: pays the small offline income for a break and shows the bill. Saved at once, so reloading the page
   * does not pay the same break twice.
   */
  private away(ms: number) {
    const ses = this.game.session;
    if (!(ses instanceof LocalSession) || this.slot < 0) return;
    const r = offlineReport(ses.state, ms);
    if (!r) return;
    applyOffline(ses.state, r);
    ses.rev++;
    this.save();
    this.game.ui.openOffline(r);
  }

  /** Starts a game from a save that is not in a slot yet (import). */
  loadSave(save: SaveGame): boolean {
    const slot = slotForCopy(save.meta.gid);
    if (slot < 0) return false;
    writeSlot(slot, save);
    return this.load(slot);
  }

  /** The own game while the player is out on a call: it waits, nothing happens there meanwhile. */
  private home: { ses: LocalSession; slot: number; gym: boolean } | null = null;
  /** The own game a call came from, or null for a call from the title menu. */
  onRing(): SimState | null { return this.home?.ses.state ?? null; }
  /** Drives to a customer: a game of its own that is never saved. With `ring` the own data center waits for the return. */
  startCall(call: NonNullable<NewGameOpts['call']>, ring = false) {
    const own = this.game.session, home = ring && own instanceof LocalSession ? { ses: own, slot: this.slot, gym: call === GYM_CALL.id } : null;
    if (home) this.save();
    this.begin(LocalSession.create({ mode: 'endless', call }, t('call.title'), this.playerName()), -1);
    this.home = home;
    this.game.ui.openCall();
  }
  /** Back from a call with its stars (0: given up): into the own data center, or to the menu. */
  endCall(stars: number) {
    const home = this.home;
    if (!home) { if (this.game.session?.code) this.game.net?.leave(); else this.quit(); return; }
    home.ses.status = 'local';
    this.begin(home.ses, home.slot);
    // (The gym belongs to the story, not to the phone.)
    home.ses.send(home.gym ? { c: 'book', a: 'gym', stars } : { c: 'ring', a: 'done', stars });
    this.save();
  }

  startTutorial() {
    this.begin(LocalSession.create({ mode: 'tutorial' }, 'Tutorial', this.playerName()), -1);
  }

  /** Enters a co-op game. Its copy goes into the slot that already holds this game, else into a free one. */
  beginRemote(ses: Session, spawn: boolean) {
    // A service call is over in minutes and keeps no copy.
    const call = !!ses.state.call, slot = call ? -1 : slotForCopy(ses.meta.gid);
    this.home = null;
    this.slot = slot;
    this.sinceSave = 0;
    this.dirty = false;
    if (slot >= 0) { settings.lastSlot = slot; saveSettings(); }
    this.game.start(ses, spawn);
    if (call) return;
    if (slot < 0) this.game.ui.toast(t('net.noCopy'), 'warn');
    else this.save();
  }

  /** Co-op: stores the copy of the game the server sent. */
  storeCopy(save: SaveGame) {
    if (save.state.call) return;
    if (this.slot < 0) this.slot = slotForCopy(save.meta.gid);
    if (this.slot < 0) return;
    writeSlot(this.slot, save);
    this.sinceSave = 0;
    this.dirty = false;
  }

  /** The slot to open a room with when Toki asks for one: the last game played, else any game, else a new career. */
  slotForHosting(): number {
    const last = resumeSlot(settings.lastSlot);
    if (last >= 0) return last;
    const free = firstFreeSlot();
    if (free < 0) return -1;
    const ses = LocalSession.create({ mode: 'career' }, t('menu.dcName', { n: free + 1 }), this.playerName());
    writeSlot(free, ses.snapshot());
    return free;
  }

  private begin(ses: LocalSession, slot: number) {
    this.home = null;
    this.slot = slot;
    this.sinceSave = 0;
    this.dirty = false;
    if (slot >= 0) { settings.lastSlot = slot; saveSettings(); }
    this.game.start(ses);
  }

  /** Writes the running game into its slot. Returns false when nothing was written. */
  save(): boolean {
    const ses = this.game.session;
    this.sinceSave = 0;
    this.dirty = false;
    if (!ses || ses.state.mode === 'tutorial' || ses.state.call) return false;
    if (this.slot < 0) this.slot = slotForCopy(ses.meta.gid);
    if (this.slot < 0) return false;
    const ok = writeSlot(this.slot, ses.snapshot());
    if (!ok) this.game.ui.toast(t('menu.saveFailed'), 'bad');
    return ok;
  }

  /** Back to the main menu. */
  quit() {
    this.save();
    this.home = null;
    this.game.stop();
    this.slot = -1;
    this.game.ui.openMainMenu();
  }

  hasFreeSlot = () => firstFreeSlot() >= 0;
}
