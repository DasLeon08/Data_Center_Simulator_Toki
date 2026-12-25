// Title screen, save slots, co-op, new game, pause menu and settings.
import { watchPage } from './watch';
import { erasPage } from './era';
import { gadgetPage } from './gadget';
import { gatePage } from './gate';
import { trekPage } from './trek';
import { gridPage } from './grid';
import { hotPage } from './hotline';
import { knotPage } from './knot';
import { newsCount, openNews } from './news';
import { scenTools } from './ownscen';
import { pannePage } from './panne';
import { quizPage } from './quiz';
import { trioPage } from './trio';
import { remotePage } from './remote';
import { callsPage } from './calls';
import { MONEY_GOAL, paperOn, PUZZLES, SCENARIOS, SaveError, puzzleCapital, puzzleMarks, TODAY_DAYS, todayDef, todayKey, todayLeftMs, todayOpts, type NewGameOpts, type PuzzleDef } from '@dcs/shared';
import { scores } from '../scores';
import { audio } from '../audio';
import { btn, fmtDur, fmtGameDur, fmtMoney, fmtNum, fmtWatts, h } from '../dom';
import { puzzleBest, puzzleOpen, puzzleTitle, starRow } from '../puzzlebest';
import { renderPuzzleExtras, setPuzzleStarter } from './workshop';
import { BADGES, badgesEarned, openBadges } from '../badges';
import { toki } from '../toki';
import { openGallery, openShare } from './share';
import { openRetro } from './retro';
import { openLook } from './lookui';
import { openAccess } from './access';
import { openReport } from './report';
import { loadLang, t } from '../i18n';
import { saveSettings, settings, type Zoom } from '../settings';
import { SLOTS, deleteSlot, exportSave, importSave, listSlots, readSlot, resumeSlot, writeSlot, type SlotInfo } from '../storage';
import { icon } from './icons';
import type { UI } from './ui';

export const seg = <T extends string | number>(value: T, opts: [T, string][], set: (v: T) => void) =>
  h('div', { class: 'seg' }, opts.map(([v, label]) => h('button', { class: v === value ? 'on' : '', 'data-v': String(v), onclick: () => set(v) }, label)));

/** Switches to another language as soon as its words are there. */
async function useLang(ui: UI, v: 'de' | 'en') { if (await loadLang(v)) { settings.lang = v; saveSettings(); document.documentElement.lang = v; } else ui.toast(t('set.langFail'), 'bad'); }

/** A big button of the title screen: icon, name and a line about what it does. */
const mbtn = (ic: string, label: string, sub: string, onclick: () => void, id: string, primary = false) =>
  h('button', { class: 'mbtn' + (primary ? ' primary' : ''), 'data-id': id, onclick: (e: Event) => { e.stopPropagation(); onclick(); } }, icon(ic), h('span', { class: 'mt' }, h('b', null, label), h('i', null, sub)));

const slotLine = (sl: SlotInfo) =>
  (sl.mode === 'career' ? t('menu.career') + ' · ' + t('car.stage', { n: Math.min(sl.stage, 16) }) : t('menu.endless')) + ' · ' + t('hud.day', { d: sl.day }) + ' · ' + fmtMoney(sl.money);

