// The pace of the game: things that ask for the player's attention keep a distance. Scenes, decision cards and notes
// about something new wait until the last one has been gone for a while, and none of them comes in the middle of
// something serious. What cannot wait (a warning, the telephone, the result of a night) comes at once, and the others
// keep their distance from it as well.

import type { SimState } from '@dcs/shared';

/** Is something going on that needs both hands? What is taken care of or simply lasts (a heat wave, an attack the
 *  protection swallows, a cut fibre with a second line) holds nothing up: it can go on for hours. */
export function handsFull(s: SimState): boolean {
  return Object.values(s.incidents).some((i) => {
    if (i.ph !== 1) return false;
    switch (i.k) {
      case 'outage': case 'ransom': case 'thief': return true;
      case 'cooling': return s.rooms[i.target]?.coolBad === 2;
      case 'ddos': return !i.scrub && !s.infra.ddosSub;
      case 'fiber': return !s.infra.fiber2;
      default: return false;
    }
  });
}

/** Seconds of quiet after anything that asked for attention, between two scenes of the career, and before one of the team. */
export const QUIET = 45, SCENE_GAP = 90, CREW_GAP = 240;
/** Windows that open by themselves. While one is open, and for a while after it, nothing else comes. */
export const SELF_OPENED = new Set(['tale', 'award', 'space-end', 'storm-end', 'takeover', 'offline', 'today-end', 'scenario-end', 'puzzle-end', 'feast']);

export class Pace {
  private at = -1e9;
  private scene = -1e9;
  /** Something asked for attention just now. */
  touch(now: number) { this.at = Math.max(this.at, now); }
  /** A scene begins. */
  sceneAt(now: number) { this.scene = now; this.touch(now); }
  /** Has it been quiet long enough for the next thing? */
  free(now: number) { return now - this.at >= QUIET; }
  /** `asked`: the scene answers something the player has just done (somebody hired introduces themselves). */
  freeForScene(now: number, crew: boolean, asked = false) { return (asked || this.free(now)) && now - this.scene >= (crew ? CREW_GAP : SCENE_GAP); }
  /** Another game: it starts fresh. */
  reset() { this.at = this.scene = -1e9; }
}
