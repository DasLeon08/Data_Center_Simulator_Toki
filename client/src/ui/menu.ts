// Title screen, save slots, co-op, new game, pause menu and settings.
import { SaveError, type NewGameOpts } from '@dcs/shared';
import { audio } from '../audio';
import { btn, fmtDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { saveSettings, settings, type Quality } from '../settings';
import { SLOTS, deleteSlot, exportSave, importSave, listSlots, readSlot, writeSlot, type SlotInfo } from '../storage';
import { icon } from './icons';
import type { UI } from './ui';

const seg = <T extends string | number>(value: T, opts: [T, string][], set: (v: T) => void) =>
  h('div', { class: 'seg' }, opts.map(([v, label]) => h('button', { class: v === value ? 'on' : '', 'data-v': String(v), onclick: () => set(v) }, label)));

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
      const last = slots[settings.lastSlot] ? settings.lastSlot : slots.findIndex((x) => x);
      const free = slots.findIndex((x) => !x);
      const start = (mode: 'career' | 'endless') => { if (free < 0) openSlots(ui, t('menu.noFreeSlot')); else openNewGame(ui, free, mode, back); };
      const setLang = (v: 'de' | 'en') => { settings.lang = v; saveSettings(); document.documentElement.lang = v; ui.renderNow(); };
      const lang = (v: 'de' | 'en', label: string) => h('button', { class: settings.lang === v ? 'on' : '', 'data-id': 'lang-' + v, onclick: () => setLang(v) }, label);
      body.append(
        h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'Data Center'), h('span', { class: 'l2' }, 'Simulator')),
        h('div', { class: 'tagline' }, t('menu.tagline')));
      const grid = h('div', { class: 'mbtns' });
      if (last >= 0) grid.appendChild(mbtn('play', t('menu.continue'), slots[last]!.name + ' · ' + slotLine(slots[last]!), () => { if (!app.load(last)) { msg = t('menu.loadFailed'); ui.renderNow(); } }, 'continue', true));
      grid.append(
        mbtn('career', t('menu.newCareer'), t('menu.newCareerSub'), () => start('career'), 'career', last < 0),
        mbtn('build', t('menu.newEndless'), t('menu.newEndlessSub'), () => start('endless'), 'endless'),
        mbtn('folder', t('menu.slots'), slots.some((x) => x) ? t('menu.slotsUsed', { n: slots.filter((x) => x).length, m: SLOTS }) : t('menu.slotsSub'), () => openSlots(ui), 'slots'),
        mbtn('team', t('menu.coop'), t('menu.coopSub'), () => openCoop(ui), 'coop'),
        mbtn('book', t('menu.tutorial'), t('menu.tutorialSub'), () => app.startTutorial(), 'tutorial'),
        mbtn('gear', t('menu.settings'), t('menu.settingsSub'), () => openSettings(ui, back), 'settings'));
      body.appendChild(grid);
      if (msg) body.appendChild(h('div', { class: 'foot warn' }, msg));
      body.appendChild(h('div', { class: 'foot' }, t('menu.version', { v: __VERSION__ }), h('span', { class: 'langs' }, lang('de', 'Deutsch'), lang('en', 'English'))));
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
  ui.show({
    id: 'newgame', title: t(mode === 'career' ? 'menu.newCareer' : 'menu.newEndless'), icon: mode === 'career' ? 'career' : 'build', sticky: true, cls: 'menu', back,
    render: (body) => {
      const inp = h('input', { type: 'text', value: name, maxLength: 24, oninput: (e: Event) => { name = (e.target as HTMLInputElement).value; } });
      body.appendChild(h('div', { class: 'col' },
        h('p', { class: 'dim' }, t(mode === 'career' ? 'menu.careerInfo' : 'menu.endlessInfo')),
        h('div', { class: 'field' }, h('label', null, t('menu.name') + ' · ' + t('menu.slot', { n: slot + 1 })), inp),
        h('div', { class: 'field' }, h('label', null, t('menu.diff')), seg(diff, (mode === 'endless' ? [0, 1, 2, 3] : [1, 2, 3]).map((d) => [d, t('menu.diff.' + d)] as [number, string]), (v) => { diff = v; ui.renderNow(); }), h('span', { class: 'small dim' }, t('menu.diffd.' + diff))),
        mode === 'endless' ? h('div', { class: 'field' }, h('label', null, t('menu.capital')), seg(capital, [[5000, '5’000'], [20000, '20’000'], [100000, '100’000'], [1000000, '1 Mio.']], (v) => { capital = v; ui.renderNow(); })) : null,
        h('div', { class: 'row right' }, btn(t('ui.back'), back, { id: 'back' }), btn([icon('play'), t('menu.start')], () => {
          const opts: NewGameOpts = mode === 'career' ? { mode, diff } : { mode, diff, capital };
          ui.game.app.newGame(slot, opts, name.trim() || t('menu.dcName', { n: slot + 1 }));
          if (!settings.tutorialSeen) ui.game.tutorial?.offer();
        }, { cls: 'good', id: 'start' })),
      ));
    },
  });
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
      body.appendChild(h('div', { class: 'col' },
        co ? h('div', { class: 'card', style: 'align-items:center' }, h('span', { class: 'dim small' }, t('team.code')), h('div', { class: 'code-big' }, ses.code), h('span', { class: 'small dim' }, t('team.codeHelp'))) : h('p', { class: 'dim small' }, t(tut ? 'pause.tutorial' : 'pause.solo')),
        btn([icon('play'), t('pause.resume')], () => ui.close(), { cls: 'big primary', id: 'resume' }),
        tut ? null : btn([icon('check'), t('pause.save')], () => { if (game.app.save()) ui.toast(t('pause.saved'), 'good'); }, { cls: 'big', id: 'save' }),
        !co && !tut ? btn([icon('team'), t('pause.host')], () => game.net?.hostCurrent(), { cls: 'big', id: 'host', disabled: !game.net?.available, title: t('menu.hostHelp') }) : null,
        tut ? null : btn([icon('down'), t('pause.export')], () => exportSave(ses.snapshot()), { cls: 'big', id: 'export' }),
        btn([icon('gear'), t('menu.settings')], () => openSettings(ui, () => openPause(ui)), { cls: 'big', id: 'settings' }),
        tut ? btn([icon('book'), t('tut.skip')], () => game.tutorial?.skip(), { cls: 'big', id: 'skip' }) : btn([icon('book'), t('pause.tutorial2')], () => { game.app.quit(); game.app.startTutorial(); }, { cls: 'big', id: 'to-tutorial' }),
        btn([icon('door'), t(co ? 'pause.leave' : 'pause.quit')], () => { if (co) game.net?.leave(); else game.app.quit(); }, { cls: 'big danger', id: 'quit' }),
        h('p', { class: 'dim small' }, t('pause.keys')),
      ));
    },
  });
}

