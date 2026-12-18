// 英雄资产 manifest 的纯解析与回退决策：缺文件/未交付/坏条目一律回退到程序化占位体。
export interface HeroAsset {
  name: string;
  file: string;
  anchor: readonly [number, number, number];
  bbox: readonly [number, number, number];
  triangles: number;
  license: string;
  source: string;
  status: 'placeholder' | 'delivered';
}

export interface HeroManifest {
  version: number;
  assets: HeroAsset[];
}

export interface HeroManifestParse {
  manifest: HeroManifest | null;
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTriple(value: unknown): value is readonly [number, number, number] {
  return Array.isArray(value) && value.length === 3 && value.every((n) => typeof n === 'number' && Number.isFinite(n));
}

export function parseHeroManifest(raw: unknown): HeroManifestParse {
  const errors: string[] = [];
  if (!isRecord(raw) || !Array.isArray(raw.assets))
    return { manifest: null, errors: ['hero manifest: expected { assets: [] }'] };
  const assets: HeroAsset[] = [];
  raw.assets.forEach((item, index) => {
    const label = `hero manifest[${index}]`;
    if (!isRecord(item)) {
      errors.push(`${label}: bad entry`);
      return;
    }
    const { name, file, anchor, bbox, triangles, license, source, status } = item;
    if (typeof name !== 'string' || !name) errors.push(`${label}: name missing`);
    if (typeof file !== 'string' || !file.endsWith('.glb')) errors.push(`${label}: file must be .glb`);
    if (!isTriple(anchor)) errors.push(`${label}: anchor must be [x,y,z]`);
    if (!isTriple(bbox)) errors.push(`${label}: bbox must be [x,y,z]`);
    if (typeof triangles !== 'number' || triangles < 0) errors.push(`${label}: triangles must be >= 0`);
    if (typeof license !== 'string' || !license) errors.push(`${label}: license missing`);
    if (typeof source !== 'string' || !source) errors.push(`${label}: source missing`);
    if (status !== 'placeholder' && status !== 'delivered') errors.push(`${label}: bad status`);
    if (errors.length) return;
    assets.push({
      name: name as string,
      file: file as string,
      anchor: anchor as readonly [number, number, number],
      bbox: bbox as readonly [number, number, number],
      triangles: triangles as number,
      license: license as string,
      source: source as string,
      status: status as 'placeholder' | 'delivered',
    });
  });
  return errors.length
    ? { manifest: null, errors }
    : { manifest: { version: Number(raw.version ?? 1), assets }, errors };
}

/** 某分段该用哪个英雄资产：只有 status=delivered 且三角形 ≤ 30000 才尝试加载，否则直接回退占位。 */
export function heroDecision(
  manifest: HeroManifest | null,
  file: string | undefined,
  maxTriangles = 30000
): { action: 'none' } | { action: 'fallback'; reason: string } | { action: 'load'; asset: HeroAsset } {
  if (!file) return { action: 'none' };
  if (!manifest) return { action: 'fallback', reason: 'manifest missing' };
  const asset = manifest.assets.find(
    (a) => a.file === file || a.name === file.replace(/^hero_/, '').replace(/\.glb$/, '')
  );
  if (!asset) return { action: 'fallback', reason: 'asset not listed' };
  if (asset.status !== 'delivered') return { action: 'fallback', reason: 'placeholder pending' };
  if (asset.triangles > maxTriangles) return { action: 'fallback', reason: 'over triangle budget' };
  return { action: 'load', asset };
}
