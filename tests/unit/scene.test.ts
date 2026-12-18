// E2.3 生活场景：同一地点随时段/天气变化，营业状态与在场人物可判定。
import { describe, expect, it } from 'vitest';
import { behaviorLabel, occupantsAt, sceneAt, sceneMood, streetSummary } from '../../src/core/scene';
import { WORLD_MODEL } from '../../src/core/worldModel';

describe('scene 生活场景', () => {
  it('同一店铺在营业时段与打烊后呈现不同场景', () => {
    const open = sceneAt(WORLD_MODEL, 'akari-cafe', 12 * 60, 'clear', 'cafe');
    const closed = sceneAt(WORLD_MODEL, 'akari-cafe', 23 * 60, 'clear', 'cafe');
    expect(open.open).toBe(true);
    expect(open.mood).not.toBe('closed');
    expect(closed.open).toBe(false);
    expect(closed.mood).toBe('closed');
    expect(closed.zh).toContain('休息中');
    expect(open.zh).toContain('营业中');
    expect(open.en).toContain('Open');
  });

  it('雨天露天品类提前收摊', () => {
    const clear = sceneAt(WORLD_MODEL, 'ao-florist', 18 * 60 + 45, 'clear', 'flower');
    const rain = sceneAt(WORLD_MODEL, 'ao-florist', 18 * 60 + 45, 'rain', 'flower');
    expect(clear.open).toBe(true);
    expect(rain.open).toBe(false);
  });

  it('街道与住处不判定营业状态', () => {
    const street = sceneAt(WORLD_MODEL, 'street-south', 18 * 60);
    expect(street.open).toBeNull();
    expect(street.period).toBe('evening');
  });

  it('在场人物随世界时刻变化', () => {
    const morning = occupantsAt(WORLD_MODEL, 'akari-cafe', 8 * 60);
    const night = occupantsAt(WORLD_MODEL, 'akari-cafe', 23 * 60);
    expect(morning.length).toBeGreaterThan(0);
    expect(morning.map((o) => o.id)).toContain('mina');
    expect(night.map((o) => o.id)).not.toContain('mina');
  });

  it('mood 由营业状态与人数决定', () => {
    expect(sceneMood(false, [])).toBe('closed');
    expect(sceneMood(true, [])).toBe('quiet');
    expect(sceneMood(true, [{ id: 'a', name: '甲', nameEn: 'A', behavior: 'serve' }])).toBe('lively');
    expect(
      sceneMood(null, [
        { id: 'a', name: '甲', nameEn: 'A', behavior: 'serve' },
        { id: 'b', name: '乙', nameEn: 'B', behavior: 'stroll' },
      ])
    ).toBe('busy');
  });

  it('行为标签中英可读，未知行为原样返回', () => {
    expect(behaviorLabel('serve', 'zh')).toBe('正在招呼客人');
    expect(behaviorLabel('rest', 'en')).toBe('resting');
    expect(behaviorLabel('dance', 'zh')).toBe('dance');
  });

  it('整条街的人数分布随时段变化且总数守恒', () => {
    const noon = streetSummary(WORLD_MODEL, 12 * 60);
    const late = streetSummary(WORLD_MODEL, 23 * 60 + 30);
    expect(noon.onStreet + noon.inShops + noon.atHome).toBe(WORLD_MODEL.npcs.length);
    expect(late.onStreet + late.inShops + late.atHome).toBe(WORLD_MODEL.npcs.length);
    expect(late.atHome).toBeGreaterThan(noon.atHome);
    expect(noon.zh).toContain('此刻街上');
    expect(late.en).toContain('Right now');
  });
});