export function openMainMenu(ui: UI) {
  const app = ui.game.app;
  let msg = '';
  const back = () => openMainMenu(ui);

  ui.show({
    id: 'menu', title: 'Data Center Simulator', sticky: true, bare: true,
    render: (body) => {
      const slots = listSlots();
      const last = resumeSlot(settings.lastSlot);
      const free = slots.findIndex((x) => !x);
      const start = (mode: 'career' | 'endless') => { if (free < 0) openSlots(ui, t('menu.noFreeSlot')); else openNewGame(ui, free, mode, back); };
      const setLang = (v: 'de' | 'en') => void useLang(ui, v).then(() => ui.renderNow());
      const lang = (v: 'de' | 'en', label: string) => h('button', { class: settings.lang === v ? 'on' : '', 'data-id': 'lang-' + v, onclick: () => setLang(v) }, label);
      body.append(
        h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'Data Center'), h('span', { class: 'l2' }, 'Simulator')),
        h('div', { class: 'tagline' }, t('menu.tagline')));
      const grid = h('div', { class: 'mbtns' });
      if (last >= 0) grid.appendChild(mbtn('play', t('menu.continue'), slots[last]!.name + ' · ' + slotLine(slots[last]!), () => { if (!app.load(last)) { msg = t('menu.loadFailed'); ui.renderNow(); } }, 'continue', true));
      grid.append(
        mbtn('career', t('menu.newCareer'), t('menu.newCareerSub'), () => start('career'), 'career', last < 0),
        mbtn('build', t('menu.newEndless'), t('menu.newEndlessSub'), () => start('endless'), 'endless'),
        mbtn('medal', t('menu.scenarios'), t('menu.scenariosSub'), () => openScenarios(ui), 'scenarios'),
        mbtn('flag', t('menu.quick'), scores.todayBest() != null ? todaySub() + ' · ' + t('sw.title') : t('menu.quickSub'), () => openToday(ui), 'today'),
        mbtn('ping', t('sh.gallery'), t('sh.gallerySub'), () => openGallery(ui, () => openMainMenu(ui)), 'gallery'),
        mbtn('badge', t('bd.title'), t('bd.sub', { n: BADGES.filter((b) => badgesEarned()[b.id]).length, m: BADGES.length }), () => openBadges(ui, () => openMainMenu(ui)), 'badges'),
        mbtn('folder', t('menu.slots'), slots.some((x) => x) ? t('menu.slotsUsed', { n: slots.filter((x) => x).length, m: SLOTS }) : t('menu.slotsSub'), () => openSlots(ui), 'slots'),
        mbtn('team', t('menu.coop'), t('menu.coopSub'), () => openCoop(ui), 'coop'),
        mbtn('book', t('menu.tutorial'), t('menu.tutorialSub'), () => app.startTutorial(), 'tutorial'),
        mbtn('gear', t('menu.settings'), t('menu.settingsSub'), () => openSettings(ui, back), 'settings'));
      body.appendChild(grid);
      if (msg) body.appendChild(h('div', { class: 'foot warn' }, msg));
      const fresh = newsCount(last >= 0 || Object.keys(badgesEarned()).length > 0);
      body.appendChild(h('div', { class: 'foot' }, t('menu.version', { v: __VERSION__ }), h('button', { class: 'nw-link' + (fresh ? ' fresh' : ''), 'data-id': 'news', onclick: () => openNews(ui, back, last >= 0 || Object.keys(badgesEarned()).length > 0) }, t('nw.title'), fresh ? h('b', { 'data-id': 'nw-n' }, String(fresh)) : null), h('span', { class: 'langs' }, lang('de', 'Deutsch'), lang('en', 'English'))));
    },
  });
}

/** The save slots: play, open as a room, back up, import, delete or start anew in a chosen slot. */
function openSlots(ui: UI, note = '') {
  const app = ui.game.app;
  let confirmDelete = -1;
  let msg = note;
  const back = () => openMainMenu(ui);
  const again = () => openSlots(ui);
  ui.show({
    id: 'slots', title: t('menu.slots'), icon: 'folder', sticky: true, back,
    render: (body) => {
      const slots = listSlots();
      if (msg) body.appendChild(h('p', { class: 'warn' }, msg));
      const list = h('div', { class: 'col' });
      for (let i = 0; i < SLOTS; i++) {
        const sl = slots[i];
        const no = h('span', { class: 'no' }, i + 1);
        if (!sl) {
          list.appendChild(h('div', { class: 'slot-card empty' }, no, h('span', { class: 'grow' }, t('menu.empty')),
            btn(t('menu.career'), () => openNewGame(ui, i, 'career', again), { cls: 'small primary', id: 'new-career-' + i }),
            btn(t('menu.endless'), () => openNewGame(ui, i, 'endless', again), { cls: 'small', id: 'new-endless-' + i }),
            btn([icon('up'), t('menu.import')], () => { importSave().then((sv) => { writeSlot(i, sv); msg = ''; ui.renderNow(); }).catch((e) => { msg = t('menu.importFailed.' + (e instanceof SaveError ? e.message : 'not_a_save')); ui.renderNow(); }); }, { cls: 'small ghost', id: 'import-' + i })));
          continue;
        }
        list.appendChild(h('div', { class: 'slot-card' }, no, h('div', { class: 'grow' }, h('b', null, sl.name), h('div', { class: 'small dim' }, slotLine(sl) + ' · ' + fmtDur(sl.played))),
          confirmDelete === i
            ? [h('span', { class: 'warn small' }, t('menu.deleteAsk')), btn(t('ui.no'), () => { confirmDelete = -1; ui.renderNow(); }, { cls: 'small' }), btn(t('ui.yes'), () => { deleteSlot(i); confirmDelete = -1; ui.renderNow(); }, { cls: 'small danger', id: 'delete-yes' })]
            : [btn([icon('play'), t('menu.play')], () => { if (!app.load(i)) { msg = t('menu.loadFailed'); ui.renderNow(); } }, { cls: 'small primary', id: 'play-' + i }),
              btn(icon('down'), () => { const sv = readSlot(i); if (sv) exportSave(sv); }, { cls: 'small ghost', title: t('menu.export'), id: 'export-' + i }),
              btn(icon('trash'), () => { confirmDelete = i; ui.renderNow(); }, { cls: 'small ghost', title: t('menu.delete'), id: 'delete-' + i })]));
      }
      body.appendChild(list);
      body.appendChild(h('p', { class: 'dim small' }, t('menu.saveInfo')));
    },
  });
}

