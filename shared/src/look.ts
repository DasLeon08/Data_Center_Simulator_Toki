// How a person's figure looks: jacket colour, headwear and clothing. Only looks, no effect on the game. Which pieces
// one may wear depends on the badges earned on one's devices; the game state only checks that the pieces exist.
import type { Look } from './types';

/** Jacket colours (the client paints them); the first four are the colours of the four co-op places. */
export const LOOK_JACKETS = 10;
export const LOOK_HEADS = ['helmet', 'helmetW', 'hair', 'cap', 'beanie', 'headset', 'party', 'crown'] as const;
export const LOOK_WEAR = ['vest', 'plain', 'tie', 'coat'] as const;
/** The look of someone who never chose: the jacket of their co-op place, a yellow hard hat and the safety vest. */
export const LOOK_DEFAULT: Look = { jacket: -1, head: 'helmet', wear: 'vest' };

/** True for a look made of pieces that exist (jacket -1: the colour of one's co-op place). */
export function validLook(l: unknown): l is Look {
  if (!l || typeof l !== 'object') return false;
  const o = l as Record<string, unknown>;
  return Number.isInteger(o.jacket) && (o.jacket as number) >= -1 && (o.jacket as number) < LOOK_JACKETS
    && (LOOK_HEADS as readonly unknown[]).includes(o.head) && (LOOK_WEAR as readonly unknown[]).includes(o.wear);
}
export const sameLook = (a: Look | null | undefined, b: Look | null | undefined) => (a ?? LOOK_DEFAULT).jacket === (b ?? LOOK_DEFAULT).jacket && (a ?? LOOK_DEFAULT).head === (b ?? LOOK_DEFAULT).head && (a ?? LOOK_DEFAULT).wear === (b ?? LOOK_DEFAULT).wear;
