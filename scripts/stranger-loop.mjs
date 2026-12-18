// 3 分钟陌生人闭环自动走查：进店 → 做一件小事 → 被街坊打招呼 → 关掉重开街记得你。
// 用法：node scripts/stranger-loop.mjs [输出里程碑目录，默认 m1]
// QA 接口只用于把玩家放到店门口/街坊身边并读取状态；进店、互动、对话、重开都用真实按键、点击与刷新。
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MILESTONE = process.argv[2] ?? 'm1';
const PORT = 4343;
const OUT = `docs/evidence/${MILESTONE}`;
mkdirSync(OUT, { recursive: true });

const world = JSON.parse(readFileSync('src/core/data/world_model.json', 'utf8'));
const minaGreetings = world.npcs.find((n) => n.id === 'mina').greetings;

const srv = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const result = {
  milestone: MILESTONE,
  startedAt: new Date().toISOString(),
  gpu: null,
  steps: [],
  score: { shop: false, smallThing: false, greeting: false, remembered: false },
  elapsedMs: null,
  budgetMs: 180000,
  pass: false,
};

async function qa(page) {
  return page.evaluate(() => (window.streetQA ? window.streetQA() : null));
}

async function openFresh(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${PORT}/?qa`);
  await page.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
  return { context, page, errors };
}

async function approachMina(page) {
  await page.waitForFunction(() => window.streetQA().npcsReady === true, null, { timeout: 45000 });
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const mina = await page.evaluate(() => window.streetQA().npcs.mina);
    await page.evaluate(({ x, z }) => window.streetQA.teleport(x, z, 0), mina);
    await page.waitForTimeout(250);
    if ((await qa(page)).prompt.includes('米娜')) return true;
  }
  return false;
}

async function finishDialogue(page) {
  for (let step = 0; step < 8; step += 1) {
    if (!(await page.locator('#sheet').isVisible())) return;
    const choices = page.locator('#sheet [data-choice]');
    if ((await choices.count()) === 0) return;
    await choices.first().click();
  }
}

let t0 = Date.now();
let browser = null;
try {
  await sleep(2500);
  browser = await chromium.launch({
    headless: false,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  t0 = Date.now();
  const { context, page, errors } = await openFresh(browser);
  result.gpu = await page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return { error: 'no webgl' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return { renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) };
  });

  // 陌生人开始：点“开始漫步”。
  await page.locator('#start').click();
  await page.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });
  result.steps.push({ step: 'start', elapsedMs: Date.now() - t0 });

  // 1) 进店：放到灯里咖啡门口，用 A 键真实步入室内。
  await page.evaluate(() => window.streetQA.teleport(-9.6, 95.68, 0));
  await page.waitForFunction(() => window.streetQA().location === '灯里咖啡', null, { timeout: 15000 });
  await page.keyboard.down('KeyA');
  await page.waitForFunction(() => window.streetQA().x < -10.6, null, { timeout: 30000 });
  await page.keyboard.up('KeyA');
  const inside = await qa(page);
  result.score.shop = inside.location === '灯里咖啡' && inside.visited.includes('灯里咖啡');
  result.steps.push({ step: 'shop', elapsedMs: Date.now() - t0, location: inside.location });

  // 2) 做一件小事：E 打开店内互动并执行（若先拾取到收集物则再按一次 E）。
  await page.keyboard.press('KeyE');
  await sleep(700);
  if ((await page.locator('#sheet [data-shop-action]').count()) === 0) await page.keyboard.press('KeyE');
  await page.waitForSelector('#sheet [data-shop-action]', { timeout: 15000 });
  const interactionTitle = await page.locator('#sheet .act-title').textContent();
  await page.locator('#sheet [data-shop-action]').first().click();
  await page.waitForFunction(() => window.streetQA().journal.entries.some((e) => e.id === 'shop:akari-coffee'), null, {
    timeout: 15000,
  });
  result.score.smallThing = true;
  result.steps.push({ step: 'smallThing', elapsedMs: Date.now() - t0, interactionTitle });
  await page.locator('#close').click();
  await page.waitForFunction(() => window.streetQA().sheet === null, null, { timeout: 15000 });

  // 3) 被街坊打招呼：靠近米娜，按 E 听到时段问候并完成一次对话（熟悉度 +1）。
  if (await approachMina(page)) {
    await page.keyboard.press('KeyE');
    await page.waitForSelector('#sheet [data-choice]', { timeout: 15000 });
    const firstGreeting = (await page.locator('#sheet .dialogue .line').first().textContent()) ?? '';
    await finishDialogue(page);
    const afterTalk = await qa(page);
    result.score.greeting =
      firstGreeting.includes(world.npcs.find((n) => n.id === 'mina').lines.evening[0]) &&
      (afterTalk.journal.familiarity.mina ?? 0) >= 1;
    result.steps.push({
      step: 'greeting',
      elapsedMs: Date.now() - t0,
      firstGreeting,
      familiarity: afterTalk.journal.familiarity.mina ?? 0,
    });
  }

  // 4) 关掉重开街记得你：关闭页面，在同一浏览器上下文重开（localStorage 保留）。
  await page.close();
  const reopened = await context.newPage();
  const errors2 = [];
  reopened.on('pageerror', (e) => errors2.push(String(e)));
  await reopened.goto(`http://127.0.0.1:${PORT}/?qa`);
  await reopened.waitForFunction(() => Boolean(window.streetQA), null, { timeout: 120000 });
  await reopened.locator('#loading').waitFor({ state: 'hidden', timeout: 60000 });
  const afterReopen = await qa(reopened);
  await reopened.locator('#start').click();
  await reopened.waitForFunction(() => window.streetQA().playing === true, null, { timeout: 15000 });
  const remembered =
    afterReopen.visited.includes('灯里咖啡') &&
    afterReopen.journal.entries.some((e) => e.id === 'shop:akari-coffee') &&
    afterReopen.journal.entries.some((e) => e.id.startsWith('talk:')) &&
    (afterReopen.journal.familiarity.mina ?? 0) >= 1;
  // 重开后再靠近米娜：问候应变成熟悉度前缀（说明街坊记得你）。
  let secondGreeting = '';
  if (await approachMina(reopened)) {
    await reopened.keyboard.press('KeyE');
    await reopened.waitForSelector('#sheet [data-choice]', { timeout: 15000 });
    secondGreeting = (await reopened.locator('#sheet .dialogue .line').first().textContent()) ?? '';
    await finishDialogue(reopened);
  }
  result.score.remembered = remembered && secondGreeting.includes(minaGreetings.acquaintance[0]);
  result.steps.push({
    step: 'remembered',
    elapsedMs: Date.now() - t0,
    secondGreeting,
    journalEntries: afterReopen.journal.entries.length,
    familiarity: afterReopen.journal.familiarity.mina ?? 0,
  });
  await reopened.screenshot({ path: `${OUT}/stranger-loop-reopen.png` });
  result.errors = [...errors, ...errors2];
  await context.close();
  await browser.close();
  result.elapsedMs = Date.now() - t0;
  result.pass =
    Object.values(result.score).every(Boolean) && result.elapsedMs <= result.budgetMs && result.errors.length === 0;
  result.finishedAt = new Date().toISOString();
} catch (e) {
  result.error = String(e && e.stack ? e.stack : e);
  result.elapsedMs = Date.now() - t0;
} finally {
  srv.kill('SIGTERM');
  if (browser) await browser.close().catch(() => {});
  writeFileSync(`${OUT}/stranger-loop.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}
process.exitCode = result.pass ? 0 : 1;
