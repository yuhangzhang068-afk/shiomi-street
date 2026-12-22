// 观景台时段与日出/日落太阳弧线（纯函数，不依赖渲染库）。
import { clamp, smoothstep } from './chunks';

export type VistaPreset = 'sunrise' | 'day' | 'sunset' | 'night';

export const VISTA_MINUTES: Record<VistaPreset, number> = {
  sunrise: 5 * 60 + 50,
  day: 10 * 60 + 20,
  sunset: 17 * 60 + 45,
  night: 19 * 60 + 20,
};

export interface SolarState {
  preset: VistaPreset;
  /** 太阳方向单位向量（+X 东，+Y 上，+Z 南）。 */
  sunDir: readonly [number, number, number];
  /** 0..1 太阳可见度（夜里为 0）。 */
  sunVisible: number;
  /** 0..1 日出权重。 */
  dawn: number;
  /** 0..1 日落权重。 */
  dusk: number;
  /** 0..1 蓝调夜晚权重。 */
  nightMix: number;
  /** 0..1 体积光（丁达尔光束）强度。 */
  godRay: number;
  /** 0..1 远处灯火点亮程度。 */
  cityGlow: number;
}

function norm3(x: number, y: number, z: number): readonly [number, number, number] {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

function gaussian(x: number, center: number, width: number): number {
  const d = (x - center) / width;
  return Math.exp(-d * d);
}

/** 按游戏时钟分钟数（0..1440）计算太阳位置、日出/日落权重与体积光强度。 */
export function solarAt(minutesOfDay: number): SolarState {
  const m = ((minutesOfDay % 1440) + 1440) % 1440;
  // 05:20 (320) 东升，12:00 (720) 中天，18:20 (1100) 西落。
  const dayT = (m - 320) / (1100 - 320);
  const arc = clamp(dayT, -0.2, 1.2);
  const az = Math.PI * arc;
  const sx = Math.cos(az) * 0.94;
  const sy = Math.sin(Math.PI * clamp(dayT, 0, 1)) * 0.84 + (dayT < 0 || dayT > 1 ? -0.18 : 0.04);
  // 日出偏向东南海面（+Z 略正），日落偏向西南山谷（+Z 偏正），方便在观景台构图。
  const sz = 0.28 + 0.34 * smoothstep(clamp((dayT - 0.5) * 2, 0, 1));
  const sunDir = norm3(sx, sy, sz);

  const dawn = gaussian(m, 355, 58);
  const dusk = gaussian(m, 1068, 62);
  const nightMix =
    m < 320 ? 1 : m < 410 ? 1 - smoothstep((m - 320) / 90) : m < 1020 ? 0 : m < 1140 ? smoothstep((m - 1020) / 120) : 1;
  const sunVisible = smoothstep(clamp((sunDir[1] + 0.03) / 0.14, 0, 1));
  const godRay = Math.min(1, (dawn * 0.95 + dusk * 1.05) * (0.45 + 0.55 * sunVisible));
  const cityGlow = clamp(nightMix * 0.95 + dusk * 0.55 + dawn * 0.25, 0, 1);

  let preset: VistaPreset = 'day';
  if (m >= 280 && m < 450) preset = 'sunrise';
  else if (m >= 450 && m < 990) preset = 'day';
  else if (m >= 990 && m < 1130) preset = 'sunset';
  else preset = 'night';

  return { preset, sunDir, sunVisible, dawn, dusk, nightMix, godRay, cityGlow };
}
