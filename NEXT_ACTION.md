# NEXT_ACTION · 唯一的下一步

> 每完成一个任务立刻重写本文件（≤ 10 行）。风格：日漫风 A（新海诚式背景美术 + 轻度卡通渲染），见 `06_汐见街美术方向_日漫风.md`。

- **做什么**：T-S1.1 `hero_torii_steps`（05 §3 第 1 行，日漫风）。
- **在哪**：`assets-src/hero_torii_steps/{make_tex.py,build_torii_steps.py}`（用 `assets-src/_lib/hero.py`：下鸟居 z=-163 朱红修长、18 级石阶 z -160→-196 高度 = `pathElevation`、两侧石灯笼座每 4 m、过渡与平台 y=6.6、上鸟居 z=-198.5 ×0.82、小社殿 z≈-208.4 与注连绳、和式屋顶 `hero.roof`）；`src/world/chunkWorld.ts` 把 `buildShrine` 的占位体拆进 `stand`（地形留 `core`）；`tests/e2e/street.spec.ts` 神社断言改 `heroLoaded` 含 shrine。
- **怎么验证**：`assets-src/rebuild.sh hero_torii_steps`；`npm run check:hero`（delivered 2）；`gate` / `test:unit` / `build` / `check:bundle`；`npm run test:e2e -g "世界路径"`；`node scripts/hero-shots.mjs scripts/shots/torii_steps.json docs/screenshots`（走近 / 侧视 / 近景 + 隐藏 HUD）；`rebuild.sh … preview` 6 角度。
- **做完更新**：勾 `PLAN.md` T-S1.1；`manifest.json`、`docs/ASSETS.md` §5.1、`docs/THIRD_PARTY_LICENSES.md`、`PROGRESS.md`；`node scripts/review-pack.mjs torii_steps …` 出评审包 + `READY`；commit `feat(s1.1): …`；重写本文件为 T-S1.2（castle）。
