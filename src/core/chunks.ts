// V2 世界路径：商业街 → 石拱桥 → 鸟居石阶 → 山坡小径 → 山顶古堡。
// 纯函数：分段、地面高度、可行走走廊与 chunk 按需加载判定；与 docs/design/WORLD_PATH.md 一致。
import type { Lang } from './weather';

export type ChunkId = 'street' | 'bridge' | 'shrine' | 'hillside' | 'castle';

export interface ChunkDef {
  readonly id: ChunkId;
  /** 南端（较大 z）与北端（较小 z）。 */
  readonly zMax: number;
  readonly zMin: number;
  readonly anchor: readonly [number, number, number];
  readonly hero?: string;
  readonly label: Readonly<Record<Lang, string>>;
  readonly short: Readonly<Record<Lang, string>>;
}

export const STREET_SOUTH = 100;
export const STREET_NORTH = -100;
export const BRIDGE_NORTH = -156;
export const SHRINE_NORTH = -212;
export const HILLSIDE_NORTH = -260;
export const CASTLE_NORTH = -320;
export const CASTLE_WALK_NORTH = -290;
export const CASTLE_HEIGHT = 15;
export const BRIDGE_ARCH = 2.4;
export const SHRINE_STEP_TOP = 6.4;
export const SHRINE_PLATFORM = 6.6;

export const CHUNKS: readonly ChunkDef[] = [
  {
    id: 'street',
    zMax: STREET_SOUTH,
    zMin: STREET_NORTH,
    anchor: [0, 0, STREET_SOUTH],
    label: { zh: '汐见步行街', en: 'Shiomi Promenade' },
    short: { zh: '商业街', en: 'Street' },
  },
  {
    id: 'bridge',
    zMax: STREET_NORTH,
    zMin: BRIDGE_NORTH,
    anchor: [0, 0, STREET_NORTH],
    hero: 'hero_bridge.glb',
    label: { zh: '汐见桥', en: 'Shiomi Bridge' },
    short: { zh: '石桥', en: 'Bridge' },
  },
  {
    id: 'shrine',
    zMax: BRIDGE_NORTH,
    zMin: SHRINE_NORTH,
    anchor: [0, 0, BRIDGE_NORTH],
    hero: 'hero_torii_steps.glb',
    label: { zh: '潮见神社', en: 'Shiomi Shrine' },
    short: { zh: '神社', en: 'Shrine' },
  },
  {
    id: 'hillside',
    zMax: SHRINE_NORTH,
    zMin: HILLSIDE_NORTH,
    anchor: [0, SHRINE_PLATFORM, SHRINE_NORTH],
    label: { zh: '山坡小径', en: 'Hillside Path' },
    short: { zh: '山坡', en: 'Hillside' },
  },
  {
    id: 'castle',
    zMax: HILLSIDE_NORTH,
    zMin: CASTLE_NORTH,
    anchor: [0, CASTLE_HEIGHT, HILLSIDE_NORTH],
    hero: 'hero_castle.glb',
    label: { zh: '灯守古堡', en: 'Lampkeeper Castle' },
    short: { zh: '古堡', en: 'Castle' },
  },
];

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/** 山坡路径中心线（z ∈ [-260, -212]），两端回到 x=0。 */
export function hillsideCenterX(z: number): number {
  const t = clamp((HILLSIDE_NORTH - z) / (HILLSIDE_NORTH - SHRINE_NORTH), 0, 1);
  return 6 * Math.sin(Math.PI * t);
}

/** 地面高度：街道为 0，桥拱、石阶、山坡、山顶依次抬升。 */
export function pathElevation(x: number, z: number): number {
  void x;
  if (z >= STREET_NORTH) return 0;
  if (z >= BRIDGE_NORTH) {
    const t = (STREET_NORTH - z) / (STREET_NORTH - BRIDGE_NORTH);
    return BRIDGE_ARCH * Math.sin(Math.PI * clamp(t, 0, 1));
  }
  if (z >= SHRINE_NORTH) {
    if (z >= -160) return 0;
    if (z >= -196) return (SHRINE_STEP_TOP * (-160 - z)) / 36;
    if (z >= -198) return SHRINE_STEP_TOP + ((SHRINE_PLATFORM - SHRINE_STEP_TOP) * (-196 - z)) / 2;
    return SHRINE_PLATFORM;
  }
  if (z >= HILLSIDE_NORTH) {
    const t = (SHRINE_NORTH - z) / (SHRINE_NORTH - HILLSIDE_NORTH);
    return SHRINE_PLATFORM + (CASTLE_HEIGHT - SHRINE_PLATFORM) * smoothstep(t);
  }
  return CASTLE_HEIGHT;
}

export interface Corridor {
  centerX: number;
  halfWidth: number;
}

/** 街道以北的可行走走廊；z >= -100 时返回 null（交给街道矩形边界）。 */
export function pathCorridor(z: number): Corridor | null {
  if (z >= STREET_NORTH) return null;
  if (z > BRIDGE_NORTH) return { centerX: 0, halfWidth: 2.7 };
  if (z > -160) return { centerX: 0, halfWidth: 3.6 };
  if (z > -196) return { centerX: 0, halfWidth: 2.3 };
  if (z > SHRINE_NORTH) return { centerX: 0, halfWidth: 4.4 };
  if (z > HILLSIDE_NORTH) return { centerX: hillsideCenterX(z), halfWidth: 2.2 };
  if (z >= CASTLE_WALK_NORTH) return { centerX: 0, halfWidth: 7 };
  return { centerX: 0, halfWidth: 0 };
}

/** 某坐标是否在可行走范围内（街道矩形 + 北延走廊）。 */
export function isWalkable(x: number, z: number): boolean {
  if (z >= STREET_NORTH) {
    return z <= 99.5 && x >= -15.2 && x <= 15.2;
  }
  const corridor = pathCorridor(z);
  if (!corridor || corridor.halfWidth <= 0) return false;
  return Math.abs(x - corridor.centerX) <= corridor.halfWidth;
}

/** 位于哪个分段（超出北端时归入 castle）。 */
export function chunkAt(z: number): ChunkDef {
  for (const chunk of CHUNKS) if (z <= chunk.zMax && z >= chunk.zMin) return chunk;
  return z < CASTLE_NORTH ? CHUNKS[CHUNKS.length - 1]! : CHUNKS[0]!;
}

/** 需要加载的分段：street 常驻，其余在相机附近 margin 米内加载。 */
export function chunksNear(z: number, margin = 35): ChunkId[] {
  return CHUNKS.filter((c) => c.id === 'street' || (z >= c.zMin - margin && z <= c.zMax + margin)).map((c) => c.id);
}

/** 可以卸载的分段：离开 margin 米以上（street 永不卸载）。 */
export function chunksToUnload(z: number, margin = 60): ChunkId[] {
  return CHUNKS.filter((c) => c.id !== 'street' && !(z >= c.zMin - margin && z <= c.zMax + margin)).map((c) => c.id);
}

/** 世界总路径长度（米），用于进度条与测试。 */
export function pathLength(): number {
  return STREET_SOUTH - CASTLE_WALK_NORTH;
}

/** 当前位置沿路径的进度（0–1，南入口 0，古堡庭院北端 1）。 */
export function pathProgress(z: number): number {
  return clamp((STREET_SOUTH - z) / pathLength(), 0, 1);
}
