// 街道音景状态机：混音比例、时段与脚步节奏由本项目决定，播放交给 Howler.js。
// Howler 引擎按需动态加载：首屏不下载音频库，用户开启声音时才拉取。
import type { DayPeriod } from '../core/worldModel';
import type { HowlerEngine } from './howlerEngine';

export interface StreetAudio {
  mix(active: boolean): void;
  toggle(active: boolean): boolean;
  step(running: boolean, inside: boolean): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  setWeather(rain: boolean): void;
  setInterior(inside: boolean): void;
  setPeriod(period: DayPeriod): void;
  state(): {
    enabled: boolean;
    volume: number;
    muted: boolean;
    rain: boolean;
    inside: boolean;
    period: DayPeriod;
    ready: boolean;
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
    if (!engine) return;
    const on = enabled && activeNow && !muted;
    const periodGain = period === 'night' ? 0.72 : period === 'morning' ? 0.9 : period === 'day' ? 1 : 0.95;
    engine.setMix({
      street: on ? gain((inside ? 0.08 : 0.24) * periodGain) : 0,
      rain: on ? gain(rain ? (inside ? 0.12 : 0.46) : 0.02) : 0,
      music: on && inside ? gain(0.34) : 0,
      stone: on ? gain(0.62) : 0,
      wood: on ? gain(0.5) : 0,
    });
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

  return {
    mix,
    toggle,
    step,
    setVolume,
    setMuted,
    setWeather,
    setInterior,
    setPeriod,
    state: () => ({ enabled, volume, muted, rain, inside, period, ready: engine !== null }),
  };
}
