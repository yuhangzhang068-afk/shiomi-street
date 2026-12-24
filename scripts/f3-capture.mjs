// F3 实机录屏与截图：固定 60 秒路径（日/夜）、修复前基线、观景台日出/日落/俯视截图。
// 用法：
//   PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright node scripts/f3-capture.mjs --mode before
//   PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright node scripts/f3-capture.mjs --mode after
import { chromium } from '@playwright/test';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const MODE = process.argv.includes('--mode') ? process.argv[process.argv.indexOf('--mode') + 1] : 'after';
const PORT = MODE === 'before' ? 4351 : 4352;
const OUT = 'docs/evidence/f3';
const RAW = MODE === 'before' ? '.cache/f3-before' : '.cache/f3-after';
const PATH_SECONDS = 60;
const VIEW = { width: 1280, height: 720 };
const VISTA_VIEW = { width: 1440, height: 900 };
const ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'];
const HUD_HIDE = 'header,.hud,#active-location,#prompt,#keys,#reticle,.vignette,#vista-ui{visibility:hidden!important}';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/** 固定 60 s 路径的目标 x（从北街 z=-72 向北过桥、石阶、绕社殿东侧 x=3.55 到山坡）。 */
function targetXAt(z) {
  // 过了第二座鸟居（z=-198.5）才开始向东绕，避免柱子贴镜头扫过。
  if (z > -202) return 0.55;
  if (z > -207) return 0.55 + (3.55 - 0.55) * smoothstep((-202 - z) / 5);
  if (z > -211) return 3.55;
  if (z > -216) return 3.55 * (1 - smoothstep((-211 - z) / 5));
  const t = Math.max(0, Math.min(1, (-260 - z) / (-260 + 212)));
  return 6 * Math.sin(Math.PI * t);
}

function desiredYaw(x, z) {
  const zAhead = z - 3.5;
  const tx = targetXAt(zAhead);
  const dx = tx - x;
  // W 朝 (-sin(yaw), -cos(yaw)) 前进
  return Math.atan2(-dx, 3.5);
}

function ffprobeDuration(file) {
  return Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], {
      encoding: 'utf8',
    }).trim()
  );
}

function calibrateTrim(rawPath, startPng, guessSec) {
  let best = null;
  const tmp = `${RAW}/_cal.png`;
  for (let i = 0; i <= 16; i++) {
    const t = Math.max(0, guessSec - 1.4 + i * 0.1);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', t.toFixed(2), '-i', rawPath, '-frames:v', '1', tmp]);
    const r = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-nostats',
        '-i',
        tmp,
        '-i',
        startPng,
        '-lavfi',
        '[0:v]scale=320:180[a];[1:v]scale=320:180[b];[a][b]ssim',
        '-f',
        'null',
        '-',
      ],
      { encoding: 'utf8' }
    );
    const m = /All:([0-9.]+)/.exec(r.stderr || '');
    const ssim = m ? Number(m[1]) : 0;
    if (ssim >= 0.85 && (!best || t > best.t)) best = { t, ssim };
  }
  const round = (n) => Number(n.toFixed(3));
  if (!best) return { guessSec: round(guessSec), trimStartSec: round(Math.max(0, guessSec - 0.4)), ssim: 0 };
  return {
    guessSec: round(guessSec),
    trimStartSec: round(Math.max(0, best.t - 0.1)),
    ssim: Number(best.ssim.toFixed(4)),
  };
}

function encodeWebm(rawPath, outFile, offsetSec, seconds) {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      rawPath,
      '-ss',
      offsetSec.toFixed(3),
      '-t',
      String(seconds),
      '-c:v',
      'libvpx-vp9',
      '-b:v',
      '0',
      '-crf',
      '35',
      '-row-mt',
      '1',
      '-cpu-used',
      '4',
      '-an',
      outFile,
    ],
    { stdio: 'inherit' }
  );
}

async function bootPage(browser, viewport, recordDir = null) {
  const opts = recordDir ? { viewport, recordVideo: { dir: recordDir, size: viewport } } : { viewport };
  const tVideo = Date.now();
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if ((m.type() === 'error' || m.type() === 'warning') && !/RGBELoader has been deprecated/.test(m.text())) {
      errors.push(`console.${m.type()}: ${m.text()}`);
    }
  });
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });
  await page.addStyleTag({ content: HUD_HIDE });
  // 切换为晴天，避免雨丝干扰远景连续性与日出/日落观景效果。
  const weather = await page.evaluate(() => window.streetQA().weather);
  if (weather === 'rain') {
    await page.keyboard.press('KeyR');
    await page.waitForFunction(() => window.streetQA().rainBlend < 0.05, null, { timeout: 20000 });
  }
  return { context, page, errors, tVideo };
}

