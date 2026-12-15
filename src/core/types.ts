// 领域类型：只依赖 TypeScript 自带类型，不引入渲染库或 DOM。
export type Rect = readonly [minX: number, maxX: number, minZ: number, maxZ: number];

export type ShopKind =
  | 'cafe'
  | 'flower'
  | 'books'
  | 'soda'
  | 'noodle'
  | 'ceramic'
  | 'arcade'
  | 'record'
  | 'bread'
  | 'optics'
  | 'tea'
  | 'market'
  | 'wear'
  | 'camera'
  | 'cinema'
  | 'bar';

export type FacadeStyle = 'timber' | 'terrace' | 'tile' | 'curve' | 'lattice' | 'arcade' | 'ribbon' | 'gable';

export interface Shop {
  readonly name: string;
  readonly en: string;
  readonly short: string;
  readonly kind: ShopKind;
  readonly width: number;
  readonly accent: string;
  readonly ink: string;
  readonly wall: string;
  readonly floors: number;
  readonly style: FacadeStyle;
  readonly side: -1 | 1;
  readonly i: number;
  readonly center: number;
  readonly door: number;
  readonly front: number;
  readonly enter: boolean;
}
