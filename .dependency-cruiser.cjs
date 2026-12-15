// 依赖方向门禁：core 纯领域，audio / world / ui 各守其层，engine 负责编排，main 只做入口。
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      comment: '禁止循环依赖',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'core-is-pure',
      comment: 'core 只能依赖 core（不依赖 three、DOM 层或其他层）',
      severity: 'error',
      from: { path: '^src/core/' },
      to: { pathNot: '^src/core/' },
    },
    {
      name: 'core-no-npm',
      comment: 'core 不引入任何 npm 依赖',
      severity: 'error',
      from: { path: '^src/core/' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-optional', 'npm-peer', 'npm-bundled'] },
    },
    {
      name: 'audio-layer',
      comment: 'audio 只能依赖 audio 与 core',
      severity: 'error',
      from: { path: '^src/audio/' },
      to: { pathNot: '^src/(audio|core)/' },
    },
    {
      name: 'world-layer',
      comment: 'world 只能依赖 world、core 与 npm 渲染库',
      severity: 'error',
      from: { path: '^src/world/' },
      to: { pathNot: ['^src/(world|core)/', '^node_modules/'] },
    },
    {
      name: 'ui-layer',
      comment: 'ui 只能依赖 ui 与 core，不直接碰 three 或世界生成',
      severity: 'error',
      from: { path: '^src/ui/' },
      to: { pathNot: ['^src/(ui|core)/'] },
    },
    {
      name: 'engine-layer',
      comment: 'engine 可编排所有层，但不能再被下层反向依赖（由各层规则保证）',
      severity: 'error',
      from: { path: '^src/engine/' },
      to: { pathNot: ['^src/(engine|core|world|ui|audio)/', '^node_modules/'] },
    },
    {
      name: 'main-entry',
      comment: 'main.ts 只做入口装配',
      severity: 'error',
      from: { path: '^src/main\\.ts$' },
      to: { pathNot: ['^src/(engine|ui|core)/'] },
    },
    {
      name: 'known-layers',
      comment: 'src 下只允许已知分层目录与 main.ts',
      severity: 'error',
      from: { path: '^src/' },
      to: { path: '^src/', pathNot: '^src/(core|world|ui|audio|engine)/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    exclude: { path: '(^|/)(dist|coverage|test-results|playwright-report|\\.cache)/' },
  },
};
