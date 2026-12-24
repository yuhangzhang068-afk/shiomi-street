// S6 预告片：headless 自动录制约 75 秒的固定镜头漫步（可重复）。用法：node scripts/trailer.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fly, openStreet, sleep, withBrowser } from './lib/capture.mjs';

const SIZE = { width: 1280, height: 720 };
const RAW = '.cache/trailer';
const OUT = 'docs/evidence/p6/trailer.webm';
const E = Math.PI / 2;
// 每段：[时段, 起点, 终点, 秒]；位姿为 [x, z, yaw, pitch]
const SEGMENTS = [
  ['sunset', [0.55, 97, 0, 0.02], [0.55, 70, 0, 0.06], 11],
  ['sunset', [1, 93, E, 0.12], [1.6, 62, E, 0.2], 10],
  ['night', [0.4, -96, 0, 0], [0, -130, 0, 0.04], 12],
  ['sunset', [0, -152, 0, 0.16], [0, -188, 0, 0.1], 13],
  ['night', [3.55, -202, 0, 0.08], [3.55, -214, 0.2, 0.1], 7],
  ['sunset', [0, -266, 0, 0.04], [0, -282, 0, 0.3], 11],
  ['sunset', [17, -247.4, 2.5, -0.1], [17, -247.4, 3.2, -0.14], 11],
];

mkdirSync(RAW, { recursive: true });
mkdirSync('docs/evidence/p6', { recursive: true });
const pose = (t, [x, z, yaw, pitch]) => ({ t, x, z, yaw, pitch });
let video;
let lead = 0;
let total = 0;
await withBrowser(4363, async (browser, url) => {
  const run = await openStreet(browser, url, { viewport: SIZE, recordVideo: { dir: RAW, size: SIZE } });
  await sleep(6000);
  video = run.page.video();
  lead = (Date.now() - run.openedAt) / 1000;
  const begun = Date.now();
  for (const [preset, from, to, seconds] of SEGMENTS) {
    await run.page.evaluate((mode) => window.streetQA.setVistaMode(mode), preset);
    // 硬切到本段起点后停 1.2 秒，让分段淡入与昼夜过渡完成。
    await fly(run.page, [pose(0, from), pose(1.2, from)]);
    await fly(run.page, [pose(0, from), pose(seconds, to)]);
  }
  total = (Date.now() - begun) / 1000;
  await run.context.close();
  if (run.errors.length) throw new Error(run.errors.join('\n'));
});
const raw = await video.path();
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-i',
  raw,
  '-ss',
  lead.toFixed(2),
  '-t',
  total.toFixed(2),
  '-c:v',
  'libvpx-vp9',
  '-b:v',
  '0',
  '-crf',
  '36',
  '-row-mt',
  '1',
  '-cpu-used',
  '4',
  '-an',
  OUT,
]);
console.log('trailer seconds', total.toFixed(1), OUT);
