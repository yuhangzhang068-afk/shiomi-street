// 取证脚本公用部分：起 vite preview、打开带 ?qa 的页面、隐藏界面、沿固定路线逐帧移动相机。
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const HUD_HIDE = 'header,.hud,#active-location,#prompt,#keys,#reticle,.vignette,#vista-ui{visibility:hidden!important}';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function withBrowser(port, run) {
  const server = spawn('npm', ['run', 'preview', '--', '--port', String(port), '--strictPort'], { stdio: 'ignore' });
  let browser = null;
  try {
    await sleep(2500);
    browser = await chromium.launch({
      channel: 'chromium',
      args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
    });
    return await run(browser, `http://127.0.0.1:${port}/?qa`);
  } finally {
    await browser?.close().catch(() => {});
    server.kill('SIGTERM');
  }
}

/** 打开页面并开始漫步；context 选项原样传给 Playwright。 */
export async function openStreet(browser, url, options) {
  const openedAt = Date.now();
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120_000 });
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60_000 });
  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15_000 });
  await page.addStyleTag({ content: HUD_HIDE });
  return { context, page, errors, openedAt };
}

/**
 * 在页面里按关键帧逐帧移动相机。keys = [{ t, x, z, yaw, pitch }]（t 为秒，单调递增）。
 * 返回每帧间隔（毫秒）。
 */
export function fly(page, keys) {
  return page.evaluate(
    (frames) =>
      new Promise((done) => {
        const gaps = [];
        let start = 0;
        let prev = 0;
        const ease = (u) => u * u * (3 - 2 * u);
        const step = (now) => {
          if (!start) start = prev = now;
          else gaps.push(now - prev);
          prev = now;
          const t = (now - start) / 1000;
          let i = 0;
          while (i < frames.length - 2 && t > frames[i + 1].t) i++;
          const a = frames[i];
          const b = frames[i + 1];
          const u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
          const s = a.linear ? u : ease(u);
          const mix = (k) => a[k] + (b[k] - a[k]) * s;
          window.streetQA.setPitch(mix('pitch'));
          window.streetQA.teleport(mix('x'), mix('z'), mix('yaw'));
          if (t < frames[frames.length - 1].t) requestAnimationFrame(step);
          else done(gaps);
        };
        requestAnimationFrame(step);
      }),
    keys
  );
}

/** 全路径中心线（南街 → 桥 → 石阶 → 绕社殿 → 山坡 → 古堡庭院），按 speed 米每秒匀速。 */
export function fullRoute(speed) {
  const hill = (z) => 6 * Math.sin(Math.PI * Math.max(0, Math.min(1, (-260 - z) / -48)));
  const points = [
    [0.55, 99],
    [0.55, -100],
    [0, -128],
    [0, -196],
    [3.55, -204],
    [3.55, -212],
  ];
  for (let z = -218; z >= -260; z -= 6) points.push([hill(z), z]);
  points.push([0, -284]);
  let t = 0;
  let yaw = 0;
  return points.map(([x, z], i) => {
    const next = points[i + 1] ?? points[i];
    if (next !== points[i]) yaw = Math.atan2(x - next[0], z - next[1]);
    const key = { t, x, z, yaw, pitch: 0, linear: true };
    t += Math.hypot(next[0] - x, next[1] - z) / speed;
    return key;
  });
}
