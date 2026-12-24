// The story of the career: short scenes with a handful of people, one at the start of every stage and a few for special
// moments. Five of them end with a choice; what was chosen comes back later and decides which of three endings it gets.
// The texts live in the client (tale.<scene>.<line>); here stands who speaks, when, and what a choice does.
import { LAST_STAGE } from './career';
import type { SimState, StaffRole, TaleState } from './types';

export type Who = 'ruth' | 'toni' | 'kim' | 'vale' | 'kolb' | 'mara' | 'luca' | 'nina' | 'jonas' | 'flora' | 'noa' | '';
/** The face: neutral, smiling, laughing, worried, angry. */
export type Mood = 'n' | 's' | 'l' | 'w' | 'a';
/** What was decided: Kim taken on, Valeria helped, the paper told, the list sold, Valeria hired; in the second book the
 *  town told loudly, the house bought alone or together, and Kolb asked along for soup. */
export type TaleFlag = 'kim' | 'help' | 'pub' | 'sold' | 'vale' | 'loud' | 'own' | 'share' | 'mercy';
type Cond = Partial<Record<TaleFlag, 0 | 1>>;
export interface TaleLine { who: Who; mood: Mood; k: string; /** Only said if these were decided this way. */ if?: Cond }
export interface TaleEffect { rep?: number; /** Money in hours of income, and at least this much. */ hours?: number; min?: number; mod?: ['res' | 'pay', number, number]; flag?: TaleFlag;
  /** The team: what somebody specialises in, a raise, moods (of some, of all), and what it costs in CHF. */
  perk?: [StaffRole, 1 | 2]; raise?: StaffRole; mood?: Partial<Record<StaffRole, number>>; all?: number; cost?: number }
export interface TaleOption { k: string; fx: TaleEffect; then: TaleLine[] }
export interface TaleScene { id: string; lines: TaleLine[]; choice?: [TaleOption, TaleOption]; after?: TaleLine[]; /** Toni leaves an offer. */ offer?: string }

