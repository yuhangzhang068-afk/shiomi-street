// F2 区域过渡实机录屏与 vista（headless Chromium，channel=chromium，真机 GPU）。
// 三段 20 秒第一人称漫步：街→桥、桥→鸟居、石阶→古堡；三张 vista：街、桥、古堡。
// 沿路每 ~100 ms 读一次 streetQA()，记录 z / 视角 / 大气通道 / 环境声层增益，用来验证无人为跳变。
// 用法：PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright node scripts/f2-transition.mjs
import { chromium } from '@playwright/test';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const PORT = 4347;
const OUT = 'docs/evidence/f2';
const RAW = '.cache/f2-video';
const CLIP_SECONDS = 20;
const VIEW = { width: 1280, height: 720 };
const ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'];
const CHANNELS = [
  'skyWarm',
  'skyDeep',
  'skyVeil',
  'fog',
  'fogWarm',
  'hemi',
  'sun',
  'sat',
  'exposure',
  'bloom',
  'wind',
  'rain',
];
const BOUNDARIES = [-100, -156, -212, -260];
const HUD_HIDE = 'header,.hud,#active-location,#prompt,#keys,#reticle,.vignette{visibility:hidden!important}';

// 起点取在过渡段/保持段前方：每段 20 s（步行 2.55 m/s ≈ 51 m）都能完整经历对应过渡。
const CLIPS = [
  {
    id: 'clip1_street_to_bridge',
    title: '街→桥',
    x: 0.55,
    z: -86,
    yaw: 0,
    wait: ['bridge'],
    prewarm: [],
  },
  {
    id: 'clip2_bridge_to_torii',
    title: '桥→鸟居',
    x: 0.55,
    z: -130,
    yaw: 0,
    wait: ['bridge', 'shrine'],
    prewarm: [],
  },
  {
    id: 'clip3_steps_to_castle',
    title: '石阶→古堡',
    x: 0.55,
    // 起点取在神社平台北端（社殿背后）：社殿占着平台中线且无碰撞，从 -205 起步镜头会贴窗穿墙；
    // 从 -211.9 起步才能在 20 s（≈49 m）内同时跨过 z=-212 与 z=-260 两个分界并抵达古堡情绪平台。
    z: -211.9,
    yaw: 0,
    wait: ['shrine'],
    // 先在城堡前触发 castle 分块加载（卸载余量 60 m，回到起点后仍保留），避免走到 -225 时才弹出。
    prewarm: [{ x: 0, z: -240, wait: ['castle'] }],
    followPath: true,
  },
];

const VISTAS = [
  { name: 'vista_street', x: 0.55, z: 95, yaw: 0, wait: null },
  { name: 'vista_bridge', x: 0, z: -128, yaw: 0, wait: 'bridge' },
  // 古堡正面：-274 距离太近会切掉塔顶，退到 -264 收进整座古堡与晚霞。
  { name: 'vista_castle', x: 0.55, z: -264, yaw: 0, wait: 'castle' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function hillsideCenterX(z) {
  const t = Math.max(0, Math.min(1, (-260 - z) / (-260 + 212)));
  return 6 * Math.sin(Math.PI * t);
}

function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/** 山坡路径中心线对 z 的导数（z ∈ [-260, -212] 外为 0）。 */
function hillsideSlope(z) {
  if (z <= -260 || z >= -212) return 0;
  const t = (260 + z) / 48;
  return (6 * Math.PI * Math.cos(Math.PI * t)) / 48;
}

// 山坡小径不能只按 W 直走（走廊在 z=-212 后收窄到 2.2 m，会把人挡住）；
// 也不再用 A/D 横移（掉速且镜头一直朝北显得像滑步）。
// 改为每 ~100 ms 用 QA 的 teleport(x, z, yaw) 只改视角（位置传当前值），让镜头沿路径切线平滑转向；
// 两端各 5 m 淡入淡出，避免 z=-212 / -260 处转角突变。等效于真人用鼠标转向沿路漫步。
function steerYaw(x, z) {
  const w = z > -212 ? 0 : z > -255 ? smoothstep((-212 - z) / 5) : smoothstep((z + 260) / 5);
  if (w === 0) return 0;
  return Math.atan(w * (hillsideSlope(z) + 0.35 * (x - hillsideCenterX(z))));
}

function ffprobeDuration(file) {
  return Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], {
      encoding: 'utf8',
    }).trim()
  );
}

