// Starts, loads, saves and ends games. Sits between the menus and the Game.
import type { NewGameOpts, SaveGame } from '@dcs/shared';
import type { Game } from './game';
import { t } from './i18n';
import { LocalSession } from './session';
import { saveSettings, settings } from './settings';
import { firstFreeSlot, readSlot, slotForCopy, writeSlot } from './storage';

const AUTOSAVE_SECONDS = 60;

export class App {
  /** Slot the running game saves into, or -1 (tutorial, or no free slot for a co-op copy). */
  slot = -1;
  private sinceSave = 0;
  private dirty = false;

  constructor(public game: Game) {
    game.app = this;
    game.onFrame.push((dt) => {
      this.sinceSave += dt;
      // Important events save soon; otherwise once a minute.
      if (this.sinceSave >= AUTOSAVE_SECONDS || (this.dirty && this.sinceSave >= 2)) this.save();
    });
    game.onSimEvent.push((ev) => { if (ev.e === 'save') this.dirty = true; });
    addEventListener('pagehide', () => this.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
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

  /** Continues the game stored in a slot. False when the slot is empty or unreadable. */
  load(slot: number): boolean {
    const save = readSlot(slot);
    if (!save) return false;
    this.begin(new LocalSession(save, this.playerName()), slot);
    return true;
  }

  /** Starts a game from a save that is not in a slot yet (import). */
  loadSave(save: SaveGame): boolean {
    const slot = slotForCopy(save.meta.gid);
    if (slot < 0) return false;
    writeSlot(slot, save);
    return this.load(slot);
  }

  startTutorial() {
    this.begin(LocalSession.create({ mode: 'tutorial' }, 'Tutorial', this.playerName()), -1);
  }

  private begin(ses: LocalSession, slot: number) {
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
    if (!ses || ses.state.mode === 'tutorial') return false;
    if (this.slot < 0) this.slot = slotForCopy(ses.meta.gid);
    if (this.slot < 0) return false;
    const ok = writeSlot(this.slot, ses.snapshot());
    if (!ok) this.game.ui.toast(t('menu.saveFailed'), 'bad');
    return ok;
  }

  /** Back to the main menu. */
  quit() {
    this.save();
    this.game.stop();
    this.slot = -1;
    this.game.ui.openMainMenu();
  }

  hasFreeSlot = () => firstFreeSlot() >= 0;
}