const L = (who: Who, mood: Mood, k: string, c?: Cond): TaleLine => ({ who, mood, k, ...(c ? { if: c } : {}) });
const DAY = 1440;
/** The old price of the house from the second book: alone, or everybody together. */
export const HOUSE_PRICE = 84_000, HOUSE_SHARE = 30_000;
export const TALES: TaleScene[] = [
  { id: 'st1', lines: [L('ruth', 'n', '1'), L('ruth', 's', '2'), L('ruth', 'n', '3'), L('ruth', 's', '4')] },
  { id: 'st2', lines: [L('toni', 'l', '1'), L('toni', 's', '2'), L('ruth', 's', '3')] },
  { id: 'st3', lines: [L('ruth', 'n', '1'), L('ruth', 'w', '2'), L('ruth', 's', '3')] },
  { id: 'st4', lines: [L('vale', 'n', '1'), L('vale', 's', '2'), L('vale', 'n', '3'), L('ruth', 'a', '4')] },
  { id: 'st5', lines: [L('kim', 'l', '1'), L('kim', 's', '2')], choice: [
    { k: 'a', fx: { flag: 'kim', mod: ['res', 1.1, 2 * DAY] }, then: [L('kim', 'l', 'a1'), L('ruth', 's', 'a2')] },
    { k: 'b', fx: {}, then: [L('kim', 'w', 'b1')] }] },
  { id: 'st6', lines: [L('toni', 's', '1'), L('toni', 'w', '2'), L('kim', 'n', '3k', { kim: 1 }), L('ruth', 'n', '3r', { kim: 0 }), L('toni', 's', '4')], offer: 'Flitz Express' },
  { id: 'st7', lines: [L('ruth', 'n', '1'), L('ruth', 'w', '2'), L('kim', 's', '3', { kim: 1 }), L('ruth', 'n', '4')] },
  { id: 'st8', lines: [L('vale', 'w', '1'), L('vale', 'n', '2')], choice: [
    { k: 'a', fx: { flag: 'help', rep: 3 }, then: [L('vale', 'n', 'a1')] },
    { k: 'b', fx: { hours: 3, min: 1500 }, then: [L('vale', 'a', 'b1')] }], after: [L('ruth', 'n', '3')] },
  { id: 'st9', lines: [L('kim', 'w', '1k', { kim: 1 }), L('ruth', 'w', '1r', { kim: 0 }), L('toni', 'w', '2'), L('ruth', 'a', '3')] },
  { id: 'st10', lines: [L('kim', 'n', '1k', { kim: 1 }), L('kim', 'w', '1r', { kim: 0 }), L('ruth', 'a', '2')], choice: [
    { k: 'a', fx: { flag: 'pub', rep: 4 }, then: [L('ruth', 'w', 'a1')] },
    { k: 'b', fx: {}, then: [L('ruth', 's', 'b1')] }] },
  { id: 'st11', lines: [L('vale', 'a', '1p', { pub: 1 }), L('vale', 'w', '1q', { pub: 0 }), L('ruth', 'w', '2'), L('vale', 'n', '3'), L('ruth', 's', '4'), L('kim', 'l', '5', { kim: 1 })] },
  { id: 'st12', lines: [L('toni', 'l', '1'), L('toni', 'n', '2'), L('ruth', 'n', '3')], offer: 'Flitz Logistik' },
  { id: 'st13', lines: [L('kolb', 's', '1'), L('kolb', 'n', '2')], choice: [
    { k: 'a', fx: { rep: 3 }, then: [L('kolb', 'a', 'a1'), L('ruth', 'l', 'a2')] },
    { k: 'b', fx: { flag: 'sold', hours: 8, min: 20000, rep: -6 }, then: [L('kolb', 's', 'b1'), L('ruth', 'w', 'b2')] }] },
  { id: 'st14', lines: [L('ruth', 'n', '1'), L('ruth', 's', '2'), L('toni', 'w', '3'), L('ruth', 'a', '4')] },
  { id: 'st15', lines: [L('vale', 'n', '1'), L('vale', 's', '2')], choice: [
    { k: 'a', fx: { flag: 'vale', mod: ['pay', 1.05, 3 * DAY] }, then: [L('vale', 's', 'a1'), L('kim', 'l', 'a2', { kim: 1 })] },
    { k: 'b', fx: { rep: 1 }, then: [L('vale', 'n', 'b1')] }] },
  { id: 'st16', lines: [L('toni', 'n', '1'), L('vale', 'n', '2v', { vale: 1 }), L('kim', 'n', '2k', { vale: 0, kim: 1 }), L('ruth', 's', '3')], offer: 'Flitz International' },
  { id: 'warm', lines: [L('ruth', 's', '1'), L('toni', 'l', '2'), L('vale', 's', '3', { vale: 1 }), L('kim', 'l', '4', { kim: 1 }), L('ruth', 's', '5')] },
  { id: 'good', lines: [L('ruth', 's', '1'), L('toni', 'l', '2'), L('ruth', 'n', '3'), L('ruth', 's', '4')] },
  { id: 'cold', lines: [L('kolb', 's', '1'), L('toni', 'n', '2'), L('', 'n', '3')] },
  // Moments of their own.
  { id: 'back', lines: [L('ruth', 's', '1'), L('toni', 's', '2'), L('vale', 'n', '3')] },
  { id: 'lost', lines: [L('ruth', 'n', '1'), L('ruth', 's', '2')] },
  { id: 'broke', lines: [L('ruth', 'n', '1'), L('ruth', 's', '2')] },
  { id: 'moon', lines: [L('ruth', 'l', '1'), L('toni', 's', '2'), L('ruth', 's', '3')] },
  { id: 'mars', lines: [L('toni', 'l', '1'), L('ruth', 's', '2')] },
  // The second book, after the ending (see book.ts).
  { id: 'b1', lines: [L('ruth', 'n', '1', { sold: 0 }), L('ruth', 'w', '1s', { sold: 1 }), L('ruth', 's', '2'), L('toni', 'l', '3'), L('ruth', 'n', '4')] },
  { id: 'b2', lines: [L('', 'n', '1'), L('toni', 'w', '2'), L('flora', 'n', '3'), L('flora', 'n', '4')], choice: [
    { k: 'a', fx: { flag: 'loud', rep: 2 }, then: [L('kolb', 'a', 'a1')] },
    { k: 'b', fx: {}, then: [L('flora', 'n', 'b1')] }] },
  { id: 'b3', lines: [L('ruth', 'n', '1'), L('kim', 'l', '2k', { kim: 1 }), L('toni', 'l', '2t', { kim: 0 }), L('vale', 'n', '3', { vale: 1 }), L('flora', 'n', '4')] },
  { id: 'b4', lines: [L('flora', 'w', '1'), L('kolb', 's', '2'), L('ruth', 'a', '3')] },
  { id: 'b5', lines: [L('', 'n', '1'), L('toni', 'l', '2'), L('flora', 'n', '3')], choice: [
    { k: 'a', fx: { flag: 'own', cost: HOUSE_PRICE }, then: [L('flora', 'n', 'a1')] },
    { k: 'b', fx: { flag: 'share', cost: HOUSE_SHARE, rep: 3, all: 6 }, then: [L('toni', 's', 'b1')] }], after: [L('flora', 'l', '4')] },
  { id: 'b6', lines: [L('', 'n', '1'), L('kolb', 'n', '2'), L('kolb', 'w', '3')], choice: [
    { k: 'a', fx: { flag: 'mercy' }, then: [L('kolb', 'n', 'a1'), L('kolb', 'w', 'a2')] },
    { k: 'b', fx: {}, then: [L('kolb', 'n', 'b1')] }] },
  { id: 'b7', lines: [L('noa', 'w', '1'), L('noa', 's', '2'), L('ruth', 's', '3')], choice: [
    { k: 'a', fx: {}, then: [L('noa', 'l', 'a1')] },
    { k: 'b', fx: {}, then: [L('noa', 'n', 'b1')] }], after: [L('kolb', 'n', '4', { mercy: 1 }), L('ruth', 's', '5')] },
];
export const TALE_BY_ID: Record<string, TaleScene> = Object.fromEntries(TALES.map((x) => [x.id, x]));
export const ENDINGS = ['warm', 'good', 'cold'] as const;

