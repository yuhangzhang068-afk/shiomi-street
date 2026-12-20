// 破坏性检查：窗口缩放、切后台/回前台、连续开关面板、快速按键、暂停恢复、刷新恢复。
// 输出 docs/evidence/<milestone>/destructive.json。用法：node scripts/destructive-check.mjs [里程碑=m1]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const MILESTONE = process.argv[2] ?? 'm1';
const PORT = 4344;
const OUT = `docs/evidence/${MILESTONE}`;
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const report = { milestone: MILESTONE, startedAt: new Date().toISOString(), checks: [], errors: [] };

function check(name, pass, detail) {
  report.checks.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${detail ?? ''}`);
}

try {
  await sleep(2500);
  const browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => report.errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') report.errors.push('console: ' + m.text());
  });
  const qa = () => page.evaluate(() => window.streetQA());
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 60_000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60_000 });
  await page.click('#start');
  await sleep(800);
  check('开始游戏', (await qa()).playing === true);

  // 1. 窗口缩放
  for (const vp of [
    { width: 900, height: 640 },
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(vp);
    await sleep(600);
    const canvas = await page.evaluate(() => {
      const c = document.querySelector('#game canvas');
      return c ? { w: c.width, h: c.height, cw: c.clientWidth, ch: c.clientHeight } : null;
    });
    check(`窗口缩放 ${vp.width}×${vp.height}`, Boolean(canvas && canvas.w > 0 && canvas.h > 0), JSON.stringify(canvas));
  }

  // 2. 连续开关面板
  for (const key of ['KeyM', 'KeyJ', 'KeyB', 'KeyH']) {
    await page.keyboard.press(key);
    await sleep(250);
    const open = (await qa()).sheet;
    await page.keyboard.press('Escape');
    await sleep(250);
    const closed = (await qa()).sheet;
    check(`面板 ${key} 开/关`, open !== null && closed === null, `${open} -> ${closed}`);
  }

  // 3. 切后台再回前台
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(2000);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(600);
  // 切后台会释放鼠标锁定并自动暂停（符合预期）；回前台后点击“继续漫步”应能恢复移动。
  const afterReturn = await qa();
  if (!afterReturn.playing) {
    await page.locator('#start').click();
    await sleep(500);
  }
  const before = await qa();
  await page.keyboard.down('KeyW');
  await sleep(1200);
  await page.keyboard.up('KeyW');
  const after = await qa();
  check(
    '切后台 2s 后回前台可恢复移动',
    after.playing === true && Math.abs(after.z - before.z) > 0.2,
    `pausedOnReturn=${!afterReturn.playing} ${before.z.toFixed(2)} -> ${after.z.toFixed(2)}`
  );

  // 4. 快速按键 + 奔跑 + 横移
  await page.keyboard.down('ShiftLeft');
  for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyW']) {
    await page.keyboard.press(k, { delay: 60 });
  }
  await page.keyboard.up('ShiftLeft');
  await sleep(300);
  check(
    '快速按键后仍在运行',
    (await qa()).playing === true && report.errors.length === 0,
    `errors=${report.errors.length}`
  );

  // 5. 暂停恢复
  await page.keyboard.press('Escape');
  await sleep(400);
  const paused = await qa();
  await page.locator('#start').click();
  await sleep(500);
  const resumed = await qa();
  check('暂停并恢复', paused.playing === false && resumed.playing === true, `${paused.playing} -> ${resumed.playing}`);

  // 6. 刷新恢复
  const saved = await qa();
  await page.reload();
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 60_000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60_000 });
  const restored = await qa();
  check('刷新后恢复位置', Math.abs(restored.z - saved.z) < 1.5, `${saved.z.toFixed(2)} -> ${restored.z.toFixed(2)}`);
  check('全程无页面错误', report.errors.length === 0, JSON.stringify(report.errors.slice(0, 5)));

  report.passed = report.checks.every((c) => c.pass);
  report.finishedAt = new Date().toISOString();
  writeFileSync(`${OUT}/destructive.json`, JSON.stringify(report, null, 2));
  await browser.close();
  if (!report.passed) process.exitCode = 1;
} catch (err) {
  report.error = String(err);
  report.passed = false;
  writeFileSync(`${OUT}/destructive.json`, JSON.stringify(report, null, 2));
  console.error(err);
  process.exitCode = 1;
} finally {
  srv.kill();
}
