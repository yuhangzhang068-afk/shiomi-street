// 玩家设置：音量、静音、减少动效、高对比度、字幕、语言与键位绑定；随存档持久化。
import { DEFAULT_BINDINGS, normalizeBindings } from './input';
import type { Bindings } from './input';
import type { Lang } from './weather';

export interface Settings {
  volume: number;
  lookSensitivity: number;
  muted: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
  subtitles: boolean;
  lang: Lang;
  bindings: Bindings;
}

export function defaultSettings(): Settings {
  return {
    volume: 0.7,
    lookSensitivity: 1,
    muted: true,
    reduceMotion: false,
    highContrast: false,
    subtitles: false,
    lang: 'zh',
    bindings: { ...DEFAULT_BINDINGS },
  };
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.7;
  return Math.round(Math.min(1, Math.max(0, value)) * 100) / 100;
}

export function clampSensitivity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.round(Math.min(2.5, Math.max(0.3, value)) * 100) / 100;
}

/** 归一化任意来源的设置对象：缺失或类型错误的字段回退到默认值。 */
export function normalizeSettings(raw: unknown): Settings {
  const base = defaultSettings();
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as Record<string, unknown>;
  return {
    volume: typeof r.volume === 'number' ? clampVolume(r.volume) : base.volume,
    lookSensitivity: typeof r.lookSensitivity === 'number' ? clampSensitivity(r.lookSensitivity) : base.lookSensitivity,
    muted: typeof r.muted === 'boolean' ? r.muted : base.muted,
    reduceMotion: typeof r.reduceMotion === 'boolean' ? r.reduceMotion : base.reduceMotion,
    highContrast: typeof r.highContrast === 'boolean' ? r.highContrast : base.highContrast,
    subtitles: typeof r.subtitles === 'boolean' ? r.subtitles : base.subtitles,
    lang: r.lang === 'en' ? 'en' : 'zh',
    bindings: normalizeBindings(r.bindings),
  };
}
