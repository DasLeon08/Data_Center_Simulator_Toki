// The cat, «Gerät 0» in the inventory. Where it is and what it does is a matter of every player's own screen; what counts
// for the game is here: its name and coat, how much it trusts the company, and the little things it brings.
import { C, PARTS } from './catalog';
import { rnd } from './gen';
import { paperOn } from './paper';
import type { SimState } from './types';

export const CAT_COATS = 6;
/** Trust needed for one to five hearts, and what petting, a full bowl and a place of its own add. */
export const CAT_HEARTS = [6, 20, 40, 65, 95] as const, CAT_PET = 3, CAT_PETS = 3, CAT_FED = 3, CAT_HOME = 1;
/** Hearts from which it brings things, points at racks with a fault, and cheers up the office (by so much). */
export const CAT_GIVES = 2, CAT_POINTS = 3, CAT_CHEERS = 4, CAT_MOOD = 4;
/** Where a cat likes to be. */
export const CAT_PLACES = ['cattree', 'catbed', 'catbox'] as const, CAT_THINGS = [...CAT_PLACES, 'bowl', 'yarn'] as const;
export type CatGift = 'mouse' | 'sock' | 'screw' | 'coin' | 'part' | 'cable' | 'leaf' | 'note';
export const CAT_GIFTS: { id: CatGift; w: number; money?: number }[] = [{ id: 'mouse', w: 3 }, { id: 'sock', w: 3 }, { id: 'leaf', w: 2 }, { id: 'note', w: 2 }, { id: 'screw', w: 3, money: 5 }, { id: 'coin', w: 3, money: 20 }, { id: 'cable', w: 2 }, { id: 'part', w: 2 }];
export const CAT_GAP: [number, number] = [1.4 * C.DAY, 2.6 * C.DAY];

export interface CatState { name: string; coat: number; love: number; /** The day it was last petted, and how often. */ day: number; pets: number; fed: number; next: number; gifts: number; all: number }
export const newCat = (seed = 0): CatState => ({ name: '', coat: Math.abs(Math.floor(seed)) % 3, love: 0, day: -1, pets: 0, fed: -1, next: 0, gifts: 0, all: 0 });
export const catHearts = (love: number) => CAT_HEARTS.filter((n) => love >= n).length;
export const catsOn = paperOn;
export const catName = (v: unknown) => (typeof v === 'string' ? v.replace(/[<>&"'\\\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) : '');
const love = (s: SimState, n: number) => { s.cat.love = Math.min(100, s.cat.love + n); };
const dayOf = (s: SimState) => Math.floor(s.time / C.DAY);

/** Somebody strokes it: it counts a few times a day, and always feels good. Returns how often today. */
export function petCat(s: SimState): number {
  const c = s.cat, d = dayOf(s); if (c.day !== d) { c.day = d; c.pets = 0; }
  c.all++; if (++c.pets <= CAT_PETS) love(s, CAT_PET); return c.pets;
}
/** A full bowl counts once a day. */
export function feedCat(s: SimState): boolean { const d = dayOf(s); if (s.cat.fed === d) return false; s.cat.fed = d; love(s, CAT_FED); return true; }
/** At midnight: a place of its own makes it feel at home. */
export function catNight(s: SimState) { if (!catsOn(s)) return; const own = new Set(Object.values(s.furn).map((f) => f.k)); love(s, CAT_THINGS.filter((k) => own.has(k)).length ? CAT_HOME : 0); }
/** Now and then it brings something, once it trusts somebody. */
export function catGift(s: SimState): { id: CatGift; part?: string } | null {
  const c = s.cat; if (!catsOn(s) || catHearts(c.love) < CAT_GIVES) return null;
  if (!c.next) { c.next = Math.round(s.time + CAT_GAP[0] * (0.4 + rnd(s) * 0.4)); return null; }
  if (s.time < c.next) return null;
  // Not in the middle of the night, when nobody would see it.
  const h = (s.time % C.DAY) / 60; if (h < 8 || h > 19) { c.next = s.time + 60; return null; }
  c.next = Math.round(s.time + CAT_GAP[0] + rnd(s) * (CAT_GAP[1] - CAT_GAP[0])); c.gifts++;
  let r = rnd(s) * CAT_GIFTS.reduce((a, g) => a + g.w, 0); const g = CAT_GIFTS.find((x) => (r -= x.w) < 0) ?? CAT_GIFTS[0];
  if (g.money) s.money += g.money;
  if (g.id !== 'part') return { id: g.id };
  const small = Object.values(PARTS).filter((p) => p.price <= 150 && !p.research && (p.kind === 'disk' || p.kind === 'ram' || p.kind === 'fan')), p = small[Math.floor(rnd(s) * small.length)]; s.inv[p.id] = (s.inv[p.id] ?? 0) + 1; return { id: 'part', part: p.id };
}
/** Racks with a fault, or one that has just been announced: that is where a clever cat sits. */
export function catPoints(s: SimState): string | null {
  if (catHearts(s.cat.love) < CAT_POINTS) return null;
  for (const i of Object.values(s.incidents)) if (['disk', 'psu', 'fan', 'gpu'].includes(i.k)) { const l = s.servers[i.target ?? '']?.loc; if (l?.t === 'rack') return l.rack; }
  return null;
}
