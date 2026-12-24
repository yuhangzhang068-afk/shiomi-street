// 用实测值回填 manifest 中指定资产的三角面与包围盒并标记为已交付。
// 用法：node scripts/sync-hero-manifest.mjs <name> [name…]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { measureGlb } from './lib/glb.mjs';

const path = 'public/models/hero/manifest.json';
const manifest = JSON.parse(readFileSync(path, 'utf8'));
for (const name of process.argv.slice(2)) {
  const asset = manifest.assets.find((a) => a.name === name);
  const file = `public/models/hero/${asset?.file}`;
  if (!asset || !existsSync(file)) throw new Error(`缺少资产或文件：${name}`);
  const m = measureGlb(file);
  const outline = m.meshes
    .filter((x) => /outline/i.test(x.node) || /outline/i.test(x.material))
    .reduce((s, x) => s + x.triangles, 0);
  Object.assign(asset, {
    status: 'delivered',
    style: 'anime',
    triangles: m.triangles,
    mainTriangles: m.triangles - outline,
    outlineTriangles: outline,
    bbox: m.bbox.map((v) => Math.round(v * 1000) / 1000),
    source: `本项目 Blender 程序化原创（日漫风）：assets-src/hero_${name}/build_${name}.py，共享库 assets-src/_lib/{hero,shopfront}.py；贴图由 make_tex.py 程序化生成，招牌字形取自 ZCOOL XiaoWei 与 Noto Sans SC（均为 OFL）。`,
  });
}
writeFileSync(path, JSON.stringify(manifest, null, 2) + '\n');
console.log('manifest synced');
