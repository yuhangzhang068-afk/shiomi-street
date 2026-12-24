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

/** 滞回开关：未激活时 <= enter 开启，已激活时 > exit 关闭（exit/enter >= 1.15 防边界抖动）。 */
export function hysteresis(dist: number, active: boolean, enter: number, exit: number): boolean {
  return active ? dist <= exit : dist <= enter;
}

/** 神社社殿与赛钱箱的基本碰撞盒（避免沿中线直接穿墙；两侧各留约 1.7 m 绕行通道）。 */
export const SHRINE_COLLIDERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-2.68, 2.68, -210.48, -206.52],
  [-0.8, 0.8, -205.48, -204.8],
  // 石阶两座鸟居的柱脚
  [-2.78, -2.06, -163.4, -162.6],
  [2.06, 2.78, -163.4, -162.6],
  [-2.28, -1.68, -198.83, -198.17],
  [1.68, 2.28, -198.83, -198.17],
];

/** 古堡庭院里生活痕迹（长椅、晾衣架、单车、果箱、盆栽、水壶）的碰撞盒。 */
export const TRACE_COLLIDERS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-6.6, -3.8, -283.9, -282.1],
  [4.0, 5.8, -284.2, -282.8],
  [-6.0, -5.2, -278.2, -276.8],
  [5.0, 6.4, -277.4, -276.6],
  [-3.9, -3.3, -288.3, -287.7],
  [2.6, 3.9, -288.3, -287.3],
];

/** 汐见观景台：自古堡南广场东侧（z=-259.4..-254.6）经缓坡伸向东侧高台，无挡遮俯视街道并远眺海山。 */
export const VISTA_RAMP = { xMin: 1.0, xMax: 10.2, zMin: -259.4, zMax: -254.6 } as const;
export const VISTA_DECK = { xMin: 10.0, xMax: 25.8, zMin: -261.6, zMax: -246.4, y: 16.2 } as const;
export const VISTA_PROW = VISTA_DECK;

export function isOnVistaDeck(x: number, z: number): boolean {
  const onRamp = x >= VISTA_RAMP.xMin && x <= VISTA_RAMP.xMax && z >= VISTA_RAMP.zMin && z <= VISTA_RAMP.zMax;
  const onDeck = x >= VISTA_DECK.xMin && x <= VISTA_DECK.xMax && z >= VISTA_DECK.zMin && z <= VISTA_DECK.zMax;
  return onRamp || onDeck;
}

export function vistaDeckElevation(x: number, z: number): number {
  if (x < VISTA_DECK.xMin) {
    const startY = pathElevation(0, z);
    return startY + (VISTA_DECK.y - startY) * smoothstep((x - 2.2) / (VISTA_DECK.xMin - 2.2));
  }
  return VISTA_DECK.y;
}

/** 山坡路径中心线（z ∈ [-260, -212]），两端回到 x=0。 */
export function hillsideCenterX(z: number): number {
  const t = clamp((HILLSIDE_NORTH - z) / (HILLSIDE_NORTH - SHRINE_NORTH), 0, 1);
  return 6 * Math.sin(Math.PI * t);
}

/** 地面高度：街道为 0，桥拱、石阶、山坡、山顶与观景台依次抬升。 */
export function pathElevation(x: number, z: number): number {
  if (x > VISTA_RAMP.xMin && isOnVistaDeck(x, z)) return vistaDeckElevation(x, z);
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

/** 山脊地形剖面：脊顶平台（半宽 halfWidth）内平，两翼按 slope 下降；神社段与山坡段共用一套网格。 */
export interface RidgeProfile {
  readonly centerX: number;
  /** 脊顶高度（已含相对路径的下沉量）。 */
  readonly crest: number;
  readonly halfWidth: number;
  readonly slope: number;
  /** 4 m 一格的轻微起伏幅度。 */
  readonly ripple: number;
}

/**
 * 山脊地形剖面。神社段从河岸平地起坡：脊顶在石阶路基下约 1 m（由英雄资产的石墙挡住），两翼渐次下降；
 * 北端（z=-212）并回山坡段的式子，接缝逐格同高。
 */
export function ridgeProfile(chunk: 'shrine' | 'hillside', z: number): RidgeProfile {
  if (chunk === 'hillside') {
    return {
      centerX: hillsideCenterX(z),
      crest: pathElevation(0, z) - 0.12,
      halfWidth: 2.2,
      slope: 0.55,
      ripple: 0.16,
    };
  }
  const down = smoothstep((-160 - z) / 6); // 路基下沉：河岸 0 → 1 m
  const join = smoothstep((-204 - z) / 8); // 并回山坡段
  const flank = smoothstep((-160 - z) / 16); // 两翼展开
  return {
    centerX: 0,
    crest: pathElevation(0, z) - 0.02 - 0.98 * down + 0.88 * join,
    halfWidth: 4.2 - 2 * join,
    slope: 0.55 * flank,
    ripple: 0.16 * join,
  };
}

/** 地形网格某格点（离脊线 dx，第 col 列）的高度；列号给起伏取相位。 */
export function ridgeHeight(p: RidgeProfile, dx: number, col: number, z: number): number {
  const drop = Math.max(0, Math.abs(dx) - p.halfWidth) * p.slope;
  return p.crest - drop + Math.sin(z * 0.21 + col * 1.3) * p.ripple;
}

export interface Corridor {
  centerX: number;
  halfWidth: number;
}

export interface LampSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly s?: number;
}

/** 石灯笼位置表（hero_lamps 实例落点）：桥两端柱顶、石阶两侧灯座、山坡小径路侧；均落在可行走走廊之外。 */
export function lampSpots(chunk: ChunkId): LampSpot[] {
  const out: LampSpot[] = [];
  if (chunk === 'bridge') {
    for (const z of [-101, -155]) for (const side of [-1, 1]) out.push({ x: side * 3.6, y: 3.4, z, s: 0.62 });
  } else if (chunk === 'shrine') {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 9; k += 1) {
        const z = -162 - 4 * k;
        out.push({ x: side * 3.65, y: pathElevation(0, z) + 0.62, z });
      }
    }
  } else if (chunk === 'hillside') {
    for (let k = 0; k < 12; k += 1) {
      const z = -214 - 4 * k;
      const cx = hillsideCenterX(z);
      const side = k === 11 ? -1 : k % 2 === 0 ? -1 : 1; // z=-258 处东侧让给观景台入口
      out.push({ x: cx + side * 2.35, y: pathElevation(0, z) - 0.2, z });
    }
  }
  return out;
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

/** 某坐标是否在可行走范围内（街道矩形 + 北延走廊 + 汐见观景台）。 */
export function isWalkable(x: number, z: number): boolean {
  if (isOnVistaDeck(x, z)) return true;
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
