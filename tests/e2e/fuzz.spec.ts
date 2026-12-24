// S2 路径模糊测试：取运行时真实碰撞盒，用游戏自己的移动与碰撞代码跑带种子的随机路线。
import { expect, test } from '@playwright/test';
import { canPass } from '../../src/core/collision';
import { isOnVistaDeck, pathCorridor, STREET_NORTH } from '../../src/core/chunks';
import { floorHeight, stepMovement } from '../../src/core/movement';
import { createRng } from '../../src/core/rng';
import type { Rect } from '../../src/core/types';

const ROUTES = 16;
const DT = 1 / 20;
const NORTH_END = -286;

/** docs/design/WORLD_PATH.md §2 的地面高度公式（独立于 src 的实现）。 */
function documentedHeight(z: number): number {
  if (z >= -100) return 0;
  if (z >= -156) return 2.4 * Math.sin((Math.PI * (z + 100)) / -56);
  if (z >= -160) return 0;
  if (z >= -196) return (6.4 * (-160 - z)) / 36;
  if (z >= -198) return 6.4 + 0.1 * (-196 - z);
  if (z >= -212) return 6.6;
  if (z >= -260) {
    const t = (-z - 212) / 48;
    return 6.6 + 8.4 * t * t * (3 - 2 * t);
  }
  return 15;
}

/** 能否从 (x,z) 向八个方向之一走开。 */
function canLeave(x: number, z: number, colliders: readonly Rect[]): boolean {
  for (let k = 0; k < 8; k++) {
    const r = stepMovement({ x, z, yaw: (k * Math.PI) / 4 }, { forward: 1, right: 0, run: false }, DT, colliders);
    if (r.moved) return true;
  }
  return false;
}

test(`随机路线 ${ROUTES} 条：无穿模、无卡死、脚底高度符合公式、无人形`, async ({ page }) => {
  test.setTimeout(900_000);
  await page.goto('/?qa');
  await page.waitForFunction(() => 'streetQA' in window, null, { timeout: 120_000 });
  await expect(page.locator('#loading')).toBeHidden();
  const colliders = (await page.evaluate(() =>
    (window as unknown as { streetQA: { colliders(): number[][] } }).streetQA.colliders()
  )) as unknown as Rect[];
  expect(colliders.length).toBeGreaterThan(100);

  let northmost = 99;
  for (let seed = 1; seed <= ROUTES; seed++) {
    const { rand } = createRng(seed);
    // 单数种子：沿路径向北带噪声地走到古堡；双数种子：纯随机漫游（街道与室内）。
    const toCastle = seed % 2 === 1;
    let x = 0.55;
    let z = toCastle ? 99 : -90 + rand() * 180;
    if (!canPass(x, z, colliders)) z = 99;
    let yaw = rand() * Math.PI * 2;
    let hold = 0;
    let run = false;
    for (let step = 0; step < 12_000; step++) {
      if (hold-- <= 0) {
        hold = 6 + Math.floor(rand() * 40);
        run = rand() < 0.4;
        if (toCastle) {
          const ahead = pathCorridor(Math.min(z - 4, STREET_NORTH - 0.1));
          const targetX = z > STREET_NORTH + 4 ? 0 : (ahead?.centerX ?? 0);
          // 社殿挡中线：神社平台段从东侧绕行。
          const tx = z < -201 && z > -213 ? 3.6 : targetX;
          yaw = Math.atan2(x - tx, 4) + (rand() - 0.5) * 1.6;
        } else yaw += (rand() - 0.5) * 3;
      }
      const next = stepMovement({ x, z, yaw }, { forward: 1, right: 0, run }, DT, colliders);
      x = next.x;
      z = next.z;
      // 循环内只在违例时抛错：每步都走 expect 会拖慢几十万步。
      if (!canPass(x, z, colliders)) throw new Error(`seed ${seed} step ${step} 穿模于 ${x},${z}`);
      // 观景台缓坡与平台另有抬升（WORLD_PATH 之后新增），单独排除。
      if (z < STREET_NORTH && !isOnVistaDeck(x, z)) {
        if (Math.abs(floorHeight(x, z) - documentedHeight(z)) > 1e-6) throw new Error(`seed ${seed} z=${z} 高度不符`);
      }
      if (step % 200 === 0 && !canLeave(x, z, colliders)) throw new Error(`seed ${seed} 卡死于 ${x},${z}`);
      northmost = Math.min(northmost, z);
      if (toCastle && z < NORTH_END) break;
    }
    expect(canLeave(x, z, colliders), `seed ${seed} 终点卡死于 ${x},${z}`).toBe(true);
    if (toCastle) expect(z, `seed ${seed} 未走到古堡`).toBeLessThan(NORTH_END);
  }
  // 人形扫描：南街、桥、神社、古堡四处各触发分段加载后扫一遍场景图。
  for (const z of [99, -128, -200, -275]) {
    const humanoids = await page.evaluate((at) => {
      const qa = (
        window as unknown as { streetQA: (() => { humanoids: number }) & { teleport(a: number, b: number): void } }
      ).streetQA;
      qa.teleport(0, at);
      return qa().humanoids;
    }, z);
    expect(humanoids, `z=${z}`).toBe(0);
  }
  expect(northmost).toBeLessThan(NORTH_END);
});