/** Co-op: join a room by its code or open one with a save. */
function openCoop(ui: UI) {
  let joinCode = ui.game.net?.pendingCode ?? '';
  ui.show({
    id: 'coop', title: t('menu.coop'), icon: 'team', sticky: true, back: () => openMainMenu(ui),
    render: (body) => {
      const net = ui.game.net;
      const slots = listSlots();
      if (net && !net.available) body.appendChild(h('p', { class: 'warn small' }, t('menu.noServer')));
      body.appendChild(h('h3', null, t('menu.join')));
      const code = h('input', { type: 'text', class: 'code-input', maxLength: 8, placeholder: 'CODE', value: joinCode, oninput: (e: Event) => { joinCode = (e.target as HTMLInputElement).value.toUpperCase(); } });
      body.appendChild(h('div', { class: 'row' }, h('span', { class: 'grow small dim' }, t('menu.joinHelp')), code,
        btn(t('menu.joinBtn'), () => { const c = code.value.trim().toUpperCase(); if (c) net?.join(c); }, { cls: 'primary', id: 'join', disabled: !net?.available })));
      body.appendChild(h('h3', null, t('menu.hostTitle')));
      const list = h('div', { class: 'col' });
      slots.forEach((sl, i) => {
        if (!sl) return;
        list.appendChild(h('div', { class: 'slot-card' }, h('span', { class: 'no' }, i + 1), h('div', { class: 'grow' }, h('b', null, sl.name), h('div', { class: 'small dim' }, slotLine(sl))),
          btn([icon('team'), t('menu.host')], () => net?.host(i), { cls: 'small good', id: 'host-' + i, disabled: !net?.available })));
      });
      if (!list.firstChild) list.appendChild(h('p', { class: 'dim small' }, t('menu.hostNone')));
      body.appendChild(list);
      body.appendChild(h('p', { class: 'dim small' }, t('menu.hostHelp')));
    },
  });
}

function openNewGame(ui: UI, slot: number, mode: 'career' | 'endless', back: () => void) {
  let name = t('menu.dcName', { n: slot + 1 });
  let diff = 2;
  let capital = 20000;
  let sandbox = false;
  let calm = true;
  ui.show({
    id: 'newgame', title: t(mode === 'career' ? 'menu.newCareer' : 'menu.newEndless'), icon: mode === 'career' ? 'career' : 'build', sticky: true, cls: 'menu', back,
    render: (body) => {
      const inp = h('input', { type: 'text', value: name, maxLength: 24, oninput: (e: Event) => { name = (e.target as HTMLInputElement).value; } });
      body.appendChild(h('div', { class: 'col' },
        h('p', { class: 'dim' }, t(mode === 'career' ? 'menu.careerInfo' : 'menu.endlessInfo')),
        h('div', { class: 'field' }, h('label', null, t('menu.name') + ' · ' + t('menu.slot', { n: slot + 1 })), inp),
        sandbox ? null : h('div', { class: 'field' }, h('label', null, t('menu.diff')), seg(diff, (mode === 'endless' ? [0, 1, 2, 3] : [1, 2, 3]).map((d) => [d, t('menu.diff.' + d)] as [number, string]), (v) => { diff = v; ui.renderNow(); }), h('span', { class: 'small dim' }, t('menu.diffd.' + diff))),
        mode === 'endless' ? h('div', { class: 'field' }, h('label', null, t('menu.kind')), seg(sandbox ? 1 : 0, [[0, t('menu.kindNormal')], [1, t('menu.kindSandbox')]], (v) => { sandbox = v === 1; ui.renderNow(); }), h('span', { class: 'small dim' }, t(sandbox ? 'menu.sandboxd' : 'menu.normald'))) : null,
        mode === 'endless' && !sandbox ? h('div', { class: 'field' }, h('label', null, t('menu.capital')), seg(capital, [[5000, '5’000'], [20000, '20’000'], [100000, '100’000'], [1000000, '1 Mio.']], (v) => { capital = v; ui.renderNow(); })) : null,
        mode === 'endless' && !sandbox ? h('div', { class: 'field' }, h('label', null, t('menu.calm')), seg(calm ? 1 : 0, [[1, t('menu.calmOn')], [0, t('menu.calmOff')]], (v) => { calm = v === 1; ui.renderNow(); }), h('span', { class: 'small dim' }, t(calm ? 'menu.calmd' : 'menu.calmOffd'))) : null,
        h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }), btn([icon('play'), t('menu.start')], () => {
          const opts: NewGameOpts = mode === 'career' ? { mode, diff } : sandbox ? { mode, sandbox: true } : { mode, diff, capital, calm };
          ui.game.app.newGame(slot, opts, name.trim() || t('menu.dcName', { n: slot + 1 }));
          if (!settings.tutorialSeen) ui.game.tutorial?.offer();
        }, { cls: 'good', id: 'start' })),
      ));
    },
  });
}

