# NEXT_ACTION · 唯一的下一步

- **阶段**：F1.4 `hero_shop_akari`（日漫风，05 §3 第 4 行；街道西侧灯里咖啡门面）。
- **在哪**：先读 `src/world/street.ts`（或 `streetShop` 构建代码）确认「灯里咖啡」占位门面的世界坐标、朝向、宽度与碰撞矩形（碰撞不变，只替换视觉）；新建 `assets-src/hero_shop_akari/{make_tex.py,build_shop_akari.py}` 复用 `_lib/hero.py` / `paint.py`；manifest 锚点 `[-9.2, 0, 92]` 按现有占位对齐。
- **资产要求**：日漫风咖啡门面——石砌/木骨底层、暖光橱窗与门、布制遮阳篷、招牌（几何色块/贴图，不抄品牌）、二层亮窗与瓦顶、门口木箱/黑板/盆栽等生活痕迹；≥1 个 `glow/window/lamp` 发光材质；无人物；只视觉不互动。
- **接入**：占位门面视觉与碰撞分离，hero 加载后隐藏对应占位组（`stand` 思路），碰撞保持；e2e 断言可走到原店铺门口且无人类；新增 `scripts/shots/akari.json` 三机位。
- **验收**：`assets-src/rebuild.sh hero_shop_akari`；`npm run check:hero`（delivered 5）；`gate` / `test:unit` / `build` / `check:bundle`；相关 e2e；`preview` 多角度自审并写差距；三张实机截图。
- **收尾**：更新 `manifest.json`、`docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`PLAN.md`、`docs/KNOWN_ISSUES.md`、`CONTACT_SHEET.md`、`DECISIONS.md` 如需；prettier；`hygiene_check` 0 WARN；commit `feat(f1.4): …`；重写本文件为 F1.5 `hero_shop_sen`。
