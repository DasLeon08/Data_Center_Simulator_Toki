// The screen of a server: status, power, and the menus for RAID, operating system, service and contract.
import { AI_SERVICES, C, OS_LIST, RAID_LEVELS, SERVICES, aiFit, aiVersion, availability, isAiSvc, osSupports, partOf, raidInfo, raidState, sharedUse, siteOf, specs, unmetShared, type Cmd, type Contract, type RaidLevel, type Req, type Server, type SimState } from '@dcs/shared';
import { btn, fmtDur, fmtMbps, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { cableOf } from '../interact';
import { fmtTb, partName, postLines } from './parts';
import { icon } from './icons';
import type { UI } from './ui';

type Menu = 'raid' | 'os' | 'svc' | 'job' | 'more';

/** How many disk failures an array survives, in words. */
export const tolText = (n: number) => (n <= 0 ? t('scr.tol0') : n === 1 ? t('scr.tol1') : t('scr.tolN', { n }));

/** A requirement that is used up by other contracts marks the same tag as one the server lacks. */
export const tagKeys = (miss: string[]) => miss.map((k) => k.replace(/^used_/, ''));

/** Requirements of a contract as short tags. */
export function reqTags(req: { svc: string; cores?: number; ghz?: number; ram?: number; tb?: number; tier?: number; tol?: number; nic?: number; os?: string; gpus?: number; vram?: number }, miss: string[] = []): HTMLElement[] {
  const tag = (key: string, text: string) => h('span', { class: 'tag' + (miss.includes(key) ? ' bad' : '') }, text);
  const out = [tag('svc', t('svc.' + req.svc))];
  if (req.cores) out.push(tag('cores', req.cores + ' ' + t(req.cores === 1 ? 'u.core' : 'u.cores')));
  if (req.ghz) out.push(tag('ghz', '≥ ' + req.ghz.toFixed(1) + ' GHz'));
  if (req.ram) out.push(tag('ram', req.ram + ' GB RAM'));
  if (req.tb) out.push(tag('tb', fmtTb(req.tb)));
  if (req.tier && req.tier > 1) out.push(tag('tier', req.tier === 2 ? 'SSD' : 'NVMe'));
  if (req.tol) out.push(tag('tol', t('req.tol', { n: req.tol })));
  if (req.nic && req.nic > 1000) out.push(tag('nic', fmtMbps(req.nic)));
  if (req.os) out.push(tag('os', t('os.' + req.os)));
  if (req.gpus) out.push(tag(miss.includes('vram') ? 'vram' : 'gpus', t('req.gpus', { n: req.gpus, g: req.vram ?? 16 })));
  return out;
}

export function openServer(ui: UI, id: string) {
  const game = ui.game;
  let menu: Menu = 'job';
  let first = true;
  let confirmRaid: RaidLevel | null = null;

  ui.show({
    id: 'server', title: game.session?.state.servers[id]?.name ?? 'Server', icon: 'server',
    render: (body) => {
      const ses = game.session;
      const s = ses?.state;
      const sv = s?.servers[id];
      if (!ses || !s || !sv || sv.loc.t !== 'rack') { ui.close(); return; }
      const send = (c: Cmd) => { ses.send(c); ui.renderNow(); };
      if (first) { first = false; menu = !sv.raid ? 'raid' : !sv.os ? 'os' : !sv.svc ? 'svc' : 'job'; }
      const sp = specs(sv);

      // ----- the monitor -----
      const scr = h('div', { class: 'screen', 'data-id': 'screen' });
      const line = (text: string, cls = '') => scr.appendChild(h('div', { class: cls }, text));
      line(sv.name + ' · ' + partName(sv.case), 'hd');
      if (sv.pw === 'off') {
        line(t('scr.noSignal'), 'dimm');
        if (!cableOf(s, sv.id, 'pwr')) line('! ' + t('scr.noPwrCable'), 'wrn');
        else if (!sv.hasPw) line('! ' + t('scr.noPwr'), 'wrn');
      } else if (sv.pw === 'boot') {
        line(t(sv.dirty && sv.t > C.BOOT ? 'scr.fsck' : 'scr.boot', { t: Math.ceil(sv.t) }));
      } else if (sv.pw === 'down') {
        line(t('scr.down', { t: Math.ceil(sv.t) }));
      } else if (sv.pw === 'fail') {
        line(t('post.failed'), 'err');
        for (const l of postLines(sv)) line(l.text, l.cls);
        line('→ ' + t('scr.fixHint'), 'dimm');
      } else {
        const cpu = partOf(sv.cpus[0], 'cpu');
        line('CPU    ' + sv.cpus.length + '× ' + (cpu?.name ?? '?') + ' (' + sp.cores + ' ' + t('u.cores') + ', ' + sp.ghz.toFixed(1) + ' GHz)');
        line('RAM    ' + sp.ram + ' GB');
        if (sv.gpus.length) line('GPU    ' + sv.gpus.length + '× ' + partName(sv.gpus[0]) + (new Set(sv.gpus).size > 1 ? ' …' : '') + ' (' + sp.vram + ' GB, ' + sp.tf + ' TFLOPS)');
        sv.disks.forEach((d, i) => line('DISK ' + (i + 1) + ' ' + partName(d.p) + '  ' + t('dh.' + d.h) + (d.h === 3 && d.rb ? ' ' + fmtDur(d.rb) : ''), d.h === 2 ? 'err' : d.h ? 'wrn' : ''));
        if (!sv.disks.length) line('DISK   ' + t('scr.noDisk'), 'err');
        if (sv.enc) line('!! ' + t('scr.enc'), 'err');
        const rs = raidState(sv);
        line('RAID   ' + (sv.raid ? t('raidl.' + sv.raid) + ' · ' + fmtTb(sp.tb) + ' · ' + tolText(sp.tol) + ' · ' + t('raid.' + rs) : t('raid.none')), rs === 'lost' ? 'err' : rs === 'degraded' || rs === 'rebuild' ? 'wrn' : '');
        line('OS     ' + (sv.os ? t('os.' + sv.os) : '–'));
        line(t('scr.svc') + ' ' + (sv.svc ? t('svc.' + sv.svc) : '–'));
        const node = s.ai.nodes[sv.id];
        if (node) line(t('scr.ai') + ' ' + (node.why ? t('ai.why.' + node.why) : node.k === 'train' ? t('ai.nodeTrain', { f: node.tf }) : t('ai.nodeInfer', { i: node.i, u: node.u })), node.why ? 'wrn' : '');
        const net = !sv.nic ? t('scr.noNic') : !cableOf(s, sv.id, 'net') ? t('scr.noNetCable') : !sv.online ? t('scr.noRoute') : fmtMbps(sp.nic) + ' · online' + (sv.nf < 0.99 ? ' · ' + t('scr.congested', { p: Math.round(sv.nf * 100) }) : '');
        line(t('scr.net') + ' ' + net, sv.online ? (sv.nf < 0.99 ? 'wrn' : '') : 'wrn');
        line(t('scr.load') + ' ' + Math.round(sv.draw) + ' W · ' + sv.temp.toFixed(0) + ' °C' + (sv.temp >= C.T_THROTTLE ? ' · ' + t('scr.throttled') : ''), sv.temp >= C.T_THROTTLE ? 'err' : '');
        for (const l of postLines(sv)) if (l.cls === 'wrn') line(l.text, 'wrn');
        if (sv.job) line('▶ ' + t('job.' + sv.job.k, { v: jobName(sv.job.k, sv.job.v) }) + ' … ' + Math.round((1 - sv.job.left / sv.job.total) * 100) + ' %', 'hd');
      }
      body.appendChild(scr);

      // ----- ransomware: restore from the backup, or wipe and set up anew -----
      if (sv.enc) {
        const backup = Object.values(s.servers).some((v) => v.svc === 'backup' && v.pw === 'on' && v.online && !v.lost);
        body.appendChild(h('div', { class: 'card', style: 'margin-top:.5rem;border-color:var(--bad)' }, h('b', { class: 'bad' }, t('enc.title')),
          h('span', { class: 'small' }, t(backup ? 'enc.withBackup' : 'enc.noBackup')),
          h('div', { class: 'row right' },
            btn(t('enc.wipe'), () => send({ c: 'restore', server: id, how: 'wipe' }), { cls: 'small danger', id: 'enc-wipe' }),
            btn(t('enc.restore'), () => send({ c: 'restore', server: id, how: 'backup' }), { cls: 'small primary', disabled: !backup || sv.pw !== 'on' || !!sv.job, id: 'enc-restore' }))));
      }

      // ----- power -----
      const pw = h('div', { class: 'row', style: 'margin:.6rem 0' });
      if (sv.pw === 'off') pw.appendChild(btn([icon('power'), t('srv.on')], () => send({ c: 'power', server: id, on: true }), { cls: 'good', id: 'pw-on' }));
      else if (sv.pw === 'on') pw.append(btn([icon('power'), t('srv.shutdown')], () => send({ c: 'power', server: id, on: false }), { id: 'pw-off' }), btn(t('srv.hardOff'), () => send({ c: 'power', server: id, on: false, force: true }), { cls: 'danger', id: 'pw-kill' }));
      else if (sv.pw !== 'down') pw.appendChild(btn([icon('power'), t('srv.off')], () => send({ c: 'power', server: id, on: false, force: true }), { id: 'pw-off' }));
      body.appendChild(pw);

      if (sv.pw !== 'on') {
        const waiting = sv.contracts.map((cid) => s.contracts[cid]?.cust).filter(Boolean).join(', ');
        if (waiting) body.appendChild(h('p', { class: 'warn' }, t('srv.contractDown', { c: waiting })));
        return;
      }

      // ----- menus -----
      const tab = (m: Menu, label: string, mark = false) => h('button', { class: 'tab' + (menu === m ? ' on' : ''), 'data-id': 'tab-' + m, onclick: () => { menu = m; confirmRaid = null; ui.renderNow(); } }, label, mark ? h('span', { class: 'badge' }, '!') : null);
      body.appendChild(h('div', { class: 'tabs' },
        tab('raid', 'RAID', !sv.raid && !sv.job), tab('os', t('srv.os'), !!sv.raid && !sv.os && !sv.job), tab('svc', t('srv.svc'), !!sv.os && !sv.svc && !sv.job),
        isAiSvc(sv.svc) ? tab('job', t('srv.ai')) : tab('job', t('srv.contract'), !!sv.svc && !sv.contracts.length), tab('more', t('srv.more'))));

      const busy = !!sv.job;
      if (busy) body.appendChild(h('div', { class: 'row', style: 'margin-bottom:.5rem' }, h('span', null, t('job.' + sv.job!.k, { v: jobName(sv.job!.k, sv.job!.v) })), h('div', { class: 'meter grow' }, h('i', { style: `width:${Math.round((1 - sv.job!.left / sv.job!.total) * 100)}%` })), h('span', { class: 'dim' }, fmtDur(sv.job!.left))));

      if (menu === 'raid') {
        const sizes = sv.disks.map((d) => partOf(d.p, 'disk')?.tb ?? 0);
        body.appendChild(h('p', { class: 'dim small' }, t('srv.raidHelp')));
        const opts = h('div', { class: 'opts' });
        for (const lvl of RAID_LEVELS) {
          const info = raidInfo(lvl, sizes);
          const locked = (lvl === 'raid5' || lvl === 'raid10') && !s.research.done.includes('raid5');
          const sub = locked ? t('srv.needResearch') : info.valid ? fmtTb(info.tb) + ' · ' + tolText(info.tol) : t('srv.raidMin.' + lvl);
          opts.appendChild(h('button', { class: 'opt' + (sv.raid === lvl ? ' on' : ''), 'data-id': 'raid-' + lvl, disabled: busy || locked || !info.valid || sv.disks.some((d) => d.h >= 2), onclick: () => {
            if (sv.raid || sv.os) { confirmRaid = lvl; ui.renderNow(); } else send({ c: 'setRaid', server: id, level: lvl });
          } }, h('b', null, t('raidl.' + lvl)), h('span', null, sub)));
        }
        body.appendChild(opts);
        if (sv.disks.some((d) => d.h >= 2)) body.appendChild(h('p', { class: 'warn small' }, t('r.raid_bad_disk')));
        if (confirmRaid) {
          const lvl = confirmRaid;
          body.appendChild(h('div', { class: 'card', style: 'margin-top:.5rem;border-color:var(--bad)' }, h('b', null, t('srv.raidWipe', { l: t('raidl.' + lvl) })),
            h('div', { class: 'row right' }, btn(t('ui.cancel'), () => { confirmRaid = null; ui.renderNow(); }), btn(t('srv.raidDo'), () => { confirmRaid = null; send({ c: 'setRaid', server: id, level: lvl }); }, { cls: 'danger', id: 'raid-confirm' }))));
        }
      } else if (menu === 'os') {
        if (!sv.raid || sv.lost) body.appendChild(h('p', { class: 'warn' }, t('r.need_raid')));
        const opts = h('div', { class: 'opts' });
        for (const os of OS_LIST) {
          opts.appendChild(h('button', { class: 'opt' + (sv.os === os.id ? ' on' : ''), 'data-id': 'os-' + os.id, disabled: busy || !sv.raid || sv.lost || os.price > s.money, onclick: () => send({ c: 'installOs', server: id, os: os.id }) },
            h('b', null, t('os.' + os.id) + (os.price ? ' · ' + fmtMoney(os.price) : ' · ' + t('ui.free'))), h('span', null, os.services.map((x) => t('svc.' + x)).join(', '))));
        }
        body.appendChild(opts);
        if (sv.os) body.appendChild(h('p', { class: 'dim small' }, t('srv.osAgain')));
      } else if (menu === 'svc') {
        if (!sv.os) body.appendChild(h('p', { class: 'warn' }, t('r.need_os')));
        const opts = h('div', { class: 'opts' });
        // The services for the own AI come with its research and need a graphics card.
        const aiOk = s.research.done.includes('ai');
        for (const svc of [...SERVICES, ...(aiOk ? AI_SERVICES : [])]) {
          const ok = !!sv.os && osSupports(sv.os, svc);
          const noGpu = (isAiSvc(svc) || svc === 'gpu') && !sv.gpus.length;
          opts.appendChild(h('button', { class: 'opt' + (sv.svc === svc ? ' on' : ''), 'data-id': 'svc-' + svc, disabled: busy || !ok || noGpu || sv.lost, onclick: () => send({ c: 'installSvc', server: id, svc }) },
            h('b', null, t('svc.' + svc)), h('span', null, sv.os && !ok ? t('r.os_no_svc') : noGpu ? t('r.need_gpu') : t('svcd.' + svc))));
        }
        body.appendChild(opts);
      } else if (menu === 'job') {
        if (isAiSvc(sv.svc)) aiMenu(body, s, sv, send);
        else contractMenu(body, s, sv, send);
      } else {
        const inp = h('input', { type: 'text', value: sv.name, maxLength: 14, style: 'width:11rem' });
        body.appendChild(h('div', { class: 'col' },
          h('div', { class: 'row' }, h('span', { class: 'dim' }, t('srv.name')), inp, btn(t('ui.ok'), () => send({ c: 'name', server: id, name: inp.value }), { cls: 'small' })),
          h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('srv.throttle')), h('div', { class: 'small dim' }, t('srv.throttleHelp'))),
            btn(sv.thr ? t('ui.on') : t('ui.off'), () => send({ c: 'throttle', server: id, on: !sv.thr }), { cls: sv.thr ? 'on' : '', id: 'throttle' })),
          h('div', { class: 'kv' },
            h('span', null, t('sp.power')), h('span', null, Math.round(sv.draw) + ' W (' + t('sp.peak') + ' ' + sp.peak + ' W)'),
            h('span', null, t('sp.psu')), h('span', null, partName(sv.psu) + (sv.psuBad ? ' · ' + t('dh.2') : '')),
            h('span', null, t('sp.fan')), h('span', { class: sv.fanBad ? 'bad' : sv.fanWarn ? 'warn' : '' }, t(sv.fanBad ? 'dh.2' : sv.fanWarn ? 'dh.1' : 'dh.0')),
          ),
          h('p', { class: 'dim small' }, t('srv.swapHelp')),
          // A running, set-up server can become a blueprint that copies its setup too.
          h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', null, t('plan.saveSetup')), h('div', { class: 'small dim' }, t('plan.saveSetupHelp'))),
            btn(t('plan.save'), () => send({ c: 'planSave', server: id, name: (sv.svc ? t('svc.' + sv.svc) : 'Server') + ' ' + sp.cores + 'C', setup: true }), { cls: 'small', disabled: Object.keys(s.plans).length >= C.MAX_PLANS, id: 'plan-save' })),
        ));
      }
    },
  });

  function jobName(k: string, v: string): string {
    return k === 'raid' ? t('raidl.' + v) : k === 'os' ? t('os.' + v) : k === 'restore' ? t('enc.backup') : t('svc.' + v);
  }

  /** What the server does for the own AI: its share of the training, or its model instances and users. */
  function aiMenu(body: HTMLElement, s: SimState, sv: Server, send: (c: Cmd) => void) {
    const ai = s.ai, node = ai.nodes[sv.id];
    const status = node?.why ? h('p', { class: 'warn' }, t('ai.why.' + node.why)) : null;
    if (sv.svc === 'train') {
      const run = ai.run, ver = run ? aiVersion(run.v) : null;
      body.append(
        h('p', { class: 'dim small' }, t('ai.trainHelp')),
        status ?? h('div', { class: 'kv' },
          h('span', null, t('ai.share')), h('span', null, (node?.tf ?? 0) + ' / ' + ai.tf + ' TFLOPS'),
          h('span', null, t('ai.run')), h('span', null, run && ver ? ai.name + ' v' + run.v + ' · ' + Math.floor((run.done / ver.need) * 100) + ' %' : t('ai.noRun'))),
      );
    } else {
      const fit = ai.live ? aiFit(sv, ai.live) : 0;
      const lim = sv.inst;
      body.append(
        h('p', { class: 'dim small' }, t('ai.inferHelp')),
        status ?? h('div', { class: 'kv' },
          h('span', null, t('ai.model')), h('span', null, ai.live ? ai.name + ' v' + ai.live : '–'),
          h('span', null, t('ai.instances')), h('span', null, (node?.i ?? 0) + ' / ' + fit),
          h('span', null, t('ai.users')), h('span', null, String(node?.u ?? 0))),
        h('div', { class: 'row', style: 'margin-top:.5rem' }, h('span', { class: 'grow' }, h('b', null, t('ai.limit')), h('div', { class: 'small dim' }, t('ai.limitHelp'))),
          btn('−', () => send({ c: 'aiInst', server: sv.id, n: Math.max(0, (lim ?? fit) - 1) }), { cls: 'small', disabled: (lim ?? fit) <= 0, id: 'inst-minus' }),
          h('b', { style: 'min-width:3rem;text-align:center' }, lim === null ? t('ai.all') : String(lim)),
          btn('+', () => send({ c: 'aiInst', server: sv.id, n: lim === null ? null : lim + 1 >= fit ? null : lim + 1 }), { cls: 'small', disabled: lim === null, id: 'inst-plus' }),
          btn(t('ai.all'), () => send({ c: 'aiInst', server: sv.id, n: null }), { cls: 'small' + (lim === null ? ' on' : '') })),
      );
    }
    body.appendChild(h('div', { class: 'row right' }, btn(t('ai.open'), () => ui.openMgmt('ai'), { cls: 'small primary' })));
  }

  function contractMenu(body: HTMLElement, s: SimState, sv: Server, send: (c: Cmd) => void) {
    const mine = sv.contracts.map((id) => s.contracts[id]).filter((c): c is Contract => !!c);
    const before: Req[] = [];
    for (const cur of mine) {
      // Contracts are served in their order on the server; one that no longer fits says why.
      const miss = cur.up ? [] : unmetShared(sv, cur.req, before);
      before.push(cur.req);
      const av = availability(cur);
      body.appendChild(h('div', { class: 'card sel' },
        h('div', { class: 'row spread' }, h('h4', null, cur.cust, cur.geo ? h('span', { class: 'tag geo', title: t('ct.geoHelp') }, t('ct.geo')) : null), h('span', { class: 'good' }, fmtMoney(cur.pay) + '/h')),
        h('div', { class: 'row' }, reqTags(cur.req, tagKeys(miss))),
        h('div', { class: 'kv' },
          h('span', null, t('ct.quality')), cur.up ? h('span', { class: sv.q >= 0.9 ? 'good' : 'warn' }, Math.round(sv.q * 100) + ' %') : h('span', { class: 'bad' }, t('ct.notUp')),
          h('span', null, t('ct.avail')), h('span', { class: cur.breach ? 'bad' : '' }, (av * 100).toFixed(2) + ' % (' + t('ct.sla') + ' ' + (cur.sla * 100).toFixed(cur.sla >= 0.9999 ? 2 : 1) + ' %)'),
          h('span', null, t('ct.left')), h('span', null, fmtDur(cur.end - s.time)),
        ),
        h('div', { class: 'row right' }, miss.length ? h('span', { class: 'small bad grow' }, t('r.req_' + miss[0])) : null,
          btn(t('ct.unassign'), () => send({ c: 'assign', contract: cur.id, server: null, from: sv.id }), { cls: 'small ghost', id: 'unassign-' + cur.id }))));
    }
    if (mine.length) {
      // What the contracts together take from the server; the next one has to fit into the rest.
      const use = sharedUse(sv, before);
      const part = (label: string, k: keyof typeof use, fmt: (n: number) => string) =>
        h('span', { class: use[k].used > use[k].has ? 'bad' : use[k].used >= use[k].has ? 'warn' : '' }, label + ' ' + fmt(use[k].used) + ' / ' + fmt(use[k].has));
      body.appendChild(h('div', { class: 'row', style: 'margin:.2rem 0 .5rem;gap:.8rem' }, h('span', { class: 'dim' }, t('srv.used')),
        part(t('u.cores'), 'cores', (n) => String(n)), part('RAM', 'ram', (n) => n + ' GB'), part(t('srv.disk'), 'tb', fmtTb)));
    }
    if (!sv.svc) { body.appendChild(h('p', { class: 'warn' }, t('srv.needSvc'))); }
    // A geo-redundant contract is open here while its place in this server's city is free.
    const slot = siteOf(s, sv.id) === 'dc2' ? 'server2' : 'server';
    const open = Object.values(s.contracts).filter((c) => !sv.contracts.includes(c.id) && (c.geo ? !c[slot] : !c.server));
    if (!open.length) { if (!mine.length) body.appendChild(h('p', { class: 'dim' }, t('srv.noOpen'))); return; }
    if (mine.length) body.appendChild(h('h4', { style: 'margin:.4rem 0' }, t('srv.addMore')));
    const rows = open.map((c) => ({ c, miss: unmetShared(sv, c.req, before) })).sort((a, b) => a.miss.length - b.miss.length);
    const list = h('div', { class: 'col' });
    for (const { c, miss } of rows) {
      list.appendChild(h('div', { class: 'card' + (miss.length ? '' : ' sel') },
        h('div', { class: 'row spread' }, h('h4', null, c.cust, c.geo ? h('span', { class: 'tag geo', title: t('ct.geoHelp') }, t('ct.geo')) : null), h('span', { class: 'good' }, fmtMoney(c.pay) + '/h')),
        h('div', { class: 'row' }, reqTags(c.req, tagKeys(miss))),
        h('div', { class: 'row right' }, miss.length ? h('span', { class: 'small bad grow' }, t('r.req_' + miss[0])) : null,
          btn(t('ct.assign'), () => send({ c: 'assign', contract: c.id, server: sv.id }), { cls: 'small primary', disabled: miss.length > 0, id: 'assign-' + c.id }))));
    }
    body.appendChild(list);
  }
}
