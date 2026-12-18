import { describe, expect, it } from 'vitest';
import { PLAYER_RADIUS, STREET_BOUNDS, canPass } from '../../src/core/collision';
import type { Rect } from '../../src/core/types';

const wall: Rect = [2, 4, -5, 5];

describe('collision.canPass', () => {
  it('空地可以通行', () => {
    expect(canPass(0, 0, [])).toBe(true);
    expect(canPass(0, 0, [wall])).toBe(true);
  });

  it('超出街道边界不可通行，北口沿桥面走廊可继续向北', () => {
    expect(canPass(0, STREET_BOUNDS.z + 0.01, [])).toBe(false);
    expect(canPass(0, -STREET_BOUNDS.z - 0.01, [])).toBe(true);
    expect(canPass(0, -128, [])).toBe(true);
    expect(canPass(3.5, -128, [])).toBe(false);
    expect(canPass(STREET_BOUNDS.x + 0.01, 0, [])).toBe(false);
    expect(canPass(0, STREET_BOUNDS.z, [])).toBe(true);
  });

  it('矩形内部与玩家半径范围内被阻挡', () => {
    expect(canPass(3, 0, [wall])).toBe(false);
    expect(canPass(2 - PLAYER_RADIUS + 0.01, 0, [wall])).toBe(false);
    expect(canPass(2 - PLAYER_RADIUS - 0.01, 0, [wall])).toBe(true);
  });

  it('圆角判定：靠近角点斜向距离不足时被阻挡', () => {
    // 角点 (2, -5)，沿 45° 方向距离角点 0.3（略大于半径 0.29）可通过，0.28 不可通过
    const d = Math.SQRT1_2;
    expect(canPass(2 - 0.3 * d, -5 - 0.3 * d, [wall])).toBe(true);
    expect(canPass(2 - 0.28 * d, -5 - 0.28 * d, [wall])).toBe(false);
  });

  it('z 方向远离矩形时直接跳过', () => {
    expect(canPass(3, 5 + PLAYER_RADIUS + 0.01, [wall])).toBe(true);
  });
});
