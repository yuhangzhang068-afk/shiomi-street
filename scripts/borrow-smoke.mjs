import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('logs/borrow', { recursive: true });
const checks = [
  [
    'three',
    async () => {
      const m = await import('three');
      return 'REVISION=' + m.REVISION + ' Vector3=' + new m.Vector3(1, 2, 3).length().toFixed(2);
    },
  ],
  [
    'vite',
    async () => {
      const m = await import('vite');
      return 'vite version=' + m.version;
    },
  ],
  [
    'vitest',
    async () => {
      const p = await import('vitest/package.json', { with: { type: 'json' } });
      return 'vitest ' + p.default.version;
    },
  ],
  [
    '@playwright/test',
    async () => {
      const m = await import('@playwright/test');
      return 'chromium available=' + typeof m.chromium.launch;
    },
  ],
  [
    'eslint',
    async () => {
      const m = await import('eslint');
      return 'ESLint=' + m.ESLint.version;
    },
  ],
  [
    'prettier',
    async () => {
      const m = await import('prettier');
      return 'format=' + (await m.format('const a=1', { parser: 'babel' }));
    },
  ],
  [
    'dependency-cruiser',
    async () => {
      const m = await import('dependency-cruiser');
      return 'exports=' + Object.keys(m).join(',');
    },
  ],
  [
    'size-limit',
    async () => {
      const p = await import('size-limit/package.json', { with: { type: 'json' } });
      return 'size-limit ' + p.default.version;
    },
  ],
  [
    'typescript',
    async () => {
      const m = await import('typescript');
      return 'ts version=' + m.default.version;
    },
  ],
  [
    'jsdom',
    async () => {
      const m = await import('jsdom');
      const d = new m.JSDOM('<p>ok</p>');
      return 'jsdom text=' + d.window.document.querySelector('p').textContent;
    },
  ],
  [
    'typescript-eslint',
    async () => {
      const m = await import('typescript-eslint');
      return 'configs=' + Object.keys(m.configs).slice(0, 3).join(',');
    },
  ],
];
for (const [name, fn] of checks) {
  let out = '';
  try {
    out = 'SMOKE OK ' + name + ': ' + (await fn());
  } catch (e) {
    out = 'SMOKE FAIL ' + name + ': ' + e.message;
  }
  writeFileSync(`logs/borrow/${name.replace('/', '_').replace('@', '')}.txt`, `$ node smoke ${name}\n${out}\n`);
  console.log(out);
}
