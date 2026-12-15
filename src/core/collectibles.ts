// 收集物定义与解析（数据文件 src/core/data/collectibles.json）。
export interface CollectibleDef {
  id: string;
  name: string;
  nameEn: string;
  x: number;
  y: number;
  z: number;
}

export function parseCollectibleData(raw: unknown): { definitions: CollectibleDef[]; errors: string[] } {
  const errors: string[] = [];
  const definitions: CollectibleDef[] = [];
  if (typeof raw !== 'object' || raw === null || !Array.isArray((raw as { collectibles?: unknown }).collectibles)) {
    return { definitions, errors: ['collectibles: expected { collectibles: [...] }'] };
  }
  for (const [index, item] of (raw as { collectibles: unknown[] }).collectibles.entries()) {
    const r = item as Record<string, unknown>;
    if (
      typeof r?.id !== 'string' ||
      typeof r.name !== 'string' ||
      typeof r.nameEn !== 'string' ||
      typeof r.x !== 'number' ||
      typeof r.y !== 'number' ||
      typeof r.z !== 'number'
    ) {
      errors.push('collectibles[' + index + ']: bad entry');
      continue;
    }
    if (definitions.some((d) => d.id === r.id)) {
      errors.push('collectibles[' + index + ']: duplicate id ' + r.id);
      continue;
    }
    definitions.push({ id: r.id, name: r.name, nameEn: r.nameEn, x: r.x, y: r.y, z: r.z });
  }
  return { definitions: errors.length ? [] : definitions, errors };
}

/** 玩家附近（水平半径 radius）最近的可拾取物。 */
export function nearestCollectible(
  defs: readonly CollectibleDef[],
  collected: ReadonlySet<string>,
  x: number,
  z: number,
  radius = 1.3
): CollectibleDef | null {
  let best: CollectibleDef | null = null;
  let bestD = radius * radius;
  for (const item of defs) {
    if (collected.has(item.id)) continue;
    const d = (item.x - x) ** 2 + (item.z - z) ** 2;
    if (d <= bestD) {
      bestD = d;
      best = item;
    }
  }
  return best;
}
