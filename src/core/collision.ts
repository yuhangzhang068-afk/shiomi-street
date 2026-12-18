// 碰撞判定：圆形玩家与轴对齐矩形障碍，支持沿障碍边缘滑动；北延路径用走廊边界。
import { isWalkable } from './chunks';
import type { Rect } from './types';

export const PLAYER_RADIUS = 0.29;
export const STREET_BOUNDS = { x: 15.2, z: 99.5 } as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 给定位置是否允许玩家站立。 */
export function canPass(x: number, z: number, colliders: readonly Rect[]): boolean {
  if (!isWalkable(x, z)) return false;
  for (const [minX, maxX, minZ, maxZ] of colliders) {
    if (z < minZ - PLAYER_RADIUS || z > maxZ + PLAYER_RADIUS || x < minX - PLAYER_RADIUS || x > maxX + PLAYER_RADIUS)
      continue;
    const dx = x - clamp(x, minX, maxX);
    const dz = z - clamp(z, minZ, maxZ);
    if (dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS) return false;
  }
  return true;
}
