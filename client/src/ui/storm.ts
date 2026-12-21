// The disaster night: what is coming, what can be hired against it, how the night goes, and the result in the morning.
import { STORM_LEN, STORM_LEVELS, STORM_PREPS, STORM_STARS, STORM_WAVES, stormPrice, stormResult, stormReward, stormStars, stormWeak, type Cmd, type SimEvent, type SimState, type StormPrep } from '@dcs/shared';
import { btn, fmtDur, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { STORM_H, STORM_W, stormBanner, waveNow } from '../pix/storm';
import { starRow } from '../puzzlebest';
import type { UI } from './ui';

const pct = (x: number) => Math.round(x * 100) + ' %';
const clock = (min: number) => String(Math.floor((min % 1440) / 60)).padStart(2, '0') + ':' + String(Math.floor(min % 60)).padStart(2, '0');

/** Is the player safe against this wave anyway, without hiring anything? */
const own = (s: SimState, p: StormPrep) => (p === 'filter' ? s.infra.ddosSub : p === 'gen' ? !stormWeak(s).length : false);

export function openStorm(ui: UI) {
  const game = ui.game;
  ui.show({
    id: 'storm', title: t('stn.title'), icon: 'warn', wide: true,
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state, c = s.storm.cur, send = (cmd: Cmd) => { ses.send(cmd); ui.renderNow(); };
      const ask = h('div', { class: 'row' }, h('span', { class: 'grow small dim' }, t('stn.ask')),
        btn(s.storm.ask ? t('ui.on') : t('ui.off'), () => send({ c: 'storm', a: 'ask', on: !s.storm.ask }), { cls: 'small' + (s.storm.ask ? ' on' : ''), id: 'storm-ask' }));
      if (!c) { body.append(h('p', null, t(s.storm.n ? 'stn.none' : 'stn.noneYet', { n: s.storm.n })), s.storm.best ? h('div', { class: 'pz-stars' }, starRow(s.storm.best)) : '', ask); return; }
      const cv = h('canvas', { width: STORM_W, height: STORM_H, class: 'moon-pic', 'data-id': 'storm-pic' }) as HTMLCanvasElement;
      stormBanner(cv.getContext('2d')!, s, c, performance.now() / 1000);
      body.appendChild(cv);
      const on = s.time >= c.at, now = waveNow(s, c), res = stormResult(c), rate = c.rate || s.rate;
      body.appendChild(h('p', null, on ? t('stn.running', { t: fmtDur(c.at + STORM_LEN - s.time) }) : t(c.yes ? 'stn.ready' : 'stn.text', { t: fmtDur(c.at - s.time) })));
      // The programme of the night: when what comes, and how each part went.
      body.appendChild(h('div', { class: 'card', 'data-id': 'storm-waves' }, h('div', { class: 'row spread' }, h('h4', null, t('stn.waves')), h('span', { class: 'small dim' }, t('stn.level', { n: s.storm.lvl, m: STORM_LEVELS }))),
        STORM_WAVES.map((w, i) => h('div', { class: 'row spread' + (i === now ? '' : ' small') }, h('span', { class: i === now ? 'warn' : '' }, clock(c.at + w.at) + '  ' + t('stn.wave.' + w.id)),
          h('span', { class: res.waves[i] === null ? 'dim' : res.waves[i]! >= STORM_STARS[2] ? 'good' : res.waves[i]! >= STORM_STARS[0] ? 'warn' : 'bad' }, res.waves[i] === null ? '–' : pct(res.waves[i]!)))),
        on ? h('div', { class: 'row spread' }, h('b', null, t('stn.online')), h('b', null, pct(res.share), ' ', starRow(stormStars(res.share)))) : null));
      if (!on) body.appendChild(h('div', { class: 'card' }, h('h4', null, t('stn.reward')),
        [3, 2, 1].map((n) => h('div', { class: 'row spread small' }, h('span', null, starRow(n), ' ' + t('stn.from', { p: pct(STORM_STARS[n - 1]) })), h('span', { class: 'good' }, fmtMoney(stormReward(rate, n, s.storm.lvl)))))));
      if (c.yes && !on) {
        const price = stormPrice(s), weak = stormWeak(s);
        body.appendChild(h('div', { class: 'card', 'data-id': 'storm-prep' }, h('h4', null, t('stn.prep')), h('p', { class: 'small dim' }, t('stn.prepHelp')),
          STORM_PREPS.map((p) => {
            const have = c.prep.includes(p), safe = own(s, p);
            return h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('stn.p.' + p)), h('div', { class: 'small ' + (safe && !have ? 'good' : 'dim') }, safe && !have ? t('stn.safe.' + p) : t('stn.pd.' + p)),
                // Said before it is too late: without a UPS that lasts, everything goes dark at the first lightning.
                p === 'gen' && !safe && !have ? h('div', { class: 'small bad' }, t('stn.risk', { s: weak.slice(0, 3).map((x) => t('map.short.' + x)).join(', ') + (weak.length > 3 ? ' …' : '') })) : null),
              have ? h('span', { class: 'tag good' }, t('stn.hired')) : btn(t('stn.hire', { n: fmtMoney(price) }), () => send({ c: 'storm', a: 'prep', what: p }), { cls: 'small' + (safe ? '' : ' primary'), disabled: price > s.money, id: 'storm-' + p }));
          })));
      }
      if (!on) body.appendChild(h('div', { class: 'row right wrap' },
        btn(t(c.yes ? 'stn.cancel' : 'stn.no'), () => { ses.send({ c: 'storm', a: 'no' }); ui.close(); }, { cls: 'small ghost', id: 'storm-no' }),
        c.yes ? btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'storm-ok' }) : btn(t('stn.yes'), () => send({ c: 'storm', a: 'yes' }), { cls: 'primary', id: 'storm-yes' })));
      if (!on) body.appendChild(ask);
    },
  });
}

/** The morning after: stars, how every wave went, and what it brought. */
export function openStormEnd(ui: UI, e: Extract<SimEvent, { e: 'storm' }>) {
  ui.show({
    id: 'storm-end', title: t('stn.endTitle'), icon: 'medal',
    render: (body) => {
      body.append(h('h3', null, t('stn.end' + e.stars)), h('div', { class: 'pz-stars', 'data-id': 'storm-stars' }, starRow(e.stars)),
        h('p', null, t('stn.endShare', { p: pct(e.share) }) + (e.reward ? ' ' + t('stn.endReward', { n: fmtMoney(e.reward) }) : '')),
        h('div', { class: 'card' }, STORM_WAVES.map((w, i) => h('div', { class: 'row spread small' }, h('span', null, t('stn.wave.' + w.id)), h('span', { class: (e.waves[i] ?? 1) >= STORM_STARS[2] ? 'good' : 'warn' }, e.waves[i] === null ? '–' : pct(e.waves[i]!))))));
      // The weakest wave, and what helps against it next time.
      const worst = e.waves.reduce<number>((a, w, i) => ((w ?? 1) < (e.waves[a] ?? 1) ? i : a), 0);
      if (e.stars < 3) body.appendChild(h('p', { class: 'small dim' }, t('stn.tip.' + STORM_WAVES[worst].id)));
      else if (e.lvl < STORM_LEVELS) body.appendChild(h('p', { class: 'small dim' }, t('stn.stronger', { n: e.lvl + 1 })));
      body.appendChild(h('div', { class: 'row right' }, btn(t('ui.ok'), () => ui.close(), { cls: 'primary', id: 'storm-end-ok' })));
    },
  });
}
