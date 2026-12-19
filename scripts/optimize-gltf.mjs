// glTF 压缩管线（gltf-transform）：对 hero 资产做 weld / dedup / prune，并输出压缩前后字节数与三角面数。
// 用法：
//   node scripts/optimize-gltf.mjs                 # 扫描 public/models/hero/*.glb，结果写到 .cache/gltf-opt/（不进 dist）
//   node scripts/optimize-gltf.mjs <in.glb> [out.glb]
//   加 --adopt：优化后更小且三角面不变时，用它覆盖 public/models/hero/ 里的源文件（之后重跑 npm run check:hero 实测）
// hero 资产用 WebP 贴图（EXT_texture_webp），所以必须注册官方扩展包，否则读取时直接报 Missing required extension。
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld } from '@gltf-transform/functions';
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const MAX_TRIANGLES = 30000;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const args = process.argv.slice(2).filter((a) => a !== '--adopt');
const adopt = process.argv.includes('--adopt');

function trianglesOf(doc) {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const indices = prim.getIndices();
      const pos = prim.getAttribute('POSITION');
      if (indices) tris += indices.getCount() / 3;
      else if (pos) tris += pos.getCount() / 3;
    }
  }
  return Math.round(tris);
}

async function optimizeOne(input, output) {
  const before = statSync(input).size;
  const doc = await io.read(input);
  const tris = trianglesOf(doc);
  await doc.transform(weld(), dedup(), prune());
  const trisAfter = trianglesOf(doc);
  mkdirSync(dirname(output), { recursive: true });
  await io.write(output, doc);
  const after = statSync(output).size;
  const usable = trisAfter === tris && after < before;
  if (adopt && usable) copyFileSync(output, input);
  return {
    input,
    output,
    bytesBefore: before,
    bytesAfter: after,
    savedPct: Number((((before - after) / before) * 100).toFixed(1)),
    triangles: tris,
    trianglesAfter: trisAfter,
    withinTriangleBudget: tris <= MAX_TRIANGLES,
    adopted: Boolean(adopt && usable),
  };
}

const report = {
  tool: '@gltf-transform/core + functions + extensions',
  extensions: ['EXT_texture_webp'],
  results: [],
  skipped: false,
};
try {
  if (args.length >= 1) {
    const input = args[0];
    const output = args[1] ?? join('.cache/gltf-opt', basename(input).replace(/\.glb$/i, '.opt.glb'));
    report.results.push(await optimizeOne(input, output));
  } else {
    const dir = 'public/models/hero';
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => /^hero_[a-z0-9_]+\.glb$/.test(f)) : [];
    if (files.length === 0) {
      report.skipped = true;
      report.reason = 'public/models/hero/ 暂无 hero_*.glb';
    } else {
      for (const f of files) {
        report.results.push(await optimizeOne(join(dir, f), join('.cache/gltf-opt', f.replace(/\.glb$/i, '.opt.glb'))));
      }
    }
  }
  const out = process.env.GLTF_REPORT ?? 'docs/evidence/v2/gltf-transform.json';
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} catch (e) {
  report.error = String(e && e.stack ? e.stack : e);
  console.error(report.error);
  process.exitCode = 1;
}
