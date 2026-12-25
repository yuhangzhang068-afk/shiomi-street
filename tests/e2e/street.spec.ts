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
  weather: string;
  rainBlend: number;
  collected: string[];
  achievements: string[];
  quests: { quests: Record<string, { status: string }> };
  lang: string;
  prompt: string;
  sheet: string | null;
  perfVisible: boolean;
  bootMs: number;
  qualityTier: string;
  shop: string | null;
  shopOpen: boolean;
  scene: string;
  humanoids: number;
  chunks: {
    loaded: string[];
    fallback: string[];
    heroLoaded: string[];
    toonMeshes: number;
    heroLamps: boolean;
    heroShops: string[];
  };
  journal: { entries: { id: string; kind: string; zh: string }[]; familiarity: Record<string, number> };
  settings: {
    muted: boolean;
    subtitles: boolean;
    highContrast: boolean;
    lang: string;
    bindings: Record<string, string>;
  };
};

type QaWindow = Window & {
  streetQA?: (() => QaState) & { teleport: (x: number, z: number, yaw?: number) => void };
};

async function openGame(page: Page, query = '?qa'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/' + query);
  await page.waitForFunction(() => Boolean((window as unknown as QaWindow).streetQA), null, { timeout: 120_000 });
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
  await expect.poll(async () => (await readQa(page)).draws, { timeout: 30_000 }).toBeGreaterThan(0);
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
  await expect.poll(async () => before.z - (await readQa(page)).z, { timeout: 45_000 }).toBeGreaterThan(0.8);
  await page.keyboard.up('KeyW');
  const walked = await readQa(page);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await expect.poll(async () => walked.z - (await readQa(page)).z, { timeout: 45_000 }).toBeGreaterThan(1.2);
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  const ran = await readQa(page);
  await page.keyboard.down('KeyS');
  await expect.poll(async () => (await readQa(page)).z - ran.z, { timeout: 45_000 }).toBeGreaterThan(0.3);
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
  // 三间英雄门面接手占位门面（内装与碰撞保留），进门路径不变。
  await expect
    .poll(async () => (await readQa(page)).chunks.heroShops, { timeout: 60_000 })
    .toEqual(['shop_akari', 'shop_sen', 'shop_ushio']);
  await page.keyboard.down('KeyA');
  await expect.poll(async () => (await readQa(page)).x, { timeout: 45_000 }).toBeLessThan(-10.6);
  await page.keyboard.up('KeyA');
  const inside = await readQa(page);
  expect(inside.location).toBe('灯里咖啡');
  expect(inside.visited).toContain('灯里咖啡');
  await expect(page.locator('#location-name')).toHaveText('灯里咖啡');
});

test('昼夜：N 切换昼夜并平滑过渡，顶栏时钟同步', async ({ page }) => {
  test.skip(!!process.env.CI, '3D 场景需要显卡，在本机运行');
  await openGame(page);
  await startWalk(page);
  const initial = await readQa(page);
  expect(initial.night).toBe(true);
  await expect(page.locator('#hour')).toHaveText('18:40');
  await page.keyboard.press('KeyN');
  await expect.poll(async () => (await readQa(page)).night).toBe(false);
  await expect(page.locator('#hour')).toHaveText('10:20');
  await expect.poll(async () => (await readQa(page)).nightBlend, { timeout: 30_000 }).toBeLessThan(0.5);
  await page.keyboard.press('KeyN');
  await expect.poll(async () => (await readQa(page)).night).toBe(true);
  await expect.poll(async () => (await readQa(page)).nightBlend, { timeout: 30_000 }).toBeGreaterThan(0.5);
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
  await expect(page.locator('#sheet-body .directory em')).toHaveCount(11);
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
  await expect.poll(async () => startZ - (await readQa(page)).z, { timeout: 45_000 }).toBeGreaterThan(0.6);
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
  expect(parsed.version).toBe(2);
  expect(parsed.night).toBe(false);

  await page.reload();
  await page.waitForFunction(() => Boolean((window as unknown as QaWindow).streetQA), null, { timeout: 120_000 });
  await expect(page.locator('#loading')).toBeHidden();
  const restored = await readQa(page);
  expect(restored.z).toBeCloseTo(saved.z, 2);
  expect(restored.night).toBe(false);
  await expect.poll(async () => (await readQa(page)).nightBlend).toBeLessThan(0.1);
  await expect(page.locator('#hour')).toHaveText('10:20');
});

