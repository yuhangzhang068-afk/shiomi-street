# FUSION_ARCHITECTURE · shiomi-street（2026-12-18，G1 接入后）

## 底座（base）

- **three 0.181**（L0 渲染底座）：所有场景、材质、灯光、雨/天空、GLTFLoader 都在 three 场景图之上。
- **vite 7**（L0 构建底座）：dev/build/preview 与依赖预打包、动态分块。

## 承重采用（load_bearing，均已真实安装、冒烟并接入）

| 借用件                                     | 角色                   | 接入文件                                                         | 替换了什么                             |
| ------------------------------------------ | ---------------------- | ---------------------------------------------------------------- | -------------------------------------- |
| yuka 0.7.8                                 | 街坊寻路与转向         | `src/world/npcs.ts`（Graph/Dijkstra/FollowPathBehavior/Vehicle） | 删除 `src/world/walkers.ts` 手写滑动   |
| howler 2.2.4                               | 音频播放与混音         | `src/audio/howlerEngine.ts`（动态分块）                          | 删除手写 Web Audio 振荡器合成          |
| nipplejs 1.0.4                             | 触屏双摇杆             | `src/engine/touchJoysticks.ts`（动态分块）                       | 删除手写 `#pad` 摇杆                   |
| Fontsource（Noto Sans SC / ZCOOL XiaoWei） | 字体自托管             | `style.css` + `src/assets/fonts/`                                | 删除系统字体依赖与手写 @font-face      |
| ajv 8.20.0                                 | 世界模型 Schema 校验   | `scripts/check-world-model.mjs`（gate）                          | 自写 JSON 结构校验                     |
| Kenney CC0 3D 素材                         | 人物 12 个 + 道具 5 个 | `src/world/characterModels.ts`、`src/world/gltfProps.ts`         | 替换程序化胶囊人形为主视觉（保留兜底） |

工具链：vitest、prettier、dependency-cruiser、size-limit、typescript、jsdom、typescript-eslint、@playwright/test、eslint。

## 分层与反腐败

- `src/core/` 不依赖 three/DOM（depcruise 强制）；业务规则（世界模型、对话树、日记、场景推导、店内互动）不感知库更换。
- 第三方库只出现在适配层：`src/audio/howlerEngine.ts`、`src/world/characterModels.ts`、`src/world/gltfProps.ts`、`src/engine/touchJoysticks.ts`、`src/world/npcs.ts`（yuka）；`src/core/*` 保持纯函数与纯数据。
- 动态分块：`npcs`（Yuka）、`howlerEngine`（Howler）、`touchJoysticks`（nipplejs）、`GLTFLoader/characterModels/gltfProps`（three 示例模块 + CC0 模型），首屏不加载它们。

## 已知风险与未验证假设

- 台账中 `defer/reference` 项只是调研，不等于已集成；红队抽查只应抽 `decision=adopt` 行。
- three-pathfinding 未采用：本街为线性街道图，yuka 的 Graph 已覆盖；同类只选一个库。
- 素材许可证与校验值：`docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`logs/borrow/kenney.txt`。
- 复用 `scripts/borrow_check.py` 作为 compact 门禁，已接入 `npm run gate` 与 CI。
