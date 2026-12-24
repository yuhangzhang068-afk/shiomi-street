// S3 性能采样：桌面 1440×900 与手机视口 390×844 各走一遍全路径，记录逐帧间隔。
// 仅代表本机（Metal）；手机视口模拟不等于实体手机。用法：node scripts/perf-sample.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { cpus, loadavg } from 'node:os';
import { fly, fullRoute, openStreet, sleep, withBrowser } from './lib/capture.mjs';

const PROFILES = {
  desktop: { min: 60, options: { viewport: { width: 1440, height: 900 } } },
  phone: {
    min: 30,
    options: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  },
};

const report = { chip: cpus()[0]?.model, loadAverage: loadavg().map((v) => Number(v.toFixed(1))), profiles: {} };
await withBrowser(4361, async (browser, url) => {
  for (const [name, { min, options }] of Object.entries(PROFILES)) {
    const { context, page, errors } = await openStreet(browser, url, options);
    await sleep(4000);
    const gaps = (await fly(page, fullRoute(6))).sort((a, b) => a - b);
    const at = (q) => gaps[Math.floor(q * (gaps.length - 1))];
    const fps = (ms) => Number((1000 / ms).toFixed(1));
    report.profiles[name] = {
      frames: gaps.length,
      medianFps: fps(at(0.5)),
      p95FrameMs: Number(at(0.95).toFixed(1)),
      p99FrameMs: Number(at(0.99).toFixed(1)),
      targetFps: min,
      // 垂直同步下 60 fps 的帧间隔在 16.7 ms 上下抖动，判定留 0.5 fps 余量。
      pass: fps(at(0.5)) >= min - 0.5,
      errors,
    };
    await context.close();
  }
});
mkdirSync('docs/evidence/p6', { recursive: true });
writeFileSync('docs/evidence/p6/perf.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (!Object.values(report.profiles).every((p) => p.pass)) process.exitCode = 1;