export const newTale = (first = 'st1'): TaleState => ({ wait: [first], done: [], f: {} });
/** Is this said? A thing never decided counts as no. */
export const said = (x: TaleLine, f: TaleState['f']) => Object.entries(x.if ?? {}).every(([k, v]) => (f[k] ? 1 : 0) === v);
/** The lines of a scene as they are said with these decisions; with an option also what follows it. */
export function linesOf(sc: TaleScene, f: TaleState['f'], opt?: number): TaleLine[] {
  const o = opt === 0 || opt === 1 ? sc.choice?.[opt] : undefined;
  return [...sc.lines, ...(o ? o.then : []), ...(sc.after && (o || !sc.choice) ? sc.after : [])].filter((x) => said(x, f));
}
/** How much heart went into it, 0 to 5, and the ending that belongs to it. */
export const heart = (f: TaleState['f']) => (f.kim ? 1 : 0) + (f.help ? 1 : 0) + (f.pub ? 0 : 1) + (f.sold ? 0 : 1) + (f.vale ? 1 : 0);
export const endingOf = (f: TaleState['f']): (typeof ENDINGS)[number] => { const h = heart(f); return h >= 4 ? 'warm' : h >= 2 ? 'good' : 'cold'; };
/** The scene at the start of a stage; after the last one the ending. */
export const stageScene = (stage: number, f: TaleState['f']) => (stage > LAST_STAGE ? endingOf(f) : 'st' + stage);
export const taleMoney = (s: SimState, fx: TaleEffect) => (fx.hours ? Math.round(Math.max(fx.min ?? 0, s.rate * fx.hours) / 100) * 100 : 0);
