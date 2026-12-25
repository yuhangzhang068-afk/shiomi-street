#!/usr/bin/env node
// 隐私与素材扫描：扫描将要入库的文件，发现疑似个人信息、密钥、外部资源或二进制素材时以非零状态退出。
// 只用 Node 内置模块，不需要安装依赖。用法：node scripts/privacy-scan.mjs [--show]
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { extname } from 'node:path';

const show = process.argv.includes('--show');
const SKIP = new Set(['package-lock.json']);
const ALLOW_EMAILS = [
  /^noreply@doubao\.invalid$/,
  /^noreply@anthropic\.com$/,
  /^[0-9]+\+[A-Za-z0-9-]+@users\.noreply\.github\.com$/,
  /^[A-Za-z0-9._%+-]+@example\.(com|invalid)$/,
];
const ALLOW_URL = [
  /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/,
  /^https?:\/\/www\.w3\.org\//,
  /^https?:\/\/registry\.npmjs\.org\//,
  /^https?:\/\/threejs\.org\//,
  /^https?:\/\/github\.com\//,
  /^https:\/\/kenney\.nl(\/|$)/, // CC0 素材作者官网
  /^https:\/\/polyhaven\.com(\/|,|$)/, // CC0 素材作者官网（V2 HDRI 与贴图）
  /^https:\/\/fontsource\.org\//, // 自托管字体来源官网
  /^https:\/\/creativecommons\.org\//, // CC0 许可证说明
  /^https:\/\/cdn\.jsdelivr\.net\//, // 素材镜像下载地址（日志留档）
  /^https:\/\/yuhangzhang068-afk\.github\.io\//, // 作者自己公开发布的 GitHub Pages 站点
];
const ASSET_EXT = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.mp3',
  '.wav',
  '.ogg',
  '.glb',
  '.gltf',
  '.hdr',
  '.woff',
  '.woff2',
  '.ttf',
  '.otf',
  '.pdf',
  '.zip',
]);
const RULES = [
  ['abs_path', /\/Users\/[^/\s"'`<>]+|[A-Za-z]:\\Users\\/g],
  ['email', /[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
  ['phone_cn', /(?<![0-9.])1[3-9]\d{9}(?![0-9])/g],
  [
    'secret',
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{30,}\b|\bsk-[A-Za-z0-9]{20,}\b|\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
  ],
  ['url', /https?:\/\/[^\s"'`)<>]+/g],
];
const mask = (s) => (show ? s : s.slice(0, 3) + '*'.repeat(Math.max(0, s.length - 3)));

function listFiles() {
  const out = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' });
  return out.split('\0').filter((f) => f && existsSync(f) && !f.startsWith('.trae-html-share-packages/'));
}

let hits = 0;
for (const file of listFiles()) {
  // docs/screenshots/ 与 docs/evidence/<里程碑>/ 下为本项目用 Playwright 实机截取的截图与录屏，docs/review/gaes_pack/<资产>/ 下是它们的评审包副本（自产证据），不算外部素材。
  const SELF_CAPTURED =
    /^(docs\/screenshots|docs\/evidence\/[a-z0-9-]+)\/[A-Za-z0-9._-]+\.(png|webm)$|^docs\/review\/gaes_pack\/[a-z0-9_]+\/[A-Za-z0-9._-]+\.(png|jpg|webm)$/;
  const BINARY = /\.(png|jpe?g|gif|webp|ico|mp3|wav|ogg|glb|gltf|hdr|webm|woff2?|ttf|otf|pdf|zip)$/i;
  const SELF_FONT = /^src\/assets\/fonts\/(noto-sans-sc-(400|700)|zcool-xiaowei)\.woff2$/;
  // public/assets/audio/ 下为本项目 scripts/generate-audio.mjs 程序化合成的 CC0 音景与脚步素材。
  const SELF_AUDIO = /^public\/assets\/audio\/[a-z0-9-]+\.wav$/;
  // public/models/hero/ 下为 Claude 用 Blender 脚本程序化生成的原创英雄资产（CC0，源码与贴图在 assets-src/<资产>/，登记见 docs/ASSETS.md）。
  const SELF_HERO = /^public\/models\/hero\/hero_[a-z0-9_]+\.glb$/;
  // docs/design/refs_ai/ 下为作者授权使用生图工具产出的风格参考图（提示词与工具登记在同目录 ASSETS_AI.md），仅作美术参考，不进入运行时。
  const SELF_AI_REFS = /^docs\/design\/refs_ai\/[A-Za-z0-9._\u4e00-\u9fa5-]+\.png$/;
  const SELF_HERO_SRC = /^assets-src\/[a-z0-9_]+\/tex_web\/[a-z0-9_]+\.webp$/;
  // public/assets/models/ 下为 Kenney 的 CC0 非人物道具模型（来源与许可证见 docs/ASSETS.md）。
  const CC0_MODELS = /^public\/assets\/models\/[A-Za-z0-9/_-]+\.(glb|png)$/;
  // public/assets/polyhaven/ 下为 Poly Haven 的 CC0 HDRI 与贴图（哈希与来源见 public/assets/polyhaven/CREDITS.txt）。
  const CC0_POLYHAVEN = /^public\/assets\/polyhaven\/[A-Za-z0-9._-]+\.(hdr|jpg|txt)$/;
  if (
    ASSET_EXT.has(extname(file).toLowerCase()) &&
    !SELF_CAPTURED.test(file) &&
    !SELF_FONT.test(file) &&
    !SELF_AUDIO.test(file) &&
    !SELF_HERO.test(file) &&
    !SELF_HERO_SRC.test(file) &&
    !SELF_AI_REFS.test(file) &&
    !CC0_MODELS.test(file) &&
    !CC0_POLYHAVEN.test(file)
  ) {
    console.log(`[asset] ${file}`);
    hits++;
  }
  if (SKIP.has(file)) continue;
  if (CC0_MODELS.test(file) || CC0_POLYHAVEN.test(file)) continue;
  if (BINARY.test(file)) continue;
  const info = statSync(file);
  // 干净克隆演练里 .cache 可能是指向浏览器的符号链接目录；目录本身不参与文本扫描。
  if (info.isDirectory()) continue;
  if (
    info.size > 2 * 1024 * 1024 &&
    !SELF_CAPTURED.test(file) &&
    !SELF_AUDIO.test(file) &&
    !CC0_MODELS.test(file) &&
    !CC0_POLYHAVEN.test(file)
  ) {
    console.log(`[large] ${file} (${info.size} bytes)`);
    hits++;
    continue;
  }
  const text = readFileSync(file, 'utf8');
  text.split('\n').forEach((line, i) => {
    for (const [id, re] of RULES) {
      for (const m of line.matchAll(re)) {
        const value = m[0];
        if (id === 'email' && ALLOW_EMAILS.some((a) => a.test(value))) continue;
        if (id === 'url' && ALLOW_URL.some((a) => a.test(value))) continue;
        console.log(`[${id}] ${file}:${i + 1}: ${mask(value)}`);
        hits++;
      }
    }
  });
}
if (hits) {
  console.error(`privacy-scan: ${hits} hit(s)`);
  process.exit(1);
}
console.log('privacy-scan: 0 hits');
