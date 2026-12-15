import { describe, expect, it } from 'vitest';
import { hasText, t } from '../../src/core/i18n';
import { evaluatePerformance, nextQualityTier, PERF_BUDGET, TIER_PIXEL_RATIO_CAP } from '../../src/core/performance';
import { clampVolume, defaultSettings, normalizeSettings } from '../../src/core/settings';
import { DEFAULT_BINDINGS } from '../../src/core/input';
import {
  clockMinutes,
  closingMinutes,
  formatClock,
  isShopOpen,
  nextWeather,
  openLabel,
  rainTarget,
  weatherLabel,
} from '../../src/core/weather';
import { shops } from '../../src/world/catalog';

describe('B4 天气与营业时间', () => {
  it('营业时段少于 24 小时；日间 10:20 与傍晚 18:40 的营业状态不同', () => {
    const day = clockMinutes(false);
    const night = clockMinutes(true);
    expect(formatClock(day)).toBe('10:20');
    expect(formatClock(night)).toBe('18:40');
    expect(formatClock(1445)).toBe('00:05');
    expect(isShopOpen('cafe', day)).toBe(true);
    expect(isShopOpen('arcade', day)).toBe(false);
    expect(isShopOpen('bar', day)).toBe(false);
    expect(isShopOpen('bar', night)).toBe(true);
    expect(isShopOpen('cinema', day)).toBe(false);
    expect(isShopOpen('cinema', night)).toBe(true);
    expect(isShopOpen('bread', night)).toBe(false);
    expect(isShopOpen('cafe', night)).toBe(true);
  });

  it('雨天部分品类提前收摊', () => {
    expect(closingMinutes('flower', 'rain')).toBe(closingMinutes('flower', 'clear') - 30);
    expect(closingMinutes('cafe', 'rain')).toBe(closingMinutes('cafe', 'clear'));
    const justBefore = closingMinutes('flower', 'clear') - 10;
    expect(isShopOpen('flower', justBefore, 'clear')).toBe(true);
    expect(isShopOpen('flower', justBefore, 'rain')).toBe(false);
  });

  it('每条街的店铺在至少一个时段营业', () => {
    for (const shop of shops) {
      const openSomewhere = [clockMinutes(false), clockMinutes(true)].some((m) => isShopOpen(shop.kind, m, 'rain'));
      expect(openSomewhere, shop.name).toBe(true);
    }
  });

  it('天气切换与标签', () => {
    expect(nextWeather('rain')).toBe('clear');
    expect(nextWeather('clear')).toBe('rain');
    expect(rainTarget('rain')).toBe(1);
    expect(rainTarget('clear')).toBe(0);
    expect(weatherLabel('rain', 'zh')).toBe('小雨');
    expect(weatherLabel('clear', 'en')).toBe('Clear');
    expect(openLabel(true, 'en')).toBe('Open');
    expect(openLabel(false, 'zh')).toBe('休息中');
  });
});

describe('B5 音量设置', () => {
  it('音量夹在 0..1 并保留两位小数', () => {
    expect(clampVolume(1.5)).toBe(1);
    expect(clampVolume(-0.2)).toBe(0);
    expect(clampVolume(0.456)).toBe(0.46);
    expect(clampVolume(Number.NaN)).toBe(0.7);
  });

  it('normalizeSettings 对缺失或非法字段回退默认值', () => {
    const base = defaultSettings();
    expect(normalizeSettings(undefined)).toEqual(base);
    const s = normalizeSettings({
      volume: 2,
      muted: false,
      reduceMotion: true,
      highContrast: true,
      subtitles: true,
      lang: 'en',
      bindings: { interact: 'KeyF' },
    });
    expect(s.volume).toBe(1);
    expect(s.muted).toBe(false);
    expect(s.reduceMotion).toBe(true);
    expect(s.highContrast).toBe(true);
    expect(s.subtitles).toBe(true);
    expect(s.lang).toBe('en');
    expect(s.bindings.interact).toBe('KeyF');
    expect(s.bindings.forward).toBe(DEFAULT_BINDINGS.forward);
  });
});

describe('C1 性能预算与画质档位', () => {
  it('帧率低于预算或绘制调用超限时判定超预算', () => {
    expect(evaluatePerformance({ fps: 60, draws: 100, triangles: 100000, heapMB: 120 })).toEqual({
      withinBudget: true,
      issues: [],
    });
    const slow = evaluatePerformance({ fps: 20, draws: 300, triangles: 1, heapMB: 300 });
    expect(slow.withinBudget).toBe(false);
    expect(slow.issues).toHaveLength(3);
    expect(evaluatePerformance({ fps: 60, draws: 100, triangles: 1, heapMB: null }).withinBudget).toBe(true);
    expect(PERF_BUDGET.fpsTarget).toBeGreaterThan(0);
  });

  it('档位自动降级：高→中→低，不回升，低档保持最低', () => {
    expect(nextQualityTier('high', 50, 0)).toBe('high');
    expect(nextQualityTier('high', 40, 1)).toBe('high');
    expect(nextQualityTier('high', 40, 2)).toBe('medium');
    expect(nextQualityTier('high', 20, 0)).toBe('medium');
    expect(nextQualityTier('medium', 20, 0)).toBe('low');
    expect(nextQualityTier('low', 10, 5)).toBe('low');
    expect(TIER_PIXEL_RATIO_CAP.high).toBeGreaterThan(TIER_PIXEL_RATIO_CAP.medium);
    expect(TIER_PIXEL_RATIO_CAP.medium).toBeGreaterThan(TIER_PIXEL_RATIO_CAP.low);
  });
});

describe('C4 中英双语', () => {
  it('所有中文文案都有对应英文，且占位符一致', () => {
    const keys = [
      'doc.title',
      'intro.lead',
      'intro.start',
      'title.map',
      'title.help',
      'title.quests',
      'title.settings',
      'title.dialogue',
      'toast.collected',
      'toast.questDone',
      'toast.achievement',
      'toast.rebound',
      'hud.prompt.talk',
      'quests.shops',
      'settings.bindings',
      'perf.title',
      'sub.rain',
      'toast.weather.rain',
    ];
    for (const key of keys) {
      expect(hasText('zh', key), key).toBe(true);
      expect(hasText('en', key), key).toBe(true);
      expect(t('en', key)).not.toBe(t('zh', key));
    }
    expect(t('zh', 'toast.collected', { name: '书签' })).toBe('获得：书签');
    expect(t('en', 'toast.collected', { name: 'Bookmark' })).toBe('Collected: Bookmark');
    const placeholder = (s: string): string[] => (s.match(/\{[a-z]+\}/g) ?? []).sort();
    expect(placeholder(t('zh', 'toast.rebound', { action: 'a', key: 'k' }))).toEqual(
      placeholder(t('en', 'toast.rebound', { action: 'a', key: 'k' }))
    );
  });

  it('未知 key 回退为 key 本身而不是崩溃', () => {
    expect(t('zh', 'no.such.key')).toBe('no.such.key');
  });
});

describe('补齐 i18n 分支', () => {
  it('hasText 对英文缺失 key 返回 false；t 在英文缺词时回退中文', () => {
    expect(hasText('en', 'no.such.key')).toBe(false);
    expect(hasText('zh', 'title.map')).toBe(true);
    expect(t('en', 'hud.weather')).toBe('Weather');
  });
});
