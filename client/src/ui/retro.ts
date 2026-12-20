// The time-lapse retrospective: how the headquarters grew, a picture per game day, played in a few seconds.
// The pictures are drawn once when the window opens (one per moment, so the game keeps running smoothly) and kept
// as small JPEGs, which spares the memory of a phone.
import { pastState, retroInfo, retroTimes } from '@dcs/shared';
import { btn, fmtMoney, fmtNum, h } from '../dom';
import { t } from '../i18n';
import { toki } from '../toki';
import { icon } from './icons';
import { openShare } from './share';
import type { UI } from './ui';

/** The whole film lasts about this long; each picture between these limits (milliseconds). */
const FILM_MS = 9000, FRAME_MIN = 150, FRAME_MAX = 600;

export function openRetro(ui: UI, back?: () => void) {
  const ses = ui.game.session;
  if (!ses) return;
  const s = ses.state, times = retroTimes(s);
  const frames: { src: string; cap: string }[] = [];
  let cur = 0, timer = 0, closed = false;
  const ms = Math.max(FRAME_MIN, Math.min(FRAME_MAX, FILM_MS / Math.max(1, times.length)));
  const play = () => {
    window.clearInterval(timer);
    cur = 0;
    timer = window.setInterval(() => {
      if (cur < frames.length - 1) { cur++; ui.renderNow(); } else window.clearInterval(timer);
    }, ms);
    ui.renderNow();
  };
  // One picture per tick, so the game and the window stay responsive while they are drawn.
  const prepare = () => {
    if (closed || frames.length >= times.length) { if (!closed && frames.length) play(); return; }
    const p = pastState(s, times[frames.length]);
    const info = retroInfo(s, p);
    const pic = ui.game.gfx.picture(p, 'hq', 640, 400);
    frames.push({
      src: pic.toDataURL('image/jpeg', 0.8),
      cap: t('rt.cap', { d: info.day, n: fmtNum(info.servers), r: info.rooms }) + (info.sites > 1 ? ' · ' + t('rt.sites', { n: info.sites }) : '') + (info.inc != null ? ' · ' + t('rt.inc', { n: fmtMoney(info.inc) }) : ''),
    });
    cur = frames.length - 1;
    ui.renderNow();
    window.setTimeout(prepare, 0);
  };
  ui.show({
    id: 'retro', title: t('rt.title'), icon: 'time', back, wide: true,
    onClose: () => { closed = true; window.clearInterval(timer); },
    render: (body) => {
      // Nothing recorded: a new game, or a save from before the retrospective (its things carry no times).
      if (!times.length) { body.appendChild(h('p', { class: 'dim' }, t(Object.values(s.servers).some((v) => v.loc.t === 'rack') ? 'rt.old' : 'rt.none'))); return; }
      const ready = frames.length >= times.length, f = frames[cur];
      body.appendChild(h('div', { class: 'retro' },
        f ? h('img', { class: 'retro-pic', src: f.src, alt: '', 'data-id': 'retro-pic' }) : h('div', { class: 'retro-pic' })));
      body.appendChild(h('p', { class: 'retro-cap', 'data-id': 'retro-cap' }, ready ? f.cap : t('rt.prep', { n: frames.length, m: times.length })));
      body.appendChild(h('div', { class: 'row right' },
        btn(t('ui.back'), () => (back ? back() : ui.close()), { id: 'retro-back' }),
        ready ? btn([icon('play'), t('rt.again')], play, { id: 'retro-again' }) : null,
        ready && toki.shareState === 'ready' ? btn([icon('ping'), t('sh.title')], () => openShare(ui), { cls: 'primary', id: 'retro-share' }) : null));
    },
  });
  window.setTimeout(prepare, 0);
}
