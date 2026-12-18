// 60 秒预告片自动录制：有头 Chromium + Metal，按 docs/product/TRAILER_60S.md 分镜走位，
// 输出 docs/evidence/<milestone>/trailer-60s.webm。走位用 QA 传送保证镜头构图，移动/互动/面板均为真实键盘输入。
// 用法：node scripts/trailer.mjs [里程碑=m1]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, renameSync, readdirSync, rmSync } from 'node:fs';

const MILESTONE = process.argv[2] ?? 'm1';
const PORT = 4343;
const OUT = `docs/evidence/${MILESTONE}`;
const TMP = `/tmp/shiomi-trailer-${Date.now()}`;
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });

try {
  await sleep(2500);
  const browser = await chromium.launch({
    headless: false,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: TMP, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 60_000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60_000 });

  // 0–6 s：标题界面
  await sleep(6000);
  // 6–14 s：开始漫步，沿街前进
  await page.click('#start');
  await sleep(1200);
  await page.keyboard.down('KeyW');
  await sleep(7500);
  await page.keyboard.up('KeyW');
  // 14–24 s：街坊擦肩，缓慢环顾（传送构图）
  await page.evaluate(() => {
    const qa = window.streetQA;
    const st = qa();
    qa.teleport(st.x, Math.max(-20, st.z - 8), 0.35);
  });
  await page.keyboard.down('KeyW');
  await sleep(3000);
  await page.keyboard.up('KeyW');
  await page.evaluate(() => {
    const qa = window.streetQA;
    const st = qa();
    qa.teleport(st.x, st.z, -0.35);
  });
  await sleep(4000);
  // 24–34 s：走进灯里咖啡，做店内小互动
  await page.evaluate(() => window.streetQA.teleport(-9.6, 95.68, 1.57));
  await sleep(500);
  await page.keyboard.down('KeyW');
  await sleep(1600);
  await page.keyboard.up('KeyW');
  await sleep(800);
  await page.keyboard.press('KeyE');
  await sleep(700);
  if ((await page.locator('#sheet [data-shop-action]').count()) === 0) {
    await page.keyboard.press('KeyE');
    await sleep(900);
  }
  await page.locator('#sheet [data-shop-action]').first().click();
  await sleep(2600);
  await page.keyboard.press('Escape');
  await sleep(500);
  // 34–42 s：与米娜对话
  for (let i = 0; i < 10; i += 1) {
    const mina = await page.evaluate(() => window.streetQA().npcs['mina']);
    await page.evaluate(({ x, z }) => window.streetQA.teleport(x, z), { x: mina.x, z: mina.z });
    await sleep(220);
    if ((await page.evaluate(() => window.streetQA().prompt)).includes('米娜')) break;
  }
  await page.keyboard.press('KeyE');
  await sleep(1400);
  const choices = page.locator('#sheet .choice:not(:disabled)');
  if ((await choices.count()) > 0) {
    await choices.first().click();
    await sleep(1600);
    if ((await page.locator('#sheet .choice:not(:disabled)').count()) > 0) {
      await page.locator('#sheet .choice:not(:disabled)').first().click();
      await sleep(1400);
    }
  }
  await page.keyboard.press('Escape');
  await sleep(500);
  // 42–50 s：足迹日记 + 街区导览
  await page.keyboard.press('KeyB');
  await sleep(3200);
  await page.keyboard.press('Escape');
  await sleep(400);
  await page.keyboard.press('KeyM');
  await sleep(3000);
  await page.keyboard.press('Escape');
  await sleep(400);
  // 50–57 s：切白天 + 小雨，回望街道
  await page.keyboard.press('KeyN');
  await sleep(1200);
  await page.keyboard.press('KeyR');
  await page.evaluate(() => {
    const qa = window.streetQA;
    qa.teleport(0, 52, 0);
  });
  await page.keyboard.down('KeyW');
  await sleep(4200);
  await page.keyboard.up('KeyW');
  // 57–60 s：收尾
  await sleep(2200);
  await context.close();
  await browser.close();
  const files = readdirSync(TMP).filter((f) => f.endsWith('.webm'));
  if (files.length) {
    renameSync(`${TMP}/${files[0]}`, `${OUT}/trailer-60s.webm`);
    console.log('saved', `${OUT}/trailer-60s.webm`);
  }
  rmSync(TMP, { recursive: true, force: true });
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  srv.kill();
}