async function setNight(page, wantNight) {
  const cur = await page.evaluate(() => window.streetQA().night);
  if (cur !== wantNight) await page.keyboard.press('KeyN');
  await page.waitForFunction(
    (n) => (n ? window.streetQA().nightBlend > 0.96 : window.streetQA().nightBlend < 0.04),
    wantNight,
    { timeout: 20000 }
  );
}

async function recordPath(browser, label, outFile, wantNight) {
  const { context, page, errors, tVideo } = await bootPage(browser, VIEW, RAW);
  await setNight(page, wantNight);
  // 起点 z=-72：从北街出发穿过牌楼走上桥、石阶、神社平台并绕过社殿东侧进入山坡。
  await page.evaluate(() => window.streetQA.teleport(0.55, -72, 0));
  await sleep(3000);
  const startPng = `${RAW}/${label}_start.png`;
  await page.screenshot({ path: startPng });
  const video = page.video();
  const samples = [];
  // 页面内逐帧连续转向（只改朝向，不瞬移位置）；目标朝向由下面每 100 ms 的采样更新。
  await page.evaluate(() => {
    window.__steer = 0;
    let yaw = 0;
    let prev = performance.now();
    const turn = (now) => {
      const max = 0.45 * Math.min(0.05, (now - prev) / 1000);
      prev = now;
      yaw += Math.max(-max, Math.min(max, window.__steer - yaw));
      window.streetQA.setYaw(yaw);
      requestAnimationFrame(turn);
    };
    requestAnimationFrame(turn);
  });
  const tWalk = Date.now();
  await page.keyboard.down('KeyW');
  while (Date.now() - tWalk < PATH_SECONDS * 1000) {
    await sleep(100);
    const s = await page.evaluate(() => {
      const q = window.streetQA();
      return {
        x: Number(q.x.toFixed(3)),
        y: Number(q.y.toFixed(3)),
        z: Number(q.z.toFixed(3)),
        yaw: Number(q.yaw.toFixed(3)),
        fps: Math.round(q.fps),
        loc: q.location,
        hero: q.chunks.heroLoaded,
        loaded: q.chunks.loaded,
        humanoids: q.humanoids,
      };
    });
    samples.push({ ms: Date.now() - tWalk, ...s });
    await page.evaluate((y) => (window.__steer = y), desiredYaw(s.x, s.z));
  }
  await page.keyboard.up('KeyW');
  await sleep(150);
  const endPng = `${RAW}/${label}_end.png`;
  await page.screenshot({ path: endPng });
  await context.close();
  const rawPath = await video.path();
  const guessSec = Math.max(0, (tWalk - tVideo) / 1000);
  const cal = calibrateTrim(rawPath, startPng, guessSec);
  encodeWebm(rawPath, outFile, cal.trimStartSec, PATH_SECONDS);
  const dur = Number(ffprobeDuration(outFile).toFixed(2));
  const fpsList = samples.map((s) => s.fps).filter((f) => f > 0);
  const maxHuman = Math.max(0, ...samples.map((s) => s.humanoids));
  return {
    label,
    file: outFile,
    night: wantNight,
    durationSec: dur,
    trim: cal,
    zStart: samples[0]?.z ?? null,
    zEnd: samples.at(-1)?.z ?? null,
    fpsMin: fpsList.length ? Math.min(...fpsList) : 0,
    fpsAvg: fpsList.length ? Math.round(fpsList.reduce((a, b) => a + b, 0) / fpsList.length) : 0,
    humanoidsMax: maxHuman,
    errors,
  };
}