test('无 QA 参数的正常地址不暴露调试接口', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.getElementById('loading')?.hidden === true, null, { timeout: 120_000 });
  const exposed = await page.evaluate(() => 'streetQA' in window);
  expect(exposed).toBe(false);
});

test('设置与双语：面板切换英文立即生效，高对比度与字幕开关持久到设置状态', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await readQa(page)).playing).toBe(false);
  await page.locator('#set-btn').click();
  await expect(page.locator('#sheet')).toBeVisible();
  await page.selectOption('#sheet [data-lang]', 'en');
  await expect.poll(async () => (await readQa(page)).lang).toBe('en');
  await page.locator('#sheet [data-toggle="highContrast"]').check();
  await page.locator('#sheet [data-toggle="subtitles"]').check();
  await expect.poll(async () => (await readQa(page)).settings.highContrast).toBe(true);
  await expect.poll(async () => (await readQa(page)).settings.subtitles).toBe(true);
  await expect(page.locator('body')).toHaveClass(/contrast/);
  await page.locator('#close').click();
  await startWalk(page);
  await page.keyboard.press('KeyL');
  await expect.poll(async () => (await readQa(page)).lang).toBe('zh');
});

test('改键：设置面板捕获新键后绑定更新并即时生效', async ({ page }) => {
  await openGame(page);
  await startWalk(page);
  await page.keyboard.press('Escape');
  await page.locator('#set-btn').click();
  await page.locator('#sheet [data-rebind="weather"]').click();
  await page.keyboard.press('KeyT');
  await expect.poll(async () => (await readQa(page)).settings.bindings.weather).toBe('KeyT');
  await page.locator('#close').click();
  await startWalk(page);
  const before = (await readQa(page)).weather;
  await page.keyboard.press('KeyT');
  await expect.poll(async () => (await readQa(page)).weather).not.toBe(before);
});

test('天气与性能面板：R 切换小雨、P 显示性能读数、首屏耗时有记录', async ({ page }) => {
  await openGame(page);
  const boot = await readQa(page);
  expect(boot.bootMs).toBeGreaterThan(0);
  expect(boot.weather).toBe('rain');
  await startWalk(page);
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await readQa(page)).weather).toBe('clear');
  await expect.poll(async () => (await readQa(page)).rainBlend, { timeout: 30_000 }).toBeLessThan(0.2);
  await page.keyboard.press('KeyP');
  await expect(page.locator('#perf')).toBeVisible();
  expect((await readQa(page)).perfVisible).toBe(true);
  await expect(page.locator('#perf')).toContainText('帧率');
});

