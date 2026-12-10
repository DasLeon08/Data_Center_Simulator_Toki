// Main menu, pause menu, settings and the dialogs for new games.
import { SaveError, type NewGameOpts } from '@dcs/shared';
import { audio } from '../audio';
import { btn, fmtDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { saveSettings, settings, type Quality } from '../settings';
import { SLOTS, deleteSlot, exportSave, importSave, listSlots, readSlot, writeSlot } from '../storage';
import type { UI } from './ui';

const seg = <T extends string | number>(value: T, opts: [T, string][], set: (v: T) => void) =>
  h('div', { class: 'seg' }, opts.map(([v, label]) => h('button', { class: v === value ? 'on' : '', 'data-v': String(v), onclick: () => set(v) }, label)));

export function openMainMenu(ui: UI) {
  const app = ui.game.app;
  let confirmDelete = -1;
  let joinCode = ui.game.net?.pendingCode ?? '';
  let msg = '';

  ui.show({
    id: 'menu', title: 'Data Center Simulator', sticky: true, cls: 'menu',
    render: (body) => {
      const slots = listSlots();
      const last = slots[settings.lastSlot] ? settings.lastSlot : slots.findIndex((x) => x);
      body.appendChild(h('div', { class: 'menu-title' }, h('h1', null, 'Data Center ', h('span', null, 'Simulator')), h('div', null, t('menu.tagline'))));
      const top = h('div', { class: 'col' });
      if (last >= 0) top.appendChild(btn('▶ ' + t('menu.continue') + ' – ' + slots[last]!.name, () => { if (!app.load(last)) { msg = t('menu.loadFailed'); ui.renderNow(); } }, { cls: 'big primary', id: 'continue' }));
      top.appendChild(h('div', { class: 'row' },
        btn(t('menu.tutorial'), () => app.startTutorial(), { cls: 'grow', id: 'tutorial' }),
        btn(t('menu.settings'), () => openSettings(ui, () => openMainMenu(ui)), { cls: 'grow', id: 'settings' })));
      // Co-op: join by code.
      const code = h('input', { type: 'text', class: 'code-input', maxLength: 8, placeholder: 'CODE', value: joinCode, oninput: (e: Event) => { joinCode = (e.target as HTMLInputElement).value.toUpperCase(); } });
      top.appendChild(h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('menu.join')), h('div', { class: 'small dim' }, t('menu.joinHelp'))), code,
        btn(t('menu.joinBtn'), () => { const c = code.value.trim().toUpperCase(); if (c) ui.game.net?.join(c); }, { cls: 'primary', id: 'join', disabled: !ui.game.net?.available })));
      if (ui.game.net && !ui.game.net.available) top.appendChild(h('div', { class: 'small dim' }, t('menu.noServer')));
      if (msg) top.appendChild(h('div', { class: 'warn' }, msg));
      body.appendChild(top);

      body.appendChild(h('h3', null, t('menu.slots')));
      const list = h('div', { class: 'col' });
      for (let i = 0; i < SLOTS; i++) {
        const sl = slots[i];
        if (!sl) {
          list.appendChild(h('div', { class: 'slot-card empty' }, h('span', { class: 'grow' }, t('menu.slot', { n: i + 1 }) + ' · ' + t('menu.empty')),
            btn(t('menu.career'), () => openNewGame(ui, i, 'career'), { cls: 'small primary', id: 'new-career-' + i }),
            btn(t('menu.endless'), () => openNewGame(ui, i, 'endless'), { cls: 'small', id: 'new-endless-' + i }),
            btn(t('menu.import'), () => { importSave().then((sv) => { writeSlot(i, sv); msg = ''; ui.renderNow(); }).catch((e) => { msg = t('menu.importFailed.' + (e instanceof SaveError ? e.message : 'not_a_save')); ui.renderNow(); }); }, { cls: 'small ghost' })));
          continue;
        }
        const sub = (sl.mode === 'career' ? t('menu.career') + ' · ' + t('car.stage', { n: Math.min(sl.stage, 16) }) : t('menu.endless')) + ' · ' + t('hud.day', { d: sl.day }) + ' · ' + fmtMoney(sl.money) + ' · ' + fmtDur(sl.played);
        list.appendChild(h('div', { class: 'slot-card' }, h('div', { class: 'grow' }, h('b', null, sl.name), h('div', { class: 'small dim' }, sub)),
          confirmDelete === i
            ? [h('span', { class: 'warn small' }, t('menu.deleteAsk')), btn(t('ui.no'), () => { confirmDelete = -1; ui.renderNow(); }, { cls: 'small' }), btn(t('ui.yes'), () => { deleteSlot(i); confirmDelete = -1; ui.renderNow(); }, { cls: 'small danger' })]
            : [btn(t('menu.play'), () => { if (!app.load(i)) { msg = t('menu.loadFailed'); ui.renderNow(); } }, { cls: 'small primary', id: 'play-' + i }),
              btn(t('menu.host'), () => ui.game.net?.host(i), { cls: 'small', id: 'host-' + i, disabled: !ui.game.net?.available, title: t('menu.hostHelp') }),
              btn('⇩', () => { const sv = readSlot(i); if (sv) exportSave(sv); }, { cls: 'small ghost', title: t('menu.export') }),
              btn('🗑', () => { confirmDelete = i; ui.renderNow(); }, { cls: 'small ghost', title: t('menu.delete') })]));
      }
      body.appendChild(list);
      body.appendChild(h('p', { class: 'dim small' }, t('menu.saveInfo')));
    },
  });
}