export function openSettings(ui: UI, back: () => void) {
  const apply = () => { saveSettings(); audio.applyVolume(); ui.game.gfx.applyQuality(); document.documentElement.lang = settings.lang; ui.renderNow(); };
  ui.show({
    id: 'settings', title: t('menu.settings'), icon: 'gear', cls: 'menu', sticky: true, back,
    render: (body) => {
      const name = h('input', { type: 'text', value: settings.name, maxLength: 16, placeholder: t('menu.defaultName'), oninput: (e: Event) => { settings.name = (e.target as HTMLInputElement).value.slice(0, 16); saveSettings(); } });
      const range = (v: number, min: number, max: number, step: number, set: (n: number) => void) => h('input', { type: 'range', min, max, step, value: v, oninput: (e: Event) => { set(Number((e.target as HTMLInputElement).value)); saveSettings(); audio.applyVolume(); } });
      body.appendChild(h('div', { class: 'col' },
        h('div', { class: 'field' }, h('label', null, t('set.name')), name),
        h('div', { class: 'field' }, h('label', null, t('set.lang')), seg(settings.lang, [['de', 'Deutsch'], ['en', 'English']], (v) => { settings.lang = v; apply(); openSettings(ui, back); })),
        h('div', { class: 'field' }, h('label', null, t('set.quality')), seg<Quality>(settings.quality, [['auto', t('set.q.auto')], ['low', t('set.q.low')], ['med', t('set.q.med')], ['high', t('set.q.high')]], (v) => { settings.quality = v; apply(); }), h('span', { class: 'small dim' }, t('set.qualityHelp'))),
        h('div', { class: 'field' }, h('label', null, t('set.sound')), h('div', { class: 'row' }, seg(settings.sound ? 1 : 0, [[1, t('ui.on')], [0, t('ui.off')]], (v) => { settings.sound = v === 1; apply(); }), h('span', { class: 'grow' }, range(settings.volume, 0, 1, 0.05, (n) => { settings.volume = n; })))),
        h('div', { class: 'field' }, h('label', null, t('set.sens')), range(settings.sens, 0.3, 2.5, 0.1, (n) => { settings.sens = n; })),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('set.invert')), seg(settings.invertY ? 1 : 0, [[0, t('ui.off')], [1, t('ui.on')]], (v) => { settings.invertY = v === 1; apply(); })),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, t('set.fps')), seg(settings.fps ? 1 : 0, [[0, t('ui.off')], [1, t('ui.on')]], (v) => { settings.fps = v === 1; if (!settings.fps) ui.hud.setFps(null); apply(); })),
        h('div', { class: 'row right' }, btn(t('ui.back'), back, { cls: 'primary', id: 'back' })),
      ));
    },
  });
}
