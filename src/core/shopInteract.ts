// 店内小互动：22 家店各 1 个确定性小互动（E3.1），数据驱动并校验店铺名。
export interface ShopInteraction {
  id: string;
  shop: string;
  title: string;
  titleEn: string;
  result: string;
  resultEn: string;
}

export interface ShopInteractionParseResult {
  definitions: ShopInteraction[];
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseShopInteractions(raw: unknown, shopNames: readonly string[]): ShopInteractionParseResult {
  const errors: string[] = [];
  const definitions: ShopInteraction[] = [];
  if (!isRecord(raw) || !Array.isArray(raw.interactions)) {
    return { definitions, errors: ['shop_interactions: expected { interactions: [] }'] };
  }
  const validShops = new Set(shopNames);
  const seenIds = new Set<string>();
  const seenShops = new Set<string>();
  raw.interactions.forEach((item, index) => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.shop !== 'string' ||
      typeof item.title !== 'string' ||
      typeof item.titleEn !== 'string' ||
      typeof item.result !== 'string' ||
      typeof item.resultEn !== 'string'
    ) {
      errors.push(`shop_interactions[${index}]: bad entry`);
      return;
    }
    if (seenIds.has(item.id)) errors.push(`shop_interactions[${index}]: duplicate id ${item.id}`);
    if (!validShops.has(item.shop)) errors.push(`shop_interactions[${index}]: unknown shop ${item.shop}`);
    if (seenShops.has(item.shop)) errors.push(`shop_interactions[${index}]: duplicate shop ${item.shop}`);
    seenIds.add(item.id);
    seenShops.add(item.shop);
    definitions.push({
      id: item.id,
      shop: item.shop,
      title: item.title,
      titleEn: item.titleEn,
      result: item.result,
      resultEn: item.resultEn,
    });
  });
  return { definitions, errors };
}

export function interactionFor(
  definitions: readonly ShopInteraction[],
  shopName: string | null
): ShopInteraction | undefined {
  if (!shopName) return undefined;
  return definitions.find((def) => def.shop === shopName);
}

export function shopInteractionCount(definitions: readonly ShopInteraction[]): number {
  return definitions.length;
}
