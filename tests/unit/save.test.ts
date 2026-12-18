import { describe, expect, it } from 'vitest';
import { DEFAULT_BINDINGS } from '../../src/core/input';
import { defaultSettings } from '../../src/core/settings';
import {
  SAVE_KEY,
  SAVE_VERSION,
  START_POSE,
  clearSave,
  defaultSave,
  isPoseValid,
  migrateSave,
  readSave,
  writeSave,
} from '../../src/core/save';
import type { SaveData, StorageLike } from '../../src/core/save';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  failWrites = false;
  failReads = false;
  getItem(key: string): string | null {
    if (this.failReads) throw new Error('blocked');
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('quota');
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const validV1 = {
  version: 1,
  night: false,
  x: 1.5,
  z: 60,
  yaw: 0.4,
  pitch: -0.1,
  visited: ['灯里咖啡'],
  savedAt: 123,
};

const validV2: SaveData = {
  version: SAVE_VERSION,
  night: false,
  worldMinutes: 620,
  weather: 'clear',
  x: 1.5,
  z: 60,
  yaw: 0.4,
  pitch: -0.1,
  visited: ['灯里咖啡'],
  collected: ['akari-bean'],
  achievements: ['first-visit'],
  quests: { quests: { 'shop-01': { status: 'active', progress: { 'q1-visit': 1 } } } },
  settings: { ...defaultSettings(), lang: 'en', volume: 0.4, bindings: { ...DEFAULT_BINDINGS, interact: 'KeyF' } },
  savedAt: 456,
};

describe('save.migrateSave', () => {
  it('当前版本 v2 存档原样通过', () => {
    expect(migrateSave(validV2)).toEqual(validV2);
  });

  it('v1 存档升级到 v2：补天气、任务、收集、成就与设置', () => {
    const result = migrateSave(validV1);
    expect(result).toEqual({
      version: SAVE_VERSION,
      night: false,
      worldMinutes: 620,
      weather: 'rain',
      x: 1.5,
      z: 60,
      yaw: 0.4,
      pitch: -0.1,
      visited: ['灯里咖啡'],
      collected: [],
      achievements: [],
      quests: { quests: {} },
      settings: defaultSettings(),
      savedAt: 123,
    });
  });

  it('版本 0 的扁平存档升级到 v2', () => {
    const legacy = { night: true, x: 0.5, z: 80, yaw: 0.1, pitch: 0.02 };
    const result = migrateSave(legacy);
    expect(result).toMatchObject({
      version: SAVE_VERSION,
      night: true,
      weather: 'rain',
      x: 0.5,
      z: 80,
      visited: [],
      collected: [],
      achievements: [],
      quests: { quests: {} },
      savedAt: 0,
    });
    expect(result?.settings.bindings).toEqual(DEFAULT_BINDINGS);
  });

  it('v2 中的非法任务/设置字段被归一化', () => {
    const result = migrateSave({
      ...validV2,
      quests: {
        quests: {
          good: { status: 'done', progress: { a: 2, bad: -1, txt: 'x' } },
          bad: { status: 'weird', progress: {} },
        },
      },
      settings: { volume: 99, muted: 'no', lang: 'fr', bindings: { forward: 'KeyF', interact: 'KeyF' } },
      collected: ['akari-bean', 7],
      weather: 'snow',
    });
    expect(result?.quests).toEqual({ quests: { good: { status: 'done', progress: { a: 2 } } } });
    expect(result?.settings.volume).toBe(1);
    expect(result?.settings.muted).toBe(true);
    expect(result?.settings.lang).toBe('zh');
    expect(result?.settings.bindings.forward).toBe('KeyF');
    expect(result?.settings.bindings.interact).toBe(''); // 与 forward 冲突，后出现者置空
    expect(result?.collected).toEqual(['akari-bean']);
    expect(result?.weather).toBe('rain');
  });

  it('未知版本、非对象、缺字段一律拒绝', () => {
    expect(migrateSave({ ...validV2, version: 99 })).toBeNull();
    expect(migrateSave(null)).toBeNull();
    expect(migrateSave('text')).toBeNull();
    expect(migrateSave({ ...validV2, night: 'yes' })).toBeNull();
    expect(migrateSave({ ...validV2, x: Number.NaN })).toBeNull();
    expect(migrateSave({ ...validV2, yaw: undefined })).toBeNull();
  });

  it('越界或非有限位置视为损坏', () => {
    expect(migrateSave({ ...validV2, z: 101 })).toBeNull();
    expect(migrateSave({ ...validV2, x: -16 })).toBeNull();
    expect(isPoseValid(Number.POSITIVE_INFINITY, 0)).toBe(false);
    expect(isPoseValid(0, 0)).toBe(true);
  });

  it('visited 中的非字符串元素被过滤', () => {
    const result = migrateSave({ ...validV1, visited: ['a', 2, null, 'b'] });
    expect(result?.visited).toEqual(['a', 'b']);
  });
});

describe('save 读写与清理', () => {
  it('写入后可读回，并始终带当前版本号', () => {
    const storage = new MemoryStorage();
    writeSave(storage, validV2);
    const raw = JSON.parse(storage.data.get(SAVE_KEY) ?? '{}') as { version: number };
    expect(raw.version).toBe(SAVE_VERSION);
    const read = readSave(storage);
    expect(read?.visited).toEqual(['灯里咖啡']);
    expect(read?.quests.quests['shop-01']?.status).toBe('active');
    expect(read?.settings.lang).toBe('en');
  });

  it('从 v0 旧存档读取时自动迁移', () => {
    const storage = new MemoryStorage();
    storage.data.set(SAVE_KEY, JSON.stringify({ night: false, x: 0, z: 50, yaw: 0, pitch: 0 }));
    const read = readSave(storage);
    expect(read?.version).toBe(SAVE_VERSION);
    expect(read?.weather).toBe('rain');
  });

  it('无存档或 JSON 损坏时返回 null', () => {
    const storage = new MemoryStorage();
    expect(readSave(storage)).toBeNull();
    storage.data.set(SAVE_KEY, '{not json');
    expect(readSave(storage)).toBeNull();
  });

  it('存储抛错时静默降级', () => {
    const storage = new MemoryStorage();
    storage.failWrites = true;
    expect(() => writeSave(storage, validV2)).not.toThrow();
    storage.failReads = true;
    expect(readSave(storage)).toBeNull();
  });

  it('clearSave 删除存档', () => {
    const storage = new MemoryStorage();
    writeSave(storage, validV2);
    clearSave(storage);
    expect(readSave(storage)).toBeNull();
  });

  it('默认存档位于南入口起点，含 v2 默认字段', () => {
    const d = defaultSave(42, ['main-1', 'shop-01']);
    expect(d).toMatchObject({ version: SAVE_VERSION, night: true, weather: 'rain', savedAt: 42, visited: [] });
    expect(d.x).toBe(START_POSE.x);
    expect(d.z).toBe(START_POSE.z);
    expect(d.quests.quests['main-1']?.status).toBe('available');
    expect(d.settings.muted).toBe(true);
  });
});