// 录屏时间轴与墙钟有几百毫秒偏移：用 start.png 对原始录屏做小范围 SSIM 对齐，
// 取仍与起始机位一致的最后一个候选，再提前 0.1 s，保证成片从静止起始机位开始。
function calibrateTrim(rawPath, startPng, guessSec) {
  let best = null;
  const tmp = `${RAW}/_cal.png`;
  for (let i = 0; i <= 14; i++) {
    const t = Math.max(0, guessSec - 1.2 + i * 0.1);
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

function readState(page) {
  return page.evaluate(() => {
    const s = window.streetQA();
    return {
      t: Math.round(performance.now()),
      x: Number(s.x.toFixed(3)),
      y: Number(s.y.toFixed(3)),
      z: Number(s.z.toFixed(3)),
      yaw: Number(s.yaw.toFixed(3)),
      loc: s.location,
      air: s.atmosphere,
      wind: s.sound.wind,
      rainGain: s.sound.rainGain,
      levels: s.sound.levels,
      fps: Math.round(s.fps),
      humanoids: s.humanoids,
      hero: s.chunks.heroLoaded,
      fallback: s.chunks.fallback,
    };
  });
}

async function bootPage(browser, opts) {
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
  return { context, page, errors };
}

function analyzeSamples(samples) {
  const maxStep = Object.fromEntries(CHANNELS.map((k) => [k, 0]));
  const maxSlope = Object.fromEntries(CHANNELS.map((k) => [k, 0]));
  let maxYawStep = 0;
  let audioMismatch = 0;
  let humanoidsMax = 0;
  let fallbackSeen = 0;
  const locs = [];
  for (let i = 0; i < samples.length; i++) {
    const cur = samples[i];
    humanoidsMax = Math.max(humanoidsMax, cur.humanoids);
    if (cur.fallback.length) fallbackSeen += 1;
    if (!locs.includes(cur.loc)) locs.push(cur.loc);
    if (Math.abs(cur.wind - Math.round(cur.air.wind * 100) / 100) > 1e-9) audioMismatch += 1;
    if (Math.abs(cur.rainGain - Math.round(cur.air.rain * 100) / 100) > 1e-9) audioMismatch += 1;
    if (i === 0) continue;
    const prev = samples[i - 1];
    const dt = Math.max(1, cur.t - prev.t);
    const dz = Math.abs(cur.z - prev.z);
    maxYawStep = Math.max(maxYawStep, Math.abs(cur.yaw - prev.yaw) * (100 / dt));
    for (const k of CHANNELS) {
      const d = Math.abs(cur.air[k] - prev.air[k]);
      // 归一化到 100 ms 的步进（采样偶尔抖动时按时间比例缩放）与每米斜率。
      maxStep[k] = Math.max(maxStep[k], d * (100 / dt));
      if (dz > 0.05) maxSlope[k] = Math.max(maxSlope[k], d / dz);
    }
  }
  const boundary = [];
  for (const b of BOUNDARIES) {
    let hit = null;
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1];
      const c = samples[i];
      if (a.z >= b && c.z <= b) {
        const dz = Math.abs(c.z - a.z);
        const step = {};
        const slope = {};
        for (const k of CHANNELS) {
          const d = Math.abs(c.air[k] - a.air[k]);
          step[k] = Number((d * (100 / Math.max(1, c.t - a.t))).toFixed(4));
          slope[k] = Number((dz > 0.05 ? d / dz : 0).toFixed(4));
        }
        hit = { boundary: b, fromZ: a.z, toZ: c.z, fromLoc: a.loc, toLoc: c.loc, step, slope };
      }
    }
    if (hit) boundary.push(hit);
  }
  const fpsList = samples.map((s) => s.fps).filter((f) => f > 0);
  return {
    samples: samples.length,
    zStart: samples[0].z,
    zEnd: samples[samples.length - 1].z,
    locations: locs,
    humanoidsMax,
    fallbackSeen,
    audioMismatch,
    fpsMin: Math.min(...fpsList),
    fpsAvg: Math.round(fpsList.reduce((a, b) => a + b, 0) / Math.max(1, fpsList.length)),
    maxStep100ms: Object.fromEntries(CHANNELS.map((k) => [k, Number(maxStep[k].toFixed(4))])),
    maxSlopePerM: Object.fromEntries(CHANNELS.map((k) => [k, Number(maxSlope[k].toFixed(4))])),
    maxYawStep100ms: Number(maxYawStep.toFixed(4)),
    boundary,
  };
}

