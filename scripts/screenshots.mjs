// 重拍 docs/screenshots 的 8 张功能截图（1024×640）+ 手机端室内截图（390×844 @2x）。
// 用法：node scripts/screenshots.mjs
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = 4344;
const SHOTS = 'docs/screenshots';
mkdirSync(SHOTS, { recursive: true });
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function qa(page) {
  return page.evaluate(() => (window.streetQA ? window.streetQA() : null));
}

const log = [];
try {
  await sleep(2500);
  const browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  const context = await browser.newContext({ viewport: { width: 1024, height: 640 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
  await sleep(900);
  await page.screenshot({ path: `${SHOTS}/01-title-night.png` });
  log.push('01-title-night');

  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });

  // 02 室内：灯里咖啡（等“雨中漫步”成就提示淡出）
  await page.evaluate(() => window.streetQA.teleport(-11.2, 97.2, Math.PI / 2));
  await sleep(2600);
  await page.screenshot({ path: `${SHOTS}/02-cafe-interior.png` });
  log.push(`02-cafe-interior (${(await qa(page)).shop})`);

  // 03 店主留言：店内小互动面板（替代已删除的 NPC 对话）
  await page.evaluate(() => window.streetQA.teleport(-11.2, 97.2, Math.PI / 2));
  await sleep(600);
  await page.keyboard.press('KeyE');
  await page.waitForSelector('#sheet [data-shop-action]', { timeout: 15000 });
  await sleep(500);
  await page
    .locator('#sheet [data-shop-action]')
    .first()
    .evaluate((el) => el.click());
  await sleep(500);
  await page.screenshot({ path: `${SHOTS}/03-keeper-note.png` });
  log.push('03-keeper-note');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.streetQA().sheet === null, null, { timeout: 15000 });

  // 04 任务面板
  await page.keyboard.press('KeyJ');
  await page.waitForFunction(() => window.streetQA().sheet === 'quests', null, { timeout: 15000 });
  await sleep(350);
  await page.screenshot({ path: `${SHOTS}/04-quests.png` });
  log.push('04-quests');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.streetQA().sheet === null, null, { timeout: 15000 });

  // 05 街区导览
  await page.keyboard.press('KeyM');
  await page.waitForFunction(() => window.streetQA().sheet === 'map', null, { timeout: 15000 });
  await sleep(350);
  await page.screenshot({ path: `${SHOTS}/05-map.png` });
  log.push('05-map');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.streetQA().sheet === null, null, { timeout: 15000 });
  // 打开面板会暂停漫步，关闭后点“继续漫步”恢复街面视角。
  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });

  // 切到白天 + 晴天，等待过渡完成
  await page.keyboard.press('KeyN');
  await page.keyboard.press('KeyR');
  await page.waitForFunction(
    () => {
      const s = window.streetQA();
      return s.night === false && s.nightBlend < 0.08 && s.weather === 'clear' && s.rainBlend < 0.08;
    },
    null,
    { timeout: 45000 }
  );
  await page.evaluate(() => window.streetQA.teleport(-5.8, 95.68, Math.PI / 2));
  await sleep(900);
  await page.screenshot({ path: `${SHOTS}/06-day-clear.png` });
  log.push('06-day-clear');

  // 07 白天街面（选一段开阔街面，避开贴脸街坊）
  await page.evaluate(() => window.streetQA.teleport(0.55, 45, 0));
  await sleep(900);
  await page.screenshot({ path: `${SHOTS}/07-street-day.png` });
  log.push('07-street-day');

  // 08 性能面板
  await page.keyboard.press('KeyP');
  await sleep(2600);
  await page.screenshot({ path: `${SHOTS}/08-perf-panel.png` });
  log.push('08-perf-panel');
  await context.close();

  // 09 手机端室内（390×844 @2x）
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const mpage = await mobile.newPage();
  mpage.on('pageerror', (e) => errors.push(String(e)));
  await mpage.goto(`http://127.0.0.1:${PORT}/?qa`);
  await mpage.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
  await mpage.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
  await mpage.locator('#start').click();
  await mpage.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });
  await mpage.evaluate(() => window.streetQA.teleport(-11.2, 97.2, Math.PI / 2));
  await sleep(2600);
  await mpage.screenshot({ path: `${SHOTS}/09-mobile-interior.png` });
  log.push(`09-mobile-interior (prompt: ${(await qa(mpage)).prompt})`);
  await mobile.close();

  await browser.close();
  log.push(`page errors: ${errors.length ? errors.join('; ') : 'none'}`);
} catch (e) {
  log.push(`error: ${String(e && e.stack ? e.stack : e)}`);
} finally {
  srv.kill('SIGTERM');
  console.log(log.join('\n'));
}
