// 22 家店铺的配置：名称、位置、门面尺寸与设计配置。
import type { FacadeStyle, Shop, ShopKind } from '../core/types';

type Row = readonly [
  name: string,
  en: string,
  short: string,
  kind: ShopKind,
  width: number,
  accent: string,
  ink: string,
  wall: string,
  floors: number,
  style: FacadeStyle,
];

const west: readonly Row[] = [
  ['灯里咖啡', 'AKARI COFFEE', '珈琲', 'cafe', 16, '#794631', '#fff0cb', '#b99077', 3, 'timber'],
  ['青禾花室', 'AO FLORIST', '花屋', 'flower', 14, '#446753', '#ffead1', '#c9c1a2', 2, 'terrace'],
  ['千页书房', 'SEN BOOKS', '本屋', 'books', 21, '#27495a', '#ffe6aa', '#a29e96', 4, 'tile'],
  ['波子汽水', 'RAMUNE STAND', '汽水', 'soda', 13, '#71ada2', '#143d40', '#e4bba3', 2, 'curve'],
  ['麺処 海鸣', 'UMINARI RAMEN', '拉麺', 'noodle', 18, '#983f30', '#ffebcb', '#958c83', 3, 'lattice'],
  ['余白器物', 'YOHAKU OBJECTS', '器物', 'ceramic', 22, '#cfc3a4', '#333d38', '#acb2a9', 2, 'arcade'],
  ['八比特', 'PIXEL CLUB', '電玩', 'arcade', 18, '#514c88', '#ccf1fd', '#7c879c', 4, 'ribbon'],
  ['南岸唱片', 'SOUTH BANK RECORDS', '音盤', 'record', 17, '#b49b52', '#272e32', '#c8a997', 3, 'tile'],
  ['小麦日和', 'KOMUGI BAKERY', '麵包', 'bread', 20, '#8c5038', '#ffe0af', '#ccba96', 2, 'gable'],
  ['青屿眼镜', 'AO OPTICAL', '眼鏡', 'optics', 19, '#315861', '#d7eadc', '#aaaead', 4, 'ribbon'],
  ['海风茶铺', 'UMIKAZE TEA', '喫茶', 'tea', 22, '#51755a', '#fff0cb', '#b1a18d', 3, 'lattice'],
];

const east: readonly Row[] = [
  ['潮汐商店', 'USHIO MART', '商店', 'market', 18, '#1b6768', '#fff0be', '#bac2bc', 3, 'ribbon'],
  ['丸福食堂', 'MARUFUKU DINER', '食堂', 'noodle', 14, '#a74636', '#ffdfae', '#a08877', 2, 'gable'],
  ['雾织衣舍', 'KIRI ATELIER', '服飾', 'wear', 20, '#d6b9a4', '#543e45', '#b1a3a2', 4, 'arcade'],
  ['白桃茶事', 'MOMO MILK TEA', '白桃', 'tea', 16, '#ba797a', '#fff4db', '#d2c2a8', 3, 'curve'],
  ['汐见写真馆', 'SHIOMI CAMERA', '写真', 'camera', 18, '#273e4a', '#ffc58b', '#aaa392', 3, 'tile'],
  ['露台冰室', 'SORA GELATO', '冰室', 'soda', 14, '#80aaa1', '#2f5557', '#d2a79c', 2, 'terrace'],
  ['落日放映室', 'SUNSET CINEMA', '映画', 'cinema', 23, '#833b43', '#ffd6a0', '#aa8b7c', 4, 'curve'],
  ['木野工房', 'KINO STUDIO', '工房', 'ceramic', 17, '#b0a17d', '#383f39', '#abb2ab', 2, 'timber'],
  ['回声乐器', 'ECHO MUSIC', '樂器', 'record', 19, '#325465', '#f8dbad', '#ae9b92', 3, 'lattice'],
  ['泊岸洋服', 'PORT TAILOR', '洋服', 'wear', 20, '#5f6866', '#ffe5c6', '#acb0b1', 4, 'terrace'],
  ['月灯酒场', 'TSUKI BAR', '酒場', 'bar', 21, '#844638', '#ffe5b5', '#c6aa91', 2, 'gable'],
];

const ENTERABLE: ReadonlySet<ShopKind> = new Set<ShopKind>([
  'cafe',
  'books',
  'market',
  'flower',
  'soda',
  'ceramic',
  'arcade',
  'record',
]);

export const shops: Shop[] = [];

for (const [side, rows] of [
  [-1, west],
  [1, east],
] as const) {
  let edge = 100;
  rows.forEach(([name, en, short, kind, width, accent, ink, wall, floors, style], i) => {
    const center = edge - width / 2;
    const door = -width * 0.23;
    shops.push({
      name,
      en,
      short,
      kind,
      width,
      accent,
      ink,
      wall,
      floors,
      style,
      side,
      i,
      center,
      door,
      front: 9.2 + (i % 4 === 1 ? 0.6 : 0),
      enter: ENTERABLE.has(kind),
    });
    edge -= width;
  });
}
