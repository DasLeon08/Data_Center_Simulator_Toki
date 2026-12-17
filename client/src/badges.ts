// Badges: achievements of the game itself, kept on this device across all games (Toki allows 30 achievements of
// its own, and the game has them all). They are earned in normal games and scenarios, not in the sandbox or tutorial.
import { MEGAS, partOf, specs, type SimState } from '@dcs/shared';
import { audio } from './audio';
import { btn, h } from './dom';
import { t } from './i18n';
import type { UI } from './ui/ui';

export const BADGES: { id: string; icon: string }[] = [
  { id: 'time-lapse', icon: '⏩' }, { id: 'decider', icon: '🗳️' }, { id: 'gold', icon: '🥇' }, { id: 'dc-year', icon: '🏆' },
  { id: 'mega', icon: '🏗️' }, { id: 'mega-all', icon: '🌐' }, { id: 'overtake', icon: '🏁' }, { id: 'takeover', icon: '🤝' },
  { id: 'five-stars', icon: '⭐' }, { id: 'arm', icon: '🍃' }, { id: 'petabyte', icon: '💽' }, { id: 'bank', icon: '🏦' },
  { id: 'weather', icon: '🌦️' }, { id: 'xmas', icon: '🎄' }, { id: 'scenarios', icon: '🎯' },
];
const KEY = 'dcs.badges';

export function badgesEarned(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; }
}

/** Earns a badge once, with a message and a sound. */
export function earn(ui: UI, id: string, s?: SimState | null) {
  if (s && (s.sandbox || s.mode === 'tutorial')) return;
  const have = badgesEarned();
  if (have[id] || !BADGES.some((b) => b.id === id)) return;
  have[id] = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(have)); } catch { /* storage full or blocked: the badge is just not kept */ }
  const b = BADGES.find((x) => x.id === id)!;
  ui.toast(b.icon + ' ' + t('bd.earned', { n: t('bd.' + id) }), 'good');
  audio.play('good', 0.7);
}

/** Badges that follow from the state of the running game (checked every few seconds). */
export function checkBadges(ui: UI, s: SimState, speed: number) {
  if (s.sandbox || s.mode === 'tutorial') return;
  if (speed >= 3) earn(ui, 'time-lapse', s);
  const racked = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && v.pw === 'on');
  if (racked.some((v) => partOf(v.mb, 'mb')?.socket === 'ARM1')) earn(ui, 'arm', s);
  if (racked.some((v) => v.raid && specs(v).tb >= 1000)) earn(ui, 'petabyte', s);
  if (Object.values(s.contracts).some((c) => c.up && c.req.svc === 'bank')) earn(ui, 'bank', s);
  if ((s.reviews ?? []).some((r) => r.svc === 'weather' && r.stars > 1)) earn(ui, 'weather', s);
  if ((s.revN ?? 0) >= 20 && s.revSum / s.revN >= 4.8) earn(ui, 'five-stars', s);
  if (s.events.some((e) => e.k === 'xmas' && e.earned > 0)) earn(ui, 'xmas', s);
  if (MEGAS.every((m) => (s.mega?.[m.id]?.stage ?? 0) >= 3)) earn(ui, 'mega-all', s);
}

/** All badges: earned ones in colour, the others dimmed with what to do. */
export function openBadges(ui: UI, back: () => void) {
  ui.show({
    id: 'badges', title: t('bd.title'), icon: 'badge', back, cls: 'menu',
    render: (body) => {
      const have = badgesEarned(), n = BADGES.filter((b) => have[b.id]).length;
      body.appendChild(h('p', { class: 'dim' }, t('bd.intro', { n, m: BADGES.length })));
      body.appendChild(h('div', { class: 'badges' }, BADGES.map((b) => h('div', { class: 'badge-card' + (have[b.id] ? ' on' : ''), 'data-id': 'bd-' + b.id },
        h('span', { class: 'bd-icon' }, b.icon), h('div', null, h('b', null, t('bd.' + b.id)), h('div', { class: 'small dim' }, t('bdd.' + b.id)))))));
      body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' })));
    },
  });
}
