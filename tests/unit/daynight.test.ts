import { describe, expect, it } from 'vitest';
import { CLOCKS, lightingValues, clockLabel, damp, stepNightBlend } from '../../src/core/daynight';

describe('daynight', () => {
  it('damp 单调趋近目标值', () => {
    let v = 0;
    for (let i = 0; i < 50; i++) v = damp(v, 1, 4, 0.016);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(1);
    expect(damp(1, 1, 4, 0.016)).toBeCloseTo(1, 12);
  });

  it('stepNightBlend 向目标推进：开灯趋向 1，关灯趋向 0', () => {
    const opening = stepNightBlend(0, true, 0.1);
    expect(opening).toBeCloseTo(1 - Math.exp(-0.4), 6);
    const closing = stepNightBlend(1, false, 0.1);
    expect(closing).toBeCloseTo(Math.exp(-0.4), 6);
    expect(closing).toBeLessThan(1);
  });

  it('多次步进后收敛到目标', () => {
    let v = 0;
    for (let i = 0; i < 200; i++) v = stepNightBlend(v, true, 0.05);
    expect(v).toBeCloseTo(1, 6);
  });

  it('时钟标签与昼夜对应', () => {
    expect(clockLabel(true)).toBe(CLOCKS.dusk);
    expect(clockLabel(false)).toBe(CLOCKS.day);
  });

  it('光照参数随混合值线性插值', () => {
    expect(lightingValues(0)).toEqual({
      hemiIntensity: 2.05,
      sunIntensity: 2.6,
      fogDensity: 0.0065,
      haloOpacity: 0.1,
    });
    expect(lightingValues(1)).toEqual({
      hemiIntensity: expect.closeTo(1.2, 10),
      sunIntensity: expect.closeTo(0.88, 10),
      fogDensity: expect.closeTo(0.0085, 10),
      haloOpacity: 1,
    });
    expect(lightingValues(0.5).hemiIntensity).toBeCloseTo(2.05 - 0.425, 6);
  });
});
