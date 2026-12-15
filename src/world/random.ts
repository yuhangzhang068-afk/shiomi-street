// 世界生成的共享伪随机序列（与原始实现的种子相同，保证街道布局可复现）。
import { createRng } from '../core/rng';

export const worldRng = createRng(15081991);
export const rand = worldRng.rand;
export const range = worldRng.range;
export const pick = worldRng.pick;
