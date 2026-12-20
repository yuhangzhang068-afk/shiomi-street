# NEXT_ACTION · 唯一的下一步

> 每完成一个阶段立刻重写本文件（≤ 10 行）。

- **阶段**：F1.1 `hero_torii_steps`（日漫风，05 §3 第 1 行）。
- **在哪**：新建 `assets-src/hero_torii_steps/{make_tex.py,build_torii_steps.py}`（用 `assets-src/_lib/hero.py` / `paint.py`：下鸟居 z=-163、18 级石阶高度 = `pathElevation`、两侧石灯笼座、平台 y=6.6、上鸟居 z=-198.5 ×0.82、小社殿 z≈-208.4 与注连绳）；`chunkWorld.ts` 把 `buildShrine` 占位体拆进 `stand`，地形用 `ridgeProfile/ridgeHeight`；e2e 神社断言 `heroLoaded` 含 `shrine`。
- **验收**：`assets-src/rebuild.sh hero_torii_steps`；`npm run check:hero`（delivered 2）；`gate` / `test:unit` / `build` / `check:bundle`；`npm run test:e2e -g "世界路径"`；`node scripts/hero-shots.mjs scripts/shots/torii_steps.json docs/screenshots`（三机位 + 隐藏 HUD）；`rebuild.sh … preview` 6 角度并自行审图写差距。
- **收尾**：更新 `manifest.json`、`docs/ASSETS.md`、`PLAN.md` 勾选、`DECISIONS.md` 如需；prettier；`hygiene_check` 0 WARN；commit `feat(f1.1): …`；重写本文件为 F1.2 `hero_castle`。