// 检测单帧黑屏/跳变：Playwright 录屏偶尔会抖出一帧黑帧（原始录屏里可见），
// 成片里用 ffmpeg 场景分数 > 0.25 的帧判定；有则自动重录。
function detectGlitches(file) {
  const r = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostats',
      '-i',
      file,
      '-vf',
      'select=gt(scene\\,0.25),metadata=print:file=-',
      '-an',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' }
  );
  const out = [];
  let t = null;
  for (const line of (r.stdout || '').split('\n')) {
    const tm = /pts_time:([0-9.]+)/.exec(line);
    if (tm) t = Number(tm[1]);
    const sm = /scene_score=([0-9.]+)/.exec(line);
    if (sm && t !== null) out.push({ t: Number(t.toFixed(2)), score: Number(Number(sm[1]).toFixed(3)) });
  }
  return out;
}

async function recordClip(browser, clip) {
  let res = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    res = await recordClipOnce(browser, clip);
    res.glitches = detectGlitches(res.file);
    res.attempt = attempt;
    res.pass = res.pass && res.glitches.length === 0;
    if (res.glitches.length === 0) break;
    console.log(`[retry] ${clip.id} 第 ${attempt} 次录到 ${res.glitches.length} 帧跳变，重录`);
  }
  return res;
}

async function recordClipOnce(browser, clip) {
  const videoDir = RAW;
  const context = await browser.newContext({
    viewport: VIEW,
    recordVideo: { dir: videoDir, size: VIEW },
  });
  // Playwright 在 page 创建时开始录；留 0.15 s 余量让成片从静止的起始机位开始。
  const tVideo = Date.now();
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
  for (const p of clip.prewarm) {
    await page.evaluate(([x, z]) => window.streetQA.teleport(x, z, 0), [p.x, p.z]);
    await page.waitForFunction(
      (ids) => {
        const h = window.streetQA().chunks.heroLoaded;
        return ids.every((id) => h.includes(id));
      },
      p.wait,
      { timeout: 60000 }
    );
    await sleep(400);
  }
  await page.evaluate((c) => window.streetQA.teleport(c.x, c.z, c.yaw), clip);
  await page.waitForFunction(
    (ids) => {
      const h = window.streetQA().chunks.heroLoaded;
      return ids.every((id) => h.includes(id));
    },
    clip.wait,
    { timeout: 60000 }
  );
  await sleep(2500);
  await page.screenshot({ path: `${RAW}/${clip.id}_start.png` });
  const video = page.video();
  const samples = [];
  const tWalk = Date.now();
  samples.push({ ms: 0, ...(await readState(page)) });
  await page.keyboard.down('KeyW');
  while (Date.now() - tWalk < CLIP_SECONDS * 1000) {
    await sleep(100);
    const s = await readState(page);
    samples.push({ ms: Date.now() - tWalk, ...s });
    if (clip.followPath) {
      const yaw = steerYaw(s.x, s.z);
      await page.evaluate(([x, z, y]) => window.streetQA.teleport(x, z, y), [s.x, s.z, yaw]);
    }
  }
  const durationMs = Date.now() - tWalk;
  await page.keyboard.up('KeyW');
  await sleep(150);
  samples.push({ ms: durationMs, ...(await readState(page)) });
  await page.screenshot({ path: `${RAW}/${clip.id}_end.png` });
  await context.close();
  const rawPath = await video.path();
  const outFile = `${OUT}/${clip.id}.webm`;
  const guessSec = Math.max(0, (tWalk - tVideo) / 1000);
  const cal = calibrateTrim(rawPath, `${RAW}/${clip.id}_start.png`, guessSec);
  const offsetSec = cal.trimStartSec;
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
      String(CLIP_SECONDS),
      '-c:v',
      'libvpx-vp9',
      '-b:v',
      '0',
      '-crf',
      '37',
      '-row-mt',
      '1',
      '-cpu-used',
      '4',
      '-an',
      outFile,
    ],
    { stdio: 'inherit' }
  );
  const videoSec = Number(ffprobeDuration(outFile).toFixed(2));
  const analysis = analyzeSamples(samples);
  const maxSlope = Math.max(...Object.values(analysis.maxSlopePerM));
  const maxStep = Math.max(...Object.values(analysis.maxStep100ms));
  const pass =
    analysis.zEnd < analysis.zStart - 40 &&
    maxSlope < 0.12 &&
    maxStep < 0.045 &&
    analysis.maxYawStep100ms < 0.08 &&
    analysis.audioMismatch === 0 &&
    analysis.humanoidsMax === 0 &&
    errors.length === 0 &&
    videoSec >= CLIP_SECONDS - 0.2 &&
    videoSec <= CLIP_SECONDS + 0.4;
  return {
    id: clip.id,
    title: clip.title,
    file: outFile,
    start: { x: clip.x, z: clip.z, yaw: clip.yaw },
    walkMs: durationMs,
    videoSec,
    trimOffsetSec: Number(offsetSec.toFixed(2)),
    trimCalibration: cal,
    pass,
    maxSlope: Number(maxSlope.toFixed(4)),
    maxStep100ms: Number(maxStep.toFixed(4)),
    analysis,
    errors,
  };
}

