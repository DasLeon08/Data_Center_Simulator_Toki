// Badges: achievements of the game itself, kept on this device across all games (Toki allows 30 achievements of
// its own, and the game has them all). They are earned in normal games and scenarios, not in the sandbox or tutorial.
import { houseOf, paperOn, townOf, FEASTS, roomHearts, CREW_MAX, CREW_SCENES, COLONY_MAX, PLANETS, outposts, spaceStars, PORTS, SHIP, atSea, shipServers, wishOf, C, MEGAS, MOON, MOON_STEPS, ownMoney, RACK, ROOM, servedTb, SITE_IDS, STAFF, STORIES, UPLINK_LEVELS, partOf, rackDef, siteKind, siteOf, specs, unitsOf, type SimState, type SiteId } from '@dcs/shared';
import { nightOf } from './pix/city';
import { audio } from './audio';
import { btn, h } from './dom';
import { t } from './i18n';
import type { UI } from './ui/ui';

export const BADGES: { id: string; icon: string }[] = [
  { id: 'time-lapse', icon: '⏩' }, { id: 'decider', icon: '🗳️' }, { id: 'gold', icon: '🥇' }, { id: 'dc-year', icon: '🏆' },
  { id: 'mega', icon: '🏗️' }, { id: 'mega-all', icon: '🌐' }, { id: 'overtake', icon: '🏁' }, { id: 'takeover', icon: '🤝' },
  { id: 'five-stars', icon: '⭐' }, { id: 'arm', icon: '🍃' }, { id: 'petabyte', icon: '💽' }, { id: 'bank', icon: '🏦' },
  { id: 'weather', icon: '🌦️' }, { id: 'xmas', icon: '🎄' }, { id: 'scenarios', icon: '🎯' },
  { id: 'hundred', icon: '💯' }, { id: 'gpu-farm', icon: '🖥️' }, { id: 'quantum', icon: '⚛️' }, { id: 'iceland', icon: '🧊' }, { id: 'green100', icon: '🌱' },
  { id: 'rich', icon: '💰' }, { id: 'subs3', icon: '🏢' }, { id: 'reviews100', icon: '📝' }, { id: 'story-all', icon: '📖' }, { id: 'chal10', icon: '🏅' },
  { id: 'streams', icon: '📺' }, { id: 'campus', icon: '🧠' }, { id: 'underwater', icon: '🌊' }, { id: 'moon', icon: '🌕' }, { id: 'moon-night', icon: '🌑' }, { id: 'moon-full', icon: '🚀' }, { id: 'call1', icon: '📞' }, { id: 'calls-all', icon: '🧰' }, { id: 'calls-stars', icon: '🪛' }, { id: 'call5', icon: '🕵️' }, { id: 'watch3', icon: '🌩️' }, { id: 'watch6', icon: '🌪️' }, { id: 'watch9', icon: '🏯' }, { id: 'watch-clean', icon: '☔' }, { id: 'ship', icon: '🚢' }, { id: 'ship-wish', icon: '🧭' }, { id: 'ship-ports', icon: '🛳️' }, { id: 'team1', icon: '👯' }, { id: 'team-fast', icon: '💨' }, { id: 'team-all', icon: '🎽' }, { id: 'team-top', icon: '🫂' }, { id: 'storm', icon: '⛈️' }, { id: 'storm3', icon: '🗼' }, { id: 'storm-own', icon: '💪' }, { id: 'desert', icon: '🏜️' }, { id: 'daily-all', icon: '✅' },
  { id: 'robots5', icon: '🤖' }, { id: 'tender', icon: '📜' }, { id: 'sc-first', icon: '🚩' }, { id: 'million-day', icon: '💸' }, { id: 'rep100', icon: '👑' },
  { id: 'harbour', icon: '⚓' }, { id: 'mountain', icon: '🏔️' }, { id: 'all-sites', icon: '🗺️' }, { id: 'rush-big', icon: '🎢' }, { id: 'sc-ten', icon: '🎖️' },
  { id: 'qpu3', icon: '🧪' }, { id: 'team', icon: '👥' }, { id: 'brand', icon: '🎨' }, { id: 'share', icon: '📸' }, { id: 'visitor', icon: '🧳' }, { id: 'remix', icon: '🔁' },
  { id: 'decider20', icon: '🃏' }, { id: 'chapter50', icon: '📚' }, { id: 'daily-week', icon: '📅' }, { id: 'green-week', icon: '🌿' }, { id: 'ai-1k', icon: '💬' },
  { id: 'big-rack', icon: '🗄️' }, { id: 'sc-fast', icon: '⏱️' }, { id: 'away', icon: '🏖️' }, { id: 'friends', icon: '👫' }, { id: 'stock100', icon: '📦' },
  { id: 'arctic', icon: '🐧' }, { id: 'tropics', icon: '🌴' },
  { id: 'eclipse', icon: '🌒' }, { id: 'easter', icon: '🐣' }, { id: 'snow', icon: '❄️' }, { id: 'tour', icon: '🏫' },
  { id: 'mega6', icon: '🏛️' }, { id: 'stories10', icon: '📗' }, { id: 'tb100', icon: '💾' }, { id: 'mixed6', icon: '🧩' },
  { id: 'marathon', icon: '🏃' }, { id: 'summersale', icon: '🏷️' }, { id: 'openday', icon: '🚪' }, { id: 'stories20', icon: '📘' }, { id: 'db20', icon: '🗃️' }, { id: 'gpu10', icon: '☁️' },
  { id: 'cores1000', icon: '🧮' }, { id: 'sla10', icon: '🛡️' }, { id: 'tidal', icon: '🌙' }, { id: 'observatory', icon: '🔭' },
  { id: 'valentine', icon: '💌' }, { id: 'cartoon', icon: '🎞️' }, { id: 'stories30', icon: '📙' }, { id: 'streams30', icon: '📡' }, { id: 'backup20', icon: '🗄' }, { id: 'teamparty', icon: '🎉' },
  { id: 'pumped', icon: '💧' }, { id: 'station', icon: '🚉' }, { id: 'traffic10g', icon: '🛣️' }, { id: 'done100', icon: '✔️' },
  { id: 'cupfinal', icon: '⚽' }, { id: 'dividend', icon: '💹' }, { id: 'stories40', icon: '📕' }, { id: 'mail30', icon: '📮' }, { id: 'games20', icon: '🎮' }, { id: 'coffee', icon: '☕' },
  { id: 'puzzles', icon: '🔧' }, { id: 'puzzle-stars', icon: '🌟' }, { id: 'puzzle-daily', icon: '🗓️' }, { id: 'puzzle-maker', icon: '✏️' },
  { id: 'radiolink', icon: '📶' }, { id: 'arena', icon: '🏟️' }, { id: 'reviews500', icon: '📣' }, { id: 'chapter100', icon: '🔖' },
  { id: 'regatta', icon: '⛵' }, { id: 'protein', icon: '🧬' }, { id: 'stories45', icon: '📔' }, { id: 'web30', icon: '🕸️' }, { id: 'storage20', icon: '📀' }, { id: 'pizza', icon: '🍕' },
  { id: 'techcenter', icon: '💡' }, { id: 'aipark', icon: '🦾' }, { id: 'ram1tb', icon: '🧷' }, { id: 'disks100', icon: '💿' },
  { id: 'retro', icon: '🕹️' }, { id: 'drone', icon: '🚁' }, { id: 'stories50', icon: '🗂️' }, { id: 'trainee', icon: '🎓' }, { id: 'bank20', icon: '🏛' }, { id: 'gpu25', icon: '🎛️' },
  { id: 'substation', icon: '🔌' }, { id: 'datahub', icon: '🛰️' }, { id: 'racks20', icon: '🧱' }, { id: 'tier5', icon: '💎' },
  { id: 'foehn', icon: '🌬️' }, { id: 'bonus13', icon: '🎁' }, { id: 'stories55', icon: '🧾' }, { id: 'streamshow', icon: '🎥' }, { id: 'mail60', icon: '📬' }, { id: 'web60', icon: '🖧' },
  { id: 'riverwater', icon: '🚰' }, { id: 'expocenter', icon: '🎪' }, { id: 'deco10', icon: '🪴' }, { id: 'flash50', icon: '⚡' },
  { id: 'hospital', icon: '🏥' }, { id: 'biogas', icon: '🐄' }, { id: 'switches10', icon: '🔀' }, { id: 'uplinkmax', icon: '🚄' },
  { id: 'carnival', icon: '🎭' }, { id: 'vrlaunch', icon: '🥽' }, { id: 'stories65', icon: '🦉' }, { id: 'mascot', icon: '🦊' }, { id: 'streams50', icon: '🎬' }, { id: 'db40', icon: '🎙️' },
  { id: 'chipfab', icon: '🏭' }, { id: 'batterypark', icon: '🔋' }, { id: 'sla25', icon: '🏰' }, { id: 'nvme20', icon: '⚙️' },
  { id: 'skiopening', icon: '⛷️' }, { id: 'chessolymp', icon: '♟️' }, { id: 'stories60', icon: '📰' }, { id: 'researchprize', icon: '🔬' }, { id: 'games50', icon: '👾' }, { id: 'backup40', icon: '🧯' },
  { id: 'space1', icon: '🛸' }, { id: 'space3', icon: '🌠' }, { id: 'space-bot', icon: '👽' }, { id: 'space-all', icon: '🌌' }, { id: 'space-stars', icon: '🪐' }, { id: 'mars', icon: '🔴' }, { id: 'mars-town', icon: '🏘️' }, { id: 'mars-city', icon: '🥔' },
  { id: 'tale-warm', icon: '🔑' }, { id: 'tale-good', icon: '🤗' }, { id: 'tale-cold', icon: '🥶' },
  { id: 'furn1', icon: '🛋️' }, { id: 'cosy5', icon: '🕯️' }, { id: 'furn20', icon: '🏮' }, { id: 'arcade', icon: '🎳' }, { id: 'arcade3', icon: '🪩' },
  { id: 'photo1', icon: '📷' }, { id: 'photo-group', icon: '🖼️' }, { id: 'photo-jump', icon: '🦘' },
  { id: 'paper', icon: '🗞️' }, { id: 'au-win', icon: '🔨' }, { id: 'au-bargain', icon: '🤑' }, { id: 'au-kolb', icon: '🎩' }, { id: 'trio1', icon: '🥉' }, { id: 'trio-gold', icon: '🔱' }, { id: 'trio-week', icon: '🏋️' }, { id: 'chron4', icon: '🪶' }, { id: 'chron40', icon: '🖋️' }, { id: 'hot1', icon: '👂' }, { id: 'hot-all', icon: '🗣️' }, { id: 'hot-sharp', icon: '🔎' }, { id: 'grid1', icon: '🧲' }, { id: 'grid-all', icon: '🎚️' }, { id: 'grid-free', icon: '🏞️' }, { id: 'city1', icon: '👋' }, { id: 'city10', icon: '🥐' }, { id: 'city-lit', icon: '🌇' }, { id: 'quiz1', icon: '🔔' }, { id: 'quiz-clean', icon: '🧐' }, { id: 'quiz-60', icon: '🦜' }, { id: 'feast1', icon: '🧦' }, { id: 'feast-all', icon: '🎠' }, { id: 'ghost', icon: '👻' }, { id: 'ghost-friend', icon: '🪃' }, { id: 'remote1', icon: '📟' }, { id: 'remote-all', icon: '⌨️' }, { id: 'remote-rm', icon: '🩹' }, { id: 'knot1', icon: '🪢' }, { id: 'knot-all', icon: '🪡' }, { id: 'knot-stars', icon: '🎀' }, { id: 'rest', icon: '🫖' }, { id: 'brand1', icon: '🪧' }, { id: 'brand-six', icon: '📯' }, { id: 'brand-500', icon: '🚛' }, { id: 'bk-doors', icon: '🐟' }, { id: 'bk-vote', icon: '🙋' }, { id: 'bk-key', icon: '🗝️' }, { id: 'cat1', icon: '🐈' }, { id: 'cat-gifts', icon: '🧶' }, { id: 'cat5', icon: '😻' }, { id: 'find1', icon: '🔍' }, { id: 'find-row', icon: '🏺' }, { id: 'find-all', icon: '🦕' },
  { id: 'crew-top', icon: '👷' }, { id: 'crew-all', icon: '🪑' }, { id: 'crew-happy', icon: '🎂' }, { id: 'crew-tales', icon: '🧵' },
  { id: 'era-y1970', icon: '📼' }, { id: 'era-y1986', icon: '☎️' }, { id: 'era-y1999', icon: '🕰' }, { id: 'era-y2007', icon: '📻' }, { id: 'era-y2040', icon: '🪫' }, { id: 'era-all', icon: '⏳' }, { id: 'trek1', icon: '📨' }, { id: 'trek2', icon: '🐌' }, { id: 'trek3', icon: '🏎️' }, { id: 'gadget1', icon: '🔩' }, { id: 'gadget-all', icon: '🗜️' }, { id: 'cargo1', icon: '⛴️' }, { id: 'cargo10', icon: '🏝️' }, { id: 'night1', icon: '🔦' }, { id: 'night-all', icon: '🦇' }, { id: 'museum5', icon: '🗿' }, { id: 'museum1000', icon: '🎟️' }, { id: 'taster1', icon: '🎒' }, { id: 'taster-app', icon: '🧑‍🎓' }, { id: 'panne-all', icon: '🐿️' }, { id: 'panne-gold', icon: '🚒' }, { id: 'scen-made', icon: '🎲' }, { id: 'scen-beat', icon: '🧗' }, { id: 'own-call', icon: '🪤' }, { id: 'own-beat', icon: '🐆' }, { id: 'call-row3', icon: '📆' }, { id: 'call-row7', icon: '🚐' }, { id: 'gate1', icon: '🚧' }, { id: 'gate-streak', icon: '🧿' }, { id: 'gate-all', icon: '👮' }, { id: 'gate-night', icon: '🌃' }, { id: 'duel-friend', icon: '🆚' }, { id: 'duel-kolb', icon: '🤺' }, { id: 'duel-three', icon: '🥊' },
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
  ui.toast(b.icon + ' ' + t('bd.earned', { n: t('bd.' + id) }), 'good', true, 'badge');
  audio.play('good', 0.7);
}

