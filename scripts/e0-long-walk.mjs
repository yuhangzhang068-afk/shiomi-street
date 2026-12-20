// E0 三分钟真实走街录屏 + 内存采样（有头 Chromium + Metal）。
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const PORT = 4331;
const OUT = 'docs/evidence/e0';
mkdirSync(OUT, { recursive: true });
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = { startedAt: new Date().toISOString(), durationSec: 180, samples: [], gpu: null };
try {
  await sleep(2200);
  const browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: OUT, size: { width: 1280, height: 800 } },
  });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  log.gpu = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    const e = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : null;
  });
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 20000 });
  await page.locator('#start').click();
  const t0 = Date.now();
  await page.mouse.move(640, 400);
  let phase = 0;
  await page.keyboard.down('KeyW');
  while (Date.now() - t0 < 180000) {
    await sleep(15000);
    phase++;
    const st = await page.evaluate(() => {
      const q = window.streetQA && window.streetQA();
      return {
        x: q.x,
        z: q.z,
        location: q.location,
        visited: q.visited.length,
        fps: q.fps,
        mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      };
    });
    log.samples.push({ t: Math.round((Date.now() - t0) / 1000), ...st });
    // 周期性转向 / 冲刺 / 暂停恢复，模拟真实漫步
    if (phase % 4 === 0) await page.keyboard.down('ShiftLeft');
    if (phase % 4 === 1) await page.keyboard.up('ShiftLeft');
    await page.mouse.move(640 + (phase % 2 ? 180 : -180), 400, { steps: 15 });
    if (phase === 5) {
      await page.keyboard.press('KeyJ');
      await sleep(600);
      await page.keyboard.press('KeyJ');
    }
    if (phase === 9) {
      await page.keyboard.press('KeyE');
      await sleep(500);
      await page.keyboard.press('Escape');
    }
  }
  await page.keyboard.up('KeyW');
  const video = page.video();
  await ctx.close();
  if (video) await video.saveAs(`${OUT}/e0-walk-3min.webm`);
  await browser.close();
} catch (e) {
  log.error = String(e);
} finally {
  srv.kill('SIGTERM');
  writeFileSync(`${OUT}/e0-long-walk.json`, JSON.stringify(log, null, 2));
}
