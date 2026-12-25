// 全路径逐帧读回画布，数黑帧。录屏会丢帧或混入合成器伪影，这里直接检查游戏实际画出的每一帧。
// 用法：npm run build && node scripts/black-frames.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { fly, fullRoute, openStreet, sleep, withBrowser } from './lib/capture.mjs';

const report = await withBrowser(4364, async (browser, url) => {
  const out = {};
  for (const [name, night] of [
    ['day', false],
    ['night', true],
  ]) {
    const { context, page, errors } = await openStreet(browser, url, { viewport: { width: 1280, height: 720 } });
    await page.evaluate((n) => {
      if (window.streetQA().night !== n) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyN' }));
    }, night);
    await sleep(6000);
    await page.evaluate(() => {
      const source = document.querySelector('canvas');
      const probe = document.createElement('canvas');
      probe.width = 64;
      probe.height = 36;
      const ctx = probe.getContext('2d', { willReadFrequently: true });
      const stats = { frames: 0, black: [], sizes: [], minPeak: 255 };
      window.__black = stats;
      const read = () => {
        ctx.drawImage(source, 0, 0, 64, 36);
        const data = ctx.getImageData(0, 0, 64, 36).data;
        let peak = 0;
        for (let i = 0; i < data.length; i += 4) peak = Math.max(peak, data[i], data[i + 1], data[i + 2]);
        stats.frames++;
        stats.minPeak = Math.min(stats.minPeak, peak);
        const q = window.streetQA();
        if (peak < 16) stats.black.push({ frame: stats.frames, x: q.x, z: q.z, peak });
        const size = `${source.width}x${source.height}`;
        if (stats.sizes.at(-1) !== size) stats.sizes.push(size);
        requestAnimationFrame(read);
      };
      requestAnimationFrame(read);
    });
    await fly(page, fullRoute(4));
    out[name] = { ...(await page.evaluate(() => window.__black)), errors };
    await context.close();
  }
  return out;
});
mkdirSync('docs/evidence/p6', { recursive: true });
writeFileSync('docs/evidence/p6/black-frames.json', `${JSON.stringify(report, null, 2)}\n`);
let bad = 0;
for (const [name, r] of Object.entries(report)) {
  bad += r.black.length + r.errors.length;
  console.log(`${name}: frames=${r.frames} black=${r.black.length} minPeak=${r.minPeak} sizes=${r.sizes.join(',')}`);
}
process.exit(bad ? 1 : 0);