/** The daily challenge's line in the main menu: today's focus, and the own best when there is one. */
function todaySub(): string {
  const d = todayDef(todayKey(Date.now())), best = scores.todayBest();
  return t('td.sub', { s: focusName(d.focus) }) + (best != null ? ' · ' + t('td.bestShort', { n: fmtNum(best) }) : '');
}
const focusName = (f: string | string[]) => (Array.isArray(f) ? f : [f]).map((x) => t('svc.' + x)).join(' + ');

/** The quick rounds: the daily challenge or the storm watch. Kept while the game runs. */
let quickTab: 'td' | 'call' | 'sw' | 'era' | 'gate' | 'knot' = 'td';
/** Which of the puzzles is shown. */
let dayTab: 'td' | 'trio' = 'td';
let shiftTab: 'gate' | 'grid' | 'hot' | 'as' = 'gate';
let puzzleTab: 'knot' | 'remote' | 'quiz' | 'panne' | 'trek' = 'knot';
/** Opens the quick rounds at a certain tab. */
export function openQuick(ui: UI, tab: typeof quickTab, sub?: string) { quickTab = tab; if (sub) { if (tab === 'td') dayTab = sub as typeof dayTab; else if (tab === 'gate') shiftTab = sub as typeof shiftTab; else if (tab === 'knot') puzzleTab = sub as typeof puzzleTab; } openToday(ui); }
/** The daily challenge: today's task, the own best, when the next one comes, and the start; beside it the storm watch. */
function openToday(ui: UI) {
  const back = () => openMainMenu(ui);
  const date = todayKey(Date.now()), d = todayDef(date), best = scores.todayBest();
  const shown = date.split('-').reverse().join('.');
  ui.show({
    id: 'today', title: t('menu.quick'), icon: 'flag', sticky: true, cls: (quickTab === 'td' && dayTab === 'trio') || quickTab === 'call' || quickTab === 'era' || quickTab === 'gate' || quickTab === 'knot' ? 'menu wide-list' : 'menu', back,
    render: (body) => {
      body.appendChild(h('div', { class: 'row', 'data-id': 'quick-tabs' }, seg(quickTab, [['td', t('tr.group')], ['call', t('call.tab')], ['sw', t('sw.title')], ['era', t('er.tab')], ['gate', t('gz.group')], ['knot', t('kn.group')]], (v) => { quickTab = v; openToday(ui); })));
      if (quickTab === 'era') { erasPage(ui, body, () => openToday(ui)); body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }))); return; }
      if (quickTab === 'gate') { body.appendChild(h('div', { class: 'row', 'data-id': 'shift-tabs', style: 'margin:.2rem 0 .4rem' }, seg(shiftTab, [['gate', t('ga.tab')], ['grid', t('gz.tab')], ['hot', t('ho.tab')], ['as', t('as.tab')]], (v) => { shiftTab = v; openToday(ui); }))); (shiftTab === 'as' ? gadgetPage : shiftTab === 'gate' ? gatePage : shiftTab === 'hot' ? hotPage : gridPage)(ui, body, () => openToday(ui)); body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }))); return; }
      if (quickTab === 'knot') { body.appendChild(h('div', { class: 'row', 'data-id': 'puzzle-tabs', style: 'margin:.2rem 0 .4rem' }, seg(puzzleTab, [['knot', t('kn.tab')], ['remote', t('rw.tab')], ['quiz', t('qz.tab')], ['panne', t('pn.tab')], ['trek', t('dt.tab')]], (v) => { puzzleTab = v; openToday(ui); }))); (puzzleTab === 'knot' ? knotPage : puzzleTab === 'quiz' ? quizPage : puzzleTab === 'panne' ? pannePage : puzzleTab === 'trek' ? trekPage : remotePage)(ui, body, () => openToday(ui)); body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }))); return; }
      if (quickTab === 'call') { callsPage(ui, body, () => openToday(ui)); body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }))); return; }
      if (quickTab === 'sw') {
        const start = watchPage(ui, body, () => openSlots(ui, t('menu.noFreeSlot')));
        body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }), start));
        return;
      }
      body.appendChild(h('div', { class: 'row', 'data-id': 'day-tabs', style: 'margin:.2rem 0 .4rem' }, seg(dayTab, [['td', t('menu.today')], ['trio', t('tr.tab')]], (v) => { dayTab = v; openToday(ui); })));
      if (dayTab === 'trio') { trioPage(ui, body, () => { quickTab = 'td'; dayTab = 'trio'; openToday(ui); }); body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }))); return; }
      body.appendChild(h('h3', null, t('td.title', { d: shown }) + ' · ' + todaySub()));
      body.appendChild(h('p', null, t('td.intro', { n: TODAY_DAYS })));
      body.appendChild(h('div', { class: 'list' },
        h('div', { class: 'item' }, h('span', { class: 'grow' }, t('td.focus')), h('b', null, focusName(d.focus))),
        h('div', { class: 'item' }, h('span', { class: 'grow' }, t('td.capital')), h('b', null, fmtMoney(d.capital))),
        h('div', { class: 'item' }, h('span', { class: 'grow' }, t('td.season')), h('b', null, t('season.' + d.season))),
        h('div', { class: 'item' }, h('span', { class: 'grow' }, t('td.twist')), h('b', { 'data-id': 'td-twist' }, t('td.tw.' + d.twist)))));
      body.appendChild(h('p', { class: 'small dim' }, t('td.rules')));
      body.appendChild(h('p', { 'data-id': 'td-best' }, best != null ? t('td.best', { n: fmtNum(best) }) : t('td.noBest')));
      body.appendChild(h('p', { class: 'small dim' }, t('td.next', { t: fmtDur(todayLeftMs(Date.now()) / 1000) })));
      body.appendChild(h('div', { class: 'row right' },
        btn(t('ui.back'), back, { id: 'back' }),
        btn([icon('play'), t('menu.start')], () => startToday(ui), { cls: 'good', id: 'td-start' })));
    },
  });
}

