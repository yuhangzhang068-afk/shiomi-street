// 组美学评审包：把实机截图与 Blender 渲染证据转成 JPEG 放进 docs/review/gaes_pack/<资产名>/，并建 READY 文件。
// 评审由别的模型族的窗口做（只看截图）；本脚本只搬图、写机位事实，不写任何自评。
// 用法：node scripts/review-pack.mjs <资产名> <shots.json> [更多截图 glob ...]
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const [asset = 'hero_bridge', specPath = `scripts/shots/${asset.replace(/^hero_/, '')}.json`, ...globs] =
  process.argv.slice(2);
const dir = join('docs/review/gaes_pack', asset.replace(/^hero_/, ''));
mkdirSync(dir, { recursive: true });
const shots = JSON.parse(readFileSync(specPath, 'utf8'));
const files = [...shots.map((s) => `docs/screenshots/${s.name}.png`), ...globs.flatMap((g) => globSync(g))].filter(
  (f) => existsSync(f)
);
for (const file of files) {
  const out = join(dir, `${basename(file).replace(/\.png$/, '')}.jpg`);
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '90', file, '--out', out], { stdio: 'ignore' });
}
const lines = [
  `# 评审包 · ${asset}`,
  '',
  '- 只含截图与机位事实，不含实现者的自评。评审项见 `08_美学与设计标准.md` 第五节与 `06_汐见街美术方向_日漫风.md` 第五节。',
  `- 实机截图机位（傍晚 18:40、小雨、Apple Metal、1440×900，机位表 \`${specPath}\`）：`,
  ...shots.map(
    (s) =>
      `  - \`${basename(s.name)}.jpg\`：x=${s.x} z=${s.z} yaw=${s.yaw ?? 0}${s.hideHud ? '，隐藏 HUD' : ''}${s.wait ? `，等 heroLoaded 含 ${s.wait}` : ''}`
  ),
  `- 文件数：${files.length}（其余为 Blender EEVEE 卡通预览的 6 角度渲染，命令 \`assets-src/rebuild.sh hero_${asset.replace(/^hero_/, '')} preview\`）。`,
];
writeFileSync(join(dir, 'MANIFEST.md'), `${lines.join('\n')}\n`);
writeFileSync(join(dir, 'READY'), `${new Date().toISOString()} ${asset}\n`);
console.log(`review pack: ${dir} (${files.length} images) READY`);