test('世界路径：chunks 按需加载并回退占位，无人类模型，可走到山顶古堡', async ({ page }) => {
  test.skip(!!process.env.CI, '3D 场景需要显卡，在本机运行');
  await openGame(page);
  await startWalk(page);
  const start = await readQa(page);
  expect(start.humanoids).toBe(0);
  expect(start.chunks.loaded).toContain('street');
  expect(start.chunks.loaded).not.toContain('castle');
  // 传送到桥面：bridge 加载并换上英雄资产 hero_bridge.glb（河面与两岸保留）；屏幕仍无人类。
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(0, -128, 0));
  await expect.poll(async () => (await readQa(page)).chunks.loaded).toContain('bridge');
  await expect.poll(async () => (await readQa(page)).chunks.heroLoaded, { timeout: 30_000 }).toContain('bridge');
  const bridge = await readQa(page);
  expect(bridge.y).toBeGreaterThan(3.5);
  expect(bridge.humanoids).toBe(0);
  expect(bridge.chunks.fallback).not.toContain('bridge');
  // 英雄资产的材质已统一换成日漫风卡通材质
  expect(bridge.chunks.toonMeshes).toBeGreaterThan(0);
  // 真实按键在桥面向前走：高度随拱面变化，不卡住。
  const beforeZ = bridge.z;
  await page.keyboard.down('KeyW');
  await expect.poll(async () => (await readQa(page)).z, { timeout: 20_000 }).toBeLessThan(beforeZ - 1.5);
  await page.keyboard.up('KeyW');
  // 传送到石阶中段：shrine 加载并换上 hero_torii_steps.glb，地形保留，屏幕仍无人类。
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(0, -176, 0));
  await expect.poll(async () => (await readQa(page)).chunks.loaded).toContain('shrine');
  await expect.poll(async () => (await readQa(page)).chunks.heroLoaded, { timeout: 30_000 }).toContain('shrine');
  const shrine = await readQa(page);
  expect(shrine.y).toBeGreaterThan(4.5);
  expect(shrine.humanoids).toBe(0);
  expect(shrine.chunks.fallback).not.toContain('shrine');
  // hero_lamps 已接手桥头、神社灯座与山坡小径的石灯笼实例（占位灯笼组被移除）。
  await expect.poll(async () => (await readQa(page)).chunks.heroLamps, { timeout: 30_000 }).toBe(true);
  // 传送到山顶庭院：castle 加载并换上 hero_castle.glb（含庭院与地面），位置显示灯守古堡、y 抬升到 15+。
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(0, -270, 0));
  await expect.poll(async () => (await readQa(page)).location).toBe('灯守古堡');
  await expect.poll(async () => (await readQa(page)).chunks.loaded).toContain('castle');
  await expect.poll(async () => (await readQa(page)).chunks.heroLoaded, { timeout: 30_000 }).toContain('castle');
  const castle = await readQa(page);
  expect(castle.y).toBeGreaterThan(16.5);
  expect(castle.humanoids).toBe(0);
  expect(castle.chunks.fallback).not.toContain('castle');
  // 回到街道后远处 chunk 被卸载。
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(0.55, 99, 0));
  await expect.poll(async () => (await readQa(page)).chunks.loaded).not.toContain('castle');
});

test('F3 神社碰撞与观景台：社殿拦路但可绕行，观景台可切换日出/日落与静候', async ({ page }) => {
  test.skip(!!process.env.CI, '3D 场景需要显卡，在本机运行');
  await openGame(page);
  await startWalk(page);
  // 神社平台：从社殿正南向前走会被碰撞盒挡住，不会穿进社殿内部（z < -206.52）
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(0, -203.5, 0));
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1600);
  await page.keyboard.up('KeyW');
  const blocked = await readQa(page);
  expect(blocked.z).toBeGreaterThan(-206.4);
  // 从东侧通道（x=3.55）按住 Shift+W 可顺利绕过社殿南沿（-206.52）并进入侧道
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(3.55, -205.5, 0));
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await expect.poll(async () => (await readQa(page)).z, { timeout: 35_000 }).toBeLessThan(-208.5);
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  // 传送到汐见观景台：地段名更新、时段控件可见、日出/日落一键切换与静候开关可用
  await page.evaluate(() => (window as unknown as QaWindow).streetQA!.teleport(18, -254, -1.8));
  await expect.poll(async () => (await readQa(page)).location).toBe('汐见观景台');
  await expect(page.locator('#vista-ui')).toBeVisible();
  await page.locator('#vista-ui [data-vista="sunrise"]').click();
  await expect.poll(async () => (await readQa(page)).night).toBe(false);
  await page.locator('#vista-ui [data-vista="sunset"]').click();
  await expect.poll(async () => (await readQa(page)).night).toBe(true);
  await page.locator('#vista-ui [data-vista="wait"]').click();
  await expect(page.locator('#vista-ui [data-vista="wait"]')).toHaveAttribute('aria-pressed', 'true');
});

