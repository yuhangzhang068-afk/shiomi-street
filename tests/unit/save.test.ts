import { describe, expect, it } from 'vitest';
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
import type { StorageLike } from '../../src/core/save';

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

describe('save.migrateSave', () => {
  it('当前版本存档原样通过', () => {
    expect(migrateSave(validV1)).toEqual(validV1);
  });

  it('版本 0 的扁平存档升级到版本 1，补 visited 与 savedAt', () => {
    const legacy = { night: true, x: 0.5, z: 80, yaw: 0.1, pitch: 0.02 };
    expect(migrateSave(legacy)).toEqual({
      version: SAVE_VERSION,
      night: true,
      x: 0.5,
      z: 80,
      yaw: 0.1,
      pitch: 0.02,
      visited: [],
      savedAt: 0,
    });
  });

  it('未知版本、非对象、缺字段一律拒绝', () => {
    expect(migrateSave({ ...validV1, version: 99 })).toBeNull();
    expect(migrateSave(null)).toBeNull();
    expect(migrateSave('text')).toBeNull();
    expect(migrateSave({ ...validV1, night: 'yes' })).toBeNull();
    expect(migrateSave({ ...validV1, x: Number.NaN })).toBeNull();
    expect(migrateSave({ ...validV1, yaw: undefined })).toBeNull();
  });

  it('越界或非有限位置视为损坏', () => {
    expect(migrateSave({ ...validV1, z: 101 })).toBeNull();
    expect(migrateSave({ ...validV1, x: -16 })).toBeNull();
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
    writeSave(storage, validV1);
    const raw = JSON.parse(storage.data.get(SAVE_KEY) ?? '{}') as { version: number };
    expect(raw.version).toBe(SAVE_VERSION);
    expect(readSave(storage)?.visited).toEqual(['灯里咖啡']);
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
    expect(() => writeSave(storage, { ...validV1 })).not.toThrow();
    storage.failReads = true;
    expect(readSave(storage)).toBeNull();
  });

  it('clearSave 删除存档', () => {
    const storage = new MemoryStorage();
    writeSave(storage, { ...validV1 });
    clearSave(storage);
    expect(readSave(storage)).toBeNull();
  });

  it('默认存档位于南入口起点', () => {
    const d = defaultSave(42);
    expect(d).toMatchObject({ version: SAVE_VERSION, night: true, savedAt: 42, visited: [] });
    expect(d.x).toBe(START_POSE.x);
    expect(d.z).toBe(START_POSE.z);
  });
});
