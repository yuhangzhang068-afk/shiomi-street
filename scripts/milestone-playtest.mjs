// 里程碑真机取证：有头 Chromium + Metal，记录渲染器、首屏、帧率、街坊作息、店内互动、对话与音频资源请求，
// 并刷新 docs/screenshots/LATEST_*.png（真实运行产物，不是示意图）。
// 用法：node scripts/milestone-playtest.mjs <里程碑目录名，默认 m1>
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const MILESTONE = process.argv[2] ?? 'm1';
const PORT = 4340;
const OUT = `docs/evidence/${MILESTONE}`;
const SHOTS = 'docs/screenshots';
mkdirSync(OUT, { recursive: true });
mkdirSync(SHOTS, { recursive: true });

const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const result = { milestone: MILESTONE, startedAt: new Date().toISOString(), gpu: null, steps: [] };
const audioRequests = [];

async function qa(page) {
  return page.evaluate(() => (window.streetQA ? window.streetQA() : null));
}

async function rafFps(page, ms = 4000) {
  return page.evaluate(
    (duration) =>
      new Promise((res) => {
        let n = 0;
        const t0 = performance.now();
        function tick() {
          n += 1;
          const elapsed = performance.now() - t0;
          if (elapsed < duration) requestAnimationFrame(tick);
          else res({ frames: n, ms: Math.round(elapsed), fps: Number(((n * 1000) / elapsed).toFixed(2)) });
        }
        requestAnimationFrame(tick);
      }),
    ms
  );
}

try {
  await sleep(2500);
  const browser = await chromium.launch({
    headless: false,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  result.browserVersion = browser.version();

  // ---- 桌面 1440×900 ----
  const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desktop.newPage();
  page.on('request', (req) => {
    const url = req.url();
    if (url.includes('/assets/audio/')) audioRequests.push(url.split('/assets/audio/')[1]);
  });
  page.on('pageerror', (e) => result.steps.push({ step: 'pageerror', error: String(e) }));
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  result.gpu = await page.evaluate(() => {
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
  result.isMetal = Boolean(result.gpu && /Metal/i.test(String(result.gpu.renderer)));
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
  await sleep(500);
  let st = await qa(page);
  result.bootMs = st?.bootMs ?? null;
  result.title = { shops: st?.shops, qualityTier: st?.qualityTier, ratio: st?.ratio };
  await page.screenshot({ path: `${SHOTS}/LATEST_HOME_desktop.png` });
  await page.screenshot({ path: `${OUT}/01-title-desktop.png` });

  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA && window.streetQA().playing === true, null, { timeout: 15000 });
  await page.waitForFunction(() => window.streetQA && window.streetQA().npcsReady === true, null, { timeout: 15000 });
  result.rafFpsIdle = await rafFps(page);
  st = await qa(page);
  result.idle = { fps: st.fps, draws: st.draws, triangles: st.triangles, qualityTier: st.qualityTier };

  // 街坊作息：间隔 4 秒两次采样，统计发生位移的人数
  const before = st.npcs;
  await page.keyboard.down('KeyW');
  await sleep(1600);
  await page.keyboard.up('KeyW');
  result.rafFpsWalk = await rafFps(page, 3000);
  st = await qa(page);
  const after = st.npcs;
  const moved = Object.keys(after).filter((id) => {
    const a = before[id];
    const b = after[id];
    return a && b && Math.hypot(b.x - a.x, b.z - a.z) > 0.05;
  });
  result.npcs = {
    count: Object.keys(after).length,
    movedWithin4s: moved.length,
    sample: Object.fromEntries(Object.entries(after).slice(0, 4)),
    worldMinutes: st.worldMinutes,
  };
  result.walk = { x: st.x, z: st.z, location: st.location, draws: st.draws, triangles: st.triangles, fps: st.fps };
  await page.screenshot({ path: `${SHOTS}/LATEST_CORE_desktop.png` });
  await page.screenshot({ path: `${OUT}/02-street-desktop.png` });

  // 店内小互动：传送到灯里咖啡店内，按 E 打开互动面板并执行
  await page.evaluate(() => window.streetQA.teleport(-10.9, 95.68, 0));
  await page.waitForFunction(() => window.streetQA().shop !== null, null, { timeout: 10000 });
  const shopName = (await qa(page)).shop;
  await page.keyboard.press('KeyE');
  await sleep(600);
  if ((await page.locator('#sheet [data-shop-action]').count()) === 0) await page.keyboard.press('KeyE');
  await page.waitForSelector('#sheet [data-shop-action]', { timeout: 10000 });
  await page.screenshot({ path: `${OUT}/03-shop-interaction.png` });
  await page.locator('#sheet [data-shop-action]').first().click();
  await sleep(400);
  st = await qa(page);
  result.shop = {
    name: shopName,
    journalEntries: st.journal.entries.length,
    latest: st.journal.entries[0] ?? null,
  };
  await page.locator('#close').click();
  await sleep(300);

  // 对话：靠近第一位街坊，按 E 打开熟悉度对话树并逐层选择
  const first = Object.entries((await qa(page)).npcs)[0];
  await page.evaluate(({ x, z }) => window.streetQA.teleport(x + 0.9, z + 0.9, 0), { x: first[1].x, z: first[1].z });
  await page.waitForFunction(() => (window.streetQA().prompt || '').length > 0, null, { timeout: 10000 });
  result.dialogue = { npc: first[0], prompt: (await qa(page)).prompt };
  await page.keyboard.press('KeyE');
  await page.waitForSelector('#sheet [data-choice]', { timeout: 10000 });
  await page.screenshot({ path: `${OUT}/04-dialogue.png` });
  for (let i = 0; i < 6; i += 1) {
    if (!(await page.locator('#sheet').isVisible())) break;
    const choices = page.locator('#sheet [data-choice]');
    if ((await choices.count()) === 0) break;
    await choices.first().click();
  }
  st = await qa(page);
  result.dialogue.familiarity = st.journal.familiarity[first[0]] ?? 0;
  result.dialogue.journalEntries = st.journal.entries.length;

  // 音频：点击环境声按钮，Howler 引擎按需加载并请求 CC0 素材
  await page.locator('#audio').click();
  await sleep(1500);
  result.audio = { requestedFiles: [...new Set(audioRequests)] };
  await desktop.close();

  // ---- 手机 390×844（触屏）----
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const mpage = await mobile.newPage();
  mpage.on('pageerror', (e) => result.steps.push({ step: 'mobile-pageerror', error: String(e) }));
  await mpage.goto(`http://127.0.0.1:${PORT}/?qa`);
  await mpage.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
  await sleep(500);
  await mpage.screenshot({ path: `${SHOTS}/LATEST_HOME_mobile.png` });
  await mpage.locator('#start').click();
  await mpage.waitForFunction(() => window.streetQA && window.streetQA().playing === true, null, { timeout: 15000 });
  await sleep(1200);
  const mst = await qa(mpage);
  result.mobile = {
    bootMs: mst.bootMs,
    draws: mst.draws,
    triangles: mst.triangles,
    qualityTier: mst.qualityTier,
    touchVisible: await mpage.locator('#touch').isVisible(),
    joystickCount: await mpage.locator('#touch .nipple').count(),
  };
  await mpage.screenshot({ path: `${OUT}/05-mobile-walk.png` });
  await mobile.close();
  await browser.close();
  result.finishedAt = new Date().toISOString();
} catch (e) {
  result.error = String(e && e.stack ? e.stack : e);
} finally {
  srv.kill('SIGTERM');
  writeFileSync(`${OUT}/playtest.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}
