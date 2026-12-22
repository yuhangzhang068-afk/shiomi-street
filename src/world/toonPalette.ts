// 日漫风世界色板与风格参数（06 号美术方向 §2–§3）：纯数据与纯函数，不依赖渲染库。
// 色值是起点；任何改动写入 DECISIONS.md。

export type Rgb = readonly [number, number, number];

export const WORLD_PALETTE = {
  /** 天空渐变：紫 → 粉 → 橙金，靠近地平线最暖。 */
  skyTop: '#3A2E6B',
  skyMid: '#C45A8A',
  skyHorizon: '#F2A25A',
  /** 阴影：冷紫蓝，不用灰黑。 */
  shadow: '#2B2A5C',
  /** 石：亮部 / 暗部，偏冷，受暖光时变暖。两者的比值就是卡通着色的暗部系数。 */
  stoneLight: '#B9B4C8',
  stoneDark: '#5B5A86',
  wood: '#7A4A3A',
  /** 瓦偏蓝紫。 */
  tile: '#4A4F78',
  /** 朱红（鸟居）：全场最纯的红，面积小。 */
  vermilion: '#D2452E',
  /** 灯光：暖橙与柔光，自发光。 */
  lamp: '#FFB45E',
  lampSoft: '#FFD99A',
  water: '#27456E',
  /** 描边：深靛紫（比阴影再暗一档），不是纯黑。 */
  outline: '#1C1946',
} as const;

/** 3 阶渐变：梯度贴图 4 档（按 N·L 取 -0.5 / 0 / 0.5 为界），ramp 是“暗部→中间调→亮部”两条边的 smoothstep 区间。 */
export const TOON = {
  gradient: [0, 0, 0.55, 1] as const,
  ramp: [0.26, 0.36, 0.86, 0.97] as const,
  /** 傍晚亮部系数（偏暖橙）与曝光：ACES 色调映射会把中间调提亮，曝光收到 0.80 才让受光面停在色板的“亮部”。 */
  duskLight: [1.1, 0.99, 0.84] as Rgb,
  duskExposure: 0.8,
} as const;

/** 描边外壳：反向外壳，世界空间宽度 0.02–0.04 m；开关带 18% 滞回（70 m 开 / 82.6 m 关）防边界闪烁。 */
export const OUTLINE = { widthMin: 0.02, widthMax: 0.04, maxDistance: 70, offDistance: 82.6 } as const;

/** 后期调色：饱和度 +20%，阴影偏紫、高光偏橙（线性 HDR 空间里的乘数）。 */
export const GRADE = {
  saturation: 1.2,
  shadowTint: [0.93, 0.9, 1.16] as Rgb,
  highlightTint: [1.12, 1.03, 0.86] as Rgb,
  strength: 0.85,
  shadowMax: 0.2,
  highlightMin: 0.55,
} as const;

/** Bloom：加强灯笼与窗口的光晕。 */
export const BLOOM = { intensity: 1, luminanceThreshold: 0.74, luminanceSmoothing: 0.2, radius: 0.85 } as const;

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** sRGB 十六进制 → 线性 RGB。 */
export function hexToLinear(hex: string): Rgb {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  if (!/^[0-9A-Fa-f]{6}$/.test(hex.replace('#', '')) || Number.isNaN(n))
    throw new Error(`hexToLinear: 需要 #RRGGBB，收到 ${hex}`);
  const channel = (shift: number): number => {
    const c = ((n >> shift) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return [channel(16), channel(8), channel(0)];
}

const div = (a: Rgb, b: Rgb): Rgb => [a[0] / b[0], a[1] / b[1], a[2] / b[2]];
const mul = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const mid = (a: Rgb, b: Rgb): Rgb => [Math.sqrt(a[0] * b[0]), Math.sqrt(a[1] * b[1]), Math.sqrt(a[2] * b[2])];
const lerp = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export interface ToonTints {
  shadow: Rgb;
  mid: Rgb;
  light: Rgb;
  rim: Rgb;
}

// 傍晚：暗部系数取“石的暗部 ÷ 亮部”，亮部偏暖橙；整体比白天收一档曝光。
const duskShadow = mul(
  div(hexToLinear(WORLD_PALETTE.stoneDark), hexToLinear(WORLD_PALETTE.stoneLight)),
  TOON.duskExposure
);
const duskLight = mul(TOON.duskLight, TOON.duskExposure);
const DUSK: Omit<ToonTints, 'rim'> = { shadow: duskShadow, mid: mid(duskShadow, duskLight), light: duskLight };
const DAY: Omit<ToonTints, 'rim'> = {
  shadow: [0.5, 0.56, 0.72],
  mid: mid([0.5, 0.56, 0.72], [1, 1, 0.98]),
  light: [1, 1, 0.98],
};
const DUSK_RIM: Rgb = [0.42, 0.34, 0.66];
const DAY_RIM: Rgb = [0.16, 0.2, 0.3];

/** 卡通着色的三阶色与边缘光：基色 × 这些系数 = 最终色。blend 0 白天，1 傍晚/夜。 */
export function toonTints(blend: number): ToonTints {
  const t = clamp01(blend);
  return {
    shadow: lerp(DAY.shadow, DUSK.shadow, t),
    mid: lerp(DAY.mid, DUSK.mid, t),
    light: lerp(DAY.light, DUSK.light, t),
    rim: lerp(DAY_RIM, DUSK_RIM, t),
  };
}

/** 窗与灯笼的自发光只在傍晚/夜里点亮（nightBlend > 0.25），白天是灰蓝剪影。 */
export function emissiveScale(blend: number): number {
  return 0.2 + 0.8 * smoothstep(0.25, 0.7, blend);
}

/** 相机离资产超过阈值就关掉描边外壳；传入上一帧状态 wasOn 时启用滞回（>=15% 阈值差）。 */
export function outlineOn(distance: number, wasOn = false): boolean {
  return wasOn ? distance <= OUTLINE.offDistance : distance <= OUTLINE.maxDistance;
}
