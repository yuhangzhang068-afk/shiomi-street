// 30 分钟长走压力采样：有头 Chromium + Metal，自动沿街往返、切换昼夜/天气、进出店与对话，
// 每 30 秒记录 JS 堆、FPS、绘制调用与日记条数，结束时写入 docs/evidence/<milestone>/memory-30min.json。
// 用法：node scripts/long-walk.mjs [分钟数=30] [里程碑=m1]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const MINUTES = Number(process.argv[2] ?? 30);
const MILESTONE = process.argv[3] ?? 'm1';
const PORT = 4341;
const OUT = `docs/evidence/${MILESTONE}`;
mkdirSync(OUT, { recursive: true });
const DURATION = MINUTES * 60 * 1000;
const SAMPLE_MS = 30_000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const report = {
  milestone: MILESTONE,
  startedAt: new Date().toISOString(),
  durationMinutes: MINUTES,
  gpu: null,
  browserVersion: null,
  samples: [],
  summary: null,
};

function writeReport() {
  writeFileSync(`${OUT}/memory-30min.json`, JSON.stringify(report, null, 2));
}

async function qa(page) {
  return page.evaluate(() => (window.streetQA ? window.streetQA() : null));
}

async function heap(page) {
  return page.evaluate(() => {
    const m = performance.memory;
    return m ? { used: m.usedJSHeapSize, total: m.totalJSHeapSize } : null;
  });
}

try {
  await sleep(2500);
  const browser = await chromium.launch({
    headless: true,
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info'],
  });
  report.browserVersion = browser.version();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 60_000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 60_000 });
  report.gpu = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { error: 'no webgl' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      version: gl.getParameter(gl.VERSION),
    };
  });
  await page.click('#start');
  await sleep(800);

  const start = Date.now();
  let cycle = 0;
  let nextSample = start;
  let nextPhase = start + 45_000;
  await page.keyboard.down('KeyW');

  while (Date.now() - start < DURATION) {
    const now = Date.now();
    if (now >= nextPhase) {
      cycle += 1;
      nextPhase = now + 45_000;
      // 每 45 秒轮换一次玩法：换天气/昼夜、回到南街重新走、每 4 轮进一次灯里咖啡做小互动。
      if (cycle % 2 === 1) await page.keyboard.press('KeyR');
      if (cycle % 3 === 0) await page.keyboard.press('KeyN');
      await page.evaluate(() => {
        const qa = window.streetQA;
        if (!qa) return;
        const st = qa();
        qa.teleport(st.x, 95, 0);
      });
      if (cycle % 4 === 0) {
        await page.keyboard.up('KeyW');
        await page.evaluate(() => {
          const qa = window.streetQA;
          if (qa) qa.teleport(-10.9, 95.68, 0);
        });
        await sleep(700);
        await page.keyboard.press('KeyE');
        await sleep(600);
        await page.keyboard.press('KeyE');
        await sleep(600);
        await page.keyboard.press('Escape');
        await sleep(300);
        await page.evaluate(() => {
          const qa = window.streetQA;
          if (qa) qa.teleport(0, 95, 0);
        });
        await page.keyboard.down('KeyW');
      }
    }
    if (now >= nextSample) {
      nextSample = now + SAMPLE_MS;
      const st = await qa(page);
      const mem = await heap(page);
      report.samples.push({
        at: new Date().toISOString(),
        elapsedSec: Math.round((now - start) / 1000),
        heapMB: mem ? Number((mem.used / 1048576).toFixed(2)) : null,
        fps: st ? Number(st.fps.toFixed(1)) : null,
        draws: st?.draws ?? null,
        triangles: st?.triangles ?? null,
        ratio: st?.ratio ?? null,
        tier: st?.qualityTier ?? null,
        weather: st?.weather ?? null,
        night: st?.night ?? null,
        journalEntries: st?.journal.entries.length ?? null,
        questsDone: st?.achievements.length ?? null,
      });
      writeReport();
      console.log(
        `[${report.samples.at(-1).elapsedSec}s] heap=${report.samples.at(-1).heapMB}MB fps=${report.samples.at(-1).fps} draws=${report.samples.at(-1).draws} tier=${report.samples.at(-1).tier}`
      );
    }
    await sleep(1000);
  }

  await page.keyboard.up('KeyW');
  const heaps = report.samples.map((s) => s.heapMB).filter((v) => typeof v === 'number');
  const fpsList = report.samples.map((s) => s.fps).filter((v) => typeof v === 'number');
  const n = heaps.length;
  const third = Math.max(1, Math.floor(n / 3));
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const firstAvg = avg(heaps.slice(0, third));
  const lastAvg = avg(heaps.slice(n - third));
  report.summary = {
    samples: n,
    heapFirstThirdAvgMB: Number(firstAvg.toFixed(2)),
    heapLastThirdAvgMB: Number(lastAvg.toFixed(2)),
    heapGrowthMB: Number((lastAvg - firstAvg).toFixed(2)),
    heapPeakMB: n ? Math.max(...heaps) : null,
    fpsAvg: Number(avg(fpsList).toFixed(1)),
    fpsMin: fpsList.length ? Math.min(...fpsList) : null,
    drawsMax: Math.max(...report.samples.map((s) => s.draws ?? 0)),
    pageErrors: errors.length,
    verdict: lastAvg - firstAvg <= 5 && errors.length === 0 ? 'pass' : 'review',
  };
  report.finishedAt = new Date().toISOString();
  writeReport();
  console.log('SUMMARY', JSON.stringify(report.summary));
  await browser.close();
} catch (err) {
  report.error = String(err);
  report.finishedAt = new Date().toISOString();
  writeReport();
  console.error(err);
  process.exitCode = 1;
} finally {
  srv.kill();
}