/** Starts today's challenge: in the slot of an earlier challenge (one try replaces the last), else in a free one. */
export function startToday(ui: UI) {
  const slots = listSlots();
  const old = slots.findIndex((x) => x?.today), free = old >= 0 ? old : slots.findIndex((x) => !x);
  if (free < 0) { openSlots(ui, t('menu.noFreeSlot')); return; }
  const date = todayKey(Date.now());
  ui.game.app.newGame(free, todayOpts(date), t('td.name', { d: date.split('-').reverse().join('.') }));
}

/** Scenarios: a fixed start, one goal, a deadline; the best time of each is kept on this device. */
/** Which scenarios the list shows: kept while the game runs. */
let scView: 'all' | 'open' | 'won' = 'all';
/** Scenarios or build puzzles: both live in this window, so the title menu keeps its size. */
let scTab: 'sc' | 'pz' = 'sc';
export function openScenarios(ui: UI, tab?: typeof scTab) {
  if (tab) scTab = tab;
  const back = () => openMainMenu(ui);
  ui.show({
    id: 'scenarios', title: t('menu.scenarios'), icon: 'medal', sticky: true, cls: 'menu wide-list', back,
    render: (body) => {
      body.appendChild(h('div', { class: 'row', 'data-id': 'sc-tabs' }, seg(scTab, [['sc', t('pz.tabSc')], ['pz', t('pz.tab')]], (v) => { scTab = v; openScenarios(ui); })));
      if (scTab === 'pz') { renderPuzzleExtras(ui, body, () => openScenarios(ui)); renderPuzzles(ui, body); body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }))); return; }
      const best = scenarioBest();
      const won = SCENARIOS.filter((d) => best[d.id]).length;
      body.append(h('p', { class: 'dim' }, t('sc.intro')), scenTools(ui, () => openScenarios(ui), () => openSlots(ui, t('menu.noFreeSlot'))));
      body.appendChild(h('div', { class: 'row spread' }, seg(scView, [['all', t('sc.viewAll')], ['open', t('sc.viewOpen')], ['won', t('sc.viewWon')]], (v) => { scView = v; openScenarios(ui); }), h('span', { class: 'tag' + (won === SCENARIOS.length ? ' good' : '') }, t('sc.wonCount', { n: won, m: SCENARIOS.length }))));
      // One compact row each: name, goal with deadline and capital, the story in a line or two, and the start button.
      const list = h('div', { class: 'list' });
      for (const d of SCENARIOS) {
        const b = best[d.id];
        if ((scView === 'open' && b) || (scView === 'won' && !b)) continue;
        list.appendChild(h('div', { class: 'item sc-row' + (b ? ' won' : ''), 'data-id': 'sc-' + d.id },
          h('div', { class: 'grow' },
            h('b', null, t('sc.name.' + d.id), b ? h('span', { class: 'tag good' }, '✓ ' + fmtGameDur(b)) : null),
            h('span', { class: 'small' }, t('sc.line', { goal: t('sc.goal.' + d.id, { n: MONEY_GOAL.has(d.id) ? fmtMoney(d.need) : fmtNum(d.need) }), days: t('sc.days', { n: d.days }), cap: fmtMoney(d.capital) })),
            h('span', { class: 'small dim' }, t('sc.d.' + d.id))),
          btn([icon('play'), t('menu.start')], () => {
            const free = listSlots().findIndex((x) => !x);
            if (free < 0) { openSlots(ui, t('menu.noFreeSlot')); return; }
            ui.game.app.newGame(free, { mode: 'endless', scenario: d.id }, t('sc.name.' + d.id));
          }, { cls: 'good small', id: 'sc-start-' + d.id })));
      }
      body.appendChild(list);
      body.appendChild(h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' })));
    },
  });
}

