// 天气与营业时间：纯逻辑，供 HUD、导览、世界视觉与测试共用。
import type { ShopKind } from './types';

export type Weather = 'rain' | 'clear';
export type Lang = 'zh' | 'en';

/** 日间=上午 10:20，傍晚=18:40。 */
export function clockMinutes(night: boolean): number {
  return night ? 18 * 60 + 40 : 10 * 60 + 20;
}

export function formatClock(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}

const H = (h: number, m = 0): number => h * 60 + m;

/** 各品类的营业时段 [开门, 关门)，分钟制；24:00 写作 1440。 */
export const OPEN_HOURS: Record<ShopKind, readonly [number, number]> = {
  cafe: [H(8), H(20)],
  flower: [H(9), H(19)],
  books: [H(10), H(21)],
  soda: [H(10), H(19)],
  noodle: [H(11), H(22)],
  ceramic: [H(10), H(18)],
  arcade: [H(12), H(23)],
  record: [H(11), H(21)],
  bread: [H(7), H(18)],
  optics: [H(10), H(18, 30)],
  tea: [H(9), H(21)],
  market: [H(8), H(22)],
  wear: [H(10), H(20)],
  camera: [H(9), H(18)],
  cinema: [H(12), H(24)],
  bar: [H(17), H(24)],
};

/** 雨天部分露天品类提前收摊：提前量（分钟）。 */
const RAIN_CLOSE_EARLY: Partial<Record<ShopKind, number>> = {
  flower: 30,
  soda: 60,
  market: 30,
  bread: 60,
  optics: 30,
};

export function closingMinutes(kind: ShopKind, weather: Weather): number {
  const [, close] = OPEN_HOURS[kind];
  return weather === 'rain' ? close - (RAIN_CLOSE_EARLY[kind] ?? 0) : close;
}

/** 指定时刻（分钟）与天气下该品类是否营业。 */
export function isShopOpen(kind: ShopKind, minutes: number, weather: Weather = 'clear'): boolean {
  const [open] = OPEN_HOURS[kind];
  return minutes >= open && minutes < closingMinutes(kind, weather);
}

export function nextWeather(weather: Weather): Weather {
  return weather === 'rain' ? 'clear' : 'rain';
}

/** 0..1 的降雨强度目标值，用于渲染插值。 */
export function rainTarget(weather: Weather): number {
  return weather === 'rain' ? 1 : 0;
}

export function weatherLabel(weather: Weather, lang: Lang): string {
  if (lang === 'en') return weather === 'rain' ? 'Rain' : 'Clear';
  return weather === 'rain' ? '小雨' : '晴';
}

export function openLabel(open: boolean, lang: Lang): string {
  if (lang === 'en') return open ? 'Open' : 'Closed';
  return open ? '营业中' : '休息中';
}
