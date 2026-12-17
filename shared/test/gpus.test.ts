import { describe, expect, it } from 'vitest';
import { AI_VERSIONS, C, LIQUID_LEVELS, PARTS, PDU_LEVELS, aiFit, cardTf, specs, trainTf } from '../src/index';
import { setup, type Build } from './helpers';

const eight = (gpu: string, psu = 'psu6500r'): Build => ({ case: 'case4g', mb: 'mb_g8', cpus: ['cpu_a32', 'cpu_a32'], ram: ['ram5_64', 'ram5_64'], psu, nic: 'nic10', gpus: Array(8).fill(gpu) });

describe('more graphics cards', () => {
  it('an inference card runs twice the instances but trains slowly', () => {
    const t = setup({ capital: 5_000_000 });
    t.s.research.done.push('gpu', 'ai', 'gpu2', 'infcard', 'platform2', 'dual', 'chassis4u');
    const inf = t.server(eight('inf48'), 'raid1', 'infer', 1);
    const g48 = t.server(eight('gpu48'), 'raid1', 'infer', 5);
    expect(aiFit(t.s.servers[inf], 4)).toBe(2 * aiFit(t.s.servers[g48], 4));
    expect(cardTf(PARTS.inf48 as never)).toBe(PARTS.inf48.kind === 'gpu' ? (PARTS.inf48 as { tf: number }).tf * C.INF_TRAIN : 0);
    expect(trainTf(t.s.servers[inf], 3)).toBeLessThan(trainTf(t.s.servers[g48], 3));
    expect(specs(t.s.servers[inf]).peak).toBeLessThan(specs(t.s.servers[g48]).peak);
  });

  it('the new generations need their research, and version 6 needs 120 GB cards', () => {
    expect(PARTS.gpu120.research).toBe('gpu3');
    expect(PARTS.gpu192.research).toBe('gpu4');
    expect(AI_VERSIONS.at(-1)!.v).toBe(6);
    expect(AI_VERSIONS.at(-1)!.vram).toBe(120);
    expect(PDU_LEVELS.at(-1)!.research).toBe('gpu4');
    expect(LIQUID_LEVELS.at(-1)!.research).toBe('gpu4');
    const t = setup({ capital: 5_000_000 });
    expect(t.cmd({ c: 'order', parts: { gpu192: 1 }, express: false })).toBe(false);
  });

  it('a GPU bridge makes training in a rack faster when two servers train there', () => {
    const t = setup({ capital: 5_000_000 });
    t.s.research.done.push('gpu', 'ai', 'gpu2', 'pdu2', 'liquid', 'platform2', 'dual', 'chassis4u');
    for (let i = 0; i < PDU_LEVELS.length - 2; i++) t.cmd({ c: 'upgrade', what: 'pdu', target: 'closet:0' });
    t.cmd({ c: 'upgrade', what: 'liquid', target: 'closet:0' }); t.cmd({ c: 'upgrade', what: 'liquid', target: 'closet:0' });
    t.server(eight('gpu80'), 'raid1', 'train', 1);
    t.server(eight('gpu80'), 'raid1', 'train', 5);
    t.s.ai.ver = 4;
    t.cmd({ c: 'aiTrain' });
    t.run(2);
    const plain = t.s.ai.tf;
    expect(t.cmd({ c: 'upgrade', what: 'cluster', target: 'closet:0' })).toBe(false);
    t.s.research.done.push('cluster');
    expect(t.cmd({ c: 'upgrade', what: 'cluster', target: 'closet:0' })).toBe(true);
    t.run(2);
    expect(t.s.ai.tf).toBeCloseTo(plain * C.CLUSTER_BOOST, -1);
  });
});
