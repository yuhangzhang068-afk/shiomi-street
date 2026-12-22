import { describe, expect, it } from 'vitest';
import {
  hysteresis,
  isOnVistaDeck,
  isWalkable,
  pathElevation,
  SHRINE_COLLIDERS,
  VISTA_DECK,
  VISTA_PROW,
  vistaDeckElevation,
} from '../../src/core/chunks';
import { canPass } from '../../src/core/collision';
import { districtFor } from '../../src/core/navigation';
import { solarAt, VISTA_MINUTES } from '../../src/core/vista';
import { fbm, terrainColor } from '../../src/world/terrain';

describe('F3 滞回、神社碰撞、观景台与地形混合', () => {
  it('hysteresis：进出阈值带内不反复切换', () => {
    expect(hysteresis(80, false, 82, 96)).toBe(true);
    expect(hysteresis(83, false, 82, 96)).toBe(false);
    expect(hysteresis(90, true, 82, 96)).toBe(true);
    expect(hysteresis(97, true, 82, 96)).toBe(false);
    expect(96 / 82).toBeGreaterThanOrEqual(1.15);
  });

  it('神社社殿与赛钱箱基础碰撞：阻挡穿中线，保留两侧绕行通道', () => {
    const rects = SHRINE_COLLIDERS.map((r) => [r[0], r[1], r[2], r[3]] as const);
    expect(canPass(0, -208.4, rects)).toBe(false);
    expect(canPass(0, -205.1, rects)).toBe(false);
    expect(canPass(3.55, -208.4, rects)).toBe(true);
    expect(canPass(-3.55, -208.4, rects)).toBe(true);
    expect(canPass(0, -211.9, rects)).toBe(true);
  });

  it('汐见观景台：可行走、高度连续抬升、地段识别正确', () => {
    expect(isOnVistaDeck(0, -256)).toBe(false);
    expect(isOnVistaDeck(5, -257)).toBe(true);
    expect(isOnVistaDeck(15, -254)).toBe(true);
    expect(isOnVistaDeck(25, -254)).toBe(true);
    expect(isWalkable(20, -254)).toBe(true);
    expect(isWalkable(28, -254)).toBe(false);
    expect(vistaDeckElevation(12, -254)).toBeCloseTo(VISTA_DECK.y, 4);
    expect(vistaDeckElevation(22, -254)).toBeCloseTo(VISTA_PROW.y, 4);
    expect(pathElevation(22, -254)).toBeCloseTo(VISTA_PROW.y, 4);
    expect(districtFor(-254, 15).name).toBe('汐见观景台');
    expect(districtFor(-254, 0).name).toBe('山坡小径');
  });

  it('solarAt：日出东升、日落西沉、体积光在晨昏达到峰值', () => {
    const sr = solarAt(VISTA_MINUTES.sunrise);
    const day = solarAt(VISTA_MINUTES.day);
    const ss = solarAt(VISTA_MINUTES.sunset);
    const ni = solarAt(VISTA_MINUTES.night);
    expect(sr.preset).toBe('sunrise');
    expect(day.preset).toBe('day');
    expect(ss.preset).toBe('sunset');
    expect(ni.preset).toBe('night');
    expect(sr.sunDir[0]).toBeGreaterThan(0.5);
    expect(ss.sunDir[0]).toBeLessThan(-0.5);
    expect(day.sunDir[1]).toBeGreaterThan(sr.sunDir[1]);
    expect(sr.godRay).toBeGreaterThan(day.godRay);
    expect(ss.godRay).toBeGreaterThan(day.godRay);
    expect(ni.cityGlow).toBeGreaterThan(day.cityGlow);
  });

  it('terrainColor：草地/泥土/石板按噪声与坡度混合，非整块单色', () => {
    const grassA = terrainColor(-18, 2, -220, 18, 0.1);
    const dirt = terrainColor(3, 1, -220, 1.8, 0.15);
    const rock = terrainColor(-20, -1, -135, 16, 0.72);
    for (const rgb of [grassA, dirt, rock]) {
      for (const ch of rgb) {
        expect(ch).toBeGreaterThanOrEqual(0);
        expect(ch).toBeLessThanOrEqual(1);
      }
    }
    expect(dirt[0]).toBeGreaterThan(grassA[0]);
    expect(rock[2]).toBeGreaterThan(dirt[2]);
    // 采样多处草地，确认不是单一固定平绿
    const samples = [
      [-18, -220],
      [-26, -228],
      [-34, -236],
      [-42, -248],
      [-22, -210],
    ].map(([x, z]) => terrainColor(x!, 3, z!, 20, 0.1));
    let maxSpread = 0;
    for (let i = 1; i < samples.length; i++) {
      const a = samples[0]!;
      const b = samples[i]!;
      maxSpread = Math.max(maxSpread, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    }
    expect(maxSpread).toBeGreaterThan(0.03);
    expect(fbm(1.2, 3.4)).toBeGreaterThanOrEqual(0);
    expect(fbm(1.2, 3.4)).toBeLessThanOrEqual(1);
  });
});