function openNewGame(ui: UI, slot: number, mode: 'career' | 'endless') {
  let name = t('menu.dcName', { n: slot + 1 });
  let diff = 2;
  let capital = 20000;
  ui.show({
    id: 'newgame', title: t(mode === 'career' ? 'menu.newCareer' : 'menu.newEndless'), sticky: true, cls: 'menu',
    render: (body) => {
      const inp = h('input', { type: 'text', value: name, maxLength: 24, oninput: (e: Event) => { name = (e.target as HTMLInputElement).value; } });
      body.appendChild(h('div', { class: 'col' },
        h('p', { class: 'dim' }, t(mode === 'career' ? 'menu.careerInfo' : 'menu.endlessInfo')),
        h('div', { class: 'field' }, h('label', null, t('menu.name')), inp),
        h('div', { class: 'field' }, h('label', null, t('menu.diff')), seg(diff, (mode === 'endless' ? [0, 1, 2, 3] : [1, 2, 3]).map((d) => [d, t('menu.diff.' + d)] as [number, string]), (v) => { diff = v; ui.renderNow(); }), h('span', { class: 'small dim' }, t('menu.diffd.' + diff))),
        mode === 'endless' ? h('div', { class: 'field' }, h('label', null, t('menu.capital')), seg(capital, [[5000, '5’000'], [20000, '20’000'], [100000, '100’000'], [1000000, '1 Mio.']], (v) => { capital = v; ui.renderNow(); })) : null,
        h('div', { class: 'row right' }, btn(t('ui.back'), () => openMainMenu(ui)), btn(t('menu.start'), () => {
          const opts: NewGameOpts = mode === 'career' ? { mode, diff } : { mode, diff, capital };
          ui.game.app.newGame(slot, opts, name.trim() || t('menu.dcName', { n: slot + 1 }));
          if (mode === 'career' && !settings.tutorialSeen) ui.game.tutorial?.offer();
        }, { cls: 'primary', id: 'start' })),
      ));
    },
  });
}

export function openPause(ui: UI) {
  const game = ui.game;
  ui.show({
    id: 'pause', title: t('pause.title'), cls: 'menu',
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const co = !!ses.code;
      body.appendChild(h('div', { class: 'col' },
        co ? h('div', { class: 'card', style: 'align-items:center' }, h('span', { class: 'dim small' }, t('team.code')), h('div', { class: 'code-big' }, ses.code), h('span', { class: 'small dim' }, t('team.codeHelp'))) : h('p', { class: 'dim small' }, t(ses.state.mode === 'tutorial' ? 'pause.tutorial' : 'pause.solo')),
        btn(t('pause.resume'), () => ui.close(), { cls: 'big primary', id: 'resume' }),
        ses.state.mode !== 'tutorial' ? btn(t('pause.save'), () => { if (game.app.save()) ui.toast(t('pause.saved'), 'good'); }, { cls: 'big', id: 'save' }) : null,
        !co && ses.state.mode !== 'tutorial' ? btn(t('pause.host'), () => game.net?.hostCurrent(), { cls: 'big', id: 'host', disabled: !game.net?.available, title: t('menu.hostHelp') }) : null,
        ses.state.mode !== 'tutorial' ? btn(t('pause.export'), () => exportSave(ses.snapshot()), { cls: 'big' }) : null,
        btn(t('menu.settings'), () => openSettings(ui, () => openPause(ui)), { cls: 'big', id: 'settings' }),
        ses.state.mode === 'tutorial' ? btn(t('tut.skip'), () => game.tutorial?.skip(), { cls: 'big', id: 'skip' }) : btn(t('pause.tutorial2'), () => { game.app.quit(); game.app.startTutorial(); }, { cls: 'big' }),
        btn(t(co ? 'pause.leave' : 'pause.quit'), () => { if (co) game.net?.leave(); else game.app.quit(); }, { cls: 'big danger', id: 'quit' }),
        h('p', { class: 'dim small' }, t('pause.keys')),
      ));
    },
  });
}

export function openSettings(ui: UI, back: () => void) {
  const apply = () => { saveSettings(); audio.applyVolume(); ui.game.gfx.applyQuality(); document.documentElement.lang = settings.lang; ui.renderNow(); };
  ui.show({
    id: 'settings', title: t('menu.settings'), cls: 'menu', sticky: !ui.game.session,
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
