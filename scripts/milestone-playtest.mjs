// V2 里程碑真机取证：有头 Chromium + Metal，记录渲染器、首屏、帧率、生活痕迹、店主留言、世界路径 chunks 与音频请求，
// 并刷新 docs/screenshots/LATEST_*.png、V2_VISTA_*.png 与 docs/evidence/<milestone>/ 截图。
// 用法：node scripts/milestone-playtest.mjs <里程碑目录名，默认 v2>
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const MILESTONE = process.argv[2] ?? 'v2';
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
    headless: true,
    channel: 'chromium',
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
  await sleep(600);
  let st = await qa(page);
  result.bootMs = st?.bootMs ?? null;
  result.title = { shops: st?.shops, qualityTier: st?.qualityTier, ratio: st?.ratio };
  await page.screenshot({ path: `${SHOTS}/LATEST_HOME_desktop.png` });
  await page.screenshot({ path: `${OUT}/01-title-desktop.png` });

  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA && window.streetQA().playing === true, null, { timeout: 15000 });
  await page.waitForFunction(() => window.streetQA && window.streetQA().chunks.loaded.includes('street'), null, {
    timeout: 15000,
  });
  result.rafFpsIdle = await rafFps(page);
  st = await qa(page);
  result.idle = {
    fps: st.fps,
    draws: st.draws,
    triangles: st.triangles,
    qualityTier: st.qualityTier,
    humanoids: st.humanoids,
  };

  // 街面行走 + 街景 vista
  await page.keyboard.down('KeyW');
  await sleep(1600);
  await page.keyboard.up('KeyW');
  result.rafFpsWalk = await rafFps(page, 3000);
  st = await qa(page);
  result.walk = { x: st.x, z: st.z, location: st.location, draws: st.draws, triangles: st.triangles, fps: st.fps };
  await page.evaluate(() => window.streetQA.teleport(0.55, 95, 0));
  await sleep(900);
  await page.screenshot({ path: `${SHOTS}/LATEST_CORE_desktop.png` });
  await page.screenshot({ path: `${SHOTS}/V2_VISTA_street.png` });
  await page.screenshot({ path: `${OUT}/02-street-desktop.png` });

  // 店内小互动 + 店主留言
  await page.evaluate(() => window.streetQA.teleport(-11.2, 97.2, 0));
  await page.waitForFunction(() => window.streetQA().shop !== null, null, { timeout: 10000 });
  const shopName = (await qa(page)).shop;
  await page.keyboard.press('KeyE');
  await page.waitForSelector('#sheet [data-shop-action]', { timeout: 10000 });
  await page.screenshot({ path: `${OUT}/03-shop-interaction.png` });
  const strangerNote = (await page.locator('#sheet .keeper-note').textContent()) ?? '';
  await page.locator('#sheet [data-shop-action]').first().click();
  await sleep(400);
  await page.screenshot({ path: `${OUT}/04-keeper-note.png` });
  st = await qa(page);
  result.shop = {
    name: shopName,
    strangerNote,
    familiarNote: (await page.locator('#sheet .keeper-note').textContent()) ?? '',
    journalEntries: st.journal.entries.length,
    familiarity: st.journal.familiarity[shopName ?? ''] ?? 0,
  };
  await page.locator('#close').click();
  await sleep(300);

  // 世界路径：桥 / 神社 / 山坡 / 古堡（chunk 加载、回退与无人类）
  const vistas = [
    ['bridge', 0, -92, 0],
    ['shrine', 0, -172, 0],
    ['hillside', 2.5, -230, 0],
    ['castle', 0, -264, 0],
  ];
  result.path = {};
  for (const [name, x, z, yaw] of vistas) {
    await page.evaluate(([px, pz, py]) => window.streetQA.teleport(px, pz, py), [x, z, yaw]);
    await sleep(1300);
    const s = await qa(page);
    result.path[name] = {
      y: Number(s.y.toFixed(2)),
      location: s.location,
      chunks: s.chunks,
      humanoids: s.humanoids,
      draws: s.draws,
      triangles: s.triangles,
      fps: s.fps,
    };
    const file =
      name === 'bridge'
        ? '06-bridge'
        : name === 'shrine'
          ? '07-shrine'
          : name === 'hillside'
            ? '08-hillside'
            : '09-castle';
    await page.screenshot({ path: `${OUT}/${file}.png` });
    if (name === 'bridge') await page.screenshot({ path: `${SHOTS}/V2_VISTA_bridge.png` });
    if (name === 'castle') await page.screenshot({ path: `${SHOTS}/V2_VISTA_castle.png` });
  }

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
  await sleep(600);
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
    humanoids: mst.humanoids,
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
