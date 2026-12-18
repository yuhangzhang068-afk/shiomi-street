// 生活场景：同一个地点在不同时段与天气下呈现不同状态（是否营业、谁在场、在做什么）。
// 纯数据推导，不依赖渲染；街景、提示与面板都读这里，保证「同一地点随时段变化」是同一份真值。
import type { ShopKind } from './types';
import { isShopOpen, openLabel } from './weather';
import type { Lang, Weather } from './weather';
import { periodFor, periodLabel, scheduleAt } from './worldModel';
import type { DayPeriod, WorldModel } from './worldModel';

export type SceneMood = 'busy' | 'lively' | 'quiet' | 'closed';

export interface SceneOccupant {
  readonly id: string;
  readonly name: string;
  readonly nameEn: string;
  readonly behavior: string;
}

export interface PlaceScene {
  readonly placeId: string;
  readonly period: DayPeriod;
  /** 店铺是否营业；街道与住处为 null。 */
  readonly open: boolean | null;
  readonly occupants: readonly SceneOccupant[];
  readonly mood: SceneMood;
  readonly zh: string;
  readonly en: string;
}

const BEHAVIOR_LABEL: Record<string, readonly [string, string]> = {
  prepare: ['正在备料', 'preparing'],
  serve: ['正在招呼客人', 'serving customers'],
  stroll: ['在附近散步', 'strolling nearby'],
  rest: ['在休息', 'resting'],
  work: ['在忙手头的活', 'working'],
};

export function behaviorLabel(behavior: string, lang: Lang): string {
  const pair = BEHAVIOR_LABEL[behavior];
  if (!pair) return behavior;
  return lang === 'en' ? pair[1] : pair[0];
}

/** 某时刻在某地点的人物（按作息表推导，不依赖运行时坐标）。 */
export function occupantsAt(model: WorldModel, placeId: string, minutes: number): SceneOccupant[] {
  const list: SceneOccupant[] = [];
  for (const npc of model.npcs) {
    const block = scheduleAt(npc, minutes, model);
    if (block.place !== placeId) continue;
    list.push({ id: npc.id, name: npc.name, nameEn: npc.nameEn, behavior: block.behavior });
  }
  return list;
}

export function sceneMood(open: boolean | null, occupants: readonly SceneOccupant[]): SceneMood {
  if (open === false) return 'closed';
  if (occupants.length >= 2) return 'busy';
  if (occupants.length === 1) return 'lively';
  return 'quiet';
}

/**
 * 某地点在给定世界时刻与天气下的生活场景。
 * `kind` 传入店铺品类时才会判定营业状态；街道与住处不判定。
 */
export function sceneAt(
  model: WorldModel,
  placeId: string,
  minutes: number,
  weather: Weather = 'clear',
  kind?: ShopKind
): PlaceScene {
  const period = periodFor(minutes);
  const occupants = occupantsAt(model, placeId, minutes);
  const open = kind ? isShopOpen(kind, minutes, weather) : null;
  const mood = sceneMood(open, occupants);
  const head = periodLabel(period, 'zh') + (open === null ? '' : ' · ' + openLabel(open, 'zh'));
  const headEn = periodLabel(period, 'en') + (open === null ? '' : ' · ' + openLabel(open, 'en'));
  const trace = traceText(model.places[placeId]?.kind, period, open);
  return {
    placeId,
    period,
    open,
    occupants,
    mood,
    zh: `${head}：${trace.zh}`,
    en: `${headEn}: ${trace.en}`,
  };
}

/** 没有人形的世界：用亮窗、炊烟、门口小物与店内声音描述「有人生活」的痕迹。 */
export function traceText(
  kind: string | undefined,
  period: DayPeriod,
  open: boolean | null
): { zh: string; en: string } {
  if (open === false) {
    return { zh: '打烊了，只留一盏夜灯和门口的木箱', en: 'closed for now, one lamp left on and a crate by the door' };
  }
  if (kind === 'shop') {
    const map: Record<DayPeriod, readonly [string, string]> = {
      morning: [
        '门缝里飘出刚开门的香气，窗台还带着水汽',
        'fresh morning smells slip under the door; the sill is still damp',
      ],
      day: ['橱窗亮着，门口摆着今日的小物', 'the window is bright and today’s small things sit by the door'],
      evening: ['暖灯亮起，窗上蒙着薄薄的水汽', 'warm lamps are on and the glass wears a thin fog'],
      night: ['只留一盏灯，门边放着一只猫碗', 'one lamp stays lit and a cat bowl waits by the door'],
    };
    const pair = map[period];
    return { zh: pair[0], en: pair[1] };
  }
  if (kind === 'home') {
    return { zh: '窗里亮着灯，屋顶升起一缕炊烟', en: 'a window glows and a thread of smoke rises from the roof' };
  }
  return { zh: '街灯亮着，长椅上落着几片湿叶', en: 'street lamps are on; wet leaves rest on the bench' };
}

export interface StreetSummary {
  readonly onStreet: number;
  readonly inShops: number;
  readonly atHome: number;
  readonly zh: string;
  readonly en: string;
}

/** 整条街此刻的人数分布，用于导览面板与测试。 */
export function streetSummary(model: WorldModel, minutes: number): StreetSummary {
  let onStreet = 0;
  let inShops = 0;
  let atHome = 0;
  for (const npc of model.npcs) {
    const place = model.places[scheduleAt(npc, minutes, model).place];
    if (!place) continue;
    if (place.kind === 'shop') inShops += 1;
    else if (place.kind === 'home') atHome += 1;
    else onStreet += 1;
  }
  const zh = `此刻街上 ${onStreet} 人，店里 ${inShops} 人，在家 ${atHome} 人`;
  const en = `Right now: ${onStreet} on the street, ${inShops} in shops, ${atHome} at home`;
  return { onStreet, inShops, atHome, zh, en };
}
