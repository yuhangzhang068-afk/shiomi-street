// E0 真机 GPU 试玩取证：有头 Chromium + Metal，记录渲染器、帧率、首屏、截图与录屏。
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const PORT = 4330;
const OUT = 'docs/evidence/e0';
mkdirSync(OUT, { recursive: true });
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const result = { startedAt: new Date().toISOString(), engine: null, gpu: null, steps: [] };
try {
  await sleep(2200);
  const browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  result.browserVersion = browser.version();
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: OUT, size: { width: 1280, height: 800 } },
  });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  const gpuInfo = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { error: 'no webgl' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      version: gl.getParameter(gl.VERSION),
    };
  });
  result.gpu = gpuInfo;
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 20000 });
  await sleep(400);
  let st = await page.evaluate(() => window.streetQA && window.streetQA());
  result.bootMs = st ? st.bootMs : null;
  result.rendererFromQa = st ? st.ratio : null;
  await page.screenshot({ path: `${OUT}/01-title.png` });
  await page.locator('#start').click();
  await sleep(800);
  // 帧率采样
  const fps = await page.evaluate(
    () =>
      new Promise((res) => {
        let n = 0;
        const t0 = performance.now();
        function tick() {
          n++;
          if (performance.now() - t0 < 4000) requestAnimationFrame(tick);
          else res({ frames: n, ms: performance.now() - t0, fps: (n * 1000) / (performance.now() - t0) });
        }
        requestAnimationFrame(tick);
      })
  );
  result.rafFps = fps.fps;
  result.perfPanelReported = st ? st.fps : null;
  await page.screenshot({ path: `${OUT}/02-walk-start.png` });
  // 走街：前进 + 转头
  await page.keyboard.down('KeyW');
  await page.mouse.move(640, 400);
  await sleep(1500);
  await page.mouse.move(760, 400, { steps: 10 });
  await sleep(1200);
  st = await page.evaluate(() => window.streetQA && window.streetQA());
  result.walkEnd = st
    ? { x: st.x, z: st.z, location: st.location, fps: st.fps, draws: st.draws, triangles: st.triangles }
    : null;
  await page.keyboard.up('KeyW');
  await page.screenshot({ path: `${OUT}/03-street-walk.png` });
  // 尝试进店并交互：E
  await page.keyboard.press('KeyE');
  await sleep(700);
  await page.screenshot({ path: `${OUT}/04-interact-e.png` });
  await page.keyboard.press('KeyJ');
  await sleep(500);
  await page.screenshot({ path: `${OUT}/05-quests.png` });
  await page.keyboard.press('KeyJ');
  await sleep(300);
  await page.keyboard.press('KeyP');
  await sleep(1200);
  st = await page.evaluate(() => window.streetQA && window.streetQA());
  result.perfPanel = st
    ? { fps: st.fps, perfVisible: st.perfVisible, draws: st.draws, triangles: st.triangles, bootMs: st.bootMs }
    : null;
  await page.screenshot({ path: `${OUT}/06-perf-panel-metal.png` });
  const video = page.video();
  await ctx.close();
  if (video) await video.saveAs(`${OUT}/e0-walk.webm`);
  await browser.close();
  console.log(JSON.stringify(result, null, 2));
  writeFileSync(`${OUT}/playtest.json`, JSON.stringify(result, null, 2));
} catch (e) {
  result.error = String(e);
  writeFileSync(`${OUT}/playtest.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally {
  srv.kill('SIGTERM');
}