/** The build puzzles, one after the other: each with its customers, budget, star marks and the own best. */
function renderPuzzles(ui: UI, body: HTMLElement) {
  const best = puzzleBest(), solved = PUZZLES.filter((d) => best[d.id]).length, stars = PUZZLES.reduce((a, d) => a + (best[d.id]?.stars ?? 0), 0);
  body.appendChild(h('h3', null, t('pz.fixedHead')));
  body.appendChild(h('p', { class: 'dim small' }, t('pz.intro')));
  body.appendChild(h('div', { class: 'row spread' }, h('span', { class: 'tag' + (solved === PUZZLES.length ? ' good' : '') }, t('pz.solved', { n: solved, m: PUZZLES.length })),
    h('span', { class: 'tag' + (stars === PUZZLES.length * 3 ? ' good' : ''), 'data-id': 'pz-stars' }, t('pz.starsAll', { n: stars, m: PUZZLES.length * 3 }))));
  const list = h('div', { class: 'list' });
  PUZZLES.forEach((d, i) => {
    const b = best[d.id], open = puzzleOpen(i, best), [three, two] = puzzleMarks(d);
    const f = d.metric === 'watts' ? fmtWatts : fmtMoney;
    list.appendChild(h('div', { class: 'item sc-row' + (b ? ' won' : '') + (open ? '' : ' locked'), 'data-id': 'pz-' + d.id },
      h('div', { class: 'grow' },
        h('b', null, i + 1 + '. ' + t('pz.name.' + d.id), b ? h('span', { class: 'tag', 'data-id': 'pz-best-' + d.id }, starRow(b.stars)) : null),
        h('span', { class: 'small' }, t(d.metric === 'watts' ? 'pz.lineW' : 'pz.line', { n: d.custs.length, cap: fmtMoney(puzzleCapital(d)) })),
        h('span', { class: 'small' }, t('pz.marks', { a: f(three), b: f(two) })),
        h('span', { class: 'small dim' }, open ? t('pz.d.' + d.id) : t('pz.locked', { name: t('pz.name.' + PUZZLES[i - 1].id) }))),
      open ? btn([icon('play'), t('menu.start')], () => startPuzzle(ui, d.id), { cls: 'good small', id: 'pz-start-' + d.id }) : null));
  });
  body.appendChild(list);
}

/** Starts a build puzzle (a fixed one by id, or any other): in the slot of an earlier puzzle, else in a free one. */
export function startPuzzle(ui: UI, p: string | PuzzleDef) {
  const slots = listSlots();
  const old = slots.findIndex((x) => x?.puzzle), free = old >= 0 ? old : slots.findIndex((x) => !x);
  if (free < 0) { openSlots(ui, t('menu.noFreeSlot')); return; }
  if (typeof p === 'string') ui.game.app.newGame(free, { mode: 'endless', puzzle: p }, t('pz.name.' + p));
  else ui.game.app.newGame(free, { mode: 'endless', puzzleDef: p }, puzzleTitle(p));
}
setPuzzleStarter(startPuzzle);

