// S4 冻结截图集：24 张（14 场景 + 10 资产特写），同时写出哈希清单。开评前生成一次，评审期间不换图。
// 用法：node scripts/review-shots.mjs [输出目录]
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { openStreet, sleep, withBrowser } from './lib/capture.mjs';

const OUT = process.argv[2] ?? 'docs/evidence/p6/shots';
const E = Math.PI / 2;
// [名称, x, z, yaw, pitch, 时段]
const SHOTS = [
  ['s01_street_gate', 0.55, 95, 0, 0, 'sunset'],
  ['s02_street_mid', -1.5, 55, 0.12, 0.05, 'sunset'],
  ['s03_street_night', 1.2, 20, -0.1, 0.06, 'night'],
  ['s04_street_day', 0, -40, 0, 0.04, 'day'],
  ['s05_bridge_foot', 0.4, -96, 0, 0.02, 'sunset'],
  ['s06_bridge_top', 0, -128, 0, 0, 'sunset'],
  ['s07_bridge_night', 0, -122, 0, 0.02, 'night'],
  ['s08_torii_low', 0, -157, 0, 0.14, 'sunset'],
  ['s09_steps_mid', -1.2, -178, -0.08, 0.1, 'night'],
  ['s10_shrine_yard', 2.8, -200, 0.3, 0.03, 'sunset'],
  ['s11_hillside', 5, -232, 0.1, 0.08, 'sunset'],
  ['s12_castle_yard', 0, -270, 0, 0.1, 'sunset'],
  ['s13_vista_overview', 17, -247.2, 2.94, -0.17, 'sunset'],
  ['s14_vista_sunrise', 24.2, -254, -1.84, 0, 'sunrise'],
  ['a01_bridge', 2.4, -103, 0.2, -0.2, 'sunset'],
  ['a02_torii', 1.8, -158, 0.3, 0.2, 'sunset'],
  ['a03_shrine_hall', 0, -202.5, 0, 0.1, 'night'],
  ['a04_castle_door', 0, -286, 0, 0.16, 'sunset'],
  ['a05_castle_tower', -5, -283, 0.35, 0.5, 'sunset'],
  ['a06_stone_lamp', 1.3, -167, -1.25, -0.05, 'night'],
  ['a07_akari', 1.5, 92, E, 0.2, 'sunset'],
  ['a08_sen', 1.5, 59.5, E, 0.2, 'sunset'],
  ['a09_ushio', -1.5, 91, -E, 0.2, 'sunset'],
  ['a10_courtyard_life', 1.5, -278, 0.75, -0.14, 'sunset'],
];

mkdirSync(OUT, { recursive: true });
const manifest = [];
await withBrowser(4362, async (browser, url) => {
  const { page, errors } = await openStreet(browser, url, { viewport: { width: 1440, height: 900 } });
  await sleep(5000);
  for (const [name, x, z, yaw, pitch, preset] of SHOTS) {
    await page.evaluate(
      ([px, pz, py, pp, mode]) => {
        window.streetQA.setVistaMode(mode);
        window.streetQA.teleport(px, pz, py);
        window.streetQA.setPitch(pp);
      },
      [x, z, yaw, pitch, preset]
    );
    await sleep(4500);
    const file = `${OUT}/${name}.png`;
    await page.screenshot({ path: file });
    manifest.push({ file: `${name}.png`, sha256: createHash('sha256').update(readFileSync(file)).digest('hex') });
  }
  if (errors.length) throw new Error(errors.join('\n'));
});
writeFileSync(`${OUT}/MANIFEST.json`, JSON.stringify(manifest, null, 2) + '\n');
console.log('shots', manifest.length);