async function captureVistaShot(browser, opts) {
  const { context, page, errors } = await bootPage(browser, VISTA_VIEW, null);
  if (opts.preset && (await page.evaluate(() => Boolean(window.streetQA.setVistaMode)))) {
    await page.evaluate((p) => window.streetQA.setVistaMode(p), opts.preset);
  }
  await page.evaluate(([x, z, yaw, pitch]) => {
    window.streetQA.teleport(x, z, yaw);
    if (window.streetQA.setPitch && pitch !== undefined) window.streetQA.setPitch(pitch);
  }, opts.pose);
  if (opts.waitChunks) {
    await page.waitForFunction(
      (ids) => ids.every((id) => window.streetQA().chunks.heroLoaded.includes(id)),
      opts.waitChunks,
      { timeout: 60000 }
    );
  }
  await sleep(opts.waitMs ?? 3000);
  await page.screenshot({ path: opts.file });
  const state = await page.evaluate(() => {
    const q = window.streetQA();
    return { x: q.x, y: q.y, z: q.z, yaw: q.yaw, pitch: q.pitch, loc: q.location, fps: q.fps, humanoids: q.humanoids };
  });
  await context.close();
  return { name: opts.name, file: opts.file, state, errors };
}

const info = { mode: MODE, startedAt: new Date().toISOString(), clips: [], shots: [] };
let browser = null;
let srv = null;
try {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(RAW, { recursive: true });
  srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
  await sleep(2500);
  browser = await chromium.launch({ headless: true, channel: 'chromium', args: ARGS });

  if (MODE === 'before') {
    const clip = await recordPath(browser, 'before_path_night', `${RAW}/before_path_night.webm`, true);
    info.clips.push(clip);
    const s1 = await captureVistaShot(browser, {
      name: 'before_exit',
      file: `${RAW}/before_exit.png`,
      pose: [0.55, -96, 0, 0],
      waitChunks: ['bridge'],
      waitMs: 1200,
    });
    const s2 = await captureVistaShot(browser, {
      name: 'before_bridge',
      file: `${RAW}/before_bridge.png`,
      pose: [0, -128, 0, 0],
      waitChunks: ['bridge', 'shrine'],
      waitMs: 2500,
    });
    info.shots.push(s1, s2);
    writeFileSync(`${RAW}/before-report.json`, JSON.stringify(info, null, 2));
    console.log('[before]', JSON.stringify(clip));
  } else {
    const dayClip = await recordPath(browser, 'clip_path_day', `${OUT}/clip_path_day.webm`, false);
    console.log('[clip day]', JSON.stringify(dayClip));
    const nightClip = await recordPath(browser, 'clip_path_night', `${OUT}/clip_path_night.webm`, true);
    console.log('[clip night]', JSON.stringify(nightClip));
    info.clips.push(dayClip, nightClip);
    if (process.argv.includes('--clips-only')) {
      writeFileSync(`${OUT}/f3-clips-report.json`, JSON.stringify(info, null, 2));
      throw new Error('clips-only');
    }

    const sunrise = await captureVistaShot(browser, {
      name: 'vista_sunrise',
      file: `${OUT}/vista_sunrise.png`,
      preset: 'sunrise',
      pose: [24.2, -254.0, -1.84, 0.0],
      waitChunks: ['bridge', 'shrine', 'castle'],
      waitMs: 3200,
    });
    const sunset = await captureVistaShot(browser, {
      name: 'vista_sunset',
      file: `${OUT}/vista_sunset.png`,
      preset: 'sunset',
      pose: [21.5, -247.8, 2.38, -0.02],
      waitChunks: ['bridge', 'shrine', 'castle'],
      waitMs: 3200,
    });
    const overview = await captureVistaShot(browser, {
      name: 'vista_overview',
      file: `${OUT}/vista_overview.png`,
      preset: 'sunset',
      pose: [17.0, -247.2, 2.94, -0.17],
      waitChunks: ['bridge', 'shrine', 'castle'],
      waitMs: 3200,
    });
    // 修复后对照截图：桥面两侧起伏混合地形 + 远处层次山海
    const afterBridge = await captureVistaShot(browser, {
      name: 'after_bridge',
      file: `${RAW}/after_bridge.png`,
      preset: 'sunset',
      pose: [0, -128, 0, 0],
      waitChunks: ['bridge', 'shrine'],
      waitMs: 2500,
    });
    info.shots.push(sunrise, sunset, overview, afterBridge);
    info.finishedAt = new Date().toISOString();
    writeFileSync(`${OUT}/f3-report.json`, JSON.stringify(info, null, 2));
    console.log('[after done]', info.shots.map((s) => `${s.name}(err=${s.errors.length})`).join(', '));
  }
} catch (e) {
  if (e.message !== 'clips-only') {
    console.error(e);
    process.exitCode = 1;
  }
} finally {
  if (srv) srv.kill('SIGTERM');
  if (browser) await browser.close().catch(() => {});
}
