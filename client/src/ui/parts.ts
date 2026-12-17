// Texts about parts and servers that several panels share.
import { PARTS, fiberSite, partOf, postCheck, specs, type Part, type Server, type SimState } from '@dcs/shared';
import { partName, rackLabel } from '../actions';
import { fmtMbps } from '../dom';
import { t } from '../i18n';

/** One line of key data for a part, e.g. "Sockel FX1 · 8 Kerne · 3.6 GHz". */
export function partInfo(p: Part): string {
  return partSpec(p) + (p.kind === 'disk' || p.kind === 'psu' || p.kind === 'gpu' ? ' · ' + relText(p.rel ?? 1) : '');
}

/** Reliability in words: enterprise parts fail rarely, cheap ones more often. */
export const relText = (rel: number) => t(rel < 0.7 ? 'rel.high' : rel > 1.1 ? 'rel.low' : 'rel.normal');

function partSpec(p: Part): string {
  switch (p.kind) {
    case 'case': return t('pi.case', { u: p.u, b: p.bays }) + (p.gpuMax ? ' · ' + t('pi.gpuSlots', { n: p.gpuMax }) : '');
    case 'mb': return t('pi.mb', { s: p.socket, r: p.ramType, n: p.ramSlots, c: p.cpuSlots }) + (p.nvmeSlots ? ' · ' + t('pi.nvme', { n: p.nvmeSlots }) : '') + (p.gpuSlots ? ' · ' + t('pi.gpuSlots', { n: p.gpuSlots }) : '') + (p.minU > 1 ? ' · ' + t('pi.minU', { u: p.minU }) : '');
    case 'cpu': return t('pi.cpu', { s: p.socket, c: p.cores, g: p.ghz.toFixed(1), w: p.watts });
    case 'ram': return p.ramType + ' · ' + p.gb + ' GB';
    case 'disk': return p.dtype.toUpperCase() + ' · ' + p.tb + ' TB' + (p.dtype === 'nvme' ? ' · ' + t('pi.nvmeSlot') : '');
    case 'psu': return p.cap + ' W' + (p.redundant ? ' · ' + t('pi.redundant') : '');
    case 'nic': return fmtMbps(p.mbps);
    case 'gpu': return t('pi.gpu', { g: p.vram, f: p.tf, w: p.watts }) + (p.inf ? ' · ' + t('pi.inf') : '');
    case 'switch': return t('pi.switch', { n: p.ports, s: fmtMbps(p.mbps) });
    case 'fan': return t('pi.fan');
  }
}

export interface Line { text: string; cls?: string }

/** The result of a power-on self-test in words. */
export function postLines(sv: Server): Line[] {
  const res = postCheck(sv);
  const mb = partOf(sv.mb, 'mb');
  const cs = partOf(sv.case, 'case');
  const sp = specs(sv);
  const out: Line[] = [];
  for (const e of res.errors) {
    const badCpu = partOf(sv.cpus.find((c) => partOf(c, 'cpu')?.socket !== mb?.socket), 'cpu');
    const badRam = partOf(sv.ram.find((r) => partOf(r, 'ram')?.ramType !== mb?.ramType), 'ram');
    out.push({ cls: 'err', text: '✗ ' + t('post.' + e, {
      cpu: badCpu?.name ?? '', a: e === 'cpu_socket' ? badCpu?.socket ?? '' : e === 'ram_type' ? badRam?.ramType ?? '' : e === 'mb_case' ? mb?.minU ?? '' : sp.peak,
      b: e === 'cpu_socket' ? mb?.socket ?? '' : e === 'ram_type' ? mb?.ramType ?? '' : e === 'mb_case' ? cs?.u ?? '' : sp.psuCap, ram: badRam?.name ?? '',
    }) });
  }
  for (const w of res.warnings) out.push({ cls: 'wrn', text: '! ' + t('post.' + w) });
  return out;
}

/** Signature of a build, to know whether a self-test result is still current. */
export const buildSig = (sv: Server) => [sv.case, sv.mb, sv.cpus.join(), sv.ram.join(), sv.disks.map((d) => d.p + d.h).join(), sv.psu, sv.psuBad, sv.nic, sv.fanBad, (sv.gpus ?? []).join()].join('|');

/** Name of anything a cable can be plugged into. */
export function devName(s: SimState, d: string): string {
  if (d === 'router') return t('o.router');
  if (fiberSite(d)) return t('o.fiber');
  if (d.startsWith('pdu:')) return 'PDU ' + rackLabel(d.slice(4));
  const sv = s.servers[d];
  if (sv) return sv.name;
  const sw = s.switches[d];
  if (sw) return (PARTS[sw.model]?.name ?? 'Switch') + ' (' + rackLabel(sw.rack) + ')';
  return d;
}

/** Port speed of a device in Mbit/s. */
export function portSpeed(s: SimState, d: string): number {
  if (d === 'router' || fiberSite(d)) return Infinity;
  const sv = s.servers[d];
  if (sv) return partOf(sv.nic, 'nic')?.mbps ?? 0;
  const sw = s.switches[d];
  return sw ? partOf(sw.model, 'switch')?.mbps ?? 0 : 0;
}

/** Short hardware summary of a server. */
export function specLine(sv: Server): string {
  const sp = specs(sv);
  return `${sp.cores} ${t('u.cores')} · ${sp.ghz.toFixed(1)} GHz · ${sp.ram} GB · ${sv.raid ? fmtTb(sp.tb) : fmtTb(sp.rawTb)}`;
}
export const fmtTb = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10) + ' TB';
export { partName };
