// 街道音景状态机：混音比例、时段与脚步节奏由本项目决定，播放交给 Howler.js。
// Howler 引擎按需动态加载：首屏不下载音频库，用户开启声音时才拉取。
// F2 起在现有层上按 z 向大气曲线调节环境层增益（wind/rain），不新增声音系统或音源。
import type { DayPeriod } from '../core/worldModel';
import type { HowlerEngine } from './howlerEngine';

export interface MixLevels {
  street: number;
  rain: number;
  music: number;
  stone: number;
  wood: number;
}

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
}

const PERIOD_GAIN: Record<DayPeriod, number> = { night: 0.72, morning: 0.9, day: 1, evening: 0.95 };

/** 纯函数混音：便于单测验证环境声随 z 连续渐变。 */
export function mixLevels(c: MixContext): MixLevels {
  const g = (level: number): number => Math.max(0, Math.min(1, level * c.volume));
  const periodGain = PERIOD_GAIN[c.period];
  return {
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
  setAtmosphere(wind: number, rain: number): void;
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
  let engine: HowlerEngine | null = null;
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
  let levels: MixLevels = { street: 0, rain: 0, music: 0, stone: 0, wood: 0 };

  function ensure(): void {
    if (engine || loading) return;
    loading = true;
    void import('./howlerEngine')
      .then((mod) => {
        engine = mod.createHowlerEngine();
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
    });
    engine?.setMix(levels);
  }

  function mix(active: boolean): void {
    activeNow = active;
    if (engine && active) engine.keepAlive();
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

  // 量化到 0.01 再比较：走过渡段时约每秒更新几次增益，避免每帧都触碰 Howler。
  function setAtmosphere(nextWind: number, nextRain: number): void {
    const w = Math.round(Math.max(0, nextWind) * 100) / 100;
    const r = Math.round(Math.max(0, nextRain) * 100) / 100;
    if (w === windGain && r === rainGain) return;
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
