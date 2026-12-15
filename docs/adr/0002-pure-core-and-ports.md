# ADR-0002：纯函数 core + StreetHub 依赖注入

- 状态：接受（2026-12-16）
- 背景：任务推进、对话、计分、设置、存档等规则容易与 three.js/DOM 耦合，导致测试需要 WebGL 或大量 mock。
- 决策：所有规则放 `src/core/*`（禁止依赖 three/DOM/npm，由 dependency-cruiser 强制）；`engine/streetHub.ts` 接收 `deps`（persist/applySettings/applyWeather/applyLanguage/applyCollected/hud）与初始存档，引擎只做接线。
- 理由：core 覆盖率 99% 且毫秒级单测；引擎拆出 `qa/controls/settingsApply/qualitySampler` 后单文件 ≤500 行；E2E 只验证真实浏览器接线。
- 代价：deps 接口较多（约 12 个回调），新增能力需要同步改接口；`game.ts` 仍需装配 500 行以内。
