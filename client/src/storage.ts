// Save slots in localStorage. Toki syncs localStorage between a player's devices, so there is no account system here.
import { MAX_SAVE_BYTES, SaveError, migrate, type Mode, type SaveGame } from '@dcs/shared';

export const SLOTS = 6;
const key = (i: number) => 'dcs.save.' + i;
const INDEX = 'dcs.saves';

/** What the menu shows about a slot without reading the whole save. */
export interface SlotInfo { slot: number; gid: string; name: string; mode: Mode; stage: number; day: number; money: number; updated: number; played: number; /** Holds a daily challenge. */ today?: boolean; /** Holds a build puzzle. */ puzzle?: boolean; /** A quick game that has ended. */ over?: boolean; /** Holds a storm watch. */ watch?: boolean }

function info(slot: number, save: SaveGame): SlotInfo {
  const s = save.state;
  return { slot, gid: save.meta.gid, name: save.meta.name, mode: s.mode, stage: s.stage, day: Math.floor(s.time / 1440) + 1, money: Math.round(s.money), updated: save.meta.updated, played: save.meta.played, today: s.scenario?.id === 'today', puzzle: !!s.puzzle, watch: !!s.watch,
    over: s.watch?.phase === 'over' || (s.scenario?.id === 'today' && !!s.scenario.done) };
}

let cache: (SlotInfo | null)[] | null = null;

/** The slots as shown in the menu. Empty slots are null. */
export function listSlots(): (SlotInfo | null)[] {
  if (cache) return cache;
  let list: (SlotInfo | null)[] | null = null;
  try {
    const raw = JSON.parse(localStorage.getItem(INDEX) ?? 'null');
    if (Array.isArray(raw) && raw.length === SLOTS) list = raw;
  } catch { /* rebuilt below */ }
  // The index is only a cache: check it against what is really stored.
  if (list) for (let i = 0; i < SLOTS; i++) if (!!list[i] !== (safeGet(key(i)) !== null)) { list = null; break; }
  if (!list) {
    list = [];
    for (let i = 0; i < SLOTS; i++) { const sv = readSlot(i); list.push(sv ? info(i, sv) : null); }
    safeSet(INDEX, JSON.stringify(list));
  }
  cache = list;
  return list;
}

function safeGet(k: string): string | null {
  try { return localStorage.getItem(k); } catch { return null; }
}
function safeSet(k: string, v: string): boolean {
  try { localStorage.setItem(k, v); return true; } catch { return false; }
}

/** Loads and migrates a slot. Null when empty or unreadable. */
export function readSlot(i: number): SaveGame | null {
  const raw = safeGet(key(i));
  if (!raw) return null;
  try { return migrate(JSON.parse(raw)); } catch { return null; }
}

/** Writes a save into a slot. False when the browser refuses (storage full or blocked). */
export function writeSlot(i: number, save: SaveGame): boolean {
  if (i < 0 || i >= SLOTS) return false;
  const ok = safeSet(key(i), JSON.stringify(save));
  if (ok) { const list = listSlots().slice(); list[i] = info(i, save); cache = list; safeSet(INDEX, JSON.stringify(list)); }
  return ok;
}

export function deleteSlot(i: number) {
  try { localStorage.removeItem(key(i)); } catch { /* nothing to delete */ }
  const list = listSlots().slice(); list[i] = null; cache = list; safeSet(INDEX, JSON.stringify(list));
}

export const slotOfGame = (gid: string) => listSlots().findIndex((s) => s?.gid === gid);
export const firstFreeSlot = () => listSlots().findIndex((s) => !s);

/** Slot for the copy of a co-op game: the one that already holds this game, else a free one, else the oldest co-op copy is not touched and -1 is returned. */
export function slotForCopy(gid: string): number {
  const own = slotOfGame(gid);
  return own >= 0 ? own : firstFreeSlot();
}

/** Offers the save as a file download. */
export function exportSave(save: SaveGame) {
  const blob = new Blob([JSON.stringify(save)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'data-center-' + save.meta.name.replace(/[^\w\-]+/g, '_').slice(0, 24) + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Lets the player pick a save file. Rejects with a SaveError code when the file is not a usable save. */
export function importSave(): Promise<SaveGame> {
  return new Promise((resolve, reject) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return reject(new SaveError('not_a_save'));
      if (f.size > MAX_SAVE_BYTES) return reject(new SaveError('broken'));
      try { resolve(migrate(JSON.parse(await f.text()))); } catch (e) { reject(e instanceof SaveError ? e : new SaveError('not_a_save')); }
    };
    inp.click();
  });
}

/** The game to go on with: the last one played, unless it is a quick game that is over; then the latest other one. -1: none. */
export function resumeSlot(last: number): number {
  const slots = listSlots(), at = slots[last];
  if (at && !at.over) return last;
  const open = slots.filter((x): x is SlotInfo => !!x && !x.over).sort((a, b) => b.updated - a.updated);
  return open[0]?.slot ?? (at ? last : slots.findIndex((x) => x));
}
