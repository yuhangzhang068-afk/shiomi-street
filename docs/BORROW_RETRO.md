# BORROW_RETRO · shiomi-street（2026-12-18，阶段性）

## 数字（`python3 scripts/borrow_check.py --profile compact` 实测）

| 指标                  | 实测                                                      | compact 下限 |
| --------------------- | --------------------------------------------------------- | ------------ |
| 调研 seen             | 46                                                        | 40           |
| 深评 deep             | 42                                                        | 14           |
| 下载并冒烟 smoke      | 11                                                        | 10           |
| 承重采用 load_bearing | 7                                                         | 7            |
| 架构底座 base         | 2                                                         | 2            |
| Skill/MCP skill_mcp   | 2                                                         | 2            |
| 删除自写代码行数      | 0（本轮尚未替换；计划 E2/E4/E5 替换 audio/walkers/touch） | —            |

## 踩坑

- 第一次把冒烟脚本放 `/tmp` 导致 Node 无法解析仓库 `node_modules`，改为 `scripts/borrow-smoke.mjs` 后 11 项全部 `SMOKE OK`。
- `jsdom` 的许可证字段 GitHub 显示 `NOASSERTION`（实际为 MIT），台账已人工确认并保留。

## 被拒绝/暂缓的件与原因

- react/react-three-fiber/drei：与原生 TS + DOM 架构冲突。
- stats.js/lil-gui：已有自写性能面板与 ?qa 接口。
- 其余 30+ 为 `defer`（E2–E5 待评估），不是“已采用”。

## 仍自写的 L0–L2 与理由

见 `docs/OWN_CODE_JUSTIFICATION.md`（8 项，其中 4 项标注为待替换）。
