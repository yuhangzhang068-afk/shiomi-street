import { describe, expect, it } from 'vitest';
import { ATMOSPHERE_CHANNELS, atmosphereAt } from '../../src/core/atmosphere';
import type { Atmosphere, AtmosphereChannel } from '../../src/core/atmosphere';
import { mixLevels } from '../../src/audio/streetAudio';
import type { DayPeriod } from '../../src/core/worldModel';

const channel = (a: Atmosphere, k: AtmosphereChannel): number => a[k];

// 关键帧位置（与 src/core/atmosphere.ts 的 KEYS 一致）：过渡段两端与保持段端点。
const KEYS = [-84, -116, -140, -172, -196, -224, -234, -258];
// chunk 边界（街/桥/神社/山坡/古堡）。
const BOUNDARIES = [-100, -156, -212, -260];

describe('F2 区域大气曲线（光、雾、天空、色调、环境声）', () => {
  it('区域锚点：五个区域各有一组独立气氛，方向符合美术分区', () => {
    const street = atmosphereAt(60);
    const bridge = atmosphereAt(-128);
    const shrine = atmosphereAt(-186);
    const hillside = atmosphereAt(-230);
    const castle = atmosphereAt(-280);
    expect([street.zone, bridge.zone, shrine.zone, hillside.zone, castle.zone]).toEqual([
      'street',
      'bridge',
      'shrine',
      'hillside',
      'castle',
    ]);
    // 分段边界只影响 zone 标注（边界处连续），边界两侧归属正确。
    expect(atmosphereAt(-100).zone).toBe('street');
    expect(atmosphereAt(-100.01).zone).toBe('bridge');
    expect(atmosphereAt(-156.01).zone).toBe('shrine');
    expect(atmosphereAt(-212.01).zone).toBe('hillside');
    expect(atmosphereAt(-260.01).zone).toBe('castle');

    // 桥：更冷、雾更重、风与雨更足
    expect(bridge.skyWarm).toBeLessThan(street.skyWarm);
    expect(bridge.fog).toBeGreaterThan(street.fog);
    expect(bridge.wind).toBeGreaterThan(street.wind);
    expect(bridge.rain).toBeGreaterThan(street.rain);
    // 鸟居石阶：雾收薄、饱和与辉光更足、风被山体挡弱
    expect(shrine.fog).toBeLessThan(bridge.fog);
    expect(shrine.sat).toBeGreaterThan(bridge.sat);
    expect(shrine.bloom).toBeGreaterThan(bridge.bloom);
    expect(shrine.wind).toBeLessThan(bridge.wind);
    // 山坡：冷雾最重、风最大、色彩略退
    expect(hillside.fog).toBeGreaterThan(shrine.fog);
    expect(hillside.fog).toBeGreaterThan(castle.fog);
    expect(hillside.wind).toBeGreaterThan(shrine.wind);
    expect(hillside.wind).toBeGreaterThan(castle.wind);
    expect(hillside.sat).toBeLessThan(shrine.sat);
    expect(hillside.skyWarm).toBeLessThan(shrine.skyWarm);
    expect(hillside.skyVeil).toBeGreaterThan(castle.skyVeil);
    // 古堡：天顶最深、窗光最亮、雨被庭院收住
    expect(castle.skyDeep).toBeGreaterThan(hillside.skyDeep);
    expect(castle.skyDeep).toBeGreaterThan(street.skyDeep);
    expect(castle.bloom).toBeGreaterThan(hillside.bloom);
    expect(castle.sat).toBeGreaterThan(hillside.sat);
    expect(castle.rain).toBeLessThan(street.rain);
    expect(castle.rain).toBeLessThan(bridge.rain);
    expect(castle.skyWarm).toBeGreaterThan(hillside.skyWarm);
  });

  it('关键帧之间保持端点值（街/桥面/石阶/山坡留白/城堡）', () => {
    const same = (z1: number, z2: number): void => {
      const a = atmosphereAt(z1);
      const b = atmosphereAt(z2);
      for (const k of ATMOSPHERE_CHANNELS) expect(channel(a, k), `${k} @${z1}/${z2}`).toBeCloseTo(channel(b, k), 10);
    };
    same(95, 60);
    same(60, -84);
    same(-116, -128);
    same(-128, -140);
    same(-172, -186);
    same(-186, -196);
    same(-224, -230);
    same(-230, -234);
    same(-258, -280);
    same(-280, -300);
  });

  it('全程连续：每 0.25 m 采样无跳变，chunk 边界两侧差值可忽略', () => {
    const maxStep: Record<AtmosphereChannel, number> = Object.fromEntries(
      ATMOSPHERE_CHANNELS.map((k) => [k, 0])
    ) as Record<AtmosphereChannel, number>;
    let prev = atmosphereAt(80);
    for (let z = 80 - 0.25; z >= -300; z -= 0.25) {
      const cur = atmosphereAt(z);
      for (const k of ATMOSPHERE_CHANNELS) {
        expect(Number.isFinite(channel(cur, k))).toBe(true);
        maxStep[k] = Math.max(maxStep[k], Math.abs(channel(cur, k) - channel(prev, k)));
      }
      prev = cur;
    }
    for (const k of ATMOSPHERE_CHANNELS) {
      expect(maxStep[k], `${k} 每 0.25 m 最大步进`).toBeLessThan(0.03);
    }
    // 确实发生了渐变，而不是全程常数。
    expect(maxStep.skyWarm).toBeGreaterThan(0.01);
    expect(maxStep.fog).toBeGreaterThan(0.005);
    expect(maxStep.wind).toBeGreaterThan(0.005);

    for (const z of BOUNDARIES) {
      const south = atmosphereAt(z + 0.01);
      const north = atmosphereAt(z - 0.01);
      for (const k of ATMOSPHERE_CHANNELS) {
        expect(Math.abs(channel(south, k) - channel(north, k)), `${k} @${z}`).toBeLessThan(0.003);
      }
      expect(south.zone).not.toBe(north.zone);
    }
  });

  it('关键帧处斜率为零：±0.5 m 的差值远小于过渡段内部步进（无一阶折角）', () => {
    for (const z of KEYS) {
      const a = atmosphereAt(z + 0.5);
      const b = atmosphereAt(z - 0.5);
      for (const k of ATMOSPHERE_CHANNELS) {
        expect(Math.abs(channel(a, k) - channel(b, k)), `${k} @${z}`).toBeLessThan(0.005);
      }
    }
  });

  it('全部通道有界，倍数始终为正', () => {
    const bounds: Partial<Record<AtmosphereChannel, readonly [number, number]>> = {
      skyWarm: [-1, 1],
      skyDeep: [0, 1],
      skyVeil: [0, 1],
      fogWarm: [-1, 1],
      fog: [0.8, 1.5],
      hemi: [0.9, 1.15],
      sun: [0.85, 1.1],
      sat: [0.85, 1.2],
      exposure: [0.9, 1.1],
      bloom: [0.8, 1.3],
      wind: [0.5, 1.7],
      rain: [0.6, 1.3],
    };
    for (let z = 100; z >= -320; z -= 1) {
      const a = atmosphereAt(z);
      for (const k of ATMOSPHERE_CHANNELS) {
        const [lo, hi] = bounds[k]!;
        expect(channel(a, k), `${k} @${z}`).toBeGreaterThanOrEqual(lo);
        expect(channel(a, k), `${k} @${z}`).toBeLessThanOrEqual(hi);
      }
    }
  });
});