test('触屏：移动端显示双摇杆与奔跑键，拖动左摇杆前进并实时更新位置', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?qa');
  await page.waitForFunction(() => Boolean((window as unknown as QaWindow).streetQA), null, { timeout: 120_000 });
  await expect(page.locator('#loading')).toBeHidden();
  // 手机端 HUD：390×844 下字标、地点名与距离单行显示，且不超出视口或被裁切。
  const hud = await page.evaluate(() => {
    const lines = (sel: string): number => document.querySelector(sel)?.getClientRects().length ?? 0;
    const fits = (sel: string): boolean => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return (
        r.left >= 0 &&
        r.top >= 0 &&
        r.right <= innerWidth + 0.5 &&
        r.bottom <= innerHeight + 0.5 &&
        el.scrollWidth <= el.clientWidth + 1 &&
        el.scrollHeight <= el.clientHeight + 1
      );
    };
    return {
      brandLines: lines('.brand strong'),
      stripLines: lines('.strip'),
      districtLines: lines('#district'),
      progressLines: lines('#progress'),
      brandFits: fits('.brand strong'),
      navFits: fits('nav'),
      hudFits: fits('.hud'),
      stripFits: fits('.strip'),
      introFits: fits('#intro'),
    };
  });
  expect(hud).toEqual({
    brandLines: 1,
    stripLines: 1,
    districtLines: 1,
    progressLines: 1,
    brandFits: true,
    navFits: true,
    hudFits: true,
    stripFits: true,
    introFits: true,
  });
  await page.locator('#start').click();
  await expect.poll(async () => (await readQa(page)).playing, { timeout: 15_000 }).toBe(true);
  await expect(page.locator('#touch')).toBeVisible();
  // 行走时左上当前位置不与左下移动摇杆重叠。
  const overlap = await page.evaluate(() => {
    const loc = document.querySelector('#active-location')!.getBoundingClientRect();
    const move = document.querySelector('#move-zone')!.getBoundingClientRect();
    return { locBottom: loc.bottom, moveTop: move.top, locLeft: loc.left, locRight: loc.right };
  });
  expect(overlap.locBottom).toBeLessThanOrEqual(overlap.moveTop);
  expect(overlap.locLeft).toBeGreaterThanOrEqual(0);
  expect(overlap.locRight).toBeLessThanOrEqual(390);
  await expect(page.locator('#move-zone')).toBeVisible();
  await expect(page.locator('#look-zone')).toBeVisible();
  await expect(page.locator('#run')).toBeVisible();
  const box = await page.locator('#move-zone').boundingBox();
  if (!box) throw new Error('move zone has no box');
  const cdp = await context.newCDPSession(page);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy, id: 1 }] });
  await expect(page.locator('#move-zone .joystick').first()).toBeAttached({ timeout: 15_000 });
  const z0 = (await readQa(page)).z;
  // 持续推住摇杆并轮询位移，避免软件渲染/机器繁忙时固定等待时间不够造成误判。
  for (let i = 0; i < 8; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: cx, y: cy - 40 - i * 3, id: 1 }],
    });
    await page.waitForTimeout(150);
  }
  await expect.poll(async () => Math.abs((await readQa(page)).z - z0), { timeout: 20_000 }).toBeGreaterThan(0.15);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  expect(errors).toEqual([]);
  await context.close();
});

test('声音分层：开启后请求 9 个素材，环境层随位置、昼夜与雨天混合', async ({ page }) => {
  test.skip(!!process.env.CI, '3D 场景需要显卡，在本机运行');
  const requested = new Set<string>();
  page.on('request', (r) => {
    const m = /assets\/audio\/([\w-]+)\.wav/.exec(r.url());
    if (m?.[1]) requested.add(m[1]);
  });
  await openGame(page);
  await startWalk(page);
  expect(requested.size).toBe(0);
  await page.locator('#audio').click();
  await expect.poll(() => requested.size, { timeout: 30_000 }).toBe(9);
  type Levels = Record<'street' | 'rain' | 'water' | 'wind' | 'bell' | 'birds', number>;
  const levels = (): Promise<Levels> =>
    page.evaluate(() => (window as unknown as { streetQA(): { sound: { levels: Levels } } }).streetQA().sound.levels);
  const go = (z: number): Promise<void> =>
    page.evaluate((to) => (window as unknown as QaWindow).streetQA!.teleport(0, to, 0), z);
  await go(99);
  await expect.poll(async () => (await levels()).street).toBeGreaterThan(0);
  const south = await levels();
  await go(-128);
  await expect.poll(async () => (await levels()).water).toBeGreaterThan(south.water + 0.1);
  await go(-230);
  await expect.poll(async () => (await levels()).wind).toBeGreaterThan(south.wind + 0.05);
  const eveningRain = await levels();
  await page.keyboard.press('KeyR');
  await expect.poll(async () => (await levels()).rain).toBeLessThan(eveningRain.rain);
  await expect.poll(async () => (await levels()).birds).toBeGreaterThan(eveningRain.birds);
  await page.keyboard.press('KeyN');
  await expect.poll(async () => (await levels()).bell, { timeout: 30_000 }).toBeLessThan(eveningRain.bell);
});
