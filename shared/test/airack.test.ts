import { describe, expect, it } from 'vitest';
import { C, LIQUID_LEVELS, PDU_LEVELS, specs } from '../src/index';
import { setup, type Build } from './helpers';

/** The biggest AI server: eight X80 cards in the GPU case on the Tensor G8 board. */
const big: Build = { case: 'case4g', mb: 'mb_g8', cpus: ['cpu_a32', 'cpu_a32'], ram: ['ram5_64', 'ram5_64'], psu: 'psu6500r', nic: 'nic10', gpus: Array(8).fill('gpu80') };

describe('a rack full of AI servers', () => {
  it('runs four 8-GPU servers at full load with a big PDU and liquid cooling', () => {
    const t = setup({ capital: 5_000_000 });
    t.s.research.done.push('gpu', 'ai', 'gpu2', 'gpu3', 'gpu4', 'pdu2', 'liquid', 'platform2', 'dual', 'chassis4u');
    const rack = 'closet:0';
    // The power strip goes up to the AI level, the rack gets the bigger liquid loop.
    for (let i = 0; i < PDU_LEVELS.length - 1; i++) expect(t.cmd({ c: 'upgrade', what: 'pdu', target: rack })).toBe(true);
    expect(t.s.racks[rack].pdu).toBe(PDU_LEVELS.length - 1);
    for (let i = 0; i < LIQUID_LEVELS.length - 1; i++) expect(t.cmd({ c: 'upgrade', what: 'liquid', target: rack })).toBe(true);
    const ids = [1, 5, 9, 13].map((u) => t.server(big, 'raid1', 'train', u));
    const sp = specs(t.s.servers[ids[0]]);
    expect(sp.gpus).toBe(8);
    expect(sp.peak).toBeLessThanOrEqual(6500);
    // Version 5 is a long run, so the cards stay busy the whole time.
    t.s.ai.ver = 4;
    expect(t.cmd({ c: 'aiTrain' })).toBe(true);
    t.run(30);
    const r = t.s.racks[rack];
    expect(r.trip).toBe(false);
    expect(r.load).toBeGreaterThan(20000);
    expect(r.load).toBeLessThanOrEqual(PDU_LEVELS[r.pdu].cap);
    expect(t.s.ai.tf).toBe(4 * 8 * 260);
    // The closet's little air cooling copes, because the water loop takes the heat.
    expect(t.s.rooms.closet.temp).toBeLessThan(C.T_THROTTLE);
    expect(ids.every((id) => t.s.servers[id].pw === 'on')).toBe(true);
    // 32 cards in one rack: the challenge is done.
    expect(t.s.chal).toContain('airack');
  });

  it('needs the research for the AI power strips and the liquid loop', () => {
    const t = setup({ capital: 5_000_000 });
    t.s.research.done.push('pdu2');
    const rack = 'closet:0';
    t.cmd({ c: 'upgrade', what: 'pdu', target: rack });
    t.cmd({ c: 'upgrade', what: 'pdu', target: rack });
    expect(t.cmd({ c: 'upgrade', what: 'pdu', target: rack })).toBe(false);
    expect(t.cmd({ c: 'upgrade', what: 'liquid', target: rack })).toBe(false);
    t.s.research.done.push('gpu', 'liquid');
    expect(t.cmd({ c: 'upgrade', what: 'pdu', target: rack })).toBe(true);
    expect(t.cmd({ c: 'upgrade', what: 'pdu', target: rack })).toBe(false);
    expect(t.cmd({ c: 'upgrade', what: 'liquid', target: rack })).toBe(true);
  });
});
