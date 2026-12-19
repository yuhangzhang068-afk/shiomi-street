// 昼夜状态与光照参数（纯数值，不依赖渲染库）。
export const NIGHT_BLEND_LAMBDA = 4;

export const PALETTE = {
  dayFog: '#c3d5d9',
  duskFog: '#9d979c',
  daySky: '#deedff',
  duskSky: '#c4d5f3',
  /** 方向光颜色（lighting.ts 与卡通着色共用；放在这里是为了不把它所在的色板模块拉进首屏包）。 */
  sun: '#FFDAB0',
} as const;

export const CLOCKS = { day: '10:20', dusk: '18:40' } as const;

export interface LightingValues {
  hemiIntensity: number;
  sunIntensity: number;
  fogDensity: number;
  haloOpacity: number;
}

/** 指数趋近（与 THREE.MathUtils.damp 同式）。 */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/** 把昼夜混合值朝目标推进一帧；a = 0 为白天，1 为傍晚/夜。 */
export function stepNightBlend(blend: number, night: boolean, dt: number): number {
  return damp(blend, night ? 1 : 0, NIGHT_BLEND_LAMBDA, dt);
}

export function clockLabel(night: boolean): string {
  return night ? CLOCKS.dusk : CLOCKS.day;
}

export function lightingValues(blend: number): LightingValues {
  return {
    hemiIntensity: 2.05 - blend * 0.85,
    sunIntensity: 2.6 - blend * 1.72,
    fogDensity: 0.0065 + blend * 0.002,
    haloOpacity: 0.1 + 0.9 * blend,
  };
}
