# FUSION_ARCHITECTURE · shiomi-street（2026-12-19，V2 接入后）

## 底座（base）

- **three 0.181**（L0 渲染底座）：所有场景、材质、灯光、雨/天空、GLTFLoader 都在 three 场景图之上。
- **vite 7**（L0 构建底座）：dev/build/preview 与依赖预打包、动态分块。

## 承重采用（load_bearing，均已真实安装、冒烟并接入）

| 借用件                                     | 角色                 | 接入文件                                                                  | 替换了什么                             |
| ------------------------------------------ | -------------------- | ------------------------------------------------------------------------- | -------------------------------------- |
| postprocessing 6.39.6                      | Bloom 泛光后期       | `src/engine/postfx.ts`（EffectComposer/RenderPass/BloomEffect，动态分块） | 自写后处理通道（未实现；失败回退直渲） |
| howler 2.2.4                               | 音频播放与混音       | `src/audio/howlerEngine.ts`（动态分块）                                   | 删除手写 Web Audio 振荡器合成          |
| nipplejs 1.0.4                             | 触屏双摇杆           | `src/engine/touchJoysticks.ts`（动态分块）                                | 删除手写 `#pad` 摇杆                   |
| Fontsource（Noto Sans SC / ZCOOL XiaoWei） | 字体自托管           | `style.css` + `src/assets/fonts/`                                         | 删除系统字体依赖与手写 @font-face      |
| ajv 8.20.0                                 | 世界模型 Schema 校验 | `scripts/check-world-model.mjs`（gate）                                   | 自写 JSON 结构校验                     |
| Kenney CC0 3D 素材（非人物）               | 道具 5 个            | `src/world/gltfProps.ts`                                                  | 程序化街面小件兜底（保留兜底）         |
| Poly Haven CC0 HDRI + 贴图                 | 1 HDR + 3 张 1K 贴图 | `src/engine/environment.ts`、`src/world/chunkWorld.ts`                    | 程序化环境光与纯色材质兜底（保留兜底） |

工具链：vitest、prettier、dependency-cruiser、size-limit、typescript、jsdom、typescript-eslint、@playwright/test、eslint、gltf-transform（`scripts/optimize-gltf.mjs`）。

## V2 移除的借用件

- **yuka 0.7.8**（原 S14，load_bearing）：V2 按作者要求删除全部人形模型、寻路与 NPC 对话后已卸载，台账 S14 改为 `reject`；`src/world/npcs.ts`、`src/engine/npcRuntime.ts`、`src/engine/dialogueController.ts`、`src/world/characterModels.ts` 与 12 个人物 glb 已删除。

## 分层与反腐败

- `src/core/` 不依赖 three/DOM（depcruise 强制）；业务规则（世界模型、店主留言、chunks/路径、日记、场景推导、店内互动）不感知库更换。
- 第三方库只出现在适配层：`src/audio/howlerEngine.ts`、`src/world/gltfProps.ts`、`src/engine/touchJoysticks.ts`、`src/engine/postfx.ts`、`src/engine/environment.ts`、`src/world/chunkWorld.ts`；`src/core/*` 保持纯函数与纯数据。
- 动态分块：`chunkWorld`（世界路径占位/贴图/hero 加载）、`postfx`（Bloom）、`howlerEngine`（Howler）、`touchJoysticks`（nipplejs）、`RGBELoader`（HDRI）、`GLTFLoader/BufferGeometryUtils/gltfProps`（three 示例模块 + CC0 道具），首屏不加载它们。

## 已知风险与未验证假设

- 台账中 `defer/reference` 项只是调研，不等于已集成；红队抽查只应抽 `decision=adopt` 行。
- 世界路径当前为程序化占位（hero 资产待作者/Claude 交付，manifest 7 项 `status: placeholder`）；`chunkWorld.tryHero` 在 `delivered` 且 ≤30k tris 时才加载 GLTFLoader，否则回退占位并记入 `chunks.fallback`。
- 素材许可证与校验值：`docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`logs/borrow/kenney.txt`、`logs/borrow/polyhaven.txt`。
- 复用 `scripts/borrow_check.py` 作为 compact 门禁，已接入 `npm run gate` 与 CI。
