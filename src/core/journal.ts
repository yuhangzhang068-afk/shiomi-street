// 足迹日记与街坊熟悉度：自动记录到访、交谈、收集与店内小互动，独立 localStorage 键持久化。
import type { StorageLike } from './save';

export const JOURNAL_KEY = 'shiomi-street.journal';
export const JOURNAL_LIMIT = 80;
export const FAMILIARITY_MAX = 3;

export type JournalKind = 'visit' | 'collect' | 'talk' | 'shop' | 'deliver' | 'note';

export interface JournalEntry {
  id: string;
  at: number;
  kind: JournalKind;
  zh: string;
  en: string;
}

export interface JournalData {
  entries: JournalEntry[];
  familiarity: Record<string, number>;
}

export function defaultJournal(): JournalData {
  return { entries: [], familiarity: {} };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 把任意来源的日记数据归一化：丢弃损坏条目，熟悉度限制在 0–3。 */
export function normalizeJournal(raw: unknown): JournalData {
  const base = defaultJournal();
  if (!isRecord(raw)) return base;
  const entries: JournalEntry[] = [];
  if (Array.isArray(raw.entries)) {
    for (const item of raw.entries) {
      if (!isRecord(item)) continue;
      const { id, at, kind, zh, en } = item;
      if (typeof id !== 'string' || typeof zh !== 'string' || typeof en !== 'string') continue;
      if (typeof at !== 'number' || !Number.isFinite(at)) continue;
      if (
        kind !== 'visit' &&
        kind !== 'collect' &&
        kind !== 'talk' &&
        kind !== 'shop' &&
        kind !== 'deliver' &&
        kind !== 'note'
      )
        continue;
      entries.push({ id, at, kind, zh, en });
    }
  }
  const familiarity: Record<string, number> = {};
  if (isRecord(raw.familiarity)) {
    for (const [id, value] of Object.entries(raw.familiarity)) {
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      familiarity[id] = Math.max(0, Math.min(FAMILIARITY_MAX, Math.floor(value)));
    }
  }
  return { entries: entries.slice(0, JOURNAL_LIMIT), familiarity };
}

/** 记录一条日记：同 id 不重复追加；最新在前；超出上限截断。 */
export function addJournalEntry(data: JournalData, entry: JournalEntry): JournalData {
  if (data.entries.some((e) => e.id === entry.id)) return data;
  const entries = [entry, ...data.entries].slice(0, JOURNAL_LIMIT);
  return { entries, familiarity: data.familiarity };
}

/** 与某位街坊交谈一次，熟悉度 +1（上限 3）。 */
export function bumpFamiliarity(data: JournalData, npcId: string): JournalData {
  const current = data.familiarity[npcId] ?? 0;
  if (current >= FAMILIARITY_MAX) return data;
  return { entries: data.entries, familiarity: { ...data.familiarity, [npcId]: current + 1 } };
}

export function familiarityOf(data: JournalData, npcId: string): number {
  return data.familiarity[npcId] ?? 0;
}

export interface RememberedPerson {
  name: string;
  nameEn: string;
  role: string;
  roleEn: string;
  level: number;
}

/** 已认识的街坊（熟悉度 > 0），名字与职业从世界模型取；未知 id 原样显示。 */
export function rememberedPeople(
  familiarity: Readonly<Record<string, number>>,
  lookup: (id: string) => { name: string; nameEn: string; role: string; roleEn: string } | undefined
): RememberedPerson[] {
  return Object.entries(familiarity)
    .filter(([, level]) => level > 0)
    .map(([id, level]) => {
      const npc = lookup(id);
      return {
        name: npc?.name ?? id,
        nameEn: npc?.nameEn ?? id,
        role: npc?.role ?? '',
        roleEn: npc?.roleEn ?? '',
        level,
      };
    });
}

export function readJournal(storage: StorageLike | null): JournalData {
  if (!storage) return defaultJournal();
  let text: string | null;
  try {
    text = storage.getItem(JOURNAL_KEY);
  } catch {
    return defaultJournal();
  }
  if (!text) return defaultJournal();
  try {
    return normalizeJournal(JSON.parse(text));
  } catch {
    return defaultJournal();
  }
}

export function writeJournal(storage: StorageLike | null, data: JournalData): void {
  if (!storage) return;
  try {
    storage.setItem(JOURNAL_KEY, JSON.stringify(normalizeJournal(data)));
  } catch {
    // 隐私模式或配额不足时静默失败。
  }
}
