# NEXT_ACTION · 唯一的下一步

- **阶段**：F1.2 `hero_castle`（日漫风，05 §3 第 2 行）。
- **在哪**：新建 `assets-src/hero_castle/{make_tex.py,build_castle.py}`（用 `assets-src/_lib/hero.py` / `paint.py`；锚点 `[0, 15, -304]`）；`chunkWorld.ts` 把 `buildCastle` 占位视觉拆进 `stand`，庭院地面与山坡接壤留 `core`（或资产自带并保持 y=15 齐平）；e2e 古堡断言改为 `heroLoaded` 含 `castle` 且不在 `fallback`。
- **资产要求**：正立面朝南 z=-292、主体 + 四角圆塔 + 中央主塔、≥20 扇窗（部分暗/半亮）、正门与台阶、屋顶女儿墙、庭院地面/院门/石灯；窗户用 `glow/lamp/window` 材质名，建筑用 `stone/roof/stoneDark` 等。
- **验收**：`assets-src/rebuild.sh hero_castle`；`npm run check:hero`（delivered 3）；`gate` / `test:unit` / `build` / `check:bundle`；`npm run test:e2e -g "世界路径"`；先 `npm run build` 再 `node scripts/hero-shots.mjs scripts/shots/castle.json docs/screenshots`（三机位 + 隐藏 HUD）；`rebuild.sh … preview` 多角度自行审图写差距。
- **收尾**：更新 `manifest.json`、`docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`PLAN.md` 勾选、`DECISIONS.md` 如需；prettier；`hygiene_check` 0 WARN；commit `feat(f1.2): …`；重写本文件为 F1.3 `hero_lamps`。