/** Badges that follow from the state of the running game (checked every few seconds). */
export function checkBadges(ui: UI, s: SimState, speed: number) {
  // The storm watch starts with a whole data center: it has badges of its own.
  if (s.sandbox || s.mode === 'tutorial' || s.watch || s.call) return;
  if (speed >= 3) earn(ui, 'time-lapse', s);
  const racked = Object.values(s.servers).filter((v) => v.loc.t === 'rack' && v.pw === 'on');
  if (racked.some((v) => partOf(v.mb, 'mb')?.socket === 'ARM1')) earn(ui, 'arm', s);
  if (racked.some((v) => v.raid && specs(v).tb >= 1000)) earn(ui, 'petabyte', s);
  if (Object.values(s.contracts).some((c) => c.up && c.req.svc === 'bank')) earn(ui, 'bank', s);
  if ((s.reviews ?? []).some((r) => r.svc === 'weather' && r.stars > 1)) earn(ui, 'weather', s);
  if ((s.museum?.best ?? 0) >= 5) earn(ui, 'museum5', s); if ((s.museum?.guests ?? 0) >= 1000) earn(ui, 'museum1000', s);
  if ((s.revN ?? 0) >= 20 && s.revSum / s.revN >= 4.8) earn(ui, 'five-stars', s);
  if (s.events.some((e) => e.k === 'xmas' && e.earned > 0)) earn(ui, 'xmas', s);
  if (MEGAS.every((m) => (s.mega?.[m.id]?.stage ?? 0) >= 3)) earn(ui, 'mega-all', s);
  if (racked.length >= 100) earn(ui, 'hundred', s);
  if (racked.reduce((a, v) => a + v.gpus.length, 0) >= 64) earn(ui, 'gpu-farm', s);
  if (Object.values(s.qpus ?? {}).some((q) => !!q.job)) earn(ui, 'quantum', s);
  if (racked.some((v) => siteKind(siteOf(s, v.id)) === 'island')) earn(ui, 'iceland', s);
  if ((s.energy?.greenShare ?? 0) >= 100 && Object.values(s.contracts).filter((c) => c.up).length >= 10) earn(ui, 'green100', s);
  if (ownMoney(s) >= 50_000_000) earn(ui, 'rich', s);
  if ((s.subs ?? []).length >= 3) earn(ui, 'subs3', s);
  if ((s.revN ?? 0) >= 100) earn(ui, 'reviews100', s);
  if ((s.revN ?? 0) >= 500) earn(ui, 'reviews500', s);
  if ((s.stats.stories ?? 0) >= STORIES.length) earn(ui, 'story-all', s);
  if ((s.chal ?? []).length >= 10) earn(ui, 'chal10', s);
  const up = Object.values(s.contracts).filter((c) => c.up);
  if (up.filter((c) => c.req.svc === 'stream').length >= 10) earn(ui, 'streams', s);
  const rooms = racked.map((v) => ROOM[(v.loc.t === 'rack' ? rackDef(v.loc.rack)?.room : '') ?? '']);
  if (rooms.some((r) => r?.campus)) earn(ui, 'campus', s);
  if (rooms.some((r) => r?.water)) earn(ui, 'underwater', s);
  if (rooms.some((r) => r?.moon)) earn(ui, 'moon', s);
  if (s.moon.night === 2) earn(ui, 'moon-night', s);
  if (rooms.some((r) => r?.mars)) earn(ui, 'mars', s);
  if (s.mars.lvl >= 4) earn(ui, 'mars-town', s);
  if (s.mars.lvl >= COLONY_MAX) earn(ui, 'mars-city', s);
  if (outposts(s) >= PLANETS.length) earn(ui, 'space-all', s);
  if (spaceStars(s) >= PLANETS.length * 3) earn(ui, 'space-stars', s);
  if (s.moon.step >= MOON_STEPS.length) earn(ui, 'moon-full', s);
  if (racked.some((v) => siteKind(siteOf(s, v.id)) === 'wueste')) earn(ui, 'desert', s);
  if (s.daily?.all) earn(ui, 'daily-all', s);
  if (Object.keys(s.robots ?? {}).length >= 5) earn(ui, 'robots5', s);
  if ((s.stats.tenders ?? 0) >= 1) earn(ui, 'tender', s);
  if (s.ledger.inc >= 1_000_000) earn(ui, 'million-day', s);
  if (s.rep >= 100) earn(ui, 'rep100', s);
  const sites = new Set(racked.map((v) => siteOf(s, v.id)));
  const kinds = new Set([...sites].map((x) => siteKind(x as SiteId)));
  if (kinds.has('hafen')) earn(ui, 'harbour', s);
  if (kinds.has('alpen')) earn(ui, 'mountain', s);
  if (kinds.has('arktis')) earn(ui, 'arctic', s);
  if (kinds.has('tropen')) earn(ui, 'tropics', s);
  // Every kind of site: a second desert or harbour is welcome, but not needed for the world tour.
  // The moon and the ship have badges of their own.
  if (SITE_IDS.every((id) => id === MOON || id === SHIP || id === 'mars' || kinds.has(siteKind(id)))) earn(ui, 'all-sites', s);
  if (s.rooms.schiff?.owned) {
    if (s.ship.trips) earn(ui, 'ship', s);
    if (s.ship.seen.length >= PORTS.length) earn(ui, 'ship-ports', s);
    // Five customers on board of the kind this port looks for.
    const svc = atSea(s) ? '' : wishOf(s, s.ship.port).svc, ids = new Set(shipServers(s).map((v) => v.id));
    if (Object.values(s.contracts).filter((c) => c.up && c.server && ids.has(c.server) && c.req.svc === svc).length >= 5) earn(ui, 'ship-wish', s);
  }
  if (s.events.some((e) => e.earned >= 100_000)) earn(ui, 'rush-big', s);
  for (const [k, id] of [['eclipse', 'eclipse'], ['easter', 'easter'], ['snowstorm', 'snow'], ['marathon', 'marathon'], ['summersale', 'summersale'], ['valentine', 'valentine'], ['cartoon', 'cartoon'], ['cupfinal', 'cupfinal'], ['dividend', 'dividend'], ['regatta', 'regatta'], ['protein', 'protein'], ['retro', 'retro'], ['drone', 'drone'], ['foehn', 'foehn'], ['bonus13', 'bonus13'], ['skiopening', 'skiopening'], ['chessolymp', 'chessolymp'], ['carnival', 'carnival'], ['vrlaunch', 'vrlaunch']] as const) if (s.events.some((e) => e.k === k && e.earned > 0)) earn(ui, id, s);
  if (Object.values(s.mega ?? {}).filter((m) => m.stage >= 3).length >= 6) earn(ui, 'mega6', s);
  if ((s.stats.stories ?? 0) >= 10) earn(ui, 'stories10', s);
  if ((s.stats.stories ?? 0) >= 20) earn(ui, 'stories20', s);
  if ((s.stats.stories ?? 0) >= 30) earn(ui, 'stories30', s);
  if ((s.stats.stories ?? 0) >= 40) earn(ui, 'stories40', s);
  if ((s.stats.stories ?? 0) >= 45) earn(ui, 'stories45', s);
  if ((s.stats.stories ?? 0) >= 50) earn(ui, 'stories50', s);
  if ((s.stats.stories ?? 0) >= 55) earn(ui, 'stories55', s);
  if ((s.stats.stories ?? 0) >= 60) earn(ui, 'stories60', s);
  if (up.filter((c) => c.req.svc === 'game').length >= 50) earn(ui, 'games50', s);
  if (up.filter((c) => c.req.svc === 'backup').length >= 40) earn(ui, 'backup40', s);
  if ((s.stats.stories ?? 0) >= 65) earn(ui, 'stories65', s);
  if (up.filter((c) => c.req.svc === 'stream').length >= 50) earn(ui, 'streams50', s);
  if (up.filter((c) => c.req.svc === 'db').length >= 40) earn(ui, 'db40', s);
  if (up.filter((c) => c.req.svc === 'mail').length >= 60) earn(ui, 'mail60', s);
  if (up.filter((c) => c.req.svc === 'web').length >= 60) earn(ui, 'web60', s);
  if (up.filter((c) => c.req.svc === 'bank').length >= 20) earn(ui, 'bank20', s);
  if (up.filter((c) => c.req.svc === 'gpu').length >= 25) earn(ui, 'gpu25', s);
  if (up.filter((c) => c.req.svc === 'web').length >= 30) earn(ui, 'web30', s);
  if (up.filter((c) => c.req.svc === 'storage').length >= 20) earn(ui, 'storage20', s);
  if (up.filter((c) => c.req.svc === 'mail').length >= 30) earn(ui, 'mail30', s);
  if (up.filter((c) => c.req.svc === 'game').length >= 20) earn(ui, 'games20', s);
  if (up.filter((c) => c.req.svc === 'stream').length >= 30) earn(ui, 'streams30', s);
  if (up.filter((c) => c.req.svc === 'backup').length >= 20) earn(ui, 'backup20', s);
  if (up.filter((c) => c.req.svc === 'db').length >= 20) earn(ui, 'db20', s);
  if (up.filter((c) => c.req.svc === 'gpu').length >= 10) earn(ui, 'gpu10', s);
  if (up.filter((c) => c.sla >= 0.999).length >= 10) earn(ui, 'sla10', s);
  if (racked.reduce((a, v) => a + specs(v).cores, 0) >= 1000) earn(ui, 'cores1000', s);
  if (racked.reduce((a, v) => a + specs(v).ram, 0) >= 1024) earn(ui, 'ram1tb', s);
  if (racked.reduce((a, v) => a + v.disks.length, 0) >= 100) earn(ui, 'disks100', s);
  if (racked.reduce((a, v) => a + v.disks.filter((d) => partOf(d.p, 'disk')?.dtype !== 'hdd').length, 0) >= 50) earn(ui, 'flash50', s);
  if ((s.mega?.tidal?.stage ?? 0) >= 3) earn(ui, 'tidal', s);
  if ((s.mega?.observatory?.stage ?? 0) >= 3) earn(ui, 'observatory', s);
  if ((s.mega?.pumped?.stage ?? 0) >= 3) earn(ui, 'pumped', s);
  if ((s.mega?.radiolink?.stage ?? 0) >= 3) earn(ui, 'radiolink', s);
  if ((s.mega?.arena?.stage ?? 0) >= 3) earn(ui, 'arena', s);
  if ((s.mega?.techcenter?.stage ?? 0) >= 3) earn(ui, 'techcenter', s);
  if ((s.mega?.aipark?.stage ?? 0) >= 3) earn(ui, 'aipark', s);
  if ((s.mega?.substation?.stage ?? 0) >= 3) earn(ui, 'substation', s);
  if ((s.mega?.datahub?.stage ?? 0) >= 3) earn(ui, 'datahub', s);
  if ((s.mega?.riverwater?.stage ?? 0) >= 3) earn(ui, 'riverwater', s);
  if ((s.mega?.expocenter?.stage ?? 0) >= 3) earn(ui, 'expocenter', s);
  if ((s.mega?.hospital?.stage ?? 0) >= 3) earn(ui, 'hospital', s);
  if ((s.mega?.biogas?.stage ?? 0) >= 3) earn(ui, 'biogas', s);
  if ((s.mega?.chipfab?.stage ?? 0) >= 3) earn(ui, 'chipfab', s);
  if ((s.mega?.batterypark?.stage ?? 0) >= 3) earn(ui, 'batterypark', s);
  if (up.filter((c) => c.sla >= 0.999).length >= 25) earn(ui, 'sla25', s);
  if (racked.reduce((a, v) => a + v.disks.filter((d) => partOf(d.p, 'disk')?.dtype === 'nvme').length, 0) >= 20) earn(ui, 'nvme20', s);
  if (Object.values(s.switches).filter((w) => w.up).length >= 10) earn(ui, 'switches10', s);
  if (s.infra.uplink >= UPLINK_LEVELS.length - 1) earn(ui, 'uplinkmax', s);
  if (Object.values(s.company?.deco ?? {}).reduce((a, l) => a + l.length, 0) >= 10) earn(ui, 'deco10', s);
  if (Object.keys(s.racks).length >= 20) earn(ui, 'racks20', s);
  if (up.some((c) => (c.tier ?? 1) >= 5)) earn(ui, 'tier5', s);
  if ((s.mega?.station?.stage ?? 0) >= 3) earn(ui, 'station', s);
  if ((s.infra?.wan ?? 0) >= 10000) earn(ui, 'traffic10g', s);
  if ((s.stats.done ?? 0) >= 100) earn(ui, 'done100', s);
  if (servedTb(s, up) >= 100) earn(ui, 'tb100', s);
  if (new Set(up.map((c) => c.req.svc)).size >= 6) earn(ui, 'mixed6', s);
  // The id stays 'qpu3' so badges already earned are kept; at most two quantum computers can be set up.
  if (Object.keys(s.qpus ?? {}).length >= C.QPU_MAX) earn(ui, 'qpu3', s);
  if (STAFF.every((r) => s.staff?.[r.id])) {
    earn(ui, 'team', s);
    if (STAFF.every((r) => s.crew.m[r.id].lvl >= CREW_MAX)) earn(ui, 'crew-all', s);
    if (STAFF.every((r) => s.crew.m[r.id].mood >= 85)) earn(ui, 'crew-happy', s);
  }
  const furn = Object.values(s.furn);
  if (furn.length) earn(ui, 'furn1', s);
  if ((s.chron?.s.length ?? 0) >= 4) earn(ui, 'chron4', s);
  if ((s.chron?.l.filter((e) => e.t >= 0).length ?? 0) >= 40) earn(ui, 'chron40', s);
  const town = paperOn(s) ? townOf(s) : []; if (town.length >= 15 && town.every((c) => houseOf(s, c) === 'ok') && nightOf(s.time) === 1) earn(ui, 'city-lit', s);
  if (FEASTS.every((x) => furn.some((f) => f.k === x.gift))) earn(ui, 'feast-all', s);
  if (new Set(furn.map((f) => f.k)).size >= 20) earn(ui, 'furn20', s);
  if (furn.length >= 8 && [...new Set(furn.map((f) => f.room))].some((r) => roomHearts(s, r) >= 5)) earn(ui, 'cosy5', s);
  if (STAFF.some((r) => s.staff?.[r.id] && s.crew.m[r.id].lvl >= CREW_MAX)) earn(ui, 'crew-top', s);
  if (s.crew.tale.done.length >= CREW_SCENES.length) earn(ui, 'crew-tales', s);
  if ((s.company?.name ?? '').trim()) earn(ui, 'brand', s);
  if ((s.stats.decided ?? 0) >= 20) earn(ui, 'decider20', s);
  if ((s.stats.chapters ?? 0) >= 50) earn(ui, 'chapter50', s);
  if ((s.stats.chapters ?? 0) >= 100) earn(ui, 'chapter100', s);
  if ((s.stats.dailies ?? 0) >= 7) earn(ui, 'daily-week', s);
  if ((s.stats.greenRun ?? 0) >= 7) earn(ui, 'green-week', s);
  if ((s.ai?.users ?? 0) >= 1000) earn(ui, 'ai-1k', s);
  const units = new Map<string, number>();
  for (const v of Object.values(s.servers)) if (v.loc.t === 'rack') units.set(v.loc.rack, (units.get(v.loc.rack) ?? 0) + unitsOf(v.case));
  if ([...units.values()].some((n) => n >= RACK.units)) earn(ui, 'big-rack', s);
  if (Object.values(s.players).filter((p) => p.on).length >= 2) earn(ui, 'friends', s);
  if (Object.values(s.inv).reduce((a, n) => a + (n > 0 ? n : 0), 0) >= 100) earn(ui, 'stock100', s);
}

