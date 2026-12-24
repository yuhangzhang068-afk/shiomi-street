# 汐见漫步 · 架构文档（D1）

## 1. 总览

单页浏览器 3D 步行体验：`index.html` 只放 HUD/面板骨架，`src/main.ts` 调 `boot()`。所有世界内容、贴图、音效由代码生成，运行时无外部请求、无后端、无 CDN。

```
main.ts ─▶ engine/game.ts（装配、事件、主循环）
             ├─▶ world/*      程序化街道与 22 家店、生活痕迹(traces)、世界路径 chunkWorld、收集物、室内
             ├─▶ engine/*     渲染器、天空、灯光、雨幕、后处理(postfx)、环境(environment)、QA、控制、画质采样、设置生效
             ├─▶ ui/*         HUD、小地图、面板（地图/帮助/任务/设置/店主留言/日记）、性能面板、i18n DOM
             ├─▶ engine/streetHub.ts  任务/成就/店主留言/收集/设置/语言的交互中枢
             ├─▶ audio/streetAudio.ts 音景状态机（Web Audio 播放）
             └─▶ core/*       纯函数领域层（零 three/DOM 依赖；chunks/shopNotes/heroAssets/scene 等）
```

## 2. 分层约束（由 `.dependency-cruiser.cjs` 强制）

| 层   | 目录          | 规则                                                                                 |
| ---- | ------------- | ------------------------------------------------------------------------------------ |
| 领域 | `src/core/`   | 只能依赖 `core` 自身，不依赖 three、DOM 或 npm 包；纯函数/纯数据，可被 Vitest 直接测 |
| 世界 | `src/world/`  | 可依赖 `core` 与 three；生成几何、材质、目录数据                                     |
| 界面 | `src/ui/`     | 可依赖 `core` 与 DOM，不依赖 `world`                                                 |
| 音频 | `src/audio/`  | 浏览器 Web Audio 封装                                                                |
| 引擎 | `src/engine/` | 可依赖 `core/world/ui/audio/engine` 与 three，负责事件接线与主循环                   |
| 入口 | `src/main.ts` | 仅调用 `boot()`                                                                      |

其他门禁：ESLint 9 flat + typescript-eslint、Prettier、`scripts/check-lines.mjs`（`src/**/*.ts` 每文件 ≤500 行）、`tsc --noEmit` strict、`size-limit`（JS 首屏包 gzip ≤215 kB、按需分块 ≤40 kB / 3D ≤20 kB / CSS ≤15 kB / HTML ≤5 kB）。

## 3. 关键模块

- **core/quests + questData + data/quests.json**：任务为数据 JSON（4 主线 + 22 店铺任务），`parseQuestData` 校验重复 id/前置/目标类型/每家店至少一个任务；`applyEvent` 按 `visit/collect/talk/deliver` 推进进度、完成与解锁。
- **core/shopNotes + data/shop_notes.json（V2）**：22 店 × 4 时段 × 陌生/点头/熟悉前缀（双语）；`noteFor` 组合当前时段与熟悉度，`noteKey` 去重；`dialogue.ts`/`dialogues.json` 仅作旧数据保留，运行时不再打开对话树。
- **core/chunks + world/chunkWorld + core/heroAssets（V2）**：5 个 chunk 的锚点、可行走走廊、路面标高、路径进度；chunkWorld 构建桥/神社/山坡/古堡占位与贴图、detail LOD、hero 加载与回退；`heroDecision` 按 manifest 状态/三角面预算决定 none/fallback/load。
- **core/save**：`shiomi-street.save` localStorage 键，`SAVE_VERSION=2`；`migrateSave` 接受 v0 扁平结构、v1、v2，字段非法时逐项归一化/拒绝，读写异常静默降级（不阻塞游戏）。
- **core/weather**：店铺营业时段表 `OPEN_HOURS`（按 `catalog.kind`）、雨天提前收摊 `closingMinutes`、`clockMinutes`（昼 10:20 / 夜 18:40）、`isShopOpen`。
- **core/input**：14 个动作、默认键位、`rebind`（占用键被置空）、`normalizeBindings`（非法类型回退默认、冲突后出现者置空）、`padToInput`（死区、轴/按键映射）。
- **core/performance**：`PERF_BUDGET`（fps 45 / 绘制调用 220 / 堆 256 MB）、`TIER_PIXEL_RATIO_CAP`（high 1.55 / medium 1.1 / low 0.8）、`nextQualityTier`（只降不升）、`evaluatePerformance`。
- **core/i18n**：约 110 个中英 key，`t(lang,key,args)`、`hasText`，英文缺失回退中文。
- **engine/streetHub**：组合任务、成就、收集、店主留言与设置状态；每帧 `update(x,z)` 选最近收集物并更新提示；`interact()` 打开店内小互动/读留言；`noteForShop`、`recordNote`；`open(kind)`、`onSheetClick/Input`、`captureRebind`、`toggleWeather/Language`。
- **engine/game**：创建 renderer/camera/world，动态导入 `chunkWorld`/`postfx`，加载 HDRI，构建 `traces`，绑定输入（`inputBinding.ts`）、设置生效（`settingsApply.ts`）、画质采样（`qualitySampler.ts`）、光源池（`lightPool.ts`）、存档（`persistGame.ts`）、QA（`qaBind.ts` + `qa.ts`）；`frame()` 内更新世界、chunk、痕迹、雨、反射、渲染并节流刷新 HUD。
- **ui/sheets**：统一面板渲染（map/help/quests/settings/shop/journal）与 `showSheet/closeSheet` 焦点管理；`shopSheetHtml` 含「店主留言」块。
- **ui/perfPanel**：P 键性能面板（`#perf`）。

