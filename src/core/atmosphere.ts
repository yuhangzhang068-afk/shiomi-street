// F2 区域过渡：沿世界路径 z 连续渐变的大气参数（光、雾、天空、色调、环境声）。
// 五个区域各有一组关键帧值，相邻关键帧之间用 smoothstep 插值：关键帧处斜率为 0、全程 C1 连续，
// 因此 chunk 边界（z=-100/-156/-212/-260）不会出现人为跳变。纯函数、不依赖渲染库。
import { chunkAt, smoothstep } from './chunks';
import type { ChunkId } from './chunks';

export interface Atmosphere {
  /** 所在分段（仅用于 QA 与标注；视觉与声音只由下面的连续通道驱动）。 */
  zone: ChunkId;
  /** 天空地平线冷暖：-1 冷蓝 ↔ +1 暖橙粉。 */
  skyWarm: number;
  /** 天空天顶深邃度 0..1：越大天顶越靛蓝、月晕越明显。 */
  skyDeep: number;
  /** 低空潮雾/雾幕 0..1：越大近地平线越亮白。 */
  skyVeil: number;
  /** 雾密度倍率（乘在昼夜基准密度上）。 */
  fog: number;
  /** 雾色冷暖：-1 冷蓝 ↔ +1 暖紫。 */
  fogWarm: number;
  /** 半球光强度倍率。 */
  hemi: number;
  /** 太阳（方向光）强度倍率。 */
  sun: number;
  /** 调色饱和度倍率。 */
  sat: number;
  /** 曝光倍率。 */
  exposure: number;
  /** Bloom 强度倍率。 */
  bloom: number;
  /** 环境声·街道（风与低频）层倍率。 */
  wind: number;
  /** 环境声·雨层倍率。 */
  rain: number;
}

export const ATMOSPHERE_CHANNELS = [
  'skyWarm',
  'skyDeep',
  'skyVeil',
  'fog',
  'fogWarm',
  'hemi',
  'sun',
  'sat',
  'exposure',
  'bloom',
  'wind',
  'rain',
] as const;

export type AtmosphereChannel = (typeof ATMOSPHERE_CHANNELS)[number];

// 顺序与 ATMOSPHERE_CHANNELS 一致。
type KeyValues = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

interface Key {
  readonly z: number;
  readonly v: KeyValues;
}

// 街：暖灯与粉橙天光，被楼体夹住的微风细雨。
const STREET: KeyValues = [0.72, 0.42, 0.3, 1.0, 0.55, 1.0, 1.0, 1.02, 1.0, 1.0, 0.85, 0.9];
// 桥：开阔水面与天空，冷蓝、雾气更重、风与雨更足。
const BRIDGE: KeyValues = [-0.45, 0.4, 0.72, 1.28, -0.5, 1.08, 1.05, 1.02, 1.0, 1.04, 1.45, 1.2];
// 鸟居与石阶：深靛天顶 + 朱红灯笼，雾收薄、饱和与辉光略提，风被山体挡弱。
const SHRINE: KeyValues = [0.5, 0.7, 0.26, 0.93, 0.45, 0.96, 0.99, 1.06, 1.0, 1.12, 0.65, 0.8];
// 山坡：冷雾最重、风最大、色彩略退，为古堡留白。
const HILLSIDE: KeyValues = [-0.6, 0.46, 0.9, 1.38, -0.68, 1.06, 0.9, 0.92, 0.97, 0.86, 1.55, 1.05];
// 古堡：最深的靛蓝天与最亮的窗，暖紫雾、高饱和与强辉光收束。
const CASTLE: KeyValues = [0.85, 0.92, 0.22, 0.88, 0.65, 0.98, 1.08, 1.1, 1.03, 1.18, 0.78, 0.72];

// 关键帧按 z 从南到北（递减）排列；相邻关键帧就是一段过渡或一段保持。
const KEYS: readonly Key[] = [
  { z: -84, v: STREET },
  // 街→桥：跨 z=-100 边界，32 m
  { z: -116, v: BRIDGE },
  // 桥面开阔段保持
  { z: -140, v: BRIDGE },
  // 桥→鸟居：跨 z=-156 边界，32 m（鸟居在 -163，过渡末尾踏入神社）
  { z: -172, v: SHRINE },
  // 鸟居与石阶保持（阶顶 -196）
  { z: -196, v: SHRINE },
  // 石阶→山坡：跨 z=-212 边界，28 m
  { z: -224, v: HILLSIDE },
  // 山坡 S 形留白段保持
  { z: -234, v: HILLSIDE },
  // 山坡→古堡：24 m，在城门 z=-260 前完成
  { z: -258, v: CASTLE },
];

const FIRST = KEYS[0]!;
const LAST = KEYS[KEYS.length - 1]!;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function between(a: KeyValues, b: KeyValues, t: number, zone: ChunkId): Atmosphere {
  return {
    zone,
    skyWarm: lerp(a[0], b[0], t),
    skyDeep: lerp(a[1], b[1], t),
    skyVeil: lerp(a[2], b[2], t),
    fog: lerp(a[3], b[3], t),
    fogWarm: lerp(a[4], b[4], t),
    hemi: lerp(a[5], b[5], t),
    sun: lerp(a[6], b[6], t),
    sat: lerp(a[7], b[7], t),
    exposure: lerp(a[8], b[8], t),
    bloom: lerp(a[9], b[9], t),
    wind: lerp(a[10], b[10], t),
    rain: lerp(a[11], b[11], t),
  };
}

/** 任意 z 处的大气参数：关键帧之外保持端点值，关键帧之间 smoothstep 过渡。 */
export function atmosphereAt(z: number): Atmosphere {
  const zone = chunkAt(z).id;
  if (z >= FIRST.z) return between(FIRST.v, FIRST.v, 0, zone);
  if (z <= LAST.z) return between(LAST.v, LAST.v, 0, zone);
  let i = 0;
  while (z < KEYS[i + 1]!.z) i++;
  const a = KEYS[i]!;
  const b = KEYS[i + 1]!;
  return between(a.v, b.v, smoothstep((a.z - z) / (a.z - b.z)), zone);
}
