import { defineConfig, devices } from '@playwright/test';

// 端到端测试：针对本地构建产物（vite preview）运行，失败时自动截图。
// 跟踪（trace）默认关闭：retain-on-failure 会为每个用例录屏并在结束时批量删除，
// 在受限环境（删除需确认）下会导致 browserContext.close 抛错。需要排查时用 PLAYWRIGHT_TRACE=on 打开。
// 产物目录可用 PLAYWRIGHT_OUTPUT_DIR 覆盖（默认 test-results）。
const trace = process.env.PLAYWRIGHT_TRACE === 'on' ? 'retain-on-failure' : 'off';

export default defineConfig({
  testDir: './tests/e2e',
  // 软件渲染（SwiftShader）在高负载机器上帧率很低，时间类断言需要宽松超时；断言本身不变。
  timeout: 180_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:4317',
    viewport: { width: 1024, height: 640 },
    screenshot: 'only-on-failure',
    trace,
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run preview -- --port 4317 --strictPort',
    url: 'http://127.0.0.1:4317/',
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
