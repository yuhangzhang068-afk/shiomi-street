// 街道音景状态机：混音比例、时段与脚步节奏由本项目决定，播放走 audioEngine.ts（Web Audio）。
// 引擎按需动态加载：用户开启声音时才拉取代码与素材。
// 环境层：街、雨、水、风、钟、鸟；随位置 z、时段与雨天连续变化。
import type { DayPeriod } from '../core/worldModel';
import type { AudioEngine, MixLevels } from './audioEngine';

export type { MixLevels };

export interface MixContext {
  /** 总开关：已包含 enabled / 已开始 / 未静音。 */
  on: boolean;
  inside: boolean;
  rainWeather: boolean;
  period: DayPeriod;
  volume: number;
  /** 街道（风与低频）层倍率。 */
  wind: number;
  /** 雨层倍率。 */
  rain: number;
  /** 世界坐标 z（默认南入口）；决定水声、风声、钟声、鸟鸣的远近。 */
  z?: number;
}

const PERIOD_GAIN: Record<DayPeriod, number> = { night: 0.72, morning: 0.9, day: 1, evening: 0.95 };

/** 钟与鸟随时段出现的强度。 */
const BELL_GAIN: Record<DayPeriod, number> = { night: 0.8, morning: 0.45, day: 0.25, evening: 1 };
const BIRD_GAIN: Record<DayPeriod, number> = { night: 0, morning: 1, day: 0.7, evening: 0.3 };

/** 以 center 为中心、reach 为特征距离的平滑衰减。 */
const near = (z: number, center: number, reach: number): number => Math.exp(-(((z - center) / reach) ** 2));
/** z 从 from 走向 to（向北，z 递减）时由 0 平滑升到 1。 */
function ramp(z: number, from: number, to: number): number {
  const t = Math.max(0, Math.min(1, (from - z) / (from - to)));
  return t * t * (3 - 2 * t);
}

/** 纯函数混音：便于单测验证环境声随 z 连续渐变。 */
export function mixLevels(c: MixContext): MixLevels {
  const g = (level: number): number => Math.max(0, Math.min(1, level * c.volume));
  const periodGain = PERIOD_GAIN[c.period];
  const z = c.z ?? 99;
  const open = c.on ? (c.inside ? 0.15 : 1) : 0;
  return {
    water: g(open * 0.4 * near(z, -128, 34)),
    wind: g(open * (0.05 + 0.3 * ramp(z, -156, -250)) * c.wind * (c.rainWeather ? 1.15 : 1)),
    bell: g(open * 0.34 * near(z, -205, 110) * BELL_GAIN[c.period] * (c.rainWeather ? 0.6 : 1)),
    birds: g(open * (0.08 + 0.22 * ramp(z, -90, -200)) * BIRD_GAIN[c.period] * (c.rainWeather ? 0.12 : 1)),
    street: c.on ? g((c.inside ? 0.08 : 0.24) * periodGain * c.wind) : 0,
    rain: c.on ? g(c.rainWeather ? (c.inside ? 0.12 : 0.46) * c.rain : 0.02 * c.rain) : 0,
    music: c.on && c.inside ? g(0.34) : 0,
    stone: c.on ? g(0.62) : 0,
    wood: c.on ? g(0.5) : 0,
  };
}

export interface StreetAudio {
  mix(active: boolean): void;
  toggle(active: boolean): boolean;
  step(running: boolean, inside: boolean): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  setWeather(rain: boolean): void;
  setInterior(inside: boolean): void;
  setPeriod(period: DayPeriod): void;
  setAtmosphere(wind: number, rain: number, z: number): void;
  state(): {
    enabled: boolean;
    volume: number;
    muted: boolean;
    rain: boolean;
    inside: boolean;
    period: DayPeriod;
    ready: boolean;
    wind: number;
    rainGain: number;
    levels: MixLevels;
  };
}

export function streetAudio(): StreetAudio {
  let engine: AudioEngine | null = null;
  let loading = false;
  let enabled = false;
  let volume = 0.7;
  let muted = true;
  let activeNow = false;
  let rain = false;
  let inside = false;
  let period: DayPeriod = 'evening';
  let side = 1;
  let lastStep = 0;
  let windGain = 1;
  let rainGain = 1;
  let listenerZ = 99;
  let levels: MixLevels = mixLevels({
    on: false,
    inside: false,
    rainWeather: false,
    period,
    volume,
    wind: 1,
    rain: 1,
  });

  function ensure(): void {
    if (engine || loading) return;
    loading = true;
    void import('./audioEngine')
      .then((mod) => {
        engine = mod.createAudioEngine();
        engine.resume();
        applyMix();
      })
      .catch(() => {
        loading = false;
      });
  }

  function gain(level: number): number {
    return Math.max(0, Math.min(1, level * volume));
  }

  function applyMix(): void {
    levels = mixLevels({
      on: enabled && activeNow && !muted,
      inside,
      rainWeather: rain,
      period,
      volume,
      wind: windGain,
      rain: rainGain,
      z: listenerZ,
    });
    engine?.setMix(levels);
  }

  function mix(active: boolean): void {
    activeNow = active;
    if (engine && active) engine.resume();
    applyMix();
  }

  function toggle(active: boolean): boolean {
    ensure();
    enabled = !enabled;
    muted = !enabled;
    activeNow = active;
    engine?.resume();
    applyMix();
    return enabled;
  }

  function step(running: boolean, isInside: boolean): void {
    if (!enabled || muted || !engine || !activeNow) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastStep < (running ? 285 : 430)) return;
    lastStep = now;
    side *= -1;
    const wooden = isInside && inside;
    engine.step(
      wooden ? 'wood' : 'stone',
      gain(wooden ? 0.44 : 0.58) * (running ? 1 : 0.72),
      0.92 + Math.random() * 0.16,
      (side || 1) * 0.18
    );
  }

  function setVolume(next: number): void {
    volume = Math.max(0, Math.min(1, Number.isFinite(next) ? next : 0.7));
    applyMix();
  }

  function setMuted(next: boolean): void {
    muted = next;
    if (!next) ensure();
    if (engine) enabled = !next;
    applyMix();
  }

  function setWeather(next: boolean): void {
    rain = next;
    applyMix();
  }

  function setInterior(next: boolean): void {
    inside = next;
    applyMix();
  }

  function setPeriod(next: DayPeriod): void {
    if (period === next) return;
    period = next;
    applyMix();
  }

  // 倍率量化到 0.01、位置量化到 2 m：走动时每秒只更新几次增益。
  function setAtmosphere(nextWind: number, nextRain: number, nextZ: number): void {
    const w = Math.round(Math.max(0, nextWind) * 100) / 100;
    const r = Math.round(Math.max(0, nextRain) * 100) / 100;
    const z = Math.round(nextZ / 2) * 2;
    if (w === windGain && r === rainGain && z === listenerZ) return;
    listenerZ = z;
    windGain = w;
    rainGain = r;
    applyMix();
  }

  return {
    mix,
    toggle,
    step,
    setVolume,
    setMuted,
    setWeather,
    setInterior,
    setPeriod,
    setAtmosphere,
    state: () => ({
      enabled,
      volume,
      muted,
      rain,
      inside,
      period,
      ready: engine !== null,
      wind: windGain,
      rainGain,
      levels: { ...levels },
    }),
  };
}
