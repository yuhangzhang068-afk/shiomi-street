import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

type QaState = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  playing: boolean;
  night: boolean;
  nightBlend: number;
  shops: number;
  draws: number;
  triangles: number;
  location: string;
  visited: string[];
};

type QaWindow = Window & {
  streetQA?: (() => QaState) & { teleport: (x: number, z: number, yaw?: number) => void };
};

async function openGame(page: Page, query = '?qa'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/' + query);
  await page.waitForFunction(() => Boolean((window as unknown as QaWindow).streetQA), null, { timeout: 30_000 });
  await expect(page.locator('#loading')).toBeHidden();
  return errors;
}

function readQa(page: Page): Promise<QaState> {
  return page.evaluate(() => (window as unknown as QaWindow).streetQA!());
}

async function startWalk(page: Page): Promise<void> {
  await page.locator('#start').click();
  await expect.poll(async () => (await readQa(page)).playing).toBe(true);
}

test('加载：页面、画布与 QA 状态可用，22 家店入场景', async ({ page }) => {
  const errors = await openGame(page);
  await expect(page).toHaveTitle(/汐见街/);
  await expect(page.locator('#game canvas')).toBeVisible();
  await expect(page.locator('#intro')).toBeVisible();
  const state = await readQa(page);
  expect(state.shops).toBe(22);
  expect(state.location).toBe('南街入口');
  expect(state.x).toBeCloseTo(0.55, 3);
  expect(state.z).toBeCloseTo(99, 3);
  await expect.poll(async () => (await readQa(page)).draws, { timeout: 10_000 }).toBeGreaterThan(0);
  const after = await readQa(page);
  expect(after.draws).toBeGreaterThan(0);
  expect(after.triangles).toBeGreaterThan(1000);
  expect(errors).toEqual([]);
});

test('移动：W 前进、Shift 奔跑、S 后退，位置随输入改变', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(0.55, 99, 0));
  const before = await readQa(page);
  await page.keyboard.down('KeyW');
  await expect.poll(async () => before.z - (await readQa(page)).z, { timeout: 15_000 }).toBeGreaterThan(0.8);
  await page.keyboard.up('KeyW');
  const walked = await readQa(page);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await expect.poll(async () => walked.z - (await readQa(page)).z, { timeout: 15_000 }).toBeGreaterThan(1.2);
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  const ran = await readQa(page);
  await page.keyboard.down('KeyS');
  await expect.poll(async () => (await readQa(page)).z - ran.z, { timeout: 15_000 }).toBeGreaterThan(0.3);
  await page.keyboard.up('KeyS');
  const end = await readQa(page);
  expect(end.x).toBeCloseTo(before.x, 2);
});

test('入店：走到灯里咖啡门口并步入，位置名称更新', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  // QA 接口只用于把玩家放到店门口；进门本身用真实按键完成。
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(-9.6, 95.68, 0));
  await expect.poll(async () => (await readQa(page)).location).toBe('灯里咖啡');
  await page.keyboard.down('KeyA');
  await expect.poll(async () => (await readQa(page)).x, { timeout: 15_000 }).toBeLessThan(-10.6);
  await page.keyboard.up('KeyA');
  const inside = await readQa(page);
  expect(inside.location).toBe('灯里咖啡');
  expect(inside.visited).toContain('灯里咖啡');
  await expect(page.locator('#location-name')).toHaveText('灯里咖啡');
});

test('昼夜：N 切换昼夜并平滑过渡，顶栏时钟同步', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  const initial = await readQa(page);
  expect(initial.night).toBe(true);
  await expect(page.locator('#hour')).toHaveText('18:40');
  await page.keyboard.press('KeyN');
  await expect.poll(async () => (await readQa(page)).night).toBe(false);
  await expect(page.locator('#hour')).toHaveText('10:20');
  await expect.poll(async () => (await readQa(page)).nightBlend, { timeout: 10_000 }).toBeLessThan(0.5);
  await page.keyboard.press('KeyN');
  await expect.poll(async () => (await readQa(page)).night).toBe(true);
  await expect.poll(async () => (await readQa(page)).nightBlend, { timeout: 10_000 }).toBeGreaterThan(0.5);
});

test('暂停：Esc 暂停并显示继续界面，再次开始恢复漫步', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await readQa(page)).playing).toBe(false);
  await expect(page.locator('#intro')).toBeVisible();
  await expect(page.locator('#intro h1')).toHaveText('漫步小憩');
  await expect(page.locator('#start')).toContainText('继续漫步');
  await page.locator('#start').click();
  await expect.poll(async () => (await readQa(page)).playing).toBe(true);
  await expect(page.locator('#intro')).toHaveClass(/intro/);
});

test('地图：M 打开街区导览列出 22 家店，Esc 关闭', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  await page.keyboard.press('KeyM');
  await expect(page.locator('#sheet')).toBeVisible();
  await expect(page.locator('#sheet-title')).toHaveText('街区导览');
  await expect(page.locator('#sheet-body .directory > div')).toHaveCount(22);
  await expect(page.locator('#sheet-body')).toContainText('灯里咖啡');
  await expect(page.locator('#sheet-body')).toContainText('月灯酒场');
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
  await page.locator('#map-btn').click();
  await expect(page.locator('#sheet')).toBeVisible();
  await page.locator('#close').click();
  await expect(page.locator('#sheet')).toBeHidden();
});

test('存档恢复：暂停时写入本地存储，刷新后恢复位置、昼夜与到访记录', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  const startZ = (await readQa(page)).z;
  await page.keyboard.down('KeyW');
  await expect.poll(async () => startZ - (await readQa(page)).z, { timeout: 15_000 }).toBeGreaterThan(0.6);
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyN');
  await expect.poll(async () => (await readQa(page)).night).toBe(false);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await readQa(page)).playing).toBe(false);
  const saved = await readQa(page);
  expect(saved.z).toBeLessThan(98.5);
  const stored = await page.evaluate(() => localStorage.getItem('shiomi-street.save'));
  expect(stored).toBeTruthy();
  const parsed = JSON.parse(stored!) as { version: number; z: number; night: boolean };
  expect(parsed.version).toBe(1);
  expect(parsed.night).toBe(false);

  await page.reload();
  await page.waitForFunction(() => Boolean((window as unknown as QaWindow).streetQA), null, { timeout: 30_000 });
  await expect(page.locator('#loading')).toBeHidden();
  const restored = await readQa(page);
  expect(restored.z).toBeCloseTo(saved.z, 2);
  expect(restored.night).toBe(false);
  await expect.poll(async () => (await readQa(page)).nightBlend).toBeLessThan(0.1);
  await expect(page.locator('#hour')).toHaveText('10:20');
});

test('无 QA 参数的正常地址不暴露调试接口', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.getElementById('loading')?.hidden === true, null, { timeout: 30_000 });
  const exposed = await page.evaluate(() => 'streetQA' in window);
  expect(exposed).toBe(false);
});
