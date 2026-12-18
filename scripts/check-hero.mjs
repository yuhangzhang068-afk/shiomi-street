// 校验 public/models/hero/manifest.json 与已交付 hero 资产：文件存在、三角面预算、许可与来源登记。
// 用法：node scripts/check-hero.mjs
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MAX_TRIANGLES = 30000;
const manifestPath = 'public/models/hero/manifest.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const report = { manifest: manifestPath, assets: [], delivered: 0, placeholders: 0, errors: [] };
if (!Array.isArray(manifest.assets) || manifest.assets.length === 0) report.errors.push('assets 为空');
for (const asset of manifest.assets ?? []) {
  const file = join('public/models/hero', asset.file ?? '');
  const exists = Boolean(asset.file) && existsSync(file);
  const row = {
    name: asset.name,
    file: asset.file,
    status: asset.status,
    exists,
    bytes: exists ? statSync(file).size : 0,
    triangles: asset.triangles ?? 0,
    license: asset.license,
    source: asset.source,
  };
  if (!asset.file || !/^hero_[a-z0-9_]+\.glb$/.test(asset.file))
    report.errors.push(`${asset.name}: 文件名应为 hero_<name>.glb`);
  if (!Array.isArray(asset.anchor) || asset.anchor.length !== 3) report.errors.push(`${asset.name}: anchor 缺失`);
  if (!Array.isArray(asset.bbox) || asset.bbox.length !== 3) report.errors.push(`${asset.name}: bbox 缺失`);
  if (!asset.license) report.errors.push(`${asset.name}: 缺少 license`);
  if (!asset.source) report.errors.push(`${asset.name}: 缺少 source`);
  if (asset.status === 'delivered') {
    report.delivered += 1;
    if (!exists) report.errors.push(`${asset.name}: status=delivered 但文件不存在 ${file}`);
    if ((asset.triangles ?? 0) > MAX_TRIANGLES)
      report.errors.push(`${asset.name}: 三角面 ${asset.triangles} 超过 ${MAX_TRIANGLES}`);
  } else {
    report.placeholders += 1;
    if (exists) report.errors.push(`${asset.name}: 文件已存在但 status 仍为 ${asset.status}`);
  }
  report.assets.push(row);
}
report.ok = report.errors.length === 0;
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exitCode = 1;
