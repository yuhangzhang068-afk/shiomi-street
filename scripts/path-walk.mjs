// V2 三分钟路径走通自动验收：从南入口按住 Shift+W 真实走到山顶古堡庭院，自动微调左右避开山坡弯道。
// 用法：node scripts/path-walk.mjs [输出里程碑目录，默认 v2]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const MILESTONE = process.argv[2] ?? 'v2';
const PORT = 4345;
const OUT = `docs/evidence/${MILESTONE}`;
mkdirSync(OUT, { recursive: true });
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function hillsideCenterX(z) {
  const t = Math.max(0, Math.min(1, (-260 - z) / (-260 + 212)));
  return 6 * Math.sin(Math.PI * t);
}

const result = {
  milestone: MILESTONE,
  startedAt: new Date().toISOString(),
  steps: [],
  elapsedMs: null,
  budgetMs: 180000,
  pass: false,
};

async function qa(page) {
  return page.evaluate(() => (window.streetQA ? window.streetQA() : null));
}

let browser = null;
const t0 = Date.now();
try {
  await sleep(2500);
  browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
  result.gpu = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { error: 'no webgl' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
  });
  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });
  // 只用 QA 把初始朝向对准正北（默认出生朝向略偏西，直走会撞到人行道设施）。
  await page.evaluate(() => window.streetQA.teleport(0.55, 99, 0));
  await sleep(600);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  let right = false;
  let left = false;
  let lastZ = 99;
  let stuckMs = 0;
  const checkpoints = [-100, -156, -212, -260];
  let nextCheckpoint = 0;
  let minY = 99;
  let maxY = -99;
  while (Date.now() - t0 < 170000) {
    const s = await qa(page);
    minY = Math.min(minY, s.y);
    maxY = Math.max(maxY, s.y);
    if (s.z <= -288.5) break;
    if (nextCheckpoint < checkpoints.length && s.z < checkpoints[nextCheckpoint]) {
      result.steps.push({
        step: `z${checkpoints[nextCheckpoint]}`,
        elapsedMs: Date.now() - t0,
        location: s.location,
        y: Number(s.y.toFixed(2)),
      });
      nextCheckpoint += 1;
    }
    let wantRight = false;
    let wantLeft = false;
    if (s.z < -214 && s.z > -259) {
      const cx = hillsideCenterX(s.z);
      const err = cx - s.x;
      if (err > 0.45) wantRight = true;
      else if (err < -0.45) wantLeft = true;
    }
    if (wantRight !== right) {
      if (wantRight) await page.keyboard.down('KeyD');
      else await page.keyboard.up('KeyD');
      right = wantRight;
    }
    if (wantLeft !== left) {
      if (wantLeft) await page.keyboard.down('KeyA');
      else await page.keyboard.up('KeyA');
      left = wantLeft;
    }
    if (Math.abs(s.z - lastZ) < 0.02) stuckMs += 140;
    else stuckMs = 0;
    lastZ = s.z;
    if (stuckMs > 4000) {
      result.stuckAt = { x: Number(s.x.toFixed(2)), z: Number(s.z.toFixed(2)), location: s.location };
      break;
    }
    await sleep(140);
  }
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  if (right) await page.keyboard.up('KeyD');
  if (left) await page.keyboard.up('KeyA');
  await sleep(600);
  const end = await qa(page);
  result.final = {
    x: Number(end.x.toFixed(2)),
    y: Number(end.y.toFixed(2)),
    z: Number(end.z.toFixed(2)),
    location: end.location,
    chunks: end.chunks,
    humanoids: end.humanoids,
    minY: Number(minY.toFixed(2)),
    maxY: Number(maxY.toFixed(2)),
  };
  result.elapsedMs = Date.now() - t0;
  result.errors = errors;
  await page.screenshot({ path: `${OUT}/path-walk-end.png` });
  result.pass =
    end.location === '灯守古堡' &&
    end.z <= -288 &&
    end.chunks.loaded.includes('castle') &&
    end.humanoids === 0 &&
    errors.length === 0 &&
    result.elapsedMs <= result.budgetMs;
  await context.close();
  await browser.close();
  result.finishedAt = new Date().toISOString();
} catch (e) {
  result.error = String(e && e.stack ? e.stack : e);
  result.elapsedMs = Date.now() - t0;
} finally {
  srv.kill('SIGTERM');
  if (browser) await browser.close().catch(() => {});
  writeFileSync(`${OUT}/path-walk.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}
process.exitCode = result.pass ? 0 : 1;
