# NEXT_ACTION · 唯一的下一步

- **阶段**：F1.3 `hero_lamps`（日漫风，05 §3 第 3 行）。
- **在哪**：新建 `assets-src/hero_lamps/{make_tex.py,build_lamps.py}`（复用 `assets-src/_lib/hero.py` / `paint.py`）；建议做一盏石灯笼（式样对齐神社灯座：石座 + 柱 + 火袋暖光 + 四坡小瓦顶，总高约 1.9 m，底面 y=0；锚点 `[0, 0, -128]` 先占位，实际按实例摆放）。
- **接入**：`chunkWorld.ts` 中 `lantern()` 占位（桥头/桥栏柱顶、神社石阶两侧灯座、山坡小径）改为加载 `hero_lamps.glb` 后克隆实例替换；保留 `glow/lamp` 材质名；e2e 可加神灯 hero 断言；无碰撞变化。
- **验收**：`assets-src/rebuild.sh hero_lamps`；`npm run check:hero`（delivered 4）；`gate` / `test:unit` / `build` / `check:bundle`；`npm run test:e2e -g "世界路径"`；先 `npm run build` 再 `node scripts/hero-shots.mjs scripts/shots/lamps.json docs/screenshots`（≥3 机位：桥头、神社石阶、山坡）；`preview` 多角度自审并写差距。
- **收尾**：更新 `manifest.json`、`docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`PLAN.md` 勾选、`docs/KNOWN_ISSUES.md`、`CONTACT_SHEET.md`、`DECISIONS.md` 如需；prettier；`hygiene_check` 0 WARN；commit `feat(f1.3): …`；重写本文件为 F1.4 `hero_shop_akari`。
