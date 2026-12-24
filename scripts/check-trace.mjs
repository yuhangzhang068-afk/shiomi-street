// G-TRACE：核对追踪表里的每个仓库内路径、以及项目页引用的每个本地文件都存在。
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const missing = [];
const rows = readFileSync('docs/TRACE.md', 'utf8')
  .split('\n')
  .filter((line) => /^\|\s*S\d/.test(line));
for (const row of rows) {
  const [, id, , evidence] = row.split('|').map((cell) => cell.trim());
  const paths = [...evidence.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  if (paths.length === 0) missing.push(`${id}: 没有证据路径`);
  for (const path of paths) if (!existsSync(path)) missing.push(`${id}: ${path}`);
}
const page = 'docs/project/index.html';
for (const [, , ref] of readFileSync(page, 'utf8').matchAll(/(src|href|poster)="([^"#:]+)"/g)) {
  if (!existsSync(join(dirname(page), ref))) missing.push(`项目页: ${ref}`);
}
if (missing.length > 0) {
  console.error(missing.join('\n'));
  process.exit(1);
}
console.log(`check-trace: OK (${rows.length} 条)`);
