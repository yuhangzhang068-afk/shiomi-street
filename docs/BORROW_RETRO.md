# BORROW_RETRO · shiomi-street（2026-12-18，已接入）

## 数字（`python3 scripts/borrow_check.py --profile compact` 实测）

| 指标                  | 实测                                                                                                            | compact 下限 |
| --------------------- | --------------------------------------------------------------------------------------------------------------- | ------------ |
| 调研 seen             | 47                                                                                                              | 40           |
| 深评 deep             | 44                                                                                                              | 14           |
| 下载并冒烟 smoke      | 17                                                                                                              | 10           |
| 承重采用 load_bearing | 11                                                                                                              | 7            |
| 架构底座 base         | 2                                                                                                               | 2            |
| Skill/MCP skill_mcp   | 2                                                                                                               | 2            |
| 删除自写代码行数      | 约 420 行（walkers.ts 169 行 + 旧 Web Audio 合成 ~150 行 + 手写 #pad 摇杆 ~50 行 + 旧 game.ts 内联接线 ~50 行） | —            |

## 已接入的借用件（EB.5）

- **yuka 0.7.8**：12 位街坊的 Graph + Dijkstra + FollowPathBehavior + Vehicle 寻路移动（`src/world/npcs.ts`），替换已删除的 `src/world/walkers.ts`。
- **howler.js 2.2.4**：循环音景、雨声、店内音乐、石材/木地板脚步的播放与声像（`src/audio/howlerEngine.ts`，动态分块按需加载），替换手写 Web Audio 合成。
- **nipplejs 1.0.4**：触屏双摇杆（`src/engine/touchJoysticks.ts`，动态分块），替换手写 `#pad`。
- **Fontsource**（Noto Sans SC / ZCOOL XiaoWei，OFL-1.1）：已接入（上一提交）。
- **Kenney CC0 3D 素材**：12 个角色 glb（含 idle/walk 动画）+ 灯笼/长椅/盆栽/花，经 GLTFLoader + SkeletonUtils 按需加载（`src/world/characterModels.ts`、`src/world/gltfProps.ts`），登记见 `docs/ASSETS.md` 与台账 S30。
- **ajv 8.20.0**：世界模型 JSON Schema 校验（`scripts/check-world-model.mjs`，已入 gate）。

## 踩坑

- 第一次把冒烟脚本放 `/tmp` 导致 Node 无法解析仓库 `node_modules`，改为 `scripts/borrow-smoke.mjs` 后 11 项全部 `SMOKE OK`。
- `jsdom` 的许可证字段 GitHub 显示 `NOASSERTION`（实际为 MIT），台账已人工确认并保留。

## 被拒绝/暂缓的件与原因

- react/react-three-fiber/drei：与原生 TS + DOM 架构冲突。
- stats.js/lil-gui：已有自写性能面板与 ?qa 接口。
- 其余 30+ 为 `defer`（E2–E5 待评估），不是“已采用”。

## 仍自写的 L0–L2 与理由

见 `docs/OWN_CODE_JUSTIFICATION.md`（8 项，其中 4 项标注为待替换）。
