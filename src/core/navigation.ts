// 位置 → 地段名 / 店铺归属 / 门牌号。
import { chunkAt, isOnVistaDeck } from './chunks';
import type { Shop } from './types';

export interface District {
  readonly name: string;
  readonly nameEn: string;
  readonly maxDistance: number;
}

/** 自南向北（d = 100 - z）依次经过的地段。 */
export const DISTRICTS: readonly District[] = [
  { name: '南街入口', nameEn: 'South Gate', maxDistance: 42 },
  { name: '灯町商街', nameEn: 'Akari Row', maxDistance: 102 },
  { name: '中央商街', nameEn: 'Central Row', maxDistance: 160 },
  { name: '北街广场', nameEn: 'North Plaza', maxDistance: Infinity },
];

export function distanceFromSouth(z: number): number {
  return 100 - z;
}

export function districtFor(z: number, x = 0): District {
  if (x > 8.5 && isOnVistaDeck(x, z)) {
    return { name: '汐见观景台', nameEn: 'Shiomi Vista Deck', maxDistance: Infinity };
  }
  if (z < -100) {
    const chunk = chunkAt(z);
    return { name: chunk.label.zh, nameEn: chunk.label.en, maxDistance: Infinity };
  }
  const d = distanceFromSouth(z);
  return DISTRICTS.find((district) => d < district.maxDistance) ?? DISTRICTS[DISTRICTS.length - 1]!;
}

/** 玩家站在 x, z 时是否位于某家店铺门面范围内。 */
export function shopAt(shops: readonly Shop[], x: number, z: number): Shop | undefined {
  return shops.find(
    (shop) =>
      Math.sign(x) === shop.side && Math.abs(x) > shop.front + 0.16 && Math.abs(z - shop.center) < shop.width / 2
  );
}

/** 门牌号：西侧奇数、东侧偶数。 */
export function padNumber(shop: Pick<Shop, 'i' | 'side'>): string {
  return String(shop.i * 2 + (shop.side < 0 ? 1 : 2)).padStart(2, '0');
}

export function formatProgress(z: number): string {
  return String(Math.round(distanceFromSouth(z))).padStart(3, '0') + ' m';
}

export function directoryOrder(shops: readonly Shop[]): Shop[] {
  return shops.slice().sort((a, b) => a.i - b.i || a.side - b.side);
}