/** All badges: earned ones in colour, the others dimmed with what to do. */
/** Which badges the list shows; null until the first look (then: the earned ones, or the open ones while there are none). */
let bdView: 'have' | 'open' | 'all' | null = null;
export function openBadges(ui: UI, back: () => void) {
  ui.show({
    id: 'badges', title: t('bd.title'), icon: 'badge', back, cls: 'menu wide-list',
    render: (body) => {
      const have = badgesEarned(), n = BADGES.filter((b) => have[b.id]).length;
      const view = bdView ?? (n ? 'have' : 'open');
      body.appendChild(h('p', { class: 'dim' }, t('bd.intro', { n, m: BADGES.length })));
      body.appendChild(h('div', { class: 'seg', 'data-id': 'bd-view' }, ([['have', t('bd.viewHave', { n })], ['open', t('bd.viewOpen', { n: BADGES.length - n })], ['all', t('bd.viewAll')]] as const).map(([v, label]) =>
        h('button', { class: view === v ? 'on' : '', 'data-id': 'bd-view-' + v, onclick: () => { bdView = v; openBadges(ui, back); } }, label))));
      // Earned ones first, in the order of the list.
      const order = [...BADGES].filter((b) => view === 'all' || (view === 'have') === !!have[b.id]).sort((a, b) => Number(!!have[b.id]) - Number(!!have[a.id]));
      body.appendChild(h('div', { class: 'badges' }, order.map((b) => h('div', { class: 'badge-card' + (have[b.id] ? ' on' : ''), 'data-id': 'bd-' + b.id },
        h('span', { class: 'bd-icon' }, b.icon), h('div', null, h('b', null, t('bd.' + b.id)), h('div', { class: 'small dim' }, t('bdd.' + b.id)))))));
      body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' })));
    },
  });
}
