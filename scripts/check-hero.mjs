// 校验 public/models/hero/manifest.json 与已交付 hero 资产：解析 GLB 实测三角面、包围盒、贴图、材质与描边外壳，
// 与 manifest 逐项比对（05 号交付包 §2、06 号美术方向 §2、P6 S1“全部为实测”）。
// 用法：node scripts/check-hero.mjs
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { measureGlb } from './lib/glb.mjs';

const MAX_TRIANGLES = 30000;
const MAX_TEXTURE = 2048;
const MAX_OUTLINE_RATIO = 0.3;
const MAX_EMISSIVE = 3;
const HUMANOID_NAME = /npc|character|humanoid|person|streetfolk|walker|pedestrian/i;
const manifestPath = 'public/models/hero/manifest.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const report = { manifest: manifestPath, assets: [], delivered: 0, placeholders: 0, errors: [], warnings: [] };
const err = (asset, text) => report.errors.push(`${asset}: ${text}`);
const round = (v) => Math.round(v * 1000) / 1000;
const isOutline = (name) => /outline/i.test(name);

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
    style: asset.style ?? null,
  };
  if (!asset.file || !/^hero_[a-z0-9_]+\.glb$/.test(asset.file)) err(asset.name, '文件名应为 hero_<name>.glb');
  if (!Array.isArray(asset.anchor) || asset.anchor.length !== 3) err(asset.name, 'anchor 缺失');
  if (!Array.isArray(asset.bbox) || asset.bbox.length !== 3) err(asset.name, 'bbox 缺失');
  if (asset.license !== 'CC0-1.0') err(asset.name, `license 应为 CC0-1.0，收到 ${asset.license}`);
  if (!asset.source) err(asset.name, '缺少 source');
  if (asset.status === 'delivered') {
    report.delivered += 1;
    if (!exists) {
      err(asset.name, `status=delivered 但文件不存在 ${file}`);
      report.assets.push(row);
      continue;
    }
    let m;
    try {
      m = measureGlb(file);
    } catch (e) {
      err(asset.name, `GLB 无法解析：${String(e.message ?? e)}`);
      report.assets.push(row);
      continue;
    }
    const outlineTris = m.meshes
      .filter((x) => isOutline(x.node) || isOutline(x.material))
      .reduce((s, x) => s + x.triangles, 0);
    const mainTris = m.triangles - outlineTris;
    row.measured = {
      triangles: m.triangles,
      mainTriangles: mainTris,
      outlineTriangles: outlineTris,
      bbox: m.bbox.map(round),
      maxTexture: m.maxTexture,
      images: m.images.map((i) => `${i.mimeType.replace('image/', '')} ${i.width}x${i.height}`),
      materials: m.materials.length,
      extensions: m.extensionsUsed,
    };
    // 三角面：manifest 必须等于实测；总量 ≤ 预算；描边外壳 ≤ 主网格的 30%
    if (m.triangles !== (asset.triangles ?? -1))
      err(asset.name, `manifest triangles=${asset.triangles}，实测 ${m.triangles}`);
    if (m.triangles > MAX_TRIANGLES) err(asset.name, `三角面 ${m.triangles} 超过 ${MAX_TRIANGLES}`);
    if (outlineTris > mainTris * MAX_OUTLINE_RATIO)
      err(asset.name, `描边外壳 ${outlineTris} 超过主网格 ${mainTris} 的 30%`);
    // 包围盒：manifest 与实测逐维相差 ≤ 2 cm
    (asset.bbox ?? []).forEach((v, i) => {
      if (Math.abs(v - m.bbox[i]) > 0.02) err(asset.name, `bbox[${i}] manifest=${v}，实测 ${round(m.bbox[i])}`);
    });
    // 贴图与压缩：只允许 WebP、≤ 2048、不用 Draco
    if (m.maxTexture > MAX_TEXTURE) err(asset.name, `贴图 ${m.maxTexture} 超过 ${MAX_TEXTURE}`);
    if (m.images.some((i) => i.mimeType !== 'image/webp' || i.width === 0))
      err(asset.name, '贴图必须是 WebP 且能读出尺寸');
    if (m.extensionsUsed.includes('KHR_draco_mesh_compression')) err(asset.name, '不得使用 Draco');
    if (!m.extensionsRequired.every((e) => e === 'EXT_texture_webp'))
      err(asset.name, `未预期的必需扩展 ${m.extensionsRequired.join(', ')}`);
    // 材质：只放 baseColor 贴图与自发光（不带法线 / 金属度-粗糙度贴图）；自发光强度 1–3
    for (const mat of m.materials) {
      if (isOutline(mat.name)) continue;
      if (mat.hasNormalTexture || mat.hasMetalRoughTexture) err(asset.name, `${mat.name} 带法线或金属度贴图`);
      if (mat.metallic !== 0) err(asset.name, `${mat.name} 金属度应为 0`);
      if (mat.emissiveFactor.some((v) => v > 0) && (mat.emissiveStrength < 1 || mat.emissiveStrength > MAX_EMISSIVE))
        err(asset.name, `${mat.name} 自发光强度 ${mat.emissiveStrength} 不在 1–${MAX_EMISSIVE}`);
      if (mat.doubleSided) report.warnings.push(`${asset.name}: ${mat.name} 是双面材质`);
    }
    // 屏幕里不得出现人形：节点名 / 材质名不得命中人形扫描
    for (const x of m.meshes)
      if (HUMANOID_NAME.test(x.node) || HUMANOID_NAME.test(x.material)) err(asset.name, `名字像人形：${x.node}`);
  } else {
    report.placeholders += 1;
    if (exists) err(asset.name, `文件已存在但 status 仍为 ${asset.status}`);
  }
  report.assets.push(row);
}
report.ok = report.errors.length === 0;
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exitCode = 1;
