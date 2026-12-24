# OWN_CODE_JUSTIFICATION · shiomi-street

每个自写 L0–L2 模块的替代方案核对（候选均来自 `docs/BORROW_LEDGER.csv`，GitHub 元数据 2026-12-18 实测）。

## 1. `src/audio/streetAudio.ts`（L1 音频调度，自写）

- 检索候选：howler.js（MIT，25k★，活跃）、Tone.js（MIT，15k★，合成偏重）、pixi-sound（随 pixi）、standardized-audio-context（MIT）、Web Audio API 直用。
- **决定**：**已替换**。Howler.js（台账 S12，adopt）接管循环音轨/脚步的加载、混音、声像与播放，`src/audio/howlerEngine.ts` 为适配层；`streetAudio.ts` 只保留产品层的混音比例与时段/天气状态机。自写 Web Audio 振荡器合成已删除。
- **2026-12-24 变更**：为守住按需分块 40 kB 预算并新增四层环境声，Howler.js 换为浏览器原生 Web Audio 适配层 `src/audio/audioEngine.ts`（只做解码、循环、增益与声像；素材仍是预生成 WAV）。见 `DECISIONS.md` D-027。

## 2. `src/core/navigation.ts` + `src/core/chunks.ts`（L2 区域/路径导航，自写）

- 候选：three-pathfinding（MIT 活跃）、yuka（MIT 活跃）、recast-navigation-js（MIT，wasm）、rot.js（MIT，2D 网格）、自写解析走廊。
- **决定**：V2 起**保留自写解析式走廊**。世界是一条线性路径（街道矩形 + 桥/石阶/山坡/古堡走廊），`chunks.ts` 的 `pathCorridor(z)` / `isWalkable` / `pathElevation` 与 `navigation.ts` 的 `districtFor` 共约 120 行纯函数、可单测且零依赖；V2 已删除全部人形与寻路（原 yuka 台账 S14 改为 reject），引入寻路库反而增加体积与状态。three-pathfinding 保留 reference。

## 3. `src/engine/controls.ts` 触屏 pad（L1 输入，自写）

- 候选：nipplejs（MIT，活跃）、@rc-component/touch 类、hammer.js（MIT）、pointerevents 直用、自写 Pointer Events。
- **决定**：**已替换**。nipplejs（台账 S17，adopt）以 semi 模式驱动左移动/右视角双摇杆（`src/engine/touchJoysticks.ts` 适配层，按需动态加载）；手写 `#pad` 摇杆已删除。

## 4. `src/ui/icons.ts` + CSS 字体（L1 图形/字体，自写）

- 候选：lucide（ISC）、phosphor-icons/core（MIT）、tabler-icons（MIT）、fontsource（MIT）、Google Fonts 直链（不入库）。
- **决定**：E1 按 01 号准则自托管字体（Fontsource）与原创/二次定制 SVG 图标（≥24），不整套套用。

## 5. `src/core/collision.ts`（L2 碰撞，自写解析式 AABB/圆柱）

- 候选：three-mesh-bvh（MIT 活跃）、cannon-es（MIT）、rapier.js（MIT，wasm）、自写射线/AABB、three Raycaster 直用。
- **决定**：保留自写。理由：街道碰撞为窄范围解析几何（墙/店门/边界），真机 60 fps 下非瓶颈；引入物理引擎增加 wasm 体积与行为变化风险。E2 若需立体碰撞再评估 rapier。

## 6. `src/core/rng.ts`（L2 确定性随机，自写 xmur3+mulberry32）

- 候选：seedrandom（MIT）、alea（MIT）、pure-rand（MIT）、xoshiro 库、crypto.getRandomValues（不可复现）。
- **决定**：保留自写。已有种子复现单测与 880 场模拟复用；seedrandom 迁移无功能收益，记录为 `reject/defer` 候选。

## 7. 街道程序化生成 `src/world/*`（L2 场景生成，自写）

- 候选：three 自带几何/材质（已借用底层）、Quaternius/Kenney CC0 素材包（素材非代码库）、Blender 离线资产（无运行时依赖）、Poly Haven 纹理（CC0）、自写生成器。
- **决定**：生成器自写属产品内容（L3 内容层）；渲染全部基于 three。V2 已删除全部 Kenney 人物模型，只保留 5 个 CC0 非人物道具（灯笼/长椅/盆栽/花/书堆，GLTFLoader）；桥/神社/古堡为同尺寸占位，hero 资产由作者/Claude 交付后经 GLTFLoader 替换；HDRI 与石/瓦/木贴图来自 Poly Haven CC0（台账 S48），Bloom 用 postprocessing（台账 S19），hero glb 压缩用 gltf-transform（台账 S49）。来源与许可证见 `docs/ASSETS.md`。

## 8. 存档 `src/core/save.ts`（L1 本地存档，自写 localStorage v2）

- 候选：localForage（Apache-2.0）、idb-keyval、Dexie（Apache-2.0）、zustand/middleware-persist、自写 localStorage。
- **决定**：保留自写 localStorage 封装。理由：仅需单机少量结构化存档 + 迁移校验，localForage/Dexie 体积（~10–30 kB）与异步改造不划算；已在 ADR-0004 记录。
