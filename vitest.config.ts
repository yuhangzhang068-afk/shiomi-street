import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: 'coverage',
      include: [
        'src/core/**/*.ts',
        'src/ui/sheets.ts',
        'src/ui/icons.ts',
        'src/ui/dom.ts',
        'src/world/catalog.ts',
        'src/core/data/**',
      ],
      exclude: ['src/core/types.ts'],
      thresholds: {
        'src/core/**/*.ts': {
          statements: 95,
          branches: 90,
          functions: 95,
          lines: 95,
        },
      },
    },
  },
});