describe('F2 环境声层随 z 渐变（现有 street/rain 层）', () => {
  const base = {
    on: true,
    inside: false,
    rainWeather: true,
    period: 'evening' as DayPeriod,
    volume: 0.7,
    wind: 1,
    rain: 1,
  };
  const mixAt = (z: number) => {
    const a = atmosphereAt(z);
    return mixLevels({ ...base, wind: a.wind, rain: a.rain });
  };

  it('区域差异：桥与山坡风更大，桥雨更足，古堡雨收住', () => {
    expect(mixAt(-128).street).toBeGreaterThan(mixAt(60).street);
    expect(mixAt(-230).street).toBeGreaterThan(mixAt(-186).street);
    expect(mixAt(-230).street).toBeGreaterThan(mixAt(-280).street);
    expect(mixAt(-128).rain).toBeGreaterThan(mixAt(60).rain);
    expect(mixAt(-280).rain).toBeLessThan(mixAt(60).rain);
    expect(mixAt(-186).rain).toBeLessThan(mixAt(60).rain);
    // 脚步与音乐层不随 z 变化
    expect(mixAt(-128).stone).toBeCloseTo(mixAt(60).stone, 10);
    expect(mixAt(-128).wood).toBeCloseTo(mixAt(60).wood, 10);
  });

  it('沿路径每 0.5 m 采样，street/rain 层增益连续无跳变且不越界', () => {
    let prev = mixAt(80);
    let maxStreet = 0;
    let maxRain = 0;
    for (let z = 79.5; z >= -300; z -= 0.5) {
      const cur = mixAt(z);
      maxStreet = Math.max(maxStreet, Math.abs(cur.street - prev.street));
      maxRain = Math.max(maxRain, Math.abs(cur.rain - prev.rain));
      for (const level of Object.values(cur)) {
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
      }
      prev = cur;
    }
    expect(maxStreet).toBeGreaterThan(0.001);
    expect(maxRain).toBeGreaterThan(0.001);
    expect(maxStreet).toBeLessThan(0.01);
    expect(maxRain).toBeLessThan(0.01);
  });

  it('开关、室内、天气与时段分支保持原语义', () => {
    const off = mixLevels({ ...base, on: false, wind: 1.55, rain: 1.2 });
    expect(Object.values(off).every((v) => v === 0)).toBe(true);
    expect(Object.keys(off)).toHaveLength(9);
    const insideDry = mixLevels({ ...base, inside: true, rainWeather: false });
    expect(insideDry.street).toBeCloseTo(0.08 * 0.95 * 0.7, 10);
    expect(insideDry.rain).toBeCloseTo(0.02 * 0.7, 10);
    expect(insideDry.music).toBeCloseTo(0.34 * 0.7, 10);
    const per = (period: DayPeriod): number => mixLevels({ ...base, period }).street;
    expect(per('day')).toBeGreaterThan(per('evening'));
    expect(per('evening')).toBeGreaterThan(per('morning'));
    expect(per('morning')).toBeGreaterThan(per('night'));
    // 音量夹在 0..1，不会因倍数叠加越界
    expect(mixLevels({ ...base, volume: 1, wind: 1.55 }).street).toBeLessThanOrEqual(1);
    expect(mixLevels({ ...base, volume: 1, rain: 1.2 }).rain).toBeLessThanOrEqual(1);
  });
});
