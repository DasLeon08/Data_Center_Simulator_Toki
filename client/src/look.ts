// The own figure's look: what one chose (kept with the settings, which Toki syncs between one's devices) and which
// pieces the badges earned so far unlock. Only looks; the game state just carries the choice to the others.
import { LOOK_DEFAULT, LOOK_HEADS, LOOK_JACKETS, LOOK_WEAR, validLook, type Look } from '@dcs/shared';

/** What unlocks a piece: a number of badges, or one badge. Pieces without a rule are free. */
export interface Unlock { n?: number; badge?: string }
export const JACKET_UNLOCK: (Unlock | null)[] = [null, null, null, null, { n: 5 }, { n: 10 }, { n: 20 }, { n: 30 }, { n: 45 }, { n: 60 }];
export const HEAD_UNLOCK: Record<string, Unlock | null> = { helmet: null, helmetW: null, hair: null, cap: { n: 5 }, beanie: { n: 15 }, headset: { badge: 'streams' }, party: { n: 25 }, crown: { badge: 'gold' } };
export const WEAR_UNLOCK: Record<string, Unlock | null> = { vest: null, plain: null, tie: { n: 10 }, coat: { badge: 'researchprize' } };

/** True when the badges earned unlock this piece. */
export const open = (u: Unlock | null | undefined, earned: Record<string, unknown>) => !u || (u.n !== undefined ? Object.keys(earned).length >= u.n : !!earned[u.badge ?? '']);

/** The look to wear: the one chosen, with any piece that is not (or no longer) unlocked replaced by the default. */
export function wearable(chosen: unknown, earned: Record<string, unknown>): Look {
  const l = validLook(chosen) ? chosen : LOOK_DEFAULT;
  return {
    jacket: l.jacket < 0 || open(JACKET_UNLOCK[l.jacket], earned) ? l.jacket : LOOK_DEFAULT.jacket,
    head: open(HEAD_UNLOCK[l.head], earned) ? l.head : LOOK_DEFAULT.head,
    wear: open(WEAR_UNLOCK[l.wear], earned) ? l.wear : LOOK_DEFAULT.wear,
  };
}

/** Every piece of each kind, for the chooser. */
export const PIECES = { jacket: Array.from({ length: LOOK_JACKETS }, (_, i) => i), head: [...LOOK_HEADS], wear: [...LOOK_WEAR] };
