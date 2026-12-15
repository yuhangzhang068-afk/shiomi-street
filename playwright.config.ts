import { defineConfig, devices } from '@playwright/test';

// 端到端测试：针对本地构建产物（vite preview）运行，失败时自动截图并保留跟踪记录。
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: 'http://127.0.0.1:4317',
    viewport: { width: 1024, height: 640 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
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
