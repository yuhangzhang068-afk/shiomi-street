import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng';

describe('rng.createRng', () => {
  it('同一种子产生同一序列（世界生成可复现）', () => {
    const a = createRng(15081991);
    const b = createRng(15081991);
    const seqA = [a.rand(), a.rand(), a.rand()];
    const seqB = [b.rand(), b.rand(), b.rand()];
    expect(seqA).toEqual(seqB);
    expect(seqA[0]).toBeCloseTo(0.298285944852978, 12);
    expect(seqA[1]).toBeCloseTo(0.6484243760351092, 12);
    expect(seqA[2]).toBeCloseTo(0.820587812922895, 12);
  });

  it('不同种子序列不同，输出落在 [0,1)', () => {
    const r = createRng(7);
    const values = Array.from({ length: 100 }, () => r.rand());
    expect(new Set(values).size).toBe(100);
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('range 线性映射到给定区间', () => {
    const r = createRng(15081991);
    r.rand();
    r.rand();
    r.rand();
    expect(r.range(-2, 3)).toBeCloseTo(-1.173132727155462, 12);
  });

  it('pick 用当前随机数选择元素', () => {
    const r = createRng(15081991);
    r.rand();
    r.rand();
    r.rand();
    r.range(-2, 3);
    expect(r.pick(['a', 'b', 'c'])).toBe('b');
  });
});
