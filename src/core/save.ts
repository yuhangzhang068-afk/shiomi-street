// 本地存档：带版本号与迁移的 localStorage 读写。不依赖 DOM（存储对象由外部注入）。
import { STREET_BOUNDS } from './collision';

export const SAVE_KEY = 'shiomi-street.save';
export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  night: boolean;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  visited: string[];
  savedAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const START_POSE = { x: 0.55, z: 99, yaw: 0.245, pitch: 0.066 } as const;

export function defaultSave(now = 0): SaveData {
  return {
    version: SAVE_VERSION,
    night: true,
    x: START_POSE.x,
    z: START_POSE.z,
    yaw: START_POSE.yaw,
    pitch: START_POSE.pitch,
    visited: [],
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

/**
 * 把任意版本的原始存档升级为当前版本。
 * - 版本 0（早期只有位置与昼夜的扁平结构）：补 visited 与 savedAt。
 * - 版本 1：校验字段后原样通过。
 * - 未知版本、缺字段、越界或非对象：返回 null（调用方按新游戏处理）。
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
  if (version !== undefined && version !== 0 && version !== SAVE_VERSION) return null;
  const visited = Array.isArray(record.visited)
    ? record.visited.filter((name): name is string => typeof name === 'string')
    : [];
  const savedAt = isFiniteNumber(record.savedAt) ? record.savedAt : 0;
  return { version: SAVE_VERSION, night, x, z, yaw, pitch, visited, savedAt };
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
