# FUSION_ARCHITECTURE · shiomi-street（2026-12-18）

## 底座（base）

- **three 0.181**（L0 渲染底座）：所有场景、材质、灯光、雨/天空都在 three 场景图之上。
- **vite 7**（L0 构建底座）：dev/build/preview 与依赖预打包。

## 承重采用（load_bearing，均已真实安装并冒烟）

vitest、prettier、dependency-cruiser、size-limit、typescript、jsdom、typescript-eslint；工具链 Skill：@playwright/test（E2E + 真机 GPU 试玩取证）、eslint。

## 分层与反腐败

- `src/core/` 不依赖 three/DOM（depcruise 强制）；`src/audio`、`src/world`、`src/ui`、`src/engine` 各自守层；所有 npm 依赖只出现在 `src/engine`/`src/world`/`src/ui` 与构建配置里，业务规则（`src/core`）不受库更换影响。
- 计划新增的库（howler.js、nipplejs、yuka/three-pathfinding）统一放 `src/audio/`、`src/engine/`、`src/world/adapters/` 之类的适配文件，避免散落。

## 已知风险与未验证假设

- E-Borrow 台账里 30 个 `defer/reference` 项只是调研，不等于已集成；红队抽查只应抽 `decision=adopt` 的 11+1 行。
- 人物/道具素材尚未引入，CC0 来源与体积需在 E4 核对。
- 复用 `scripts/borrow_check.py` 作为 compact 门禁，已接入 `npm run gate`。
