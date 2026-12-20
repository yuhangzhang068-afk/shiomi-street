import { describe, expect, it } from 'vitest';
import {
  BRIDGE_ARCH,
  CASTLE_HEIGHT,
  CHUNKS,
  chunkAt,
  chunksNear,
  chunksToUnload,
  hillsideCenterX,
  isWalkable,
  lampSpots,
  pathCorridor,
  pathElevation,
  pathLength,
  pathProgress,
  ridgeHeight,
  ridgeProfile,
  SHRINE_PLATFORM,
} from '../../src/core/chunks';

describe('chunks 世界路径', () => {
  it('分段覆盖街道到古堡，锚点与 WORLD_PATH 一致', () => {
    expect(CHUNKS.map((c) => c.id)).toEqual(['street', 'bridge', 'shrine', 'hillside', 'castle']);
    expect(chunkAt(50).id).toBe('street');
    expect(chunkAt(-128).id).toBe('bridge');
    expect(chunkAt(-180).id).toBe('shrine');
    expect(chunkAt(-230).id).toBe('hillside');
    expect(chunkAt(-280).id).toBe('castle');
    expect(chunkAt(-400).id).toBe('castle');
    expect(chunkAt(-128).hero).toBe('hero_bridge.glb');
    expect(chunkAt(-180).hero).toBe('hero_torii_steps.glb');
    expect(chunkAt(-280).hero).toBe('hero_castle.glb');
  });

  it('地面高度：桥拱、石阶、山坡与山顶连续抬升', () => {
    expect(pathElevation(0, 99)).toBe(0);
    expect(pathElevation(0, -100)).toBeCloseTo(0, 5);
    expect(pathElevation(0, -128)).toBeCloseTo(BRIDGE_ARCH, 5);
    expect(pathElevation(0, -156)).toBeCloseTo(0, 5);
    expect(pathElevation(0, -160)).toBe(0);
    expect(pathElevation(0, -178)).toBeCloseTo(3.2, 5);
    expect(pathElevation(0, -196)).toBeCloseTo(6.4, 5);
    expect(pathElevation(0, -205)).toBeCloseTo(SHRINE_PLATFORM, 5);
    expect(pathElevation(0, -212)).toBeCloseTo(SHRINE_PLATFORM, 5);
    expect(pathElevation(0, -236)).toBeGreaterThan(9);
    expect(pathElevation(0, -260)).toBeCloseTo(CASTLE_HEIGHT, 5);
    expect(pathElevation(0, -290)).toBe(CASTLE_HEIGHT);
  });

  it('可行走走廊：街道矩形 + 桥/石阶/山坡/庭院，越界被挡', () => {
    expect(pathCorridor(0)).toBeNull();
    expect(isWalkable(10, 0)).toBe(true);
    expect(isWalkable(0, -128)).toBe(true);
    expect(isWalkable(2.6, -128)).toBe(true);
    expect(isWalkable(2.9, -128)).toBe(false);
    expect(isWalkable(0, -178)).toBe(true);
    expect(isWalkable(2.4, -178)).toBe(false);
    const cx = hillsideCenterX(-236);
    expect(cx).toBeCloseTo(6, 4);
    expect(isWalkable(cx, -236)).toBe(true);
    expect(isWalkable(cx + 2.3, -236)).toBe(false);
    expect(isWalkable(0, -270)).toBe(true);
    expect(isWalkable(0, -291)).toBe(false);
    expect(isWalkable(0, -330)).toBe(false);
  });

  it('石灯笼位置表：桥头、石阶灯座与山坡路侧，落点高度正确且不占走廊', () => {
    const bridge = lampSpots('bridge');
    expect(bridge).toHaveLength(4);
    for (const s of bridge) {
      expect(Math.abs(s.x)).toBeCloseTo(3.6, 5);
      expect(s.y).toBe(3.4);
      expect(s.s).toBe(0.62);
      expect(isWalkable(s.x, s.z)).toBe(false);
    }
    const shrine = lampSpots('shrine');
    expect(shrine).toHaveLength(18);
    for (const s of shrine) {
      expect(Math.abs(s.x)).toBeCloseTo(3.65, 5);
      expect(s.y).toBeCloseTo(pathElevation(0, s.z) + 0.62, 5);
      expect(isWalkable(s.x, s.z)).toBe(false);
    }
    const hillside = lampSpots('hillside');
    expect(hillside).toHaveLength(12);
    for (const s of hillside) {
      expect(Math.abs(s.x - hillsideCenterX(s.z))).toBeCloseTo(2.35, 5);
      expect(s.y).toBeCloseTo(pathElevation(0, s.z) - 0.2, 5);
      expect(isWalkable(s.x, s.z)).toBe(false);
    }
    expect(lampSpots('street')).toEqual([]);
    expect(lampSpots('castle')).toEqual([]);
  });

  it('按需加载与卸载：street 常驻，其余在 margin 内', () => {
    expect(chunksNear(99)).toEqual(['street']);
    expect(chunksNear(-128, 35)).toContain('bridge');
    expect(chunksNear(-128, 35)).not.toContain('castle');
    expect(chunksNear(-236, 35)).toEqual(expect.arrayContaining(['shrine', 'hillside', 'castle']));
    expect(chunksToUnload(-128, 60)).not.toContain('bridge');
    expect(chunksToUnload(-128, 60)).toContain('castle');
    expect(chunksToUnload(-128, 60)).not.toContain('street');
  });

  it('山脊剖面：神社段从河岸起坡，北端与山坡段逐格同高', () => {
    const south = ridgeProfile('shrine', -156);
    expect(south.crest).toBeCloseTo(-0.02, 5);
    expect(south.halfWidth).toBeCloseTo(4.2, 5);
    expect(south.slope).toBe(0);
    expect(south.ripple).toBe(0);
    const north = ridgeProfile('shrine', -212);
    const hill = ridgeProfile('hillside', -212);
    expect(north.centerX).toBeCloseTo(hill.centerX, 5);
    expect(north.crest).toBeCloseTo(hill.crest, 5);
    expect(north.halfWidth).toBeCloseTo(hill.halfWidth, 5);
    expect(north.slope).toBeCloseTo(hill.slope, 5);
    expect(north.ripple).toBeCloseTo(hill.ripple, 5);
    for (let col = 0; col < 13; col += 1) {
      const dx = (col / 12 - 0.5) * 24;
      expect(ridgeHeight(north, dx, col, -212)).toBeCloseTo(ridgeHeight(hill, dx, col, -212), 4);
    }
    // 脊顶平台内不下降，两翼按 slope 线性下降；起伏不超过 ripple。
    const mid = ridgeProfile('hillside', -236);
    const crest = ridgeHeight(mid, 0, 0, -236);
    const flat = ridgeHeight(mid, mid.halfWidth, 0, -236);
    expect(flat).toBeCloseTo(crest, 5);
    const flank = ridgeHeight(mid, mid.halfWidth + 2, 0, -236);
    expect(crest - flank).toBeCloseTo(2 * mid.slope, 4);
    expect(Math.abs(ridgeHeight(mid, 0, 0, -236) - (mid.crest + Math.sin(-236 * 0.21) * mid.ripple))).toBeLessThan(
      1e-9
    );
  });

  it('路径长度约 390 m，进度从 0 到 1', () => {
    expect(pathLength()).toBe(390);
    expect(pathProgress(100)).toBe(0);
    expect(pathProgress(-290)).toBe(1);
    expect(pathProgress(-128)).toBeCloseTo(228 / 390, 5);
    expect(pathProgress(-999)).toBe(1);
  });
});