async function captureVista(browser, v) {
  const { context, page, errors } = await bootPage(browser, { viewport: { width: 1440, height: 900 } });
  await page.evaluate((p) => window.streetQA.teleport(p.x, p.z, p.yaw), v);
  if (v.wait) {
    await page.waitForFunction((id) => window.streetQA().chunks.heroLoaded.includes(id), v.wait, {
      timeout: 60000,
    });
  }
  await sleep(2500);
  const file = `${OUT}/${v.name}.png`;
  await page.screenshot({ path: file });
  const state = await readState(page);
  await context.close();
  return { name: v.name, file, pose: { x: v.x, z: v.z, yaw: v.yaw }, state, errors };
}

const info = { startedAt: new Date().toISOString(), clips: [], vistas: [], pass: false };
let browser = null;
let srv = null;
try {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(RAW, { recursive: true });
  srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
  await sleep(2500);
  browser = await chromium.launch({ headless: true, channel: 'chromium', args: ARGS });
  for (const clip of CLIPS) {
    const res = await recordClip(browser, clip);
    info.clips.push(res);
    console.log(
      `[clip] ${res.id}: pass=${res.pass} z ${res.analysis.zStart}→${res.analysis.zEnd} ` +
        `video=${res.videoSec}s maxSlope=${res.maxSlope} maxStep100ms=${res.maxStep100ms} ` +
        `audioMismatch=${res.analysis.audioMismatch} fallback=${res.analysis.fallbackSeen} ` +
        `humanoids=${res.analysis.humanoidsMax} glitches=${res.glitches.length} errors=${res.errors.length}`
    );
    if (res.errors.length) console.log(res.errors.slice(0, 5).join('\n'));
  }
  for (const v of VISTAS) {
    const res = await captureVista(browser, v);
    info.vistas.push(res);
    console.log(`[vista] ${res.name}: z=${res.state.z} loc=${res.state.loc} errors=${res.errors.length}`);
  }
  info.pass =
    info.clips.every((c) => c.pass) &&
    info.vistas.every((v) => v.errors.length === 0 && v.state.humanoids === 0 && v.state.fallback.length === 0);
  info.finishedAt = new Date().toISOString();
} catch (e) {
  info.error = String(e && e.stack ? e.stack : e);
  process.exitCode = 1;
} finally {
  if (srv) srv.kill('SIGTERM');
  if (browser) await browser.close().catch(() => {});
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/f2-report.json`, JSON.stringify(info, null, 2));
  console.log(`pass=${info.pass}${info.error ? ` error=${info.error}` : ''}`);
}
