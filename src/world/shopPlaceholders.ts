// 三间英雄店铺的占位门面登记处：shopFacade 写入，chunkWorld 分块里的 heroShops 读取。
import type * as THREE from 'three';

const HERO_SHOPS: Readonly<Record<string, string>> = {
  灯里咖啡: 'shop_akari',
  千页书房: 'shop_sen',
  潮汐商店: 'shop_ushio',
};

export const heroShopId = (name: string): string | undefined => HERO_SHOPS[name];

/** id → 占位门面。 */
export const shopPlaceholders = new Map<string, THREE.Group>();
