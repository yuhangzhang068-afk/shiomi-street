// glTF 压缩管线（gltf-transform）：对 hero 资产做 weld / dedup / prune 并输出压缩前后字节数与三角面数。
// 用法：
//   node scripts/optimize-gltf.mjs                 # 扫描 public/models/hero/*.glb；没有则跳过（[~] 等资产交付）
//   node scripts/optimize-gltf.mjs <in.glb> [out.glb]
import { NodeIO } from '@gltf-transform/core';
import { dedup, prune, weld } from '@gltf-transform/functions';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const MAX_TRIANGLES = 30000;
const io = new NodeIO();
const args = process.argv.slice(2);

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
  mkdirSync(dirname(output), { recursive: true });
  await io.write(output, doc);
  const after = statSync(output).size;
  return {
    input,
    output,
    bytesBefore: before,
    bytesAfter: after,
    savedPct: Number((((before - after) / before) * 100).toFixed(1)),
    triangles: tris,
    withinTriangleBudget: tris <= MAX_TRIANGLES,
  };
}

const report = { tool: '@gltf-transform/core + @gltf-transform/functions', results: [], skipped: false };
try {
  if (args.length >= 1) {
    const input = args[0];
    const output = args[1] ?? input.replace(/\.glb$/i, '.opt.glb');
    report.results.push(await optimizeOne(input, output));
  } else {
    const dir = 'public/models/hero';
    const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.glb')) : [];
    if (files.length === 0) {
      report.skipped = true;
      report.reason = 'public/models/hero/ 暂无 hero_*.glb（等待作者/Claude 交付，见 NEEDS_AUTHOR.md [~]）';
    } else {
      for (const f of files) {
        const input = join(dir, f);
        report.results.push(await optimizeOne(input, join(dir, f.replace(/\.glb$/i, '.opt.glb'))));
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
