// V2 生活痕迹 10 秒试片：街口傍晚小雨，亮窗/炊烟/门口小物/灯笼/雨幕，供作者确认方向（[~]）。
// 用法：node scripts/teaser.mjs [输出里程碑目录，默认 v2]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';

const MILESTONE = process.argv[2] ?? 'v2';
const PORT = 4346;
const OUT = `docs/evidence/${MILESTONE}`;
mkdirSync(OUT, { recursive: true });
const TMP = '/tmp/shiomi-teaser-video';
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const info = { startedAt: new Date().toISOString(), pass: false };
let browser = null;
try {
  await sleep(2500);
  browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: TMP, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });
  // 街口傍晚小雨：站在南入口慢慢往前走，经过亮窗、灯笼、炊烟与门口小物。
  await page.evaluate(() => window.streetQA.teleport(0.55, 96, 0));
  await sleep(1200);
  const video = page.video();
  const t0 = Date.now();
  await page.keyboard.down('KeyW');
  await sleep(4400);
  await page.screenshot({ path: `${OUT}/teaser-frame.png` });
  await sleep(4400);
  await page.keyboard.up('KeyW');
  info.captureMs = Date.now() - t0;
  await page.screenshot({ path: `${OUT}/teaser-frame-2.png` });
  const st = await page.evaluate(() => window.streetQA());
  info.state = {
    z: Number(st.z.toFixed(2)),
    location: st.location,
    weather: st.weather,
    night: st.night,
    humanoids: st.humanoids,
  };
  await context.close();
  const src = await video.path();
  cpSync(src, `${OUT}/teaser-10s.webm`);
  info.video = `${OUT}/teaser-10s.webm`;
  info.pass = true;
  await browser.close();
  info.finishedAt = new Date().toISOString();
} catch (e) {
  info.error = String(e && e.stack ? e.stack : e);
} finally {
  srv.kill('SIGTERM');
  if (browser) await browser.close().catch(() => {});
  writeFileSync(`${OUT}/teaser.json`, JSON.stringify(info, null, 2));
  console.log(JSON.stringify(info, null, 2));
}
