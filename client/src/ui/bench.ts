// Workbench: assemble servers from the parts in the store.
import { C, PART_LIST, canInstall, partOf, partPrice, shipping, planParts, specs, type Part, type PartKind, type Plan, type Server } from '@dcs/shared';
import { audio } from '../audio';
import { btn, fmtMoney, h } from '../dom';
import { t } from '../i18n';
import { buildSig, fmtTb, partInfo, partName, postLines, specLine } from './parts';
import type { UI } from './ui';

const KIND_ORDER: PartKind[] = ['case', 'mb', 'cpu', 'ram', 'disk', 'psu', 'nic', 'gpu', 'switch', 'fan'];

export function openBench(ui: UI, serverId?: string) {
  const game = ui.game;
  let sel = serverId ?? '';
  /** Self-test results the player has asked for: server id -> build signature. */
  const tested = new Map<string, string>();
  /** Co-op answers arrive a moment later: remember what the last click was waiting for. */
  let wantSlot = -1;
  let closeWhenHolding = false;
  /** The name field for a new blueprint is open. */
  let naming = false;

  ui.show({
    id: 'bench', title: t('bench.title'), icon: 'bench', wide: true,
    render: (body) => {
      const ses = game.session;
      if (!ses) return;
      const s = ses.state;
      const send = (c: Parameters<typeof ses.send>[0]) => { ses.send(c); ui.renderNow(); };
      const slots: (Server | null)[] = [null, null];
      for (const v of Object.values(s.servers)) if (v.loc.t === 'bench' && v.loc.slot < 2) slots[v.loc.slot] = v;
      if (closeWhenHolding && s.players[ses.me]?.hold) { ui.close(); return; }
      if (wantSlot >= 0 && slots[wantSlot]) { sel = slots[wantSlot]!.id; wantSlot = -1; }
      if (!s.servers[sel] || s.servers[sel].loc.t !== 'bench') sel = (slots[0] ?? slots[1])?.id ?? '';
      const sv = s.servers[sel] as Server | undefined;
      const free = slots.findIndex((x) => !x);

      // ----- left: the bench with its two places -----
      const left = h('div', { class: 'col' });
      left.appendChild(h('div', { class: 'row' }, slots.map((x, i) => x
        ? btn(x.name, () => { sel = x.id; ui.renderNow(); }, { cls: x.id === sel ? 'on' : '' })
        : h('span', { class: 'tag' }, t('bench.place', { n: i + 1 }) + ': ' + t('bench.free')))));
      if (free >= 0) {
        const cases = PART_LIST.filter((p) => p.kind === 'case' && (s.inv[p.id] ?? 0) > 0);
        left.appendChild(h('div', { class: 'row' }, h('span', { class: 'dim' }, t('bench.newCase')),
          cases.length ? cases.map((p) => btn(p.name + ' (' + s.inv[p.id] + ')', () => { wantSlot = free; send({ c: 'benchNew', case: p.id, slot: free }); }, { cls: 'small primary', id: 'new-' + p.id })) : h('span', { class: 'small warn' }, t('bench.noCase'))));
      }
      left.appendChild(plans());
      if (sv) left.appendChild(chassis(sv));
      else left.appendChild(h('p', { class: 'dim' }, t('bench.empty')));

      /** Saved builds: one click puts a copy on the bench, or orders what is missing for it. */
      function plans(): HTMLElement {
        const list = Object.values(s.plans);
        const box = h('div', { class: 'col plans' });
        const head = h('div', { class: 'row' }, h('b', { class: 'grow' }, t('plan.title')));
        if (sv && !naming && !s.call) head.appendChild(btn(t('plan.save'), () => { naming = true; ui.renderNow(); }, { cls: 'small', disabled: list.length >= C.MAX_PLANS, id: 'plan-save' }));
        box.appendChild(head);
        if (sv && naming) {
          const inp = h('input', { type: 'text', value: sv.name, maxLength: 20, style: 'width:10rem' }) as HTMLInputElement;
          box.appendChild(h('div', { class: 'row' }, inp,
            btn(t('ui.ok'), () => { naming = false; send({ c: 'planSave', server: sv.id, name: inp.value, setup: false }); }, { cls: 'small primary', id: 'plan-ok' }),
            btn(t('ui.cancel'), () => { naming = false; ui.renderNow(); }, { cls: 'small' })));
          setTimeout(() => inp.focus(), 0);
        }
        if (!list.length) box.appendChild(h('span', { class: 'small dim' }, t('plan.none')));
        for (const p of list) {
          const missing: Record<string, number> = {};
          for (const [id, n] of Object.entries(planParts(p))) { const m = n - (s.inv[id] ?? 0); if (m > 0) missing[id] = m; }
          const nMiss = Object.values(missing).reduce((a, b) => a + b, 0);
          const cost = Object.entries(missing).reduce((a, [id, n]) => a + partPrice(s, id) * n, 0) + (nMiss ? shipping(s) : 0);
          const setup = p.raid ? [t('raidl.' + p.raid), p.os ? t('os.' + p.os) : '', p.svc ? t('svc.' + p.svc) : ''].filter(Boolean).join(' · ') : t('plan.noSetup');
          box.appendChild(h('div', { class: 'item' },
            h('div', { class: 'grow' }, h('b', null, p.name), h('div', { class: 'small dim' }, specLine(asServer(p)) + ' · ' + setup),
              nMiss ? h('div', { class: 'small warn' }, t('plan.missing', { n: nMiss })) : null),
            nMiss ? btn(t('plan.order', { n: fmtMoney(cost) }), () => send({ c: 'order', parts: missing, express: false }), { cls: 'small', disabled: cost > s.money, id: 'plan-order-' + p.id })
              : btn(t('plan.build'), () => { wantSlot = free; send({ c: 'planBuild', id: p.id, slot: free }); }, { cls: 'small primary', disabled: free < 0, id: 'plan-build-' + p.id }),
            btn('×', () => send({ c: 'planDel', id: p.id }), { cls: 'small ghost', title: t('plan.delete') })));
        }
        return box;
      }

      function chassis(v: Server): HTMLElement {
        const mb = partOf(v.mb, 'mb');
        const cs = partOf(v.case, 'case')!;
        const sp = specs(v);
        const slot = (label: string | null, kind: PartKind, i: number, bad = false) => label
          ? h('button', { class: 'slot full' + (bad ? ' bad' : ''), title: t('bench.remove'), onclick: () => send({ c: 'benchRemove', server: v.id, kind, i }) }, label)
          : h('span', { class: 'slot' }, '–');
        const row = (lbl: string, ...kids: (HTMLElement | HTMLElement[])[]) => h('div', { class: 'slotrow' }, h('span', { class: 'lbl' }, lbl), kids);
        const sata = v.disks.map((d, i) => ({ d, i })).filter((x) => partOf(x.d.p, 'disk')?.dtype !== 'nvme');
        const nvme = v.disks.map((d, i) => ({ d, i })).filter((x) => partOf(x.d.p, 'disk')?.dtype === 'nvme');
        const short = (id: string) => partName(id).replace(/^(HDD|SSD|NVMe) /, '$1 ');
        const el = h('div', { class: 'chassis' },
          h('div', { class: 'row spread' }, h('b', null, v.name + ' · ' + cs.name), h('span', { class: 'dim small' }, t('bench.tapRemove'))),
          row(t('kind1.mb'), slot(mb ? mb.name : null, 'mb', 0)),
          row(t('kind1.cpu'), Array.from({ length: mb?.cpuSlots ?? 1 }, (_, i) => slot(v.cpus[i] ? partName(v.cpus[i]) : null, 'cpu', i))),
          row(t('kind1.ram'), mb ? Array.from({ length: mb.ramSlots }, (_, i) => slot(v.ram[i] ? partName(v.ram[i]).replace('DDR', 'D') : null, 'ram', i)) : [h('span', { class: 'dim small' }, t('bench.mbFirst'))]),
          row(t('kind1.disk'), Array.from({ length: cs.bays }, (_, i) => slot(sata[i] ? short(sata[i].d.p) : null, 'disk', sata[i]?.i ?? 0, sata[i]?.d.h === 2))),
          mb && mb.nvmeSlots ? row('NVMe', Array.from({ length: mb.nvmeSlots }, (_, i) => slot(nvme[i] ? short(nvme[i].d.p) : null, 'disk', nvme[i]?.i ?? 0, nvme[i]?.d.h === 2))) : [],
          row(t('kind1.psu'), slot(v.psu ? partName(v.psu) : null, 'psu', 0, v.psuBad > 0)),
          row(t('kind1.nic'), slot(v.nic ? partName(v.nic) : null, 'nic', 0)),
          sp.gpuSlots ? row(t('kind1.gpu'), Array.from({ length: sp.gpuSlots }, (_, i) => slot(v.gpus[i] ? partName(v.gpus[i]).replace('Vektor ', '') : null, 'gpu', i, v.gpuH[i] === 2))) : [],
        );
        const over = sp.psuCap > 0 && sp.peak > sp.psuCap;
        const info = h('div', { class: 'kv' },
          h('span', null, t('sp.cpu')), h('span', null, sp.cores + ' ' + t('u.cores') + ' · ' + sp.ghz.toFixed(1) + ' GHz'),
          h('span', null, t('sp.ram')), h('span', null, sp.ram + ' GB'),
          h('span', null, t('sp.disk')), h('span', null, v.disks.length + ' × · ' + fmtTb(sp.rawTb) + ' ' + t('sp.raw')),
          sp.gpus ? [h('span', null, t('sp.gpu')), h('span', null, sp.gpus + ' × · ' + sp.vram + ' GB · ' + sp.tf + ' TFLOPS')] : [],
          h('span', null, t('sp.power')), h('span', { class: over ? 'bad' : '' }, sp.peak + ' W ' + t('sp.of') + ' ' + (sp.psuCap || '–') + ' W'),
          h('span', null, t('sp.height')), h('span', null, sp.units + ' ' + t('u.he')),
        );
        const isTested = tested.get(v.id) === buildSig(v);
        const lines = isTested ? postLines(v) : [];
        const screen = h('div', { class: 'screen', 'data-id': 'post' },
          !isTested ? h('div', { class: 'dimm' }, t('bench.notTested'))
            : [h('div', { class: lines.some((l) => l.cls === 'err') ? 'err' : 'hd' }, lines.some((l) => l.cls === 'err') ? t('post.failed') : t('post.passed')),
              lines.map((l) => h('div', { class: l.cls }, l.text))]);
        const acts = h('div', { class: 'row' },
          btn(t('bench.test'), () => { tested.set(v.id, buildSig(v)); send({ c: 'benchTest', server: v.id }); }, { cls: 'primary', id: 'test' }),
          btn(t('bench.take'), () => { closeWhenHolding = true; send({ c: 'grab', id: v.id }); }, { cls: 'good', id: 'take' }),
          // What belongs to a customer is neither taken apart nor sold.
          s.call ? null : btn(t('bench.scrap'), () => send({ c: 'scrap', server: v.id }), { cls: 'ghost', id: 'scrap' }),
        );
        return h('div', { class: 'col' }, el, info, screen, acts);
      }

      // ----- right: the parts store -----
      const right = h('div', { class: 'col', 'data-scroll': 'store' });
      right.appendChild(h('h3', null, t('bench.store')));
      let any = false;
      for (const kind of KIND_ORDER) {
        const parts = PART_LIST.filter((p) => p.kind === kind && (s.inv[p.id] ?? 0) > 0);
        if (!parts.length) continue;
        any = true;
        right.appendChild(h('div', { class: 'dim small' }, t('kind.' + kind)));
        for (const p of parts) right.appendChild(storeRow(p));
      }
      if (!any) right.appendChild(h('p', { class: 'dim' }, t('bench.storeEmpty')));

      function storeRow(p: Part): HTMLElement {
        const why = sv && p.kind !== 'case' && p.kind !== 'switch' && p.kind !== 'fan' ? canInstall(sv, p.id) : 'x';
        const canTake = p.kind === 'disk' || p.kind === 'psu' || p.kind === 'fan' || p.kind === 'gpu' || p.kind === 'switch';
        return h('div', { class: 'item' },
          h('div', { class: 'grow' }, h('b', null, partName(p.id) + '  ×' + s.inv[p.id]), h('span', { class: 'small dim' }, partInfo(p))),
          p.kind !== 'case' && p.kind !== 'switch' && p.kind !== 'fan'
            ? btn(t('bench.install'), () => { audio.play('click', 0.6); send({ c: 'benchAdd', server: sel, part: p.id }); }, { cls: 'small primary', disabled: !sv || why !== null, title: why && why !== 'x' ? t('r.bench_' + why) : '', id: 'add-' + p.id }) : null,
          canTake ? btn(t('bench.hand'), () => { closeWhenHolding = true; send({ c: 'take', part: p.id }); }, { cls: 'small', id: 'hand-' + p.id }) : null,
          s.call ? null : btn(t('bench.sell', { n: fmtMoney(Math.round(p.price * 0.5)).replace('CHF ', '') }), () => send({ c: 'sell', part: p.id, n: 1 }), { cls: 'small ghost' }),
        );
      }

      body.appendChild(h('div', { class: 'bench' }, left, right));
    },
  });
}

/** A blueprint as a server, to describe it with the same words as a real one. */
function asServer(p: Plan): Server {
  return { ...p, disks: p.disks.map((d) => ({ p: d, h: 0 })), gpuH: p.gpus.map(() => 0) } as unknown as Server;
}
