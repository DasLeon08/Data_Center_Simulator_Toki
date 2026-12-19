// GPU cloud contracts pay back their hardware about as fast as other customers (7.7).
import { describe, expect, it } from 'vitest';
import { RESEARCH, makeOffer, newGame, referenceBuild } from '../src/index';

const payback = (rep: number, svc: string) => {
  const s = newGame({ mode: 'endless', seed: 5, calm: false });
  s.research.done = RESEARCH.map((r) => r.id);
  s.rep = rep;
  let pay = 0, price = 0;
  for (let i = 0; i < 400; i++) {
    const o = makeOffer(s, 'o' + i, { svc: svc as never });
    const b = referenceBuild(o.req, s.research.done);
    if (b) { pay += o.pay; price += b.price; }
  }
  return price / pay;
};

describe('GPU cloud pay', () => {
  it('pays back within about a game day, like web servers, and better with a good name', () => {
    const gpu = payback(20, 'gpu'), web = payback(20, 'web');
    expect(gpu).toBeLessThan(30);
    expect(gpu / web).toBeLessThan(1.5);
    expect(payback(60, 'gpu')).toBeLessThan(gpu);
  });
});
