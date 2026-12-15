// 任务数据文件的解析与校验：任务定义与代码分离，新增任务只需改 src/core/data/quests.json。
import type { ObjectiveKind, QuestDefinition, QuestObjective } from './quests';

const KINDS: readonly ObjectiveKind[] = ['visit', 'talk', 'collect', 'deliver'];

export interface QuestDataResult {
  definitions: QuestDefinition[];
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseObjective(raw: unknown, prefix: string, errors: string[]): QuestObjective | null {
  if (!isRecord(raw)) {
    errors.push(prefix + ': objective must be an object');
    return null;
  }
  const { id, kind, target, count, description, descriptionEn } = raw;
  if (typeof id !== 'string' || !id) errors.push(prefix + ': objective id missing');
  if (typeof kind !== 'string' || !KINDS.includes(kind as ObjectiveKind)) errors.push(prefix + ': bad kind');
  if (typeof target !== 'string' || !target) errors.push(prefix + ': target missing');
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1)
    errors.push(prefix + ': count must be a positive integer');
  if (typeof description !== 'string' || !description) errors.push(prefix + ': description missing');
  if (errors.length) return null;
  return {
    id: id as string,
    kind: kind as ObjectiveKind,
    target: target as string,
    count: count as number,
    description: description as string,
    ...(typeof descriptionEn === 'string' ? { descriptionEn } : {}),
  };
}

/** 校验磁盘上的任务 JSON：失败时返回错误列表而不是抛异常，便于测试与启动提示。 */
export function parseQuestData(raw: unknown, shopNames: readonly string[]): QuestDataResult {
  const errors: string[] = [];
  const definitions: QuestDefinition[] = [];
  if (!isRecord(raw) || !Array.isArray(raw.quests))
    return { definitions, errors: ['quests: expected { quests: [...] }'] };
  const seen = new Set<string>();
  for (const [index, item] of raw.quests.entries()) {
    const label = 'quests[' + index + ']';
    if (!isRecord(item)) {
      errors.push(label + ': must be an object');
      continue;
    }
    const { id, title, titleEn, shop, giver, requires, objectives, reward } = item;
    if (typeof id !== 'string' || !id) errors.push(label + ': id missing');
    else if (seen.has(id)) errors.push(label + ': duplicate id ' + id);
    else seen.add(id);
    if (typeof title !== 'string' || !title) errors.push(label + ': title missing');
    if (typeof shop === 'string' && shopNames.length && !shopNames.includes(shop))
      errors.push(label + ': unknown shop ' + shop);
    const before = errors.length;
    const parsed: QuestObjective[] = [];
    if (!Array.isArray(objectives) || objectives.length === 0)
      errors.push(label + ': objectives must be a non-empty array');
    else
      for (const [oi, obj] of objectives.entries()) {
        const parsedObjective = parseObjective(obj, label + '.objectives[' + oi + ']', errors);
        if (parsedObjective) parsed.push(parsedObjective);
      }
    if (errors.length > before) continue;
    definitions.push({
      id: id as string,
      title: title as string,
      ...(typeof titleEn === 'string' ? { titleEn } : {}),
      ...(typeof shop === 'string' ? { shop } : {}),
      ...(typeof giver === 'string' ? { giver } : {}),
      ...(Array.isArray(requires) ? { requires: requires.filter((r): r is string => typeof r === 'string') } : {}),
      objectives: parsed,
      ...(typeof reward === 'string' ? { reward } : {}),
    });
  }
  for (const def of definitions) {
    for (const req of def.requires ?? []) {
      if (!seen.has(req)) errors.push(def.id + ': requires unknown quest ' + req);
    }
  }
  // 每家店至少有一个挂在其名下的任务。
  for (const shop of shopNames) {
    if (!definitions.some((def) => def.shop === shop)) errors.push('shop without quest: ' + shop);
  }
  return { definitions: errors.length ? [] : definitions, errors };
}

export function questsForShop(defs: readonly QuestDefinition[], shop: string): QuestDefinition[] {
  return defs.filter((def) => def.shop === shop);
}