const SC_KEY = 'dcs.scenarios';
/** Best times (game minutes) of the scenarios finished on this device. */
export function scenarioBest(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(SC_KEY) ?? '{}') ?? {}; } catch { return {}; }
}
export function scenarioRecord(id: string, minutes: number): boolean {
  const b = scenarioBest();
  if (b[id] && b[id] <= minutes) return false;
  b[id] = minutes;
  try { localStorage.setItem(SC_KEY, JSON.stringify(b)); } catch { /* full or blocked: the record is just not kept */ }
  return true;
}

export function openPause(ui: UI) {
  const game = ui.game;
  ui.show({
    id: 'pause', title: t('pause.title'), icon: 'pause', cls: 'menu',
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const co = !!ses.code;
      const tut = ses.state.mode === 'tutorial';
      // At a customer's: on with the work, invite somebody, or drive home.
      if (ses.state.call) {
        body.appendChild(h('div', { class: 'col' }, co ? h('div', { class: 'card', style: 'align-items:center' }, h('span', { class: 'dim small' }, t('team.code')), h('div', { class: 'code-big' }, ses.code)) : null,
          btn([icon('play'), t('pause.resume')], () => ui.close(), { cls: 'big primary', id: 'resume' }),
          !co && !game.app.onRing() ? btn([icon('team'), t('pause.host')], () => game.net?.hostCurrent(), { cls: 'big', id: 'host', disabled: !game.net?.available }) : null,
          btn([icon('gear'), t('menu.settings')], () => openSettings(ui, () => openPause(ui)), { cls: 'big', id: 'settings' }),
          btn([icon('door'), t(game.app.onRing() ? 'call.giveUp' : 'call.quit')], () => { ui.close(); game.app.endCall(0); }, { cls: 'big danger', id: 'quit' })));
        return;
      }
      body.appendChild(h('div', { class: 'col' },
        co ? h('div', { class: 'card', style: 'align-items:center' }, h('span', { class: 'dim small' }, t('team.code')), h('div', { class: 'code-big' }, ses.code), h('span', { class: 'small dim' }, t('team.codeHelp'))) : h('p', { class: 'dim small' }, t(tut ? 'pause.tutorial' : 'pause.solo')),
        btn([icon('play'), t('pause.resume')], () => ui.close(), { cls: 'big primary', id: 'resume' }),
        tut ? null : btn([icon('check'), t('pause.save')], () => { if (game.app.save()) ui.toast(t('pause.saved'), 'good'); }, { cls: 'big', id: 'save' }),
        !co && !tut ? btn([icon('team'), t('pause.host')], () => game.net?.hostCurrent(), { cls: 'big', id: 'host', disabled: !game.net?.available, title: t('menu.hostHelp') }) : null,
        tut ? null : btn([icon('down'), t('pause.export')], () => exportSave(ses.snapshot()), { cls: 'big', id: 'export' }),
        tut ? null : btn([icon('lens'), t('se.title')], () => ui.openSearch(), { cls: 'big', id: 'search' }),
        btn([icon('gear'), t('menu.settings')], () => openSettings(ui, () => openPause(ui)), { cls: 'big', id: 'settings' }),
        btn([icon('badge'), t('bd.title')], () => openBadges(ui, () => openPause(ui)), { cls: 'big', id: 'badges' }),
        // Publishing only shows when Toki says it works (logged in, sharing on).
        !tut && toki.shareState === 'ready' ? btn([icon('ping'), t('sh.title')], () => openShare(ui), { cls: 'big', id: 'share' }) : null,
        btn([icon('stats'), t('rp.title')], () => openReport(ui, () => openPause(ui)), { cls: 'big', id: 'report' }),
        tut ? null : btn([icon('camera'), t('ph.name')], () => ui.openPhoto(), { cls: 'big', id: 'photo' }),
        tut || ses.state.call || !paperOn(ses.state) ? null : btn([icon('light'), t('nt.title')], () => ui.openNight(), { cls: 'big', id: 'night' }),
        tut || ses.state.call ? null : btn([icon('moon'), t('re.title')], () => { ui.close(); ui.openRest(); }, { cls: 'big', id: 'rest' }),
        tut ? null : btn([icon('time'), t('rt.short')], () => openRetro(ui, () => openPause(ui)), { cls: 'big', id: 'retro' }),
        btn([icon('team'), t('look.short')], () => openLook(ui, () => openPause(ui)), { cls: 'big', id: 'look' }),
        tut ? btn([icon('book'), t('tut.skip')], () => game.tutorial?.skip(), { cls: 'big', id: 'skip' }) : btn([icon('book'), t('pause.tutorial2')], () => { game.app.quit(); game.app.startTutorial(); }, { cls: 'big', id: 'to-tutorial' }),
        btn([icon('door'), t(co ? 'pause.leave' : 'pause.quit')], () => { if (co) game.net?.leave(); else game.app.quit(); }, { cls: 'big danger', id: 'quit' }),
        h('p', { class: 'dim small' }, t('pause.keys')),
      ));
    },
  });
}