## 4. 数据流

1. `boot()` 读取存档 → `defaultSave` 兜底 → 构建世界 → 初始化 `StreetHub` → 订阅 DOM 事件。
2. 玩家位置每 0.1s（或 teleport 后）触发 `location()`：识别所在街区/店铺、调用 `hub.visitShop`、`hub.update(x,z)` 设置互动提示。
3. 互动键 → `hub.interact()` → 拾取物品直接入 `collected` 并触发 `collect` 事件；在店内打开小互动面板并展示店主留言 → 做小事使 `familiarity[店名]+1`、写入 `kind: 'note'` 日记与 `visit` 事件进入任务事件流 → 完成解锁成就 → `persist()` 写 localStorage。
4. 设置变更 → `hub.updateSettings` → `applySettings` 切换 DOM 类、音量、字幕、语言并写存档；改键在 `captureRebind` 后即时生效。
5. 帧循环每 1.5s 采样 `sampleQuality`：低帧率时降档位并压低 `ratio` 后 `resize()`。

## 5. 测试与 CI

- 单测：Vitest + v8 覆盖率，阈值 `src/core/**` 行/语句/函数 95、分支 90；覆盖 core 全部模块（含 chunks、shopNotes、heroAssets、sceneAudit）、sheets、icons、dom、catalog 与数据校验（V2：18 文件 144 条）。
- E2E：Playwright 对 `vite preview` 端口 4317 测试 18 个场景（加载、移动、入店、昼夜、暂停、地图、存档恢复、无 QA 不暴露、店主留言、收集、任务、设置与双语、改键、天气与性能面板、世界路径 chunk 加载/回退/无人类），Chromium + SwiftShader 软件渲染。
- CI：`.github/workflows/ci.yml` 四 job（gates/unit/build/e2e），未推送故远端未验证。

## 6. 决策记录（ADR）

- [ADR-0001](adr/0001-layered-vanilla-three-stack.md)：保持原生 TS + Three.js，不引入 React/R3F 或状态库。
- [ADR-0002](adr/0002-pure-core-and-ports.md)：领域逻辑全放纯函数 core，引擎通过 StreetHub 依赖注入（可单测、可无 three 测）。
- [ADR-0003](adr/0003-data-driven-content.md)：任务/对话/收集物用 JSON 数据与手写校验，不引第三方 schema/叙事引擎。
- [ADR-0004](adr/0004-localstorage-versioned-save.md)：localStorage 单键 + 版本化迁移，不引 IndexedDB 封装。
- [ADR-0005](adr/0005-procedural-assets-and-audio.md)：全部图形/音效程序化生成，不引外部素材与音频库。
