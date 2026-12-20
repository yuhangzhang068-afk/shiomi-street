// 英雄资产与风格层的实机截图（有头 Chromium + Metal 真机 GPU）：开 ?qa，传送到机位，等 heroLoaded 后截图。
// 用法：node scripts/hero-shots.mjs <shots.json> [输出目录=docs/evidence/s1]
// 机位表在 scripts/shots/；资产截图输出到 docs/screenshots/hero_<name>_*.png，风格层证据输出到 docs/evidence/。
// shots.json 是机位数组，每项：{ name, x, z, yaw?, wait?(chunk id，等它出现在 heroLoaded), hideHud?, width?, height?, settle? }
// QA 接口只用于传送与读取状态；截图是真实浏览器渲染。
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const PORT = 4345;
const [specPath = 'scripts/shots/style_layer.json', outDir = 'docs/screenshots'] = process.argv.slice(2);
const shots = JSON.parse(readFileSync(specPath, 'utf8'));
mkdirSync(outDir, { recursive: true });
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const qa = (page) => page.evaluate(() => (window.streetQA ? window.streetQA() : null));
const log = [];
let browser = null;
try {
  await sleep(2500);
  browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: { width: shot.width ?? 1440, height: shot.height ?? 900 },
      deviceScaleFactor: shot.scale ?? 1,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    // 着色器编译失败只会出现在 console 里，必须收
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') errors.push(`console.${m.type()}: ${m.text()}`);
    });
    await page.goto(`http://127.0.0.1:${PORT}/?qa`);
    await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
    await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
    await page.locator('#start').click();
    await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });
    if (shot.hideHud)
      await page.addStyleTag({
        content: 'header,.hud,#active-location,#prompt,#keys,#reticle,.vignette{visibility:hidden!important}',
      });
    await page.evaluate((s) => window.streetQA.teleport(s.x, s.z, s.yaw ?? 0), shot);
    if (shot.wait)
      await page.waitForFunction((id) => window.streetQA().chunks.heroLoaded.includes(id), shot.wait, {
        timeout: 60000,
      });
    await sleep(shot.settle ?? 2500);
    await page.screenshot({ path: `${outDir}/${shot.name}.png` });
    const state = await qa(page);
    log.push(
      `${shot.name}: loc=${state.location} y=${state.y.toFixed(2)} hero=[${state.chunks.heroLoaded}] ` +
        `fallback=[${state.chunks.fallback}] toon=${state.chunks.toonMeshes} fps=${state.fps} ` +
        `draws=${state.draws} tris=${state.triangles} errors=${errors.length}`
    );
    if (errors.length) log.push(...errors.slice(0, 8).map((e) => `  ! ${e.slice(0, 400)}`));
    await context.close();
  }
  await browser.close();
} catch (e) {
  log.push(`error: ${String(e && e.stack ? e.stack : e)}`);
  process.exitCode = 1;
} finally {
  srv.kill('SIGTERM');
  console.log(log.join('\n'));
}
