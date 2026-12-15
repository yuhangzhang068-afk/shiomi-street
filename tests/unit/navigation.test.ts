import { describe, expect, it } from 'vitest';
import {
  DISTRICTS,
  directoryOrder,
  distanceFromSouth,
  districtFor,
  formatProgress,
  padNumber,
  shopAt,
} from '../../src/core/navigation';
import type { Shop } from '../../src/core/types';
import { shops } from '../../src/world/catalog';

function fakeShop(patch: Partial<Shop>): Shop {
  return {
    name: '测试店',
    en: 'TEST',
    short: '测',
    kind: 'cafe',
    width: 16,
    accent: '#000000',
    ink: '#ffffff',
    wall: '#888888',
    floors: 2,
    style: 'timber',
    side: -1,
    i: 0,
    center: 92,
    door: -3.68,
    front: 9.2,
    enter: true,
    ...patch,
  };
}

describe('navigation.districtFor', () => {
  it('按 d = 100 - z 划分四段地段', () => {
    expect(districtFor(100)).toBe(DISTRICTS[0]);
    expect(districtFor(58.01).name).toBe('南街入口'); // d = 41.99 < 42
    expect(districtFor(58).name).toBe('灯町商街'); // d = 42
    expect(districtFor(-1.99).name).toBe('灯町商街'); // d = 101.99
    expect(districtFor(-2).name).toBe('中央商街'); // d = 102 边界
    expect(districtFor(-59.99).name).toBe('中央商街'); // d = 159.99
    expect(districtFor(-60).name).toBe('北街广场'); // d = 160 边界
  });

  it('distanceFromSouth 与文档一致', () => {
    expect(distanceFromSouth(99)).toBe(1);
    expect(distanceFromSouth(-100)).toBe(200);
  });
});

describe('navigation.shopAt', () => {
  const list = [fakeShop({}), fakeShop({ name: '东店', side: 1, center: 50, front: 9.8 })];

  it('站在店铺门面范围内返回店铺', () => {
    expect(shopAt(list, -9.5, 92)?.name).toBe('测试店');
    expect(shopAt(list, 10, 50)?.name).toBe('东店');
  });

  it('未达到门面深度或在两侧范围之外返回 undefined', () => {
    expect(shopAt(list, -9.0, 92)).toBeUndefined();
    expect(shopAt(list, 9.5, 50)).toBeUndefined(); // 东店 front 9.8
    expect(shopAt(list, 9.5, 92)).toBeUndefined(); // 东侧没有该店
    expect(shopAt(list, -9.5, 100.5)).toBeUndefined(); // 超出 z 范围
  });
});

describe('navigation 门牌与进度', () => {
  it('西侧奇数、东侧偶数', () => {
    expect(padNumber({ i: 0, side: -1 })).toBe('01');
    expect(padNumber({ i: 0, side: 1 })).toBe('02');
    expect(padNumber({ i: 10, side: -1 })).toBe('21');
    expect(padNumber({ i: 10, side: 1 })).toBe('22');
  });

  it('进度格式为三位米数', () => {
    expect(formatProgress(99)).toBe('001 m');
    expect(formatProgress(0)).toBe('100 m');
    expect(formatProgress(-100)).toBe('200 m');
  });

  it('导览顺序按序号、西侧在前', () => {
    const ordered = directoryOrder(shops);
    expect(ordered).toHaveLength(22);
    expect(ordered.slice(0, 3).map((s) => s.name)).toEqual(['灯里咖啡', '潮汐商店', '青禾花室']);
  });
});
