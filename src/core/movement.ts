// 第一人称移动：输入 → 世界坐标位移，逐轴滑动碰撞。
import { pathElevation, STREET_NORTH } from './chunks';
import { canPass } from './collision';
import type { Rect } from './types';

export const WALK_SPEED = 2.55;
export const RUN_SPEED = 5.6;
export const EYE_HEIGHT = 1.69;
export const MAX_SUBSTEP = 0.12;

export interface Pose {
  x: number;
  z: number;
  yaw: number;
}

export interface MoveInput {
  /** 前后：前为正（W / 上方向键）。 */
  forward: number;
  /** 左右：右为正（D / 右方向键）。 */
  right: number;
  run: boolean;
}

export interface MoveResult {
  x: number;
  z: number;
  moved: boolean;
}

function smoothstep(x: number, min: number, max: number): number {
  const t = Math.min(1, Math.max(0, (x - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

/** 路面标高：街道人行道比车道略高；北延路径按桥拱/石阶/山坡/山顶抬升。 */
export function floorHeight(x: number, z = 0): number {
  if (z < STREET_NORTH) return pathElevation(x, z);
  return smoothstep(Math.abs(x), 4.74, 5.08) * 0.095 + smoothstep(Math.abs(x), 9.05, 9.55) * 0.07;
}

/** 单帧移动。输入分量超过 1 时归一化；子步长不超过 MAX_SUBSTEP，逐轴判定以允许贴墙滑动。 */
export function stepMovement(pose: Pose, input: MoveInput, dt: number, colliders: readonly Rect[]): MoveResult {
  const norm = Math.max(1, Math.hypot(input.right, input.forward));
  const step = (dt * (input.run ? RUN_SPEED : WALK_SPEED)) / norm;
  const dx = (-Math.sin(pose.yaw) * input.forward + Math.cos(pose.yaw) * input.right) * step;
  const dz = (-Math.cos(pose.yaw) * input.forward - Math.sin(pose.yaw) * input.right) * step;
  let x = pose.x;
  let z = pose.z;
  const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / MAX_SUBSTEP) || 1;
  for (let i = 0; i < steps; i++) {
    if (canPass(x + dx / steps, z, colliders)) x += dx / steps;
    if (canPass(x, z + dz / steps, colliders)) z += dz / steps;
  }
  return { x, z, moved: Math.hypot(x - pose.x, z - pose.z) > 0.001 };
}