export function openSettings(ui: UI, back: () => void) {
  const apply = () => { saveSettings(); audio.applyVolume(); ui.game.gfx.resize(); document.documentElement.lang = settings.lang; ui.renderNow(); };
  ui.show({
    id: 'settings', title: t('menu.settings'), icon: 'gear', cls: 'menu', sticky: true, back,
    render: (body) => {
      const name = h('input', { type: 'text', value: settings.name, maxLength: 16, placeholder: t('menu.defaultName'), oninput: (e: Event) => { settings.name = (e.target as HTMLInputElement).value.slice(0, 16); saveSettings(); } });
      const range = (v: number, min: number, max: number, step: number, set: (n: number) => void) => h('input', { type: 'range', min, max, step, value: v, oninput: (e: Event) => { set(Number((e.target as HTMLInputElement).value)); saveSettings(); audio.applyVolume(); } });
      body.appendChild(h('div', { class: 'col' },
        h('div', { class: 'field' }, h('label', null, t('set.name')), name),
        h('div', { class: 'field' }, h('label', null, t('set.lang')), seg(settings.lang, [['de', 'Deutsch'], ['en', 'English']], (v) => { void useLang(ui, v).then(() => { apply(); openSettings(ui, back); }); })),
        h('div', { class: 'field' }, h('label', null, t('set.zoom')), seg<Zoom>(settings.zoom, [['near', t('set.z.near')], ['normal', t('set.z.normal')], ['far', t('set.z.far')]], (v) => { settings.zoom = v; apply(); }), h('span', { class: 'small dim' }, t('set.zoomHelp'))),
        h('div', { class: 'field' }, h('label', null, t('set.sound')), h('div', { class: 'row' }, seg(settings.sound ? 1 : 0, [[1, t('ui.on')], [0, t('ui.off')]], (v) => { settings.sound = v === 1; apply(); }), h('span', { class: 'grow' }, range(settings.volume, 0, 1, 0.05, (n) => { settings.volume = n; })))),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('look.short')), btn(t('look.open'), () => openLook(ui, () => openSettings(ui, back)), { cls: 'small', id: 'set-look' })),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('acc.title')), btn(t('acc.open'), () => openAccess(ui, () => openSettings(ui, back)), { cls: 'small', id: 'set-access' })),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('rp.title')), btn(t('acc.open'), () => openReport(ui, () => openSettings(ui, back)), { cls: 'small', id: 'set-report' })),
        h('div', { class: 'field' }, h('label', null, t('set.music')), h('div', { class: 'row' }, seg(settings.music ? 1 : 0, [[1, t('ui.on')], [0, t('ui.off')]], (v) => { settings.music = v === 1; apply(); }), h('span', { class: 'grow' }, range(settings.musicVol, 0, 1, 0.05, (n) => { settings.musicVol = n; })))),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('set.life')), seg(settings.life ? 1 : 0, [[1, t('ui.on')], [0, t('ui.off')]], (v) => { settings.life = v === 1; apply(); })),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('set.tale')), h('span', { 'data-id': 'set-tale' }, seg(settings.tale ? 1 : 0, [[1, t('ui.on')], [0, t('ui.off')]], (v) => { settings.tale = v === 1; apply(); }))),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('set.decisions')), seg(settings.decisions ? 1 : 0, [[1, t('ui.on')], [0, t('ui.off')]], (v) => { settings.decisions = v === 1; apply(); })),
        h('div', { class: 'field' }, h('div', { class: 'row' }, h('span', { class: 'grow' }, t('set.quiet')), seg(settings.quiet ? 1 : 0, [[0, t('ui.off')], [1, t('ui.on')]], (v) => { settings.quiet = v === 1; apply(); })), h('span', { class: 'small dim' }, t('set.quietHelp'))),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('set.fps')), seg(settings.fps ? 1 : 0, [[0, t('ui.off')], [1, t('ui.on')]], (v) => { settings.fps = v === 1; if (!settings.fps) ui.hud.setFps(null); apply(); })),
        h('div', { class: 'row right' }, btn(t('ui.back'), back, { cls: 'primary', id: 'back' })),
      ));
    },
  });
}
