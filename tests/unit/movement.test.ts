import { describe, expect, it } from 'vitest';
import { RUN_SPEED, WALK_SPEED, floorHeight, stepMovement } from '../../src/core/movement';
import type { Rect } from '../../src/core/types';

const pose = { x: 0, z: 0, yaw: 0 };

describe('movement.stepMovement', () => {
  it('yaw=0 时前进向 -Z，速度等于步行速度', () => {
    const r = stepMovement(pose, { forward: 1, right: 0, run: false }, 0.1, []);
    expect(r.z).toBeCloseTo(-WALK_SPEED * 0.1, 6);
    expect(r.x).toBeCloseTo(0, 6);
    expect(r.moved).toBe(true);
  });

  it('奔跑更快且位移与速度成比例', () => {
    const walk = stepMovement(pose, { forward: 1, right: 0, run: false }, 0.2, []);
    const run = stepMovement(pose, { forward: 1, right: 0, run: true }, 0.2, []);
    expect(walk.z).toBeCloseTo(-WALK_SPEED * 0.2, 6);
    expect(run.z).toBeCloseTo(-RUN_SPEED * 0.2, 6);
  });

  it('斜向移动归一化，不加速', () => {
    const straight = stepMovement(pose, { forward: 1, right: 0, run: false }, 0.1, []);
    const diag = stepMovement(pose, { forward: 1, right: 1, run: false }, 0.1, []);
    expect(Math.hypot(diag.x - pose.x, diag.z - pose.z)).toBeCloseTo(Math.abs(straight.z), 6);
  });

  it('yaw 旋转视角后前进方向随之改变', () => {
    const r = stepMovement({ x: 0, z: 0, yaw: Math.PI / 2 }, { forward: 1, right: 0, run: false }, 0.1, []);
    expect(r.x).toBeCloseTo(-WALK_SPEED * 0.1, 6);
    expect(r.z).toBeCloseTo(0, 6);
  });

  it('遇到障碍时停止在该轴，另一轴可滑动', () => {
    const wall: Rect = [-1, 1, -2, -1];
    const blocked = stepMovement({ x: 0, z: 0.5, yaw: 0 }, { forward: 1, right: 0, run: false }, 0.6, [wall]);
    expect(blocked.z).toBeGreaterThanOrEqual(-1 + 0.29);
    expect(blocked.z).toBeLessThan(-1 + 0.29 + 0.12);
    const pureBlocked = stepMovement({ x: 0, z: 0.5, yaw: 0 }, { forward: 1, right: 0, run: false }, 0.6, [
      [-5, 5, -2, -1],
    ]);
    expect(pureBlocked.z).toBeGreaterThanOrEqual(-1 + 0.29);
    expect(pureBlocked.z).toBeLessThan(-1 + 0.29 + 0.12);
    expect(pureBlocked.moved).toBe(true);
    const slide = stepMovement({ x: 0, z: 0.5, yaw: 0 }, { forward: 1, right: 1, run: false }, 0.6, [wall]);
    expect(slide.x).toBeGreaterThan(0.5);
    expect(slide.z).toBeGreaterThan(-1);
  });

  it('没有输入时不移动', () => {
    const r = stepMovement(pose, { forward: 0, right: 0, run: false }, 0.1, []);
    expect(r).toEqual({ x: 0, z: 0, moved: false });
  });

  it('大位移分多个子步，不会穿过薄墙', () => {
    const thin: Rect = [-5, 5, -0.1, 0.1];
    const r = stepMovement({ x: 0, z: 1, yaw: 0 }, { forward: 1, right: 0, run: true }, 1, [thin]);
    expect(r.z).toBeGreaterThan(0.1);
  });
});

describe('movement.floorHeight', () => {
  it('车道最低，人行道抬高', () => {
    expect(floorHeight(0)).toBe(0);
    expect(floorHeight(4.74)).toBe(0);
    expect(floorHeight(5.0)).toBeGreaterThan(0);
    expect(floorHeight(6)).toBeCloseTo(0.095, 6);
    expect(floorHeight(10)).toBeCloseTo(0.165, 6);
  });

  it('关于 x 对称', () => {
    expect(floorHeight(-6)).toBeCloseTo(floorHeight(6), 12);
  });
});
