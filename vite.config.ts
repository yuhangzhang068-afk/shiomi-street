import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import { slimWorldModel } from './src/core/slimWorldModel';

// 世界模型 JSON 里的人物台词、短笺、问候语只供对外契约使用，运行时从不读取；打包时清空以减小首屏。
const slim: Plugin = {
  name: 'slim-world-model',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/core/data/world_model.json')) return null;
    return { code: JSON.stringify(slimWorldModel(JSON.parse(code))), map: null };
  },
};

export default defineConfig({
  base: './',
  plugins: [slim],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});
