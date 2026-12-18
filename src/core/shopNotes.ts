// 店主留言：替代 NPC 对话的规则文本。22 家店 × 4 个时段 × 3 档熟悉度（陌生 / 点头 / 熟悉）。
import type { DayPeriod } from './worldModel';
import { periodFor } from './worldModel';

export interface ShopNoteDef {
  shop: string;
  period: Readonly<Record<DayPeriod, readonly [string, string]>>;
  familiar: Readonly<{ acquaintance: readonly [string, string]; familiar: readonly [string, string] }>;
}

export interface ShopNotesParseResult {
  notes: ShopNoteDef[];
  errors: string[];
}

export type FamiliarityTier = 0 | 1 | 2;

const PERIODS: readonly DayPeriod[] = ['morning', 'day', 'evening', 'night'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPair(value: unknown): value is readonly [string, string] {
  return Array.isArray(value) && value.length === 2 && value.every((s) => typeof s === 'string' && s.length > 0);
}

export function familiarityTier(count: number): FamiliarityTier {
  if (count >= 2) return 2;
  if (count >= 1) return 1;
  return 0;
}

export function parseShopNotes(raw: unknown, shopNames: readonly string[]): ShopNotesParseResult {
  const errors: string[] = [];
  const notes: ShopNoteDef[] = [];
  if (!isRecord(raw) || !Array.isArray(raw.notes)) return { notes, errors: ['shop_notes: expected { notes: [] }'] };
  const seen = new Set<string>();
  raw.notes.forEach((item, index) => {
    const label = `shop_notes[${index}]`;
    if (!isRecord(item) || typeof item.shop !== 'string') {
      errors.push(`${label}: bad entry`);
      return;
    }
    if (seen.has(item.shop)) errors.push(`${label}: duplicate shop ${item.shop}`);
    if (!shopNames.includes(item.shop)) errors.push(`${label}: unknown shop ${item.shop}`);
    seen.add(item.shop);
    const periodRaw = item.period;
    const familiarRaw = item.familiar;
    const period: Partial<Record<DayPeriod, readonly [string, string]>> = {};
    let ok = true;
    for (const p of PERIODS) {
      const pair = isRecord(periodRaw) ? periodRaw[p] : undefined;
      if (!isPair(pair)) {
        errors.push(`${label}.period.${p}: expected [zh, en]`);
        ok = false;
      } else period[p] = pair;
    }
    const acquaintance = isRecord(familiarRaw) ? familiarRaw.acquaintance : undefined;
    const familiar = isRecord(familiarRaw) ? familiarRaw.familiar : undefined;
    if (!isPair(acquaintance)) {
      errors.push(`${label}.familiar.acquaintance: expected [zh, en]`);
      ok = false;
    }
    if (!isPair(familiar)) {
      errors.push(`${label}.familiar.familiar: expected [zh, en]`);
      ok = false;
    }
    if (!ok) return;
    notes.push({
      shop: item.shop,
      period: period as Record<DayPeriod, readonly [string, string]>,
      familiar: {
        acquaintance: acquaintance as readonly [string, string],
        familiar: familiar as readonly [string, string],
      },
    });
  });
  for (const shop of shopNames) if (!seen.has(shop)) errors.push(`shop_notes: missing shop ${shop}`);
  return { notes: errors.length ? [] : notes, errors };
}

/** 取某店某时刻、某熟悉度的店主留言；熟悉度前缀 + 时段正文。 */
export function noteFor(
  notes: readonly ShopNoteDef[],
  shop: string,
  minutes: number,
  familiarityCount: number,
  lang: 'zh' | 'en' = 'zh'
): string {
  const def = notes.find((n) => n.shop === shop);
  if (!def) return '';
  const period = periodFor(minutes);
  const body = def.period[period][lang === 'en' ? 1 : 0];
  const tier = familiarityTier(familiarityCount);
  if (tier === 0) return body;
  const prefix = (tier === 2 ? def.familiar.familiar : def.familiar.acquaintance)[lang === 'en' ? 1 : 0];
  return lang === 'en' ? `${prefix} ${body}` : `${prefix}${body}`;
}

/** 留言在日记里的稳定标识：同一家店不同时段/熟悉度分别记下。 */
export function noteKey(shop: string, minutes: number, familiarityCount: number): string {
  return `${shop}:${periodFor(minutes)}:${familiarityTier(familiarityCount)}`;
}

/** 某店在时段 × 熟悉度下能出现的不同留言数（用于测试与文档断言）。 */
export function distinctNoteCount(def: ShopNoteDef): number {
  const set = new Set<string>();
  for (const p of PERIODS) {
    for (const tier of [0, 1, 2] as const) {
      const prefix = tier === 0 ? '' : def.familiar[tier === 2 ? 'familiar' : 'acquaintance'][0];
      set.add(prefix + def.period[p][0]);
    }
  }
  return set.size;
}
