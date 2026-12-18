// 本地存档：带版本号与迁移的 localStorage 读写。不依赖 DOM（存储对象由外部注入）。
import { STREET_BOUNDS } from './collision';
import { createQuestLog } from './quests';
import type { QuestLog } from './quests';
import { normalizeSettings } from './settings';
import type { Settings } from './settings';
import type { Weather } from './weather';

export const SAVE_KEY = 'shiomi-street.save';
export const SAVE_VERSION = 2;

export interface SaveData {
  version: number;
  night: boolean;
  /** 世界时钟（分钟，0–1439）。缺失时按昼夜标志回退，保证旧存档可继续游玩。 */
  worldMinutes: number;
  weather: Weather;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  visited: string[];
  collected: string[];
  achievements: string[];
  quests: QuestLog;
  settings: Settings;
  savedAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const START_POSE = { x: 0.55, z: 99, yaw: 0.245, pitch: 0.066 } as const;

/** 夜晚与白天的默认世界时钟：18:40 与 10:20。 */
export const NIGHT_MINUTES = 18 * 60 + 40;
export const DAY_MINUTES = 10 * 60 + 20;

function normalizeMinutes(value: unknown, night: boolean): number {
  if (isFiniteNumber(value) && value >= 0 && value < 1440) return value;
  return night ? NIGHT_MINUTES : DAY_MINUTES;
}

export function defaultSave(now = 0, questIds: readonly string[] = []): SaveData {
  return {
    version: SAVE_VERSION,
    night: true,
    worldMinutes: NIGHT_MINUTES,
    weather: 'rain',
    x: START_POSE.x,
    z: START_POSE.z,
    yaw: START_POSE.yaw,
    pitch: START_POSE.pitch,
    visited: [],
    collected: [],
    achievements: [],
    quests: createQuestLog(questIds.map((id) => ({ id, title: id, objectives: [] }))),
    settings: normalizeSettings(undefined),
    savedAt: now,
  };
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** 位置必须在可行走边界内，否则视为损坏存档。 */
export function isPoseValid(x: number, z: number): boolean {
  return isFiniteNumber(x) && isFiniteNumber(z) && Math.abs(z) <= STREET_BOUNDS.z && Math.abs(x) <= STREET_BOUNDS.x;
}

function parseQuestLog(raw: unknown): QuestLog {
  const quests: QuestLog['quests'] = {};
  if (typeof raw !== 'object' || raw === null) return { quests };
  const record = (raw as { quests?: unknown }).quests;
  if (typeof record !== 'object' || record === null) return { quests };
  for (const [id, entryRaw] of Object.entries(record as Record<string, unknown>)) {
    if (typeof entryRaw !== 'object' || entryRaw === null) continue;
    const entry = entryRaw as Record<string, unknown>;
    const status = entry.status;
    if (status !== 'locked' && status !== 'available' && status !== 'active' && status !== 'done') continue;
    const progress: Record<string, number> = {};
    if (typeof entry.progress === 'object' && entry.progress !== null) {
      for (const [k, v] of Object.entries(entry.progress as Record<string, unknown>)) {
        if (isFiniteNumber(v) && v >= 0) progress[k] = v;
      }
    }
    quests[id] = { status, progress };
  }
  return { quests };
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/**
 * 把任意版本的原始存档升级为当前版本（v2）。
 * - v0：只有位置、昼夜等扁平字段 → 补 visited、weather、quests、collected、achievements、settings。
 * - v1：补天气、任务日志、收集、成就与设置。
 * - v2：逐字段校验并归一化。
 * - 未知版本、缺基础字段、越界或非对象：返回 null（调用方按新游戏处理）。
 */
export function migrateSave(raw: unknown): SaveData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const version = record.version;
  const night = record.night;
  const { x, z, yaw, pitch } = record;
  if (typeof night !== 'boolean') return null;
  if (!isFiniteNumber(x) || !isFiniteNumber(z) || !isFiniteNumber(yaw) || !isFiniteNumber(pitch)) return null;
  if (!isPoseValid(x, z)) return null;
  if (version !== undefined && version !== 0 && version !== 1 && version !== SAVE_VERSION) return null;
  const weather: Weather = record.weather === 'clear' ? 'clear' : 'rain';
  return {
    version: SAVE_VERSION,
    night,
    worldMinutes: normalizeMinutes(record.worldMinutes, night),
    weather,
    x,
    z,
    yaw,
    pitch,
    visited: stringArray(record.visited),
    collected: stringArray(record.collected),
    achievements: stringArray(record.achievements),
    quests: parseQuestLog(record.quests),
    settings: normalizeSettings(record.settings),
    savedAt: isFiniteNumber(record.savedAt) ? record.savedAt : 0,
  };
}

export function readSave(storage: StorageLike): SaveData | null {
  let text: string | null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (!text) return null;
  try {
    return migrateSave(JSON.parse(text));
  } catch {
    return null;
  }
}

export function writeSave(storage: StorageLike, data: Omit<SaveData, 'version'>): void {
  const payload: SaveData = { ...data, version: SAVE_VERSION };
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // 隐私模式或配额不足时静默失败，不影响游戏进行。
  }
}

export function clearSave(storage: StorageLike): void {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // 忽略
  }
}
